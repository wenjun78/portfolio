/* Only the public portfolio's data branch is read. Keep one export for the entire session. */
(() => {
  "use strict";
  const bundled = new URL("initial/", document.currentScript.src).href;
  const raw = "https://raw.githubusercontent.com/wenjun78/portfolio/";
  const pointer = raw + "driveguard-data/latest.json";
  const baseline = Date.parse("2026-12-10T17:24:03.424274+00:00");
  const cache = new Map();

  async function read(url, timeout = 15000) {
    const response = await fetch(url, {
      credentials: "omit", referrerPolicy: "no-referrer", cache: "no-cache",
      signal: AbortSignal.timeout(timeout)
    });
    if (!response.ok) throw new Error("Snapshot unavailable (" + response.status + ")");
    return response.json();
  }

  function latest() {
    return read(pointer, 4000).then(p => {
      const t = Date.parse(p.generated_at);
      if (!/^[a-f0-9]{40}$/.test(p.sha) || !(t >= baseline && t <= Date.now()+600000)
          || !/^\d{4}-\d\d-\d\d$/.test(p.as_of) || p.as_of < "2025-02-09"
          || !(Number(p.champion_version) >= 4)) throw new Error("Invalid export pointer");
      return p;
    });
  }

  async function select() {
    try {
      const p = await latest();
      const base = raw + p.sha + "/";
      const [manifest, overview, model] = await Promise.all(
        ["manifest.json","overview.json","model.json"].map(f => read(base + f, 5000))
      );
      if (manifest.generated_at !== p.generated_at || manifest.as_of !== p.as_of ||
          manifest.dates.at(-1) !== p.as_of || overview.as_of !== p.as_of ||
          manifest.dates.length !== manifest.alert_dates || manifest.serials.length !== manifest.drives ||
          String(manifest.champion_version) !== String(p.champion_version) ||
          String(model.champion.version) !== String(p.champion_version)) {
        throw new Error("Inconsistent export");
      }
      cache.set("overview.json", Promise.resolve(overview));
      cache.set("model.json", Promise.resolve(model));
      return {base, manifest, sha:p.sha};
    } catch (_) {
      return {base:bundled, manifest:await read(bundled+"manifest.json"), sha:null};
    }
  }

  const ready = select();
  async function json(path) {
    const {base, manifest} = await ready;
    if (path === "manifest.json") return manifest;
    if (!cache.has(path)) {
      cache.set(path, read(base + path).catch(error => {
        cache.delete(path);
        throw error;
      }));
    }
    return cache.get(path);
  }
  window.driveguardFeed = {ready, json};

  // Embedded summaries update on page load. Never reload a visitor’s portfolio tab.
  if (document.currentScript.dataset?.embed !== undefined) return;

  // Re-check open overviews without interrupting someone working through a drive or a prediction.
  let checked = Date.now();
  async function refresh() {
    if (document.hidden || (location.hash && location.hash !== "#overview") ||
        Date.now() - checked < 30 * 60000) return;
    checked = Date.now();
    try {
      const [{manifest,sha}, p] = await Promise.all([ready,latest()]);
      if (p.sha !== sha && Date.parse(p.generated_at) > Date.parse(manifest.generated_at)
          && p.as_of >= manifest.as_of) location.reload();
    } catch (_) { /* Retain the verified session if the network is unavailable. */ }
  }
  setInterval(refresh, 30 * 60000);
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("hashchange", refresh);
})();
