// Test the published bundle under its Pages path. Every browser request is intercepted.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

const directory = path.resolve(__dirname, "../../bicopilot");
const site = "https://wenjun78.github.io/portfolio/bicopilot/";
const api = "https://bicopilot-orpin.vercel.app";
const headers = { "Access-Control-Allow-Origin": new URL(site).origin };
const demo = require(path.join(directory, "demo/results.json"));
const errors = [];
const requests = [];
const assets = new Set();
let mode;

async function intercept(route) {
  const req = route.request();
  const url = new URL(req.url());
  if (url.href.startsWith(site)) {
    const file = url.href.slice(site.length) || "index.html";
    assets.add(file);
    return route.fulfill({ path: path.join(directory, file) });
  }
  if (url.origin !== api) return route.abort();
  const reply = (json, status = 200) => route.fulfill({ status, json, headers });
  switch (url.pathname) {
    case "/analytics/visit": return reply({});
    case "/healthz":
      if (mode === "connecting") return; // Hold the probe while the visitor clicks a starter.
      return reply({ ok: true, llm: "openai", dialect: "postgresql", vector_backend: "pg" });
    case "/catalog": return reply({ metrics: [], dimensions: [], rules: [] });
    case "/dictionary": return reply({ tables: [] });
    case "/chat": {
      requests.push(req.postDataJSON().question);
      if (mode === "outage") return reply({}, 503);
      if (["visitor_day", "site_limit", "visitor_minute"].includes(mode))
        return reply({ code: mode, detail: "20/20 questions left today" }, 429);
      return reply({ ...demo.questions[0], id: "live-id", answer: "Answer from the API", questions_left: mode === "final" ? 0 : 19 });
    }
    default:
      errors.push("Unexpected request " + url.pathname);
      return route.abort();
  }
}

async function run() {
  const browser = await chromium.launch(process.env.ASK_CHROME ? { executablePath: process.env.ASK_CHROME } : {});
  try {
    const page = await browser.newPage({ serviceWorkers: "block", reducedMotion: "reduce" });
    page.setDefaultTimeout(5000);
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", intercept);
    const question = page.getByRole("textbox", { name: "Your question" });
    async function expectReply(pattern) {
      await page.locator(".working").waitFor({ state: "hidden" });
      await page.locator(".a").last().filter({ hasText: pattern }).waitFor();
      assert.doesNotMatch(await page.locator("body").innerText(), /\d+\s*\/\s*(12|20|25)\b|questions left today/i);
    }
    async function ask(text, pattern) {
      await question.fill(text);
      await question.press("Enter");
      await expectReply(pattern);
    }
    for (const scenario of ["connecting", "final", "visitor_day", "site_limit", "visitor_minute", "outage"]) {
      mode = scenario;
      requests.length = 0;
      assets.clear();
      await page.goto(site, { waitUntil: "domcontentloaded" });
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), site);
      await page.locator(".starter").first().click();
      await question.waitFor();
      await page.waitForFunction(() => !document.querySelector("input[aria-label='Your question']").disabled);
      assert.deepEqual(requests, ["revenue by state 2017"]);
      assert.equal(page.url(), site);
      assert.doesNotMatch(await page.locator("body").innerText(), /\d+\s*\/\s*(12|20|25)\b|questions left today/i);
      if (mode === "connecting") {
        await expectReply(/Answer from the API/);
        assert(!assets.has("demo/results.json"));
      } else if (mode === "outage" || mode === "visitor_minute") {
        await expectReply(mode === "outage" ? /Prepared/ : /Please wait/);
        mode = "live";
        await ask("orders by year", /Answer from the API/);
        assert.equal(requests.length, 2);
      } else {
        const reason = mode === "site_limit" ? /shared daily API budget/ : /used today’s live questions/;
        assert.match(await page.locator("body").innerText(), reason);
        if (mode === "final") await page.getByText("Answer from the API", { exact: true }).waitFor();
        await ask("Revenue by state 2017?", /Prepared.*27 groups/s);
        await ask("Revenue by state 2049?", /don’t have a prepared answer/);
        assert.equal(requests.length, 1);
        assert.equal(await page.getByText(/covers the API costs/).count(), 1);
        assert(assets.has("demo/results.json"));
      }
      assert([...assets].some(file => /^assets\/index-.*\.js$/.test(file)));
      assert([...assets].some(file => /^assets\/index-.*\.css$/.test(file)));
    }
    assert.deepEqual(errors, []);
    console.log("BI Copilot passed all six offline scenarios on GitHub Pages.");
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
