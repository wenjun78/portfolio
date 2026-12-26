// Run with node .github/scripts/ask-offline.cjs after installing Playwright and Chromium.
// Serve the repository under its Pages URL and intercept every request. No API keys or live traffic.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");
const { folder } = require("./ask-stamp.cjs");

const home = "https://wenjun78.github.io/portfolio/";
const chat = home + "ask/";
const api = "https://ask-wj-rs7s.vercel.app";
const headers = { "Access-Control-Allow-Origin": new URL(home).origin };
const errors = [];
const posts = [];
let mode;
const conversation = "a".repeat(32);
const turnID = "c".repeat(32);
let saved = [];
let releaseStartup;

async function serve(route) {
  const req = route.request();
  const url = new URL(req.url());
  if (url.origin !== api) {
    if (url.href === home) return route.fulfill({ path: path.join(folder, "../index.html") });
    if (!url.href.startsWith(chat)) return route.abort();
    return route.fulfill({ path: path.join(folder, url.pathname.slice("/portfolio/ask/".length) || "index.html") });
  }
  const reply = (json, status = 200) => route.fulfill({ headers, json, status });
  switch (url.pathname) {
    case "/api/site":
      if (mode === "cold") await new Promise(resolve => { releaseStartup = resolve; });
      if (mode === "hanging") return; // intentionally leave the request pending
      if (mode === "offline") return route.abort();
      return reply({ model_connected: true });
    case "/api/visit":
      return reply({ visitor: "b".repeat(32) });
    case "/api/history":
      return reply({ turns: url.searchParams.get("conversation_id") === conversation ? saved : [], questions_limit: 12, questions_left: mode === "exhausted" ? 0 : 12 });
    case "/api/chat": {
      posts.push(req.postDataJSON());
      if (mode === "waiting") return;
      if (mode === "lost") return route.abort();
      if (mode === "429") return reply({ code: "visitor_limit", questions_left: 0 }, 429);
      if (mode === "503") return reply({ detail: "Service unavailable" }, 503);
      const events = mode === "model-error" ? [["error", { code: "model" }]] : [
        ["meta", { conversation_id: conversation, questions_left: 11 }],
        ["delta", { text: "A live " }], ["delta", { text: "response." }], ["done", { turn_id: turnID }],
      ];
      if (mode === "partial") events.pop();
      const body = events.map(([name, data]) => "event: " + name + "\ndata: " + JSON.stringify(data) + "\n\n").join("");
      return route.fulfill({ headers, contentType: "text/event-stream", body });
    }
    default:
      errors.push("Unexpected API route " + url.pathname);
      return route.abort();
  }
}

async function checkStarters(page, state, language) {
  mode = state;
  await page.goto(chat + "?lang=" + language, { waitUntil: "domcontentloaded" });
  if (state === "exhausted") await page.locator("#quota").waitFor();
  const buttons = page.locator("#starters .starter");
  const markers = [/SQL/, /Langflow/, /AWS/, /SHAP/, /DriveGuard/, /LinkedIn/];
  assert.equal(await buttons.count(), markers.length);
  for (const [index, marker] of markers.entries()) {
    await buttons.nth(index).click();
    const body = page.locator('.turn[data-source="prepared"] .a-body:not([aria-busy])');
    await body.waitFor({ timeout: 1500 });
    const text = await body.innerText();
    assert.match(text, marker);
    assert.equal(/[\u4e00-\u9fff]/.test(text), language === "zh");
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "horizontal overflow");
    await page.locator("#restart").click();
    assert.equal(await page.locator(".turn").count(), 0);
  }
  assert.equal(posts.length, 0, "starter answers must never request a model");
  console.log(language, state, "six instant answers, no model requests");
}

async function checkChat(page) {
  async function send(text) {
    await page.locator("#question").fill(text);
    await page.locator("#ask").click();
    const turn = page.locator(".turn").last();
    await turn.locator(".a-body:not([aria-busy])").waitFor();
    return turn;
  }
  mode = "503";
  await page.goto(chat + "?lang=en");
  await page.locator("#quota").waitFor();
  const certs = await send("Which professional certificates does he have?");
  assert.equal(await certs.getAttribute("data-source"), "related");
  assert.match(await certs.innerText(), /AWS/);
  assert(await certs.locator(".turn-note").isVisible());
  mode = "model-error";
  const paper = await send("Tell me more about his publication");
  assert.equal(await paper.getAttribute("data-source"), "related");
  assert.match(await paper.innerText(), /SHAP/);
  const other = await send("What is the weather in London?");
  assert(await other.locator(".starter").count() > 0, "unrelated question needs choices");
  assert.equal(posts.length, 3, "try each unfamiliar question once");
  await page.locator("#restart").click();

  mode = "live";
  await page.locator("#starters .starter").nth(1).click();
  const follow = await send("How did he build it?");
  assert.equal(await follow.locator(".a-body").innerText(), "A live response.");
  assert.match(posts.at(-1).message, /RAG|Langflow/i);
  await send("What did he learn?");
  assert.equal(posts.at(-1).conversation_id, conversation);
  await page.locator("#restart").click();
  const fresh = "How did he handle the data migration?";
  await send(fresh);
  assert.equal(posts.at(-1).message, fresh);
  assert.equal(posts.at(-1).conversation_id, "");
  assert.equal(posts.length, 6);
  console.log("503, model error, unrelated question, streaming, context and reset passed");

  // Reload a mixed local/live conversation with a second prepared turn after the server's answer.
  await page.locator("#restart").click();
  await page.locator("#starters .starter").nth(4).click();
  await send("Which one uses SQL?");
  assert.match(posts.at(-1).message, /BI Copilot/);
  saved = [{ turn_id: turnID, question: posts.at(-1).message, answer: "A live response.", complete: true }];
  await send("Which certifications does WenJun hold?");
  assert.equal(posts.length, 7);
  await page.reload();
  await page.locator("#quota").waitFor();
  assert.deepEqual(await page.locator(".q-text").allTextContents(), [
    "What projects are in WenJun's portfolio?", "Which one uses SQL?", "Which certifications does WenJun hold?",
  ]);
  await send("What about his publication?");
  assert.equal(posts.at(-1).message, "What about his publication?", "unrelated topics must stay separate");
  await page.locator("#restart").click();
  saved = [];

  mode = "waiting";
  await page.locator("#question").fill("Tell me more about his latest paper");
  const waiting = page.waitForRequest(api + "/api/chat");
  await page.locator("#ask").click();
  await waiting;
  await page.locator("#ask").click();
  await page.getByText("Stopped.", { exact: true }).first().waitFor();
  assert.equal(await page.locator(".turn[data-source]").count(), 0, "Stop must not trigger a fallback");
  mode = "partial";
  assert.match(await (await send("What has he published?")).innerText(), /SHAP/);
  mode = "lost";
  const before = posts.length;
  assert.match(await (await send("How can I reach him?")).innerText(), /LinkedIn/);
  assert.equal(posts.length, before + 1, "a lost response must not trigger a second billable request");
  mode = "429";
  assert.match(await (await send("What are his credentials?")).innerText(), /AWS/);
  const used = posts.length;
  await page.locator("#lang-toggle").click();
  assert.match(await (await send("他的论文结论是什么？")).innerText(), /SHAP/);
  const privateQuestion = await send("他的薪资和工作经历是什么？");
  assert.equal(await privateQuestion.locator(".starter").count(), 6);
  await privateQuestion.locator(".starter").last().click();
  assert.match(await page.locator(".turn").last().innerText(), /LinkedIn/);
  assert.equal(posts.length, used, "exhausted quota must prevent additional chat requests");
  console.log("Mixed history, topic change, Stop, partial streams, dropped requests, quota and privacy passed");
}

async function checkColdStart(browser) {
  const page = await browser.newPage({ reducedMotion: "reduce", serviceWorkers: "block" });
  await page.route("**/*", serve);
  await page.clock.install();
  page.on("pageerror", error => errors.push(error.message));
  const before = posts.length;
  mode = "cold";
  const start = page.waitForRequest(api + "/api/site");
  await page.goto(chat + "?lang=en", { waitUntil: "domcontentloaded" });
  await start;
  await page.locator("#starters .starter").first().click();
  assert.match(await page.locator(".turn .a-body").innerText(), /SQL/);
  await page.locator("#question").fill("What did he publish in that research paper?");
  await page.locator("#ask").click();
  await page.clock.fastForward(32000);
  assert.match(await page.locator(".prepared-preview").innerText(), /SHAP/);
  assert.equal(posts.length, before);
  releaseStartup();
  await page.locator(".turn").last().locator(".a-body:not([aria-busy])").waitFor({ timeout: 5000 });
  assert.equal(await page.locator(".turn").last().locator(".a-body").innerText(), "A live response.");
  assert.equal(await page.locator(".prepared-preview").count(), 0);
  assert.equal(posts.length, before + 1, "exactly one live request after startup");
  await page.close();
  console.log("32-second simulated startup, local answer, related preview and one live response passed");
}

(async () => {
  const browser = await chromium.launch(process.env.ASK_CHROME ? { executablePath: process.env.ASK_CHROME } : { channel: "chromium" });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce", serviceWorkers: "block" });
    page.setDefaultTimeout(5000);
    await page.route("**/*", serve);
    await page.goto(home);
    const targets = await page.locator("a").evaluateAll(links => links.map(link => link.href));
    assert.equal(targets.filter(href => href === chat).length, 2, "both portfolio links must open Ask on Pages");
    assert(!targets.some(href => href.startsWith("https://ask-wj.onrender.com/")));
    page.on("pageerror", error => errors.push(error.message));
    await checkStarters(page, "hanging", "en");
    await page.setViewportSize({ width: 375, height: 812 });
    await checkStarters(page, "offline", "zh");
    await checkStarters(page, "exhausted", "en");
    await checkStarters(page, "exhausted", "zh");
    await checkChat(page);
    await checkColdStart(browser);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
