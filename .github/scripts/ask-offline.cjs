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
let allowance;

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
      if (mode === "offline") return route.abort();
      return reply({ model_connected: true });
    case "/api/visit":
      return reply({ visitor: "b".repeat(32) });
    case "/api/history":
      return reply({ turns: url.searchParams.get("conversation_id") === conversation ? saved : [], questions_limit: 20, questions_left: mode === "exhausted" ? 0 : 20, retry_after: 3600 });
    case "/api/chat": {
      posts.push(req.postDataJSON());
      if (mode === "waiting") return;
      if (mode === "lost") return route.abort();
      if (mode === "429") return reply({ code: "visitor_limit", questions_left: 0, retry_after: 3600 }, 429);
      if (mode === "site") return reply({ code: "site_limit", retry_after: 3600 }, 429);
      if (mode === "rate") return reply({ code: "rate" }, 429);
      if (mode === "503") return reply({ detail: "Service unavailable" }, 503);
      const events = mode === "model-error" ? [["error", { code: "model" }]] : [
        ["meta", { conversation_id: conversation, questions_left: mode === "daily" ? --allowance : 19, retry_after: 3600 }],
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

async function hiddenCount(page) {
  assert.equal(await page.locator("#quota, #quota-count").count(), 0);
  assert.doesNotMatch(await page.locator("body").innerText(), /(?:[0-9]+ of |[0-9]+ *\/ *)(?:12|20)\b|(?:12|20) live questions|(?:12|20) [次个]实时/);
}

async function checkStarters(page, state, language) {
  const before = posts.length;
  mode = state;
  await page.goto(chat + "?lang=" + language, { waitUntil: "domcontentloaded" });
  if (state === "exhausted") {
    await page.locator("#notice").waitFor();
    assert.match(await page.locator("#notice").innerText(), language === "en" ? /used today’s live questions.*covers the API costs.*prepared answers/ : /次数已用完.*API.*预设回答/);
  }
  await hiddenCount(page);
  const buttons = page.locator("#starters .starter");
  const markers = [/SQL/, /LangGraph/, /18 (?:days|天)/, /43/, /one sprint early|四人/, /DriveGuard/];
  assert.equal(await buttons.count(), markers.length);
  for (const [index, marker] of markers.entries()) {
    await buttons.nth(index).click();
    const body = page.locator('.turn .a-body:not([aria-busy])');
    await body.waitFor({ timeout: 1500 });
    const text = await body.innerText();
    if (state === "live") {
      assert.equal(text, "A live response.");
      assert.equal(posts.at(-1).message, await buttons.nth(index).innerText());
      assert.equal(posts.at(-1).lang, language);
    } else {
      assert.equal(await page.locator(".turn").getAttribute("data-source"), "prepared");
      assert.match(text, marker);
      assert.equal(/[\u4e00-\u9fff]/.test(text), language === "zh");
    }
    await hiddenCount(page);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "horizontal overflow");
    await page.locator("#restart").click();
    assert.equal(await page.locator(".turn").count(), 0);
  }
  assert.equal(posts.length - before, state === "live" ? 6 : 0);
  console.log(language, state, "six starters verified with the expected number of API requests");
}

async function checkChat(page) {
  async function send(text) {
    await page.locator("#question").fill(text);
    await page.locator("#ask").click();
    const turn = page.locator(".turn").last();
    await turn.locator(".a-body:not([aria-busy])").waitFor();
    return turn;
  }
  posts.length = 0;
  mode = "503";
  await page.goto(chat + "?lang=en");
  await hiddenCount(page);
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
  await page.locator(".turn .a-body:not([aria-busy])").waitFor();
  assert.match(posts.at(-1).message, /Capy/);
  const follow = await send("How did he build it?");
  assert.equal(await follow.locator(".a-body").innerText(), "A live response.");
  assert.equal(posts.at(-1).message, "How did he build it?");
  assert.equal(posts.at(-1).conversation_id, conversation);
  await send("What did he learn?");
  assert.equal(posts.at(-1).conversation_id, conversation);
  await page.locator("#restart").click();
  const fresh = "How did he handle the data migration?";
  await send(fresh);
  assert.equal(posts.at(-1).message, fresh);
  assert.equal(posts.at(-1).conversation_id, "");
  assert.equal(posts.length, 7);
  console.log("503, model error, unrelated question, streaming, context and reset passed");

  // Reload a mixed local/live conversation with a second prepared turn after the server's answer.
  await page.locator("#restart").click();
  mode = "503";
  await page.locator("#starters .starter").nth(5).click();
  await page.locator(".turn .a-body:not([aria-busy])").waitFor();
  mode = "live";
  await send("Which one uses SQL?");
  assert.match(posts.at(-1).message, /BI Copilot/);
  saved = [{ turn_id: turnID, question: posts.at(-1).message, answer: "A live response.", complete: true }];
  mode = "503";
  await send("Which certifications does WenJun hold?");
  assert.equal(posts.length, 10);
  mode = "live";
  await page.reload();
  await page.locator(".q-text").nth(2).waitFor();
  assert.deepEqual(await page.locator(".q-text").allTextContents(), [
    "Which projects can I try?", "Which one uses SQL?", "Which certifications does WenJun hold?",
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
  mode = "rate";
  const temporary = await send("How can I contact WenJun?");
  assert.match(await temporary.innerText(), /wait a minute/);
  assert.match(await temporary.innerText(), /LinkedIn/);
  assert.equal(await page.locator("#notice").isVisible(), false);
  mode = "live";
  assert.match(await (await send("How can I contact WenJun?")).innerText(), /A live response/);
  async function extraTopics(markers) {
    const turns = page.locator(".turn");
    const choices = turns.nth((await turns.count()) - 1).locator(".starter");
    assert.equal(await choices.count(), 13);
    for (const [index, marker] of markers.entries()) {
      await choices.nth(index + 7).click();
      const answer = page.locator(".turn").last();
      await answer.locator(".a-body:not([aria-busy])").waitFor();
      assert.equal(await answer.getAttribute("data-source"), "prepared");
      assert.match(await answer.innerText(), marker);
    }
  }
  mode = "429";
  const unsupported = await send("When will his certifications expire?");
  assert.match(await unsupported.innerText(), /don’t have a prepared answer/);
  // The public fallback bundle must not offer or contain personal education details.
  const fallbackCopy = await page.evaluate(() => ["en", "zh"].flatMap(lang =>
    window.AskPrepared.questions(lang).map(q => q + " " + window.AskPrepared.exact(q).answer)
  ).join("\n"));
  assert.doesNotMatch(fallbackCopy, /#education|university book prize|university of malaya|georgia tech|OMSCS|学历|学位|攻读|硕士|85 of 120/i);
  const exhaustedAt = posts.length;
  await extraTopics([/one sprint early/, /Databricks/, /94.5%/, /MOLOA/, /43/, /18 days/]);
  assert.equal(posts.length, exhaustedAt);
  assert.match(await page.locator("#notice").innerText(), /WenJun covers the API costs/);
  assert.match(await (await send("Which certifications does WenJun hold?")).innerText(), /AWS/);
  const hidden = await send("Can I have his email address?");
  assert.match(await hidden.innerText(), /LinkedIn.*private/);
  assert.match(await (await send("Could you spell it out?")).innerText(), /LinkedIn.*private/);
  assert.equal(await hidden.locator('a[href^="mailto:"]').count(), 0);
  assert.equal(posts.length, exhaustedAt);
  const used = posts.length;
  await page.locator("#lang-toggle").click();
  assert.match(await page.locator("#notice").innerText(), /次数已用完/);
  assert.match(await (await send("介绍一下 WenJun 的论文")).innerText(), /SHAP/);
  assert.match(await (await send("能给我他的邮箱吗？")).innerText(), /LinkedIn.*不公开/);
  assert.match(await (await send("他的手机号呢？")).innerText(), /LinkedIn.*不公开/);
  const privateQuestion = await send("他的薪资和工作经历是什么？");
  const privateChoices = page.locator(".turn").nth((await page.locator(".turn").count()) - 1);
  assert.match(await privateQuestion.innerText(), /还没有为这个问题准备答案/);
  await extraTopics([/四人/, /Databricks/, /94.5%/, /MOLOA/, /43/, /18 天/]);
  await privateChoices.getByRole("button", { name: "如何联系 WenJun？" }).click();
  assert.match(await page.locator(".turn").last().innerText(), /LinkedIn/);
  assert.equal(posts.length, used, "exhausted quota must prevent additional chat requests");
  await hiddenCount(page);
  await page.locator("#restart").click();
  await page.locator("#lang-toggle").click();
  await send("How can I contact WenJun?");
  assert.equal(posts.length, used, "New conversation must keep the daily limit");
  console.log("Mixed history, topic change, Stop, partial streams, dropped requests, rate limits, daily quota and privacy passed");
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
  await page.clock.fastForward(32000);
  assert.equal(await page.locator(".prepared-preview, [data-source]").count(), 0);
  assert.doesNotMatch(await page.locator(".a-body").innerText(), /SQL/);
  assert.equal(posts.length, before);
  releaseStartup();
  await page.locator(".turn").last().locator(".a-body:not([aria-busy])").waitFor({ timeout: 5000 });
  assert.equal(await page.locator(".turn").last().locator(".a-body").innerText(), "A live response.");
  assert.equal(await page.locator(".prepared-preview").count(), 0);
  assert.equal(posts.length, before + 1, "exactly one live request after startup");
  console.log("32-second simulated startup followed by exactly one live request and no prepared preview");
  async function firstStarter() {
    await page.locator("#starters .starter").first().click();
    const body = page.locator(".turn .a-body:not([aria-busy])");
    await body.waitFor();
    const text = await body.innerText();
    await page.locator("#restart").click();
    return text;
  }
  await page.locator("#restart").click();
  mode = "daily";
  allowance = 20;
  for (let i = 1; i <= 20; i++) {
    assert.equal(await firstStarter(), "A live response.", "live question " + i);
    assert.equal(await page.locator("#notice").isVisible(), i === 20);
    await hiddenCount(page);
  }
  assert.match(await page.locator("#notice").innerText(), /used today’s/);
  assert.match(await firstStarter(), /SQL/);
  assert.equal(posts.length, before + 21, "the first 20 requests are live and the next is prepared");
  await page.clock.fastForward(3601000);
  mode = "live";
  assert.equal(await firstStarter(), "A live response.", "resume API when a question becomes available");
  mode = "site";
  assert.match(await firstStarter(), /SQL/);
  assert.match(await page.locator("#notice").innerText(), /budget for live answers/);
  assert.match(await firstStarter(), /SQL/);
  assert.equal(posts.length, before + 23);
  await hiddenCount(page);
  await page.close();
  console.log("20 live answers, automatic fallback, allowance reset, site budget and hidden counters passed");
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
    await checkStarters(page, "live", "en");
    await page.setViewportSize({ width: 375, height: 812 });
    await checkStarters(page, "live", "zh");
    await checkStarters(page, "offline", "zh");
    await checkStarters(page, "exhausted", "en");
    await checkStarters(page, "exhausted", "zh");
    await checkChat(page);
    await checkColdStart(browser);
    // Cached settings and conversations can predate the removal of private addresses.
    const sample = "person" + "@" + "example.org";
    await page.evaluate(value => {
      const node = document.createElement("div");
      window.renderMarkdown(node, "Call [Email](mailto:" + value + ") or " + value);
      document.body.appendChild(node);
      node.id = "legacy";
    }, sample);
    assert.doesNotMatch(await page.locator("#legacy").innerHTML(), /mailto:|example.org/);
    assert.equal(await page.evaluate(() => window.publicChatText("mAP@50")), "mAP@50");
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
