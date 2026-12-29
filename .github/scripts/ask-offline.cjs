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

// Capture the question before clicking. A new conversation deals a different set of cards.
async function checkPreparedAnswer(body, question) {
  const expected = await body.evaluate((_, text) => {
    const output = document.createElement("div");
    window.renderMarkdown(output, window.AskPrepared.exact(text).answer, { citations: false });
    return output.textContent;
  }, question);
  assert(expected && (await body.textContent()).endsWith(expected), "Wrong prepared answer for " + question);
}

async function checkCards(page, language, chatting, previous = []) {
  const buttons = page.locator(chatting ? "#followups .starter" : "#starters .starter");
  await buttons.first().waitFor();
  const cards = await buttons.allTextContents();
  const asked = await page.locator(".q-text").allTextContents();
  assert.equal(cards.length, 3);
  assert.equal(new Set(cards).size, cards.length, "duplicate cards");
  for (const text of cards) {
    assert.equal(/[\u4e00-\u9fff]/.test(text), language === "zh", text);
    assert(!asked.includes(text), "already answered: " + text);
    assert(!previous.includes(text), "shuffle repeated: " + text);
  }
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "horizontal overflow");
  return cards;
}

async function checkStarters(page, state, language) {
  const before = posts.length;
  mode = state;
  await page.goto(chat + "?lang=" + language, { waitUntil: "domcontentloaded" });
  const portrait = page.locator("#scene #portrait");
  await portrait.evaluate(image => image.decode());
  assert.match(await portrait.getAttribute("src"), /^night-shift\.webp\?v=[a-f0-9]{10}$/);
  assert.equal(await portrait.isVisible(), true);
  assert.equal(await page.evaluate(() => window.AskScene.state().reduced), true);
  assert.doesNotMatch(await page.locator("#disclosure").innerText(), /private preview|私人预览/i);
  if (state === "exhausted") {
    await page.locator("#notice").waitFor();
    assert.match(await page.locator("#notice").innerText(), language === "en" ? /used today’s live questions.*covers the API costs.*prepared answers/ : /次数已用完.*API.*预设回答/);
  }
  await hiddenCount(page);
  const buttons = page.locator("#starters .starter");
  const original = await checkCards(page, language, false);
  await page.locator("#shuffle").click();
  await checkCards(page, language, false, original);
  assert.equal(posts.length, before, "shuffling must not send a question");
  // Exercise every position twice. Each new conversation deals three fresh choices.
  for (const index of [0, 1, 2, 0, 1, 2]) {
    const shown = await buttons.allTextContents();
    const question = shown[index];
    await buttons.nth(index).click();
    const body = page.locator('.turn .a-body:not([aria-busy])');
    await body.waitFor({ timeout: 1500 });
    const text = await body.innerText();
    if (state === "live") {
      assert.equal(text, "A live response.");
      assert.equal(await page.locator(".turn[data-source]").count(), 0, "the live response must not be a prepared answer");
      assert.equal(posts.at(-1).message, question);
      assert.equal(posts.at(-1).lang, language);
    } else {
      assert.equal(await page.locator(".turn").getAttribute("data-source"), "prepared");
      await checkPreparedAnswer(body, question);
      assert.equal(/[\u4e00-\u9fff]/.test(text), language === "zh");
    }
    await hiddenCount(page);
    await checkCards(page, language, true);
    await page.locator("#restart").click();
    assert.equal(await page.locator(".turn").count(), 0);
    await checkCards(page, language, false, shown);
  }
  assert.equal(posts.length - before, state === "live" ? 6 : 0);
  console.log(language, state, "six starters verified with the expected number of API requests");
}

async function checkFollowUps(page) {
  const before = posts.length;
  mode = "cold";
  const startup = page.waitForRequest(api + "/api/site");
  await page.goto(chat + "?lang=en", { waitUntil: "domcontentloaded" });
  await startup;
  await page.locator("#shuffle").click();
  const chosen = await checkCards(page, "en", false);
  const history = page.waitForResponse(response => response.url().startsWith(api + "/api/history"));
  mode = "live";
  releaseStartup();
  await (await history).finished();
  assert.deepEqual(await checkCards(page, "en", false), chosen, "late site response reset shuffled cards");

  async function askAbout(question, project) {
    await page.locator("#question").fill(question);
    await page.locator("#ask").click();
    await page.locator(".turn").last().locator(".a-body:not([aria-busy])").waitFor();
    const cards = await checkCards(page, "en", true);
    assert(cards.some(text => text.includes(project)), "no follow-up about " + project);
    return cards;
  }

  const drive = await askAbout("Tell me about DriveGuard", "DriveGuard");
  const toggle = page.locator("#toggle-followups");
  await toggle.click();
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  assert.equal(await page.locator("#followups .starter:visible").count(), 0);
  await toggle.click();
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  assert.deepEqual(await checkCards(page, "en", true), drive);
  await page.locator("#shuffle-followups").click();
  await checkCards(page, "en", true, drive);
  assert.equal(posts.length, before + 1, "card controls must not call the model");

  const question = "How does BI Copilot work?";
  await askAbout(question, "BI Copilot");
  assert.equal(posts.at(-1).conversation_id, conversation);
  saved = [{ turn_id: turnID, question, answer: "A live response.", complete: true }];
  await page.reload();
  await page.locator(".q-text").waitFor();
  assert((await checkCards(page, "en", true)).some(text => text.includes("BI Copilot")), "restored context lost");
  await page.locator("#lang-toggle").click();
  const translated = await checkCards(page, "zh", true);
  const index = translated.findIndex(text => text.includes("BI Copilot"));
  assert(index >= 0, "missing translated BI Copilot follow-up");
  assert.equal(posts.length, before + 2, "translating must not call the model");
  await page.locator("#followups .starter").nth(index).click();
  await page.locator(".turn").nth(1).locator(".a-body:not([aria-busy])").waitFor();
  assert.equal(posts.length, before + 3);
  assert.equal(posts.at(-1).message, translated[index]);
  assert.equal(posts.at(-1).lang, "zh");
  assert.equal(posts.at(-1).conversation_id, conversation);
  await checkCards(page, "zh", true);
  await page.locator("#restart").click();
  await checkCards(page, "zh", false);
  assert.equal(await page.locator("#followups .starter:visible").count(), 0);
  saved = [];
  console.log("Shuffle, delayed site copy, in-chat cards, topic changes, restoration and Chinese follow-ups passed");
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
  await send("Capy, how did he build you?");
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
  await send("Which projects can I try?");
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
    "Which projects can I try?", "Which one uses SQL?", "Which certifications does Wen Jun hold?",
  ]);
  await checkCards(page, "en", true);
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
  // A choice from an earlier turn may be under the sticky composer on mobile.
  // Scroll to the readable part of the transcript, then use a real pointer click.
  async function selectEarlierCard(button) {
    await button.evaluate(node => {
      const header = document.querySelector(".bar").getBoundingClientRect().bottom;
      const dock = document.querySelector("#dock").getBoundingClientRect().top;
      const box = node.getBoundingClientRect();
      window.scrollBy(0, box.top + box.height / 2 - (header + dock) / 2);
    });
    await button.click();
  }
  async function extraTopics(markers) {
    const turns = page.locator(".turn");
    const choices = turns.nth((await turns.count()) - 1).locator(".starter");
    assert.equal(await choices.count(), 13);
    for (const [index, marker] of markers.entries()) {
      await selectEarlierCard(choices.nth(index + 7));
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
  assert.match(await page.locator("#notice").innerText(), /Wen Jun covers the API costs/);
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
  await selectEarlierCard(privateChoices.getByRole("button", { name: "如何联系 Wen Jun？" }));
  assert.match(await page.locator(".turn").last().innerText(), /LinkedIn/);
  assert.equal(posts.length, used, "exhausted quota must prevent additional chat requests");
  await hiddenCount(page);
  await page.locator("#restart").click();
  await page.locator("#lang-toggle").click();
  await send("How can I contact WenJun?");
  assert.equal(posts.length, used, "New conversation must keep the daily limit");
  console.log("Mixed history, topic change, Stop, partial streams, dropped requests, rate limits, daily quota and privacy passed");
}

async function checkSwimmer(browser) {
  mode = "live";
  const page = await browser.newPage({ viewport: { width: 1267, height: 621 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(6000);
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", serve);
  await page.goto(chat);
  await page.locator("#portrait").evaluate(img => img.decode());
  // On the shoulder, well clear of the fireflies, eyelid and water.
  const shoulder = () => page.screenshot({ clip: { x: 176, y: 355, width: 110, height: 82 } });
  const still = await shoulder();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForFunction(() => document.querySelectorAll(".river canvas:not([hidden])").length >= 2);
  const start = await shoulder();
  await page.waitForTimeout(450);
  assert(!start.equals(await shoulder()), "Capy should swim, including his shoulders");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() => document.querySelectorAll(".river canvas:not([hidden])").length === 1);
  assert(still.equals(await shoulder()), "Reduced motion should restore the original still portrait");
  await page.close();
  console.log("Swimming and reduced motion passed");
}

async function checkControls(browser) {
  const page = await browser.newPage({ reducedMotion: "reduce", serviceWorkers: "block" });
  page.setDefaultTimeout(5000);
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", serve);
  await page.addInitScript(() => {
    window.readings = [];
    window.chirps = 0;
    HTMLAudioElement.prototype.play = async () => { window.chirps++; };
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    Object.defineProperty(window, "speechSynthesis", { value: {
      getVoices: () => window.voices || [],
      speak(u) { window.readings.push(u); u.onstart(); },
      cancel() {}, // Simulate a delayed onend after the visitor has already switched speech off.
    } });
  });
  async function checkPosition(label) {
    const chats = page.locator("#composer #chats");
    assert(await chats.isVisible());
    assert.equal(await chats.innerText(), label);
    const box = await chats.boundingBox(), ask = await page.locator("#ask").boundingBox();
    const gap = ask.x - box.x - box.width;
    const { width, height } = page.viewportSize();
    assert(box.x >= 0 && box.y >= 0 && box.y + box.height <= height && ask.x + ask.width <= width);
    assert(Math.abs(box.y - ask.y) < 2 && gap >= 0 && gap <= 16, "Chats must sit beside Ask");
  }
  mode = "503"; // Prepared replies exercise speech in the selected language.
  for (const [width, en, zh] of [
    [375, ["Alex", "Samantha"], ["Li-mu", "Tingting"]],
    [1440, ["Microsoft David", "Microsoft Zira"], ["Microsoft Kangkang", "Microsoft Huihui"]],
  ]) {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
    for (const [language, label, lang, names] of [["en", "Chats", "en-US", en], ["zh", "对话", "zh-CN", zh]]) {
      await page.goto(chat + "?lang=" + language);
      await page.evaluate(({ lang, names }) => {
        window.voices = names.map((name, i) => ({ name, lang, default: i === 0, localService: true }));
      }, { lang, names });
      await checkPosition(label);
      const voice = page.locator("#voice-toggle");
      await voice.click();
      await voice.click();
      assert.equal(await page.evaluate(() => { readings.shift().onend(); return chirps; }), 0);
      await voice.click();
      assert.equal(await page.evaluate(() => { readings.shift().onend(); return chirps; }), 1);
      await page.locator("#starters .starter").first().click();
      await page.locator(".a-body:not([aria-busy])").waitFor();
      await checkPosition(label);
      const first = await page.evaluate(() => ({ name: readings[0].voice.name, pitch: readings[0].pitch }));
      assert.equal(first.name, names[1]);
      assert(first.pitch > 1 && first.pitch <= 2, "Capy should sound lighter than the default");
      assert.equal(await page.evaluate(() => { readings.forEach(u => u.onend()); return chirps; }), 1);
      await voice.click();
      await page.locator("#restart").click();
    }
  }
  await page.close();
  console.log("Chats beside Ask, bilingual voice selection, pitch and opt-in chirp passed");
}

// Keep more than one server conversation, unlike the single-response fixtures above.
async function checkMultipleChats(browser) {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 }, reducedMotion: "reduce", serviceWorkers: "block",
  });
  page.setDefaultTimeout(5000);
  page.on("pageerror", error => errors.push(error.message));
  const histories = new Map();
  const submitted = [];
  await page.route("**/*", route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== api) return serve(route);
    const reply = json => route.fulfill({ headers, json });
    if (url.pathname === "/api/site") return reply({ model_connected: true });
    if (url.pathname === "/api/visit") return reply({ visitor: "b".repeat(32) });
    if (url.pathname === "/api/history") {
      const id = url.searchParams.get("conversation_id");
      return reply({ conversation_id: id, turns: histories.get(id) || [] });
    }
    if (url.pathname !== "/api/chat") return serve(route);
    const { message, conversation_id } = req.postDataJSON();
    submitted.push(conversation_id);
    const id = conversation_id || String(histories.size + 1).padStart(32, "0");
    if (!histories.has(id)) histories.set(id, []);
    const turn = { turn_id: String(submitted.length).padStart(32, "0"), question: message,
      answer: "Mock reply " + submitted.length, complete: true };
    histories.get(id).push(turn);
    const events = [["meta", { conversation_id: id }], ["delta", { text: turn.answer }], ["done", { turn_id: turn.turn_id }]];
    const body = events.map(([event, data]) => "event: " + event + "\ndata: " + JSON.stringify(data) + "\n\n").join("");
    return route.fulfill({ headers, contentType: "text/event-stream", body });
  });

  const input = page.locator("#question");
  const turns = page.locator("#transcript .turn");
  async function send(question) {
    const next = turns.nth(await turns.count());
    await input.fill(question);
    await page.locator("#ask").click();
    await next.locator(".a-body:not([aria-busy])").waitFor();
  }
  async function switchTo(topic, expected) {
    await page.locator("#chats").click();
    await page.locator("#chat-list button").filter({ hasText: topic }).click();
    await page.locator("#chat-dialog").waitFor({ state: "hidden" });
    await turns.getByText(expected[0], { exact: true }).first().waitFor();
    assert.deepEqual(await turns.locator(".q-text").allTextContents(), expected);
  }

  await page.goto(chat + "?lang=en");
  const tagline = page.locator("#owner-tagline");
  assert.match(await tagline.innerText(), /He builds AI\.\s+I take the follow-ups\./);
  const intro = await page.locator("#lede").innerText();
  for (const topic of ["Capy", "river", "AI systems", "machine learning", "research", "data"]) {
    assert(intro.includes(topic), "missing introduction topic " + topic);
  }
  assert.doesNotMatch(intro, /data engineer/i);
  const tag = await tagline.boundingBox();
  const title = await page.locator("#headline").boundingBox();
  assert(tag && title && tag.y + tag.height <= 812 && Math.abs(tag.y - title.y) < 180,
    "show the tagline near the headline on a phone");

  const first = "DriveGuard alpha-test?", second = "BI Copilot beta-test?";
  await send(first);
  await input.fill("draft-alpha");
  await page.locator("#chats").click();
  await page.locator("#chat-new").click();
  assert.equal(await input.inputValue(), "");
  await send(second);
  await input.fill("draft-beta");
  await switchTo("DriveGuard", [first]);
  assert.equal(await input.inputValue(), "draft-alpha");
  const follow = "What else did he test?";
  await send(follow);
  await switchTo("BI Copilot", [second]);
  assert.equal(await input.inputValue(), "draft-beta");
  await send(follow);
  assert.deepEqual(submitted, ["", "", ...histories.keys()], "follow-ups must reuse the selected conversation ID");
  assert.equal(histories.size, 2);
  const storage = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  assert.doesNotMatch(storage, /alpha-test|beta-test|draft-alpha|draft-beta|Mock reply/);
  await page.reload();
  await turns.nth(1).locator(".a-body:not([aria-busy])").waitFor();
  assert.deepEqual(await turns.locator(".q-text").allTextContents(), [second, follow]);
  assert.deepEqual(await turns.locator(".a-body").allTextContents(), ["Mock reply 2", "Mock reply 4"]);

  // Only the active conversation is fetched at startup. Open the other one from its tab entry.
  await page.locator("#chats").click();
  await page.locator("#chat-list button[aria-current=false]").click();
  await turns.nth(1).locator(".a-body:not([aria-busy])").waitFor();
  assert.deepEqual(await turns.locator(".q-text").allTextContents(), [first, follow]);
  assert.deepEqual(await turns.locator(".a-body").allTextContents(), ["Mock reply 1", "Mock reply 3"]);
  await page.context().setOffline(true);
  await page.locator("#restart").click();
  const local = "How does MOLOA assess mortgage risk?";
  await send(local);
  await page.locator("#restart").click();
  await send("Capy, how did he build you?");
  await switchTo("MOLOA", [local]);
  await checkPreparedAnswer(turns.locator(".a-body"), local);
  assert.equal(submitted.length, 4, "switching and restoring chats must not submit questions");
  await page.close();
  console.log("Mobile tagline, independent chats, drafts, visitor privacy, reload and offline switching passed");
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
  async function firstStarter(expectSaved = false) {
    const first = page.locator("#starters .starter").first();
    const question = await first.textContent();
    await first.click();
    const body = page.locator(".turn .a-body:not([aria-busy])");
    await body.waitFor();
    if (expectSaved) await checkPreparedAnswer(body, question);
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
  await firstStarter(true);
  assert.equal(posts.length, before + 21, "the first 20 requests are live and the next is prepared");
  await page.clock.fastForward(3601000);
  mode = "live";
  assert.equal(await firstStarter(), "A live response.", "resume API when a question becomes available");
  mode = "site";
  await firstStarter(true);
  assert.match(await page.locator("#notice").innerText(), /budget for live answers/);
  await firstStarter(true);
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
    await checkFollowUps(page);
    await page.setViewportSize({ width: 375, height: 812 });
    await checkFollowUps(page);
    await checkStarters(page, "live", "zh");
    await checkStarters(page, "offline", "zh");
    await checkStarters(page, "exhausted", "en");
    await checkStarters(page, "exhausted", "zh");
    await checkChat(page);
    await checkSwimmer(browser);
    await checkControls(browser);
    await checkMultipleChats(browser);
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
    const chineseLink = await page.evaluate(() => {
      const output = document.createElement("div");
      window.renderMarkdown(output, "作品集：https://wenjun78.github.io/portfolio/。欢迎提问！");
      return output.querySelector("a").href;
    });
    assert.equal(chineseLink, home, "Chinese punctuation must stay outside bare links");
    assert.equal(await page.evaluate(() => window.publicChatText("mAP@50")), "mAP@50");
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
