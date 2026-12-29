// Checks the Ask page (ask/): the files in the repo, what the engine allows, and the published page in a real
// browser. The page calls another site's API from the browser, under a strict policy, so only a browser on the
// real addresses can say that it works.
//
//     node .github/scripts/ask-smoke.cjs          files, engine access rules, the page connecting (no model call)
//     node .github/scripts/ask-smoke.cjs --ask    also asks the first starter question and waits for the answer,
//                                                 here and on the engine's own page
//     ... --shot-in-log                           also writes the screenshot into the log, as base64 lines between
//                                                 two marker lines, for reading it where artifacts cannot be fetched
//
// ASK_PAGE and ASK_CHROME exist for running it against a local copy.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { stamp, folder } = require("./ask-stamp.cjs");

const PAGE = process.env.ASK_PAGE || "https://wenjun78.github.io/portfolio/ask/";
const ORIGIN = new URL(PAGE).origin;
const ASK = process.argv.includes("--ask");
// "monitor" in the name makes the engine's dashboard count these visits as a bot's, not a visitor's.
const AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 ask-page-monitor/1.0";
const read = (name) => fs.readFileSync(path.join(folder, name), "utf8");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const say = (line) => console.log(line);

function checkFiles() {
  const html = read("index.html");
  assert.equal(stamp(html), html, "ask/index.html is out of date: run  node .github/scripts/ask-stamp.cjs");

  const policy = (html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1];
  assert(policy, "the page has no Content-Security-Policy");
  assert(!/unsafe-inline|unsafe-eval|\*/.test(policy), "the policy must not allow inline code, eval or wildcards");
  const engine = (html.match(/name="ask-api" content="([^"]+)"/) || [])[1];
  assert(engine && engine.startsWith("https://"), "ask-api must name the engine's https address");
  assert(policy.includes("connect-src " + engine + ";"), "the policy must allow connections to the engine and nothing else");
  assert(!/<script(?![^>]*\bsrc=)[^>]*>/.test(html), "no inline scripts");
  assert(!/\sstyle="/.test(html), "no inline styles (the policy would drop them)");

  // Neither this page nor the engine should publish a private email address.
  for (const name of fs.readdirSync(folder).filter((file) => /\.(html|js|css|svg)$/.test(file))) {
    const text = read(name);
    assert(!/[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/i.test(text), name + " must not carry an email address");
    assert(!/github\.com/i.test(text), name + " must not link to github.com");
  }

  // Visitors are not asked whether an answer was right, and the page has nothing that could send a rating.
  assert(!/\/api\/feedback/.test(read("ask.js")), "ask.js must not send ratings: judging answers is the owner's, in the engine's dashboard");

  const site = JSON.parse(read("site.js").replace(/^[\s\S]*?window\.ASK_SITE\s*=\s*/, "").replace(/;\s*$/, ""));
  assert(Array.isArray(site.suggestions) && site.suggestions.length >= 3, "site.js needs the starter questions");
  const prepared = require("node:vm").runInNewContext(read("prepared.js") + "\nwindow.AskPrepared;", { window: {} });
  for (const list of [site.suggestions, site.translations.zh.suggestions]) {
    // The configured fallback topics have stable content even though visible cards rotate.
    const markers = [/SQL/, /LangGraph/, /18 (?:days|天)/, /43/, /one sprint early|四人/, /DriveGuard/];
    assert.equal(list.length, markers.length);
    for (const [index, question] of list.entries()) {
      assert.match(prepared.exact(question)?.answer, markers[index], "Missing or incorrect local answer for " + question);
    }
  }
  const homepage = fs.readFileSync(path.join(folder, "../index.html"), "utf8");
  for (const lang of ["en", "zh"]) {
    const topics = prepared.questions(lang);
    assert.equal(new Set(topics).size, 13, "public fallback topics must have distinct questions");
    const deck = prepared.suggest(lang, 1000, [], []);
    assert(deck.length > topics.length, "expected additional questions for follow-ups");
    assert.equal(new Set(deck).size, deck.length);
    for (const question of new Set([...topics, ...deck])) {
      const answer = prepared.exact(question)?.answer;
      assert(answer, "Missing local answer for " + question);
      assert.doesNotMatch(question + " " + answer, /#education|university book prize|university of malaya|georgia tech|OMSCS|学历|学位|攻读|硕士|85 of 120/i);
      for (const [, id] of answer.matchAll(/wenjun78\.github\.io\/portfolio\/#([a-z0-9-]+)/g)) {
        assert(homepage.includes('id="' + id + '"'), "Broken portfolio deep link: #" + id);
      }
    }
  }
  say("files: versions are current, the policy is strict, no contact details are stored in the page");
  return { engine, site };
}

async function reach(url, options, patience) {
  // The engine may be starting: seconds where its host starts it for a request, about a minute where the host
  // had put it to sleep. The host holds or refuses requests meanwhile.
  const until = Date.now() + patience;
  for (;;) {
    try {
      const response = await fetch(url, { ...options, headers: { "User-Agent": AGENT, ...options.headers }, signal: AbortSignal.timeout(90000) });
      if (response.status < 500) return response;
    } catch (error) {
      if (Date.now() > until) throw error;
    }
    if (Date.now() > until) throw new Error("no answer from " + url);
    await sleep(5000);
  }
}

async function checkEngine(engine, site) {
  const began = Date.now();
  const response = await reach(engine + "/api/site", { headers: { Origin: ORIGIN } }, 180000);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), ORIGIN, "the engine does not allow " + ORIGIN + " yet");
  assert.equal(response.headers.get("access-control-allow-credentials"), null, "no cookies across sites");
  const live = await response.json();
  assert(!("origins" in live), "the engine must not publish its access list");
  assert.deepEqual(live.links, site.links, "Only the approved public links may come from the engine");
  assert.doesNotMatch(JSON.stringify(live), /mailto:|[@＠]|%40/i);
  assert.equal(site.intro, live.intro);
  assert.equal(site.tagline, live.tagline);
  assert.deepEqual(site.suggestions, live.suggestions, "ask/site.js: starter questions differ from the engine's");
  assert.deepEqual(site.translations?.zh?.suggestions, live.translations?.zh?.suggestions, "ask/site.js: Chinese starter questions differ from the engine's");
  say("engine: answered in " + ((Date.now() - began) / 1000).toFixed(1) + " s and allows " + ORIGIN + "; starter questions match");
  // Without a model the engine still answers, by quoting its notes: a page that looks alive and is not.
  assert.equal(live.model_connected, true, "the engine has no language model connected (its LLM_API_KEY is missing)");

  // Whether an answer about the owner was right is not the public's to decide: the engine must not ask visitors
  // to judge answers, and must refuse a mark that is sent to it anyway.
  assert.equal(live.feedback, false, "the engine still asks visitors to rate answers");
  const mark = await reach(engine + "/api/feedback", {
    method: "POST",
    headers: { Origin: ORIGIN, "Content-Type": "application/json", "X-Visitor": "new" },
    body: JSON.stringify({ turn_id: "0".repeat(32), value: -1 }),
  }, 30000);
  assert.equal(mark.status, 404, "the engine must refuse a rating");
  // "That answer can't be rated." would mean ratings are on and only this made-up answer was turned away.
  assert.match((await mark.json()).detail || "", /^Answers can't be rated/, "the engine must refuse every rating, not just this one");
  say("engine: visitors are not asked to rate answers, and a rating sent anyway is refused");

  const preflight = { method: "OPTIONS", headers: { Origin: ORIGIN, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type,x-visitor" } };
  const allowed = await reach(engine + "/api/chat", preflight, 30000);
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get("access-control-allow-origin"), ORIGIN);
  assert(/x-visitor/i.test(allowed.headers.get("access-control-allow-headers") || ""));

  const stranger = "https://not-this-site.example";
  const refused = await reach(engine + "/api/chat", { ...preflight, headers: { ...preflight.headers, Origin: stranger } }, 30000);
  assert.equal(refused.headers.get("access-control-allow-origin"), null, "another site must not be allowed");
  const peek = await reach(engine + "/api/site", { headers: { Origin: stranger } }, 30000);
  assert.equal(peek.headers.get("access-control-allow-origin"), null, "another site must not be allowed");
  // Where no admin token is set the dashboard API answers 503 to everyone: closed, and something its owner has
  // to know, but not a fault of this page. reach() would take that 503 for an engine that is still starting,
  // so this request is made directly; the engine has answered several times by now.
  const dashboard = await fetch(engine + "/api/admin/health", { headers: { "User-Agent": AGENT, Origin: ORIGIN }, signal: AbortSignal.timeout(30000) });
  assert.equal(dashboard.headers.get("access-control-allow-origin"), null, "the dashboard API must never answer across sites");
  const refusal = dashboard.status === 503 ? ((await dashboard.json().catch(() => ({}))).detail || "") : "";
  const off = /^The admin area is off/.test(refusal);
  assert(off || dashboard.status === 401 || dashboard.status === 403 || dashboard.status === 404, "the dashboard API must stay closed: it answered " + dashboard.status);
  say("engine: other sites are refused, and the dashboard API is not offered to any site" + (off ? " (the dashboard is switched off there: no admin token is set)" : ""));
}

// Where a visitor's wait goes: how long the engine takes to open its reply, to send the first words, and to finish.
async function timeAnswer(engine, question) {
  const began = Date.now();
  const response = await fetch(engine + "/api/chat", {
    method: "POST",
    headers: { Origin: ORIGIN, "User-Agent": AGENT, "Content-Type": "application/json", "X-Visitor": "new" },
    body: JSON.stringify({ message: question, conversation_id: "", src: "", lang: "en" }),
    signal: AbortSignal.timeout(180000),
  });
  assert.equal(response.status, 200, "the engine refused the question: " + response.status);
  const opened = Date.now() - began;
  const decoder = new TextDecoder();
  let stream = "";
  let first = null;
  for await (const chunk of response.body) {
    stream += decoder.decode(chunk, { stream: true });
    if (first === null && stream.includes("event: delta")) first = Date.now() - began;
  }
  assert(stream.includes("event: done"), "the reply did not finish");
  say("engine: asked directly, the reply opened after " + opened + " ms, its first words came after " + first + " ms and it finished after " + (Date.now() - began) + " ms");
}

// Both pages' policies forbid eval, which waitForFunction needs, so poll from out here instead.
async function poll(page, expression, timeout, what) {
  const deadline = Date.now() + timeout;
  for (;;) {
    if (await page.evaluate(expression)) return;
    assert(Date.now() < deadline, "timed out waiting for " + what);
    await sleep(250);
  }
}

const ANSWERED = "(() => { const b = document.querySelector('.turn .a-body'); return !!b && !b.hasAttribute('aria-busy'); })()";

// For reading a screenshot where artifacts cannot be fetched: base64 lines in the log between two marker lines.
async function shotInLog(page, tag) {
  if (!process.argv.includes("--shot-in-log")) return;
  const picture = (await page.screenshot({ type: "jpeg", quality: 72 })).toString("base64");
  say(tag + "-BEGIN");
  for (let at = 0; at < picture.length; at += 2000) say(tag + " " + picture.slice(at, at + 2000));
  say(tag + "-END");
}

// The engine's own address still serves the first chat page, and that page is public too: an answer there must
// not come with a request to judge it either.
async function checkEnginePage(browser, engine) {
  const context = await browser.newContext({ viewport: { width: 1100, height: 860 }, locale: "en-US", userAgent: AGENT });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    await page.goto(engine + "/?lang=en&try=" + Date.now(), { waitUntil: "domcontentloaded", timeout: 180000 });
    await poll(page, "!!document.querySelector('.starter')", 120000, "the engine's own page");
    const began = Date.now();
    await page.locator(".starter").first().click();
    await poll(page, ANSWERED, 180000, "an answer on the engine's own page");
    await sleep(1500);
    const answer = await page.locator(".turn .a-body").first().innerText();
    assert(!(await page.locator(".turn .a-body.is-error").count()), "the engine's own page showed an error: " + answer);
    assert(answer.length > 40, "the answer on the engine's own page is too short: " + answer);
    assert.doesNotMatch(await page.locator("body").innerText(), /\d+ of \d+ (?:live )?questions left|\d+\s*\/\s*(?:12|20)\b/);
    assert.equal(await page.locator(".turn[data-source], .turn .prepared-label").count(), 0, "expected a live answer");
    assert(!/answer right|回答正确/.test(await page.locator("body").innerText()), "the engine's own page must not ask visitors whether an answer was right");
    assert.equal(await page.locator(".turn button:not(.q-toggle)").count(), 0, "an answer on the engine's own page must not come with buttons to judge it");
    assert.equal(errors.length, 0, errors.join("\n"));
    say("engine's own page (" + engine + "): answered after " + ((Date.now() - began) / 1000).toFixed(1) + " s, and nobody is asked whether the answer was right");
    await shotInLog(page, "ENGINE-SHOT");
  } finally {
    await context.close();
  }
}

async function checkPage(engine) {
  const { chromium } = require("playwright");
  // The full browser in its headless mode, not the cut-down headless shell: it draws the page as a visitor's does.
  const local = process.env.ASK_CHROME;
  const browser = await chromium.launch(local ? { headless: true, executablePath: local, args: ["--no-sandbox"] } : { headless: true, channel: "chromium" });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 860 }, locale: "en-US", userAgent: AGENT });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    page.on("response", (response) => { if (response.status() >= 400) errors.push(response.status() + " " + response.url()); });
    const until = (expression, timeout, what) => poll(page, expression, timeout, what);

    // Wait for Pages to serve this commit's page. Pages lets a browser keep a page for ten minutes, so a copy
    // taken a moment before the new one was published would be handed back on every later try, and a published
    // page would be reported as missing. Each try therefore asks under an address this browser has not seen.
    // A commit that changes only the engine's address leaves every file's version as it was, so the page is
    // this commit's when it carries this commit's script and names this commit's engine.
    const version = (read("index.html").match(/ask\.js\?v=([0-9a-f]+)/) || [])[1];
    const names = (read("index.html").match(/<meta name="ask-api" content="[^"]+">/) || [])[0];
    const portrait = read("index.html").match(/night-shift\.webp\?v=[a-f0-9]{10}/)[0];
    const current = (text) => text.includes("ask.js?v=" + version) && text.includes(names) && text.includes(portrait);
    let served = "";
    for (let attempt = 0; attempt < 60; attempt++) {
      errors.length = 0; // a page that Pages has not published yet is a 404, and not this page's fault
      const response = await page.goto(PAGE + "?lang=en&try=" + attempt + "-" + Date.now(), { waitUntil: "domcontentloaded", timeout: 30000 }).catch(() => null);
      served = response && response.ok() ? await response.text() : "";
      if (current(served)) break;
      await sleep(10000);
    }
    assert(current(served), "the published page is not this commit's (still building, or the build failed)");
    const landing = await reach(new URL("../?check=" + Date.now(), PAGE), {}, 30000);
    assert.equal(landing.status, 200);
    const home = await landing.text();
    assert.equal((home.match(/href="ask\/"/g) || []).length, 2, "both published Ask links should open Pages");
    assert(!home.includes("ask-wj.onrender.com"), "a homepage link still uses Render");
    assert.equal(await page.locator("#headline").textContent(), "Ask Capy about Wen Jun.");
    assert.equal(await page.locator("#starters .starter:visible").count(), 3);
    const image = page.locator("#scene #portrait");
    await image.evaluate(node => node.decode());
    assert.equal(await image.getAttribute("src"), portrait);
    assert.equal(await image.isVisible(), true);
    assert.doesNotMatch(await page.locator("#disclosure").innerText(), /private preview|私人预览/i);

    await until("!!localStorage.getItem('askwj_visitor')", 200000, "the engine to answer the page");
    assert.match((await page.evaluate("localStorage.getItem('askwj_visitor')")) || "", /^[0-9a-f]{32}$/, "the page did not get a visitor id");
    assert.equal((await context.cookies()).length, 0, "no cookie may be set");
    assert((await page.evaluate("window.AskScene.state().fireflies")) > 10, "the river did not draw");
    assert.equal(await page.locator("#quota, #quota-count").count(), 0);
    say("page: loaded from " + ORIGIN + " and connected to the engine without displaying a counter");

    // Test every starter position without ever sending a paid request. Keep the
    // manual live check separate so it can never mistake a simulated reply for a real one.
    if (!ASK) {
      const attempts = [];
      await page.route("**/api/chat", route => {
        attempts.push(route.request().postDataJSON());
        return route.fulfill({
          contentType: "text/event-stream",
          headers: { "Access-Control-Allow-Origin": ORIGIN },
          body: 'event: delta\ndata: {"text":"Simulated reply"}\n\nevent: done\ndata: {}\n\n',
        });
      });
      for (const language of ["en", "zh"]) {
        // Each reset reshuffles the three positions. Test each twice per language.
        for (const index of [0, 1, 2, 0, 1, 2]) {
          const starter = page.locator("#starters .starter").nth(index);
          const question = await starter.textContent();
          await starter.click();
          const answer = page.locator(".turn .a-body:not([aria-busy])");
          await answer.waitFor({ timeout: 5000 });
          assert.equal(await answer.innerText(), "Simulated reply");
          assert.equal(await page.locator(".turn[data-source]").count(), 0);
          assert.equal(attempts.at(-1).message, question);
          assert.equal(attempts.at(-1).lang, language);
          assert.equal(await page.locator("#followups .starter:visible").count(), 3);
          await page.locator("#restart").click();
        }
        await page.locator("#lang-toggle").click();
      }
      assert.equal(attempts.length, 12);
      say("page: 12 English and Chinese starters sent to the simulated model, no paid calls");
    }

    if (ASK) {
      const began = Date.now();
      const question = await page.locator(".starter").first().textContent();
      await page.locator(".starter").first().click();
      await until(ANSWERED, 180000, "an answer");
      const answer = await page.locator(".turn .a-body").first().innerText();
      assert(!(await page.locator(".turn .a-body.is-error").count()), "the page showed an error: " + answer);
      assert(answer.length > 40, "the answer is too short: " + answer);
      assert.equal(await page.locator(".turn[data-source], .turn .prepared-label").count(), 0, "expected a live answer");
      assert(!/\[\d{1,2}\]/.test(answer), "citation markers must not show");
      assert(!/answer right|回答正确/.test(await page.locator("#transcript").innerText()), "visitors must not be asked whether an answer was right");
      assert.equal(await page.locator(".turn button:not(.q-toggle)").count(), 0, "an answer must not come with buttons to judge it");
      say("page: asked \"" + question + "\" and had the whole answer after " + ((Date.now() - began) / 1000).toFixed(1) + " s");
      say("      " + answer.replace(/\s+/g, " ").slice(0, 160) + "…");
    }
    await sleep(1500); // let the last frame of the answer and the scroll settle before the picture
    await page.screenshot({ path: "ask-live.png" });
    await shotInLog(page, "ASK-SHOT");
    assert.equal(errors.length, 0, errors.join("\n"));
    say("page: no errors in the console");
    if (ASK) await checkEnginePage(browser, engine);
  } finally {
    await browser.close();
  }
}

(async () => {
  const { engine, site } = checkFiles();
  if (process.argv.includes("--files")) return;
  await checkEngine(process.env.ASK_ENGINE || engine, site);
  await checkPage(process.env.ASK_ENGINE || engine);
  if (ASK) await timeAnswer(process.env.ASK_ENGINE || engine, site.suggestions[0]);
  say("Ask page: all checks passed" + (ASK ? ", including a real question." : "."));
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
