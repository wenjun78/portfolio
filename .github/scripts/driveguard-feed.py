#!/usr/bin/env python3
"""Publish a validated browser export from a portfolio checkout. Python 3.11+, Git."""
import argparse
from datetime import date, datetime, timezone, timedelta
import json
import math
import os
from pathlib import Path
import re
import stat
import subprocess
import tempfile

REF = "refs/heads/driveguard-data"
ROOT = {"manifest.json", "overview.json", "monitoring.json", "pipeline.json",
        "model.json", "browser-model.json"}
FIELDS = ("generated_at", "as_of", "champion_version")
LIMIT = 64 * 1024**2
# Check decoded JSON as well as paths. Never print an untrusted payload to CI logs.
PRIVATE = re.compile(
    r"(?:://|//[a-z0-9]|\.databricks\.(?:com|net)|"
    r"\bbearer\s+|\bdapi[a-z0-9]{12,}|\bgh[pousr]_|github_pat_|\bsk-[a-z0-9_-]{16,}|"
    r"\bAKIA[A-Z0-9]{16}|-----BEGIN [A-Z ]*PRIVATE KEY|"
    r"\b(?:password|passwd|secret|authorization|credential|token|api[ _-]?key|private[ _-]?key)\b|"
    r"[\w.+-]{1,128}@[\w.-]{1,253}\.[a-z]{2,})", re.I)
PRIVATE_KEY = re.compile(
    r"(?:token|passwd|password|credential|secret|authorization|api[_-]?key|private[_-]?key|"
    r"workspace|(?:^|_)(?:host|url|uri|endpoint)(?:$|_))", re.I)


def require(ok, message):
    if not ok:
        raise ValueError(message)


def pairs(entries):
    result = {}
    for key, value in entries:
        registry = key == "model_uri" and isinstance(value, str) and re.fullmatch(r"models:/[A-Za-z0-9_.@/-]{1,180}", value)
        require(key not in result and (registry or not PRIVATE_KEY.search(key)), "Duplicate or private field")
        result[key] = value
    return result


def parse(raw):
    obj = json.loads(raw.decode("utf-8"), object_pairs_hook=pairs)
    # Re-encode to catch escaped strings, non-finite numbers and invalid Unicode.
    decoded = json.dumps(obj, ensure_ascii=False, allow_nan=False)
    decoded.encode("utf-8")
    require(not PRIVATE.search(decoded), "Disallowed address or credential in export")
    return obj


def day(value):
    return isinstance(value, str) and date.fromisoformat(value).isoformat() == value


def stamp(value):
    dt = datetime.fromisoformat(value)
    require(dt.utcoffset() == timedelta(0) and dt <= datetime.now(timezone.utc) + timedelta(minutes=10),
            "Expected an export timestamp in UTC, not in the future")
    return dt


def version(value):
    require(re.fullmatch("[1-9][0-9]{0,9}", str(value)), "Invalid model version")
    return int(value)


def check_manifest(m):
    require(isinstance(m, dict) and set(m) - {"source_commit"} ==
            set(FIELDS) | {"alert_dates", "drives", "dates", "serials", "horizon_days"}, "Invalid manifest")
    if "source_commit" in m:
        require(re.fullmatch("[0-9a-f]{40}", m["source_commit"]), "Invalid source identifier")
    stamp(m["generated_at"])
    version(m["champion_version"])
    dates, serials = m["dates"], m["serials"]
    require(isinstance(dates, list) and 0 < len(dates) == m["alert_dates"] <= 90
            and all(day(d) for d in dates) and dates == sorted(set(dates))
            and m["as_of"] == dates[-1], "Invalid replay dates")
    require(isinstance(serials, list) and 0 < len(serials) == m["drives"] <= 6000
            and all(re.fullmatch(r"[A-Za-z0-9_-]{1,100}", sn) for sn in serials)
            and serials == sorted(set(serials)), "Invalid drive identifiers")
    require(m["horizon_days"] == 30, "Unexpected forecast horizon")


def check_model(m, report, booster):
    v = version(m["champion_version"])
    require(version(report["champion"]["version"]) == version(booster["version"]) == v,
            "Inconsistent champion versions")
    require(report["report"]["test"] and report["report"]["val"] and report["report"]["baseline_test"]
            and report["horizon_days"] == booster["spec"]["horizon_days"] == m["horizon_days"],
            "Inconsistent benchmark or scoring horizon")
    spec = booster["spec"]
    require(spec["numeric"] and spec["model_vocab"] and spec["model_freq"] and 0 < booster["base"] < 1
            and 0 < len(booster["trees"]) <= 10000, "Invalid browser model")
    for tree in booster["trees"]:
        left, right, features, thresholds, default, cover = tree
        n = len(left)
        require(n > 0 and all(len(col) == n for col in tree), "Inconsistent tree columns")
        for i, (l, r, f, t, d, c) in enumerate(zip(*tree)):
            require(type(l) is type(r) is type(f) is int and 0 <= f < len(spec["numeric"]) + 2
                    and ((l == r == -1) or (i < l < n and i < r < n and l != r))
                    and d in (0, 1) and math.isfinite(t) and math.isfinite(c), "Invalid tree node")


def stage(source, out):
    require(source.is_dir() and not source.is_symlink(), "Expected a regular export directory")
    entries = {p.name for p in source.iterdir()}
    require(entries == ROOT | {"alerts", "drives"}, "Unexpected or missing export files")
    total = 0

    def copy(name):
        nonlocal total
        src = source / name
        s = src.lstat()
        total += s.st_size
        require(stat.S_ISREG(s.st_mode) and s.st_nlink == 1 and not s.st_mode & 0o111
                and 0 < s.st_size <= 8 * 1024**2 and total <= LIMIT, "Unsafe export file or size")
        data = src.read_bytes()
        require(len(data) == s.st_size, "File changed during validation")
        obj = parse(data)
        (out / name).write_bytes(data)
        return obj

    m = copy("manifest.json")
    check_manifest(m)
    for folder, names in (("alerts", m["dates"]), ("drives", [s.encode().hex() for s in m["serials"]])):
        directory = source / folder
        require(not directory.is_symlink() and directory.is_dir() and
                {p.name for p in directory.iterdir()} == {n + ".json" for n in names}, "Export inventory mismatch")
        (out / folder).mkdir()
    overview = copy("overview.json")
    require(overview["as_of"] == m["as_of"] and overview["horizon_days"] == m["horizon_days"]
            and overview["drives_scored"] > 0, "Inconsistent dashboard overview")
    monitoring, pipeline = copy("monitoring.json"), copy("pipeline.json")
    require(isinstance(monitoring["runs"], list) and isinstance(monitoring["matured"], list)
            and isinstance(pipeline["jobs"], list) and isinstance(pipeline["replay"], dict),
            "Invalid monitoring or pipeline data")
    check_model(m, copy("model.json"), copy("browser-model.json"))
    all_drives = set()
    for d in m["dates"]:
        alerts = copy(f"alerts/{d}.json")
        seen = set()
        require(isinstance(alerts, list), "Expected a list of daily alerts")
        for i, alert in enumerate(alerts, start=1):
            require(alert["rank"] == i and 0 <= alert["score"] <= 1 and alert["serial"] not in seen
                    and isinstance(alert["reason_codes"], list), "Invalid or duplicate alert")
            seen.add(alert["serial"])
        all_drives.update(seen)
    require(overview["alerts"] == len(alerts) and all_drives == set(m["serials"]), "Unmatched alerts and histories")
    for serial in m["serials"]:
        drive = copy(f"drives/{serial.encode().hex()}.json")
        history = [h["date"] for h in drive["history"]]
        require(drive["serial"] == serial and (drive["latest_features"] is None or
                (isinstance(drive["latest_features"], dict)
                 and drive["latest_features"].get("serial_number", serial) == serial))
                and 0 < len(history) <= 120 and all(day(d) for d in history)
                and history == sorted(set(history)) and history[-1] <= m["as_of"], "Bad drive history")
    return m


def git(*args, env=None):
    return subprocess.check_output(["git", *args], env=env, text=True).strip()


def advance(m, old, *, strict):
    new_time, old_time = stamp(m["generated_at"]), stamp(old["generated_at"])
    require(new_time >= old_time and m["as_of"] >= old["as_of"]
            and version(m["champion_version"]) >= version(old["champion_version"]), "Older export or downgrade")
    if strict:
        require(new_time > old_time, "Conflicting content for the same timestamp")


def publish(source):
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        out = root / "snapshot"
        out.mkdir()
        m = stage(source, out)
        baseline = Path("driveguard-console/initial/manifest.json")
        if baseline.is_file():
            advance(m, parse(baseline.read_bytes()), strict=False)

        # Temporary index and working tree keep the checkout and its history separate.
        env = dict(os.environ, GIT_DIR=git("rev-parse", "--absolute-git-dir"),
                   GIT_WORK_TREE=str(out), GIT_INDEX_FILE=str(root / "index"))
        for role in ("AUTHOR", "COMMITTER"):
            env["GIT_" + role + "_NAME"] = "github-actions[bot]"
            env["GIT_" + role + "_EMAIL"] = "41898282+github-actions[bot]@users.noreply.github.com"

        def tree():
            git("-C", str(out), "add", "-f", "--", ".", env=env)
            return git("write-tree", env=env)

        candidate = tree()
        parent = []
        head = git("ls-remote", "--refs", "origin", REF).split()
        if head:
            git("fetch", "-q", "--no-tags", "--depth=2", "origin", REF)
            tip = git("rev-parse", "FETCH_HEAD")
            require(head == [tip, REF], "Concurrent publication during fetch")
            old_sha = git("rev-parse", tip + "^")
            pointer = json.loads(git("show", tip + ":latest.json"))
            old = json.loads(git("show", old_sha + ":manifest.json"))
            require(pointer == {"sha": old_sha, **{k: old[k] for k in FIELDS}}
                    and git("diff", "--name-only", old_sha, tip) == "latest.json", "Broken feed pointer")
            if candidate == git("rev-parse", old_sha + "^{tree}"):
                print("Already published", old_sha)
                return
            advance(m, old, strict=True)
            parent = ["-p", tip]
        snapshot = git("commit-tree", candidate, *parent, "-m", f"DriveGuard replay {m['as_of']} [skip ci]", env=env)
        pointer = {"sha": snapshot, **{k: m[k] for k in FIELDS}}
        (out / "latest.json").write_text(json.dumps(pointer) + "\n", encoding="utf-8")
        tip = git("commit-tree", tree(), "-p", snapshot, "-m", "Publish verified DriveGuard feed [skip ci]", env=env)
        # One normal push publishes both objects or fails if another writer won.
        git("push", "origin", f"{tip}:{REF}")
        print("Published", snapshot, m["as_of"], m["generated_at"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    try:
        publish(parser.parse_args().source)
    except (ValueError, TypeError, KeyError, OSError, OverflowError, RecursionError) as exc:
        # Malformed JSON and filesystem exceptions can contain raw private values.
        raise SystemExit("DriveGuard export rejected. Validate the data and inventory before publishing.") from exc
