/* Ask Capy: the chat.

   The page is static. Answers come from the engine named in <meta name="ask-api"> (the ask_wj service), which
   answers this site's origin only. No cookie crosses sites, so the page keeps its own visitor id: it sends
   X-Visitor: new on its first call, stores the id the engine replies with, and sends that from then on.
   The engine sleeps when nobody has asked for a while; the page says so (and Capy shuts its eyes) rather
   than leaving the visitor to wonder. */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var apiMeta = document.querySelector('meta[name="ask-api"]');
  var API = ((apiMeta && apiMeta.content) || "").replace(/\/+$/, "");
  var scene = window.AskScene || { mood: function () {} };

  var transcript = $("transcript");
  var input = $("question");
  var askButton = $("ask");
  var statusLine = $("status");
  var notice = $("notice");

  // First paint comes from the copy shipped with the page (site.js); the engine's copy replaces it.
  var site = window.ASK_SITE || { name: "", suggestions: [], links: [] };

  var STRINGS = {
    en: {
      title: function (mascot, first) { return "Ask " + mascot + " about " + first; },
      headline: function (mascot, first) { return "Ask " + mascot + " about " + first + "."; },
      scene: function (mascot) { return mascot + " the capybara soaking in a river at night while fireflies gather in the tree above"; },
      placeholder: function (first) { return "Ask a question about " + first; },
      placeholderShort: function (first) { return "Ask about " + first; },
      questionLabel: "Your question",
      ask: "Ask", stop: "Stop", askLabel: "Ask the question", stopLabel: "Stop the answer",
      restart: "New conversation", restartShort: "New chat", restartLabel: "Start a new conversation",
      switchTo: "中文", switchLabel: "切换到中文",
      voice: "Read aloud", voiceOn: "Answers will be read aloud.", voiceOff: "Reading aloud is off.",
      portfolio: "Portfolio", explore: "Explore the portfolio",
      brandLabel: function (name) { return name + ": back to the portfolio"; },
      startersLabel: "Questions to start with",
      waking: function (mascot) { return mascot + " is waking up. The first answer can take up to a minute."; },
      wakingTurn: function (mascot) { return mascot + " is waking up…"; },
      thinking: function (mascot) { return mascot + " is thinking…"; },
      unreachable: function (mascot, first) { return mascot + " can't be reached right now. Try again in a minute, or reach " + first + " through the links below."; },
      retry: "Try again",
      rateQuestion: "Was this answer right?", yes: "Yes", no: "No", noted: "Thanks, noted.",
      tooLong: function (n) { return "Keep questions under " + n + " characters."; },
      generic: "Something went wrong. Please try again.",
      stopped: "Stopped.", dropped: "The connection dropped. Please try again.",
      droppedEarly: "The connection dropped before an answer arrived. Please try again.",
      ready: "Answer ready.", incomplete: "Answer incomplete.",
      stoppedEarly: "Stopped before the answer finished.", cutOff: "The answer was cut off. Ask again to get the rest.",
      quotaCount: function (left, limit) { return left + " of " + limit + " questions left today."; },
      quotaWhy: "Each answer uses paid model tokens, so every visitor gets a daily allowance.",
      quotaOut: function (limit, first) { return "You've used today's " + limit + " questions. Each answer uses paid model tokens, so the allowance resets tomorrow. The links below reach " + first + " directly."; },
      errors: {
        rate: "That's a lot of questions in a short time. Please wait a minute and try again.",
        site_limit: "The assistant has reached its daily limit. Please come back tomorrow.",
        visitor_limit: "You've used today's questions. Come back tomorrow, or use the links below.",
        model: "The assistant is having trouble right now. Please try again in a moment.",
      },
    },
    zh: {
      title: function (mascot, first) { return "向 " + mascot + " 了解 " + first; },
      headline: function (mascot, first) { return "向 " + mascot + " 了解 " + first + "。"; },
      scene: function (mascot) { return "水豚 " + mascot + " 夜里泡在河中，萤火虫聚在上方的树上"; },
      placeholder: function (first) { return "向 " + first + " 的助手提问"; },
      placeholderShort: function (first) { return "问问 " + first + " 的事"; },
      questionLabel: "你的问题",
      ask: "提问", stop: "停止", askLabel: "提交问题", stopLabel: "停止回答",
      restart: "新对话", restartShort: "新对话", restartLabel: "开始新对话",
      switchTo: "English", switchLabel: "Switch to English",
      voice: "朗读", voiceOn: "回答将会朗读。", voiceOff: "已关闭朗读。",
      portfolio: "作品集", explore: "浏览作品集",
      brandLabel: function (name) { return name + "：返回作品集"; },
      startersLabel: "可以先问这些问题",
      waking: function (mascot) { return mascot + " 正在醒来，第一个回答可能需要等上一分钟。"; },
      wakingTurn: function (mascot) { return mascot + " 正在醒来…"; },
      thinking: function (mascot) { return mascot + " 正在思考…"; },
      unreachable: function (mascot, first) { return "暂时联系不上 " + mascot + "。请一分钟后再试，或通过下方链接联系 " + first + "。"; },
      retry: "重试",
      rateQuestion: "这个回答正确吗？", yes: "正确", no: "不正确", noted: "谢谢，已记录。",
      tooLong: function (n) { return "问题请控制在 " + n + " 个字符以内。"; },
      generic: "出了点问题，请再试一次。",
      stopped: "已停止。", dropped: "连接中断，请再试一次。",
      droppedEarly: "回答还没开始连接就中断了，请再试一次。",
      ready: "回答完成。", incomplete: "回答不完整。",
      stoppedEarly: "回答在完成前被停止。", cutOff: "回答被截断了，再问一次可以看到剩余部分。",
      quotaCount: function (left, limit) { return "今天还可以提问 " + left + " / " + limit + " 个问题。"; },
      quotaWhy: "每个回答都会消耗付费模型的 token，因此每位访客每天有提问上限。",
      quotaOut: function (limit, first) { return "今天的 " + limit + " 个问题已用完。每个回答都会消耗付费模型的 token，明天会重新计算。想直接联系 " + first + "，请使用下方的链接。"; },
      errors: {
        rate: "短时间内提问太多了，请稍等一分钟再试。",
        site_limit: "助手今天的总提问额度已用完，请明天再来。",
        visitor_limit: "今天的提问额度已用完。请明天再来，或使用下方链接联系。",
        model: "助手暂时出了点问题，请稍后再试。",
      },
    },
  };

  /* Small things the rest leans on ---------------------------------------------------------------------- */

  function kept(store, key) {
    try { return window[store].getItem(key) || ""; } catch (e) { return ""; }
  }
  function keep(store, key, value) {
    try {
      if (value) window[store].setItem(key, value);
      else window[store].removeItem(key);
    } catch (e) { /* private mode: carry on without it */ }
  }
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function sleep(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

  var params = new URLSearchParams(location.search);
  var lang = params.get("lang") || kept("localStorage", "askwj_lang");
  if (!STRINGS[lang]) lang = /^zh/i.test(navigator.language || "") ? "zh" : "en";
  var T = STRINGS[lang];

  // ?src=acme-application tags a link so the owner can see which one was opened.
  var src = (params.get("src") || kept("sessionStorage", "askwj_src")).slice(0, 64);
  keep("sessionStorage", "askwj_src", src);
  var conversationId = kept("sessionStorage", "askwj_conversation");

  var ID = /^[0-9a-f]{32}$/;
  var visitor = kept("localStorage", "askwj_visitor");
  if (!ID.test(visitor)) visitor = "";
  function remember(id) {
    if (typeof id !== "string" || !ID.test(id) || id === visitor) return;
    visitor = id;
    keep("localStorage", "askwj_visitor", id);
  }

  // Every call to the engine: no cookies, and the visitor id the page keeps for itself.
  function api(path, options) {
    options = options || {};
    var headers = { "X-Visitor": visitor || "new" };
    if (options.body) headers["Content-Type"] = "application/json";
    return fetch(API + path, {
      method: options.method || "GET",
      headers: headers,
      body: options.body,
      signal: options.signal,
      mode: "cors",
      credentials: "omit",
      cache: "no-store",
    });
  }

  function names() {
    return { mascot: site.mascot || "Capy", first: site.short_name || String(site.name || "").split(" ")[0] || "the owner" };
  }

  /* The page's words ------------------------------------------------------------------------------------ */

  // The first two sentences of a text, and the rest. Works for English and Chinese punctuation.
  function introParts(text) {
    text = String(text || "").trim();
    var sentence = /[^.!?。！？]+[.!?。！？]+["”’)）]*\s*/g;
    var ends = [];
    var match;
    while ((match = sentence.exec(text)) !== null) ends.push(match.index + match[0].length);
    if (ends.length < 3) return [text, ""];
    return [text.slice(0, ends[1]).trim(), text.slice(ends[1]).trim()];
  }

  function applySite(data) {
    if (data && typeof data === "object") {
      var merged = {};
      Object.keys(site).forEach(function (key) { merged[key] = site[key]; });
      Object.keys(data).forEach(function (key) { merged[key] = data[key]; });
      site = merged;
    }
    var tr = (site.translations && site.translations[lang]) || {};
    var who = names();
    document.documentElement.lang = lang === "zh" ? "zh-Hans" : "en";
    document.title = T.title(who.mascot, who.first);
    $("headline").textContent = T.headline(who.mascot, who.first);
    // The owner's introduction, in two parts: what Capy is (above the question box) and its limits (below).
    var intro = introParts(tr.intro || site.intro);
    $("lede").textContent = intro[0];
    $("rules").textContent = intro[1];
    $("rules").hidden = !intro[1];
    $("scene").setAttribute("aria-label", T.scene(who.mascot));
    $("owner-name").textContent = site.name || "";
    $("owner-full").textContent = site.name || "";
    $("owner-tagline").textContent = tr.tagline || site.tagline || "";
    $("brand").setAttribute("aria-label", T.brandLabel(site.name || who.first));
    $("disclosure").textContent = tr.disclosure || site.disclosure || "";
    $("question-label").textContent = T.questionLabel;
    $("starters-label").textContent = T.startersLabel;
    $("portfolio-link").textContent = T.portfolio;
    $("explore").textContent = T.explore;
    $("restart-long").textContent = T.restart;
    $("restart-short").textContent = T.restartShort;
    $("restart").setAttribute("aria-label", T.restartLabel);
    $("voice-label").textContent = T.voice;
    $("voice-toggle").setAttribute("aria-label", T.voice);
    showPlaceholder();
    input.maxLength = site.max_message_chars || 1000;
    setBusy(busy);

    var toggle = $("lang-toggle");
    toggle.textContent = T.switchTo;
    toggle.setAttribute("aria-label", T.switchLabel);
    toggle.lang = lang === "zh" ? "en" : "zh-Hans";
    toggle.hidden = !(site.translations && site.translations.zh);

    var links = $("owner-links");
    links.replaceChildren();
    (site.links || []).forEach(function (item) {
      if (!item || typeof item.url !== "string" || !/^(https:\/\/|mailto:)/.test(item.url)) return;
      var a = el("a", "", (tr.links && tr.links[item.label]) || item.label);
      a.href = item.url;
      if (item.url.indexOf("mailto:") !== 0) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      links.appendChild(a);
    });

    renderStarters(tr.suggestions && tr.suggestions.length ? tr.suggestions : site.suggestions || []);
    showQuota();
    showEngine();
  }

  // On a phone the question box shares its row with two buttons once a conversation has started.
  var narrow = window.matchMedia("(max-width: 560px)");
  function showPlaceholder() {
    var first = names().first;
    var tight = narrow.matches && document.body.classList.contains("is-chatting");
    input.placeholder = tight ? T.placeholderShort(first) : T.placeholder(first);
  }
  if (narrow.addEventListener) narrow.addEventListener("change", showPlaceholder);

  function renderStarters(questions) {
    var list = $("starters");
    list.replaceChildren();
    questions.forEach(function (text) {
      var item = el("li");
      var button = el("button", "starter");
      button.type = "button";
      button.appendChild(el("span", "", text));
      button.addEventListener("click", function () { ask(text); });
      item.appendChild(button);
      list.appendChild(item);
    });
  }

  $("lang-toggle").addEventListener("click", function () {
    lang = lang === "zh" ? "en" : "zh";
    T = STRINGS[lang];
    keep("localStorage", "askwj_lang", lang);
    // A ?lang= in the address would bring the old language back on the next reload.
    if (params.has("lang")) {
      params.delete("lang");
      var rest = params.toString();
      try { history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + location.hash); } catch (e) { /* keep the address */ }
    }
    applySite();
  });

  /* Reading answers aloud, with the voices the visitor's own device has -------------------------------- */

  var voice = (function () {
    var synth = window.speechSynthesis;
    var supported = !!(synth && window.SpeechSynthesisUtterance);
    var on = supported && kept("localStorage", "askwj_voice") === "on";
    var spoken = 0; // how much of the current answer has been handed to the device
    var queued = 0;
    var whenQuiet = null;
    var button = $("voice-toggle");

    function plain(text) {
      return text
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/\[\d{1,2}\](?!\()/g, "")
        .replace(/\[([^\]\n]+)\]\((?:https?:\/\/|mailto:)[^\s)]+\)/g, "$1")
        .replace(/https?:\/\/\S+/g, " ")
        .replace(/^\s*(?:[-*•]|\d{1,3}[.)])\s+/gm, "")
        .replace(/[*_`#>]+/g, "")
        .replace(/\s+/g, " ")
        .trim();
    }
    // One sentence at a time: some browsers cut a long utterance short.
    function sentences(text) {
      var parts = [];
      var start = 0;
      var boundary = /[.!?]+["')\]]*\s+|[。！？]+\s*|\n+/g;
      var match;
      while ((match = boundary.exec(text)) !== null) {
        parts.push(text.slice(start, match.index + match[0].length));
        start = match.index + match[0].length;
      }
      return { parts: parts, rest: start };
    }
    function pick(tag) {
      var voices = synth.getVoices() || [];
      var base = tag.slice(0, 2);
      var exact = null;
      var close = null;
      voices.forEach(function (candidate) {
        var code = String(candidate.lang || "").replace("_", "-").toLowerCase();
        if (code === tag.toLowerCase() && (!exact || candidate.default)) exact = candidate;
        else if (code.slice(0, 2) === base && (!close || candidate.default)) close = candidate;
      });
      return exact || close;
    }
    function say(text) {
      text = plain(text);
      if (!text) return;
      var utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = /[\u3400-\u9fff]/.test(text) ? "zh-CN" : "en-US";
      var chosen = pick(utterance.lang);
      if (chosen) utterance.voice = chosen;
      queued += 1;
      utterance.onend = utterance.onerror = function () {
        queued = Math.max(0, queued - 1);
        if (!queued && whenQuiet) {
          var done = whenQuiet;
          whenQuiet = null;
          done();
        }
      };
      synth.speak(utterance);
    }
    function quiet() {
      spoken = 0;
      queued = 0;
      whenQuiet = null;
      if (supported) synth.cancel();
    }
    function show() {
      button.hidden = !supported;
      button.setAttribute("aria-pressed", String(on));
    }

    if (supported) {
      button.addEventListener("click", function () {
        on = !on;
        keep("localStorage", "askwj_voice", on ? "on" : "");
        if (!on) quiet();
        show();
        statusLine.textContent = on ? T.voiceOn : T.voiceOff;
      });
      // A page that is left mid-sentence would otherwise keep talking.
      window.addEventListener("pagehide", quiet);
    }
    show();

    return {
      begin: quiet,
      stop: quiet,
      // Called as the answer grows; `whole` is true once it has all arrived.
      hear: function (answer, whole) {
        if (!on) return;
        var fresh = answer.slice(spoken);
        var found = sentences(fresh);
        found.parts.forEach(say);
        spoken += found.rest;
        if (whole && spoken < answer.length) {
          say(answer.slice(spoken));
          spoken = answer.length;
        }
      },
      speaking: function () { return on && queued > 0; },
      afterwards: function (callback) {
        if (on && queued > 0) whenQuiet = callback;
        else callback();
      },
    };
  })();

  /* The engine: awake, waking or out of reach ---------------------------------------------------------- */

  var engine = "unknown"; // unknown | waking | awake | down
  var phase = "idle"; // idle | thinking | speaking: what Capy is doing for the visitor
  var pending = null; // the answer that is being waited for, if any

  function showEngine() {
    var who = names();
    if (engine === "waking") {
      notice.textContent = T.waking(who.mascot);
      notice.hidden = false;
    } else if (engine === "down") {
      notice.replaceChildren(document.createTextNode(T.unreachable(who.mascot, who.first)));
      var retry = el("button", "", T.retry);
      retry.type = "button";
      retry.addEventListener("click", reconnect);
      notice.appendChild(retry);
      notice.hidden = false;
    } else {
      notice.hidden = true;
    }
    if (pending) showWaiting(pending);
    var mood = phase;
    if (phase !== "speaking" && (engine === "waking" || engine === "down")) mood = "asleep";
    scene.mood(mood);
  }
  function setEngine(state) {
    engine = state;
    showEngine();
  }
  function setPhase(value) {
    phase = value;
    showEngine();
  }

  function showWaiting(view) {
    var who = names();
    view.body.classList.add("is-waiting");
    var asleep = engine === "waking" || engine === "down";
    view.body.replaceChildren(el("span", "waiting"), document.createTextNode(asleep ? T.wakingTurn(who.mascot) : T.thinking(who.mascot)));
  }

  function fetchSite() {
    var timer = new AbortController();
    var timeout = setTimeout(function () { timer.abort(); }, 75000);
    return fetch(API + "/api/site", { mode: "cors", credentials: "omit", cache: "no-store", signal: timer.signal })
      .then(function (response) {
        if (!response.ok) throw new Error("status " + response.status);
        return response.json();
      })
      .finally(function () { clearTimeout(timeout); });
  }

  // Asks the engine for its site file until it answers. A sleeping engine either holds the request until it
  // is up or refuses for a while; both end here, within two and a half minutes or not at all.
  function wake() {
    var began = Date.now();
    var slow = setTimeout(function () { if (engine !== "awake") setEngine("waking"); }, 1800);
    if (engine === "down") setEngine("waking");
    function attempt() {
      return fetchSite().catch(function () {
        if (Date.now() - began > 150000) throw new Error("unreachable");
        setEngine("waking");
        return sleep(3000).then(attempt);
      });
    }
    return attempt().then(
      function (data) {
        clearTimeout(slow);
        setEngine("awake");
        return data;
      },
      function (error) {
        clearTimeout(slow);
        setEngine("down");
        throw error;
      }
    );
  }

  function visit() {
    return api("/api/visit", { method: "POST", body: JSON.stringify({ path: location.pathname, referrer: document.referrer, src: src }) })
      .then(function (response) { return response.ok ? response.json() : {}; })
      .then(function (data) { remember(data.visitor); })
      .catch(function () {});
  }

  var historyLoaded = false;
  var session = null; // settles once the engine is awake and knows this visitor
  function connect() {
    return wake()
      .then(function (data) {
        applySite(data);
        return visit();
      })
      .then(function () { return historyLoaded ? null : restoreHistory(); });
  }
  function reconnect() {
    session = connect();
    session.catch(function () {}); // the notice under the question box already says so
    return session;
  }

  /* Conversation ---------------------------------------------------------------------------------------- */

  var busy = false;
  var controller = null;

  function capyMark() {
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "capy-mini");
    svg.setAttribute("viewBox", "0 0 120 120");
    svg.setAttribute("aria-hidden", "true");
    var use = document.createElementNS(NS, "use");
    use.setAttribute("href", "#capy-face");
    svg.appendChild(use);
    return svg;
  }

  function nearBottom() {
    return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160;
  }
  function scrollToEnd() {
    window.scrollTo({ top: document.documentElement.scrollHeight });
  }

  function setBusy(value) {
    busy = value;
    document.body.classList.toggle("is-busy", value);
    askButton.textContent = value ? T.stop : T.ask;
    askButton.setAttribute("aria-label", value ? T.stopLabel : T.askLabel);
  }

  function resizeInput() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 168) + "px";
  }

  function setChatting(value) {
    document.body.classList.toggle("is-chatting", value);
    document.body.classList.toggle("is-landing", !value);
    $("restart").hidden = !value;
    showPlaceholder();
  }

  // `before` puts a restored turn ahead of one the visitor has already asked in this page.
  function buildTurn(question, before) {
    var turn = el("article", "turn");
    var q = el("h2", "q");
    var toggle = el("button", "q-toggle");
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", "true");
    toggle.appendChild(el("span", "mark", "Q"));
    toggle.appendChild(el("span", "q-text", question));
    toggle.appendChild(el("span", "chevron"));
    toggle.addEventListener("click", function () {
      var collapsed = turn.classList.toggle("is-collapsed");
      toggle.setAttribute("aria-expanded", String(!collapsed));
    });
    q.appendChild(toggle);
    var a = el("div", "a");
    var mark = el("span", "mark");
    mark.appendChild(capyMark());
    a.appendChild(mark);
    var body = el("div", "a-body");
    body.setAttribute("aria-busy", "true");
    a.appendChild(body);
    var rate = el("div", "rate");
    rate.hidden = true;
    turn.appendChild(q);
    turn.appendChild(a);
    turn.appendChild(rate);
    transcript.insertBefore(turn, before || null);
    return { turn: turn, body: body, rate: rate };
  }

  function paintAnswer(view, answer) {
    view.body.classList.remove("is-waiting");
    window.renderMarkdown(view.body, answer, { citations: false });
  }

  function renderRating(view, turnId, current) {
    view.rate.replaceChildren();
    view.rate.appendChild(el("span", "", T.rateQuestion));
    var buttons = [
      { label: T.yes, value: 1 },
      { label: T.no, value: -1 },
    ].map(function (option) {
      var button = el("button", "", option.label);
      button.type = "button";
      button.setAttribute("aria-pressed", String(current === option.value));
      button.addEventListener("click", function () {
        buttons.forEach(function (other) { other.setAttribute("aria-pressed", String(other === button)); });
        api("/api/feedback", { method: "POST", body: JSON.stringify({ turn_id: turnId, value: option.value }) }).catch(function () {});
        statusLine.textContent = T.noted;
      });
      view.rate.appendChild(button);
      return button;
    });
    view.rate.hidden = false;
  }

  // Per-visitor allowance, shown under the question box and refreshed from every answer.
  var quota = { left: null, limit: null };
  function showQuota() {
    var node = $("quota");
    if (quota.limit === null || quota.left === null) {
      node.hidden = true;
      return;
    }
    node.hidden = false;
    var out = quota.left <= 0;
    $("quota-count").textContent = out ? T.quotaOut(quota.limit, names().first) : T.quotaCount(quota.left, quota.limit);
    $("quota-why").textContent = out ? "" : T.quotaWhy;
    input.disabled = out;
    askButton.disabled = out && !busy;
  }

  function showError(view, message) {
    view.body.classList.remove("is-waiting");
    view.body.classList.add("is-error");
    view.body.textContent = message;
    view.body.removeAttribute("aria-busy");
  }

  function stoppedBy(signal) {
    return new Promise(function (resolve, reject) {
      signal.addEventListener("abort", function () { reject(new DOMException("Stopped", "AbortError")); });
    });
  }

  async function ask(question) {
    question = question.trim();
    if (!question || busy) return;
    var limit = site.max_message_chars || 1000;
    if (question.length > limit) {
      statusLine.textContent = T.tooLong(limit);
      input.setCustomValidity(statusLine.textContent);
      input.reportValidity();
      return;
    }
    setChatting(true);
    var view = buildTurn(question);
    input.value = "";
    resizeInput();
    scrollToEnd();
    setBusy(true);
    controller = new AbortController();
    var signal = controller.signal;
    voice.begin();
    pending = view;
    setPhase("thinking");

    var answer = "";
    var turnId = "";
    var failed = false;
    var finished = false;
    var stopped = false;
    var frame = 0;

    function paint() {
      frame = 0;
      var stick = nearBottom();
      // Mid-stream a bold phrase has its opening marks but not yet its closing ones: close it for now, so
      // the marks never show as text.
      paintAnswer(view, (answer.match(/\*\*/g) || []).length % 2 ? answer.replace(/\s*$/, "") + "**" : answer);
      voice.hear(answer, false);
      if (stick) scrollToEnd();
    }

    function handle(event, data) {
      if (event === "meta") {
        turnId = data.turn_id;
        conversationId = data.conversation_id;
        keep("sessionStorage", "askwj_conversation", conversationId);
        remember(data.visitor);
        if (data.questions_left !== undefined && data.questions_left !== null) quota.left = data.questions_left;
      } else if (event === "delta") {
        if (!answer) {
          pending = null;
          setPhase("speaking");
        }
        answer += data.text;
        if (!frame) frame = requestAnimationFrame(paint);
      } else if (event === "done") {
        finished = true;
      } else if (event === "error") {
        failed = true;
        if (frame) cancelAnimationFrame(frame);
        showError(view, (data.code && T.errors[data.code]) || data.message || T.generic);
      }
    }

    function send(again) {
      // An engine that is awake starts its reply at once, before the model has thought. Silence this long
      // means the host is still starting it (it holds the request meanwhile), so say that instead.
      var silent = setTimeout(function () { if (!signal.aborted) setEngine("waking"); }, 8000);
      return api("/api/chat", {
        method: "POST",
        body: JSON.stringify({ message: question, conversation_id: conversationId, src: src, lang: lang }),
        signal: signal,
      }).then(
        function (response) {
          clearTimeout(silent);
          setEngine("awake");
          return response;
        },
        function (error) {
          clearTimeout(silent);
          if (signal.aborted || again) throw error;
          // No reply at all: the engine went back to sleep after the page loaded. Wake it and ask once more.
          return Promise.race([reconnect(), stoppedBy(signal)]).then(function () { return send(true); });
        }
      );
    }

    try {
      // The engine must be awake and know this visitor before the question goes out.
      await Promise.race([session.catch(reconnect), stoppedBy(signal)]);
      var response = await send(false);
      if (!response.ok || !response.body) {
        var detail = T.generic;
        try {
          var payload = await response.json();
          if (typeof payload.detail === "string") detail = payload.detail;
          if (payload.code && T.errors[payload.code]) detail = T.errors[payload.code];
          if (payload.questions_left === 0) quota.left = 0;
        } catch (e) { /* keep the generic message */ }
        showError(view, detail);
        failed = true;
      } else {
        var reader = response.body.getReader();
        var decoder = new TextDecoder();
        var buffer = "";
        for (;;) {
          var chunk = await reader.read();
          if (chunk.done) break;
          buffer += decoder.decode(chunk.value, { stream: true });
          var boundary;
          while ((boundary = buffer.indexOf("\n\n")) !== -1) {
            var block = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);
            var event = "message";
            var data = "";
            block.split("\n").forEach(function (line) {
              if (line.indexOf("event:") === 0) event = line.slice(6).trim();
              else if (line.indexOf("data:") === 0) data += line.slice(5).trim();
            });
            if (data) {
              try { handle(event, JSON.parse(data)); } catch (e) { /* skip a malformed event */ }
            }
          }
        }
      }
    } catch (error) {
      if (signal.aborted) {
        stopped = true;
        if (!answer) showError(view, T.stopped);
      } else if (!failed) {
        failed = true;
        showError(view, engine === "down" ? T.unreachable(names().mascot, names().first) : T.dropped);
      }
    }

    if (frame) cancelAnimationFrame(frame);
    if (!failed && !finished && !stopped && !answer) {
      failed = true;
      showError(view, T.droppedEarly);
    }
    if (!failed && answer) {
      paintAnswer(view, answer);
      view.body.removeAttribute("aria-busy");
      if (finished) {
        voice.hear(answer, true);
        if (turnId) renderRating(view, turnId);
        statusLine.textContent = T.ready;
      } else {
        // Stopped by the visitor or cut off mid-stream: say so instead of presenting it as complete.
        voice.stop();
        view.rate.replaceChildren(el("span", "", stopped ? T.stoppedEarly : T.cutOff));
        view.rate.hidden = false;
        statusLine.textContent = T.incomplete;
      }
    } else {
      voice.stop();
    }
    pending = null;
    controller = null;
    setBusy(false);
    showQuota();
    // Capy goes on nodding until it has finished reading the answer out.
    voice.afterwards(function () { if (!busy) setPhase("idle"); });
    if (voice.speaking()) setPhase("speaking");
    if (window.matchMedia("(pointer: fine)").matches) input.focus();
  }

  $("composer").addEventListener("submit", function (event) {
    event.preventDefault();
    if (busy) {
      if (controller) controller.abort();
      return;
    }
    ask(input.value);
  });

  input.addEventListener("input", function () {
    input.setCustomValidity("");
    resizeInput();
  });
  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (!busy) ask(input.value);
    }
  });

  $("restart").addEventListener("click", function () {
    if (busy) return;
    voice.stop();
    setPhase("idle");
    conversationId = "";
    keep("sessionStorage", "askwj_conversation", "");
    transcript.replaceChildren();
    setChatting(false);
    showQuota();
    window.scrollTo({ top: 0 });
    if (window.matchMedia("(pointer: fine)").matches) input.focus();
  });

  // A reload or a return visit shows the conversation so far (the engine only returns this visitor's own).
  function restoreHistory() {
    return api("/api/history?conversation_id=" + encodeURIComponent(conversationId))
      .then(function (response) {
        if (!response.ok) throw new Error("status " + response.status);
        return response.json();
      })
      .then(function (data) {
        historyLoaded = true;
        quota.left = data.questions_left;
        quota.limit = data.questions_limit;
        showQuota();
        if (!data.turns || !data.turns.length) {
          if (!data.conversation_id && !busy) {
            conversationId = "";
            keep("sessionStorage", "askwj_conversation", "");
          }
          return;
        }
        var first = transcript.firstChild;
        var atEnd = nearBottom();
        setChatting(true);
        data.turns.forEach(function (turn) {
          var view = buildTurn(turn.question, first);
          paintAnswer(view, turn.answer);
          view.body.removeAttribute("aria-busy");
          if (turn.complete && turn.can_rate) renderRating(view, turn.turn_id, turn.feedback);
        });
        if (atEnd || !first) scrollToEnd();
      })
      .catch(function () {});
  }

  applySite();
  resizeInput();
  reconnect();
})();
