/* Ask Capy: the chat.

   The six starter answers are public text served with this page. Other answers come from the engine named in <meta name="ask-api"> (the ask_wj service), which
   answers this site's origin only. No cookie crosses sites, so the page keeps its own visitor id: it sends
   X-Visitor: new on its first call, stores the id the engine replies with, and sends that from then on.
   The engine sleeps when nobody has asked for a while; the page says so (and Capy shuts its eyes) rather
   than leaving the visitor to wonder. */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var apiMeta = document.querySelector('meta[name="ask-api"]');
  var API = ((apiMeta && apiMeta.content) || "").replace(/\/+$/, "");
  var prepared = window.AskPrepared;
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
      voiceHello: "I'll read my answers aloud.",
      voiceNone: "This device has no voice to read with, so reading aloud is off.",
      portfolio: "Portfolio", explore: "Explore the portfolio",
      brandLabel: function (name) { return name + ": back to the portfolio"; },
      startersLabel: "Questions to start with",
      waking: function (mascot) { return mascot + " is connecting. The six prepared answers are ready."; },
      wakingTurn: function (mascot) { return mascot + " is waking up…"; },
      thinking: function (mascot) { return mascot + " is thinking…"; },
      unreachable: "Live chat is unavailable. Prepared answers still work.",
      retry: "Reconnect",
      preview: "A related answer from the portfolio while you wait",
      prepared: "Prepared answer from WenJun’s portfolio.",
      related: "Live answer unavailable. This prepared answer covers a related topic.",
      choices: "A live answer isn’t available. Choose a prepared question below.",
      tooLong: function (n) { return "Keep questions under " + n + " characters."; },
      generic: "Something went wrong. Please try again.",
      stopped: "Stopped.", dropped: "The connection dropped. Please try again.",
      droppedEarly: "The connection dropped before an answer arrived. Please try again.",
      ready: "Answer ready.", incomplete: "Answer incomplete.",
      stoppedEarly: "Stopped before the answer finished.", cutOff: "The answer was cut off. Ask again to get the rest.",
      quotaCount: function (left, limit) { return left + " of " + limit + " live questions left today."; },
      quotaWhy: "Prepared answers don’t count towards this limit.",
      quotaOut: function (limit, first) { return "You've used today's " + limit + " live questions. Prepared answers are still available."; },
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
      voiceHello: "我会把回答读给你听。",
      voiceNone: "这台设备没有可用的朗读语音，朗读已关闭。",
      portfolio: "作品集", explore: "浏览作品集",
      brandLabel: function (name) { return name + "：返回作品集"; },
      startersLabel: "可以先问这些问题",
      waking: function (mascot) { return mascot + " 正在连接，可以先查看六个预设回答。"; },
      wakingTurn: function (mascot) { return mascot + " 正在醒来…"; },
      thinking: function (mascot) { return mascot + " 正在思考…"; },
      unreachable: "实时问答暂时不可用，仍可查看预设回答。",
      retry: "重新连接",
      preview: "等待实时回答时，可以先看看作品集中的相关内容",
      prepared: "来自 WenJun 作品集的预设回答。",
      related: "暂时无法实时回答，以下是相关主题的预设回答。",
      choices: "暂时无法实时回答，可以选择以下预设问题。",
      tooLong: function (n) { return "问题请控制在 " + n + " 个字符以内。"; },
      generic: "出了点问题，请再试一次。",
      stopped: "已停止。", dropped: "连接中断，请再试一次。",
      droppedEarly: "回答还没开始连接就中断了，请再试一次。",
      ready: "回答完成。", incomplete: "回答不完整。",
      stoppedEarly: "回答在完成前被停止。", cutOff: "回答被截断了，再问一次可以看到剩余部分。",
      quotaCount: function (left, limit) { return "今天还可以实时提问 " + left + " / " + limit + " 个问题。"; },
      quotaWhy: "预设回答不占用实时提问额度。",
      quotaOut: function (limit, first) { return "今天的 " + limit + " 次实时提问额度已用完，仍可查看预设回答。"; },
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
      signal: options.signal || (AbortSignal.timeout && AbortSignal.timeout(6000)),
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

  function renderStarters(questions, list) {
    list = list || $("starters");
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
    var live = []; // utterances handed over and not yet finished
    var unlocked = false; // some browsers only speak once a tap or a key press has started speech
    var heard = false; // the device has actually begun to speak at least once
    var lastSign = 0; // when the device last showed a sign of life
    var watch = 0;
    var button = $("voice-toggle");
    var note = $("voice-note");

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

    function settle() {
      if (live.length) return;
      if (watch) clearInterval(watch);
      watch = 0;
      showEngine(); // Capy stops nodding
    }
    function finish(utterance) {
      var at = live.indexOf(utterance);
      if (at === -1) return;
      live.splice(at, 1);
      lastSign = Date.now();
      settle();
    }
    // A device can accept speech and then say nothing, with no error. If it shows no sign of life for longer
    // than the longest waiting sentence could take, stop waiting for it.
    function patrol() {
      if (!live.length) return;
      var longest = live.reduce(function (most, utterance) { return Math.max(most, utterance.text.length); }, 0);
      if (Date.now() - lastSign < 8000 + longest * 130) return;
      if (!heard) giveUp();
      else quiet();
    }
    function say(text, silent) {
      text = silent ? text : plain(text);
      if (!text) return;
      var utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = /[\u3400-\u9fff]/.test(text) ? "zh-CN" : "en-US";
      var chosen = pick(utterance.lang);
      if (chosen) utterance.voice = chosen;
      if (silent) utterance.volume = 0;
      utterance.onstart = function () {
        lastSign = Date.now();
        if (!silent) heard = true;
      };
      utterance.onboundary = function () { lastSign = Date.now(); };
      utterance.onend = utterance.onerror = function () { finish(utterance); };
      live.push(utterance);
      lastSign = Date.now();
      if (!watch) watch = setInterval(patrol, 1000);
      synth.speak(utterance);
      if (live.length === 1) showEngine(); // Capy nods while it reads
    }
    function quiet() {
      spoken = 0;
      var had = live.length;
      live = [];
      if (supported && (had || synth.speaking || synth.pending)) synth.cancel();
      if (had) settle();
    }
    function show() {
      button.hidden = !supported;
      button.setAttribute("aria-pressed", String(on));
    }
    function tell(message) {
      note.textContent = message;
      note.hidden = !message;
      statusLine.textContent = message;
    }
    // The device took the words and never spoke: switch off, and say why, instead of staying silently on.
    function giveUp() {
      on = false;
      keep("localStorage", "askwj_voice", "");
      quiet();
      show();
      tell(T.voiceNone);
      setTimeout(function () { if (!on) tell(""); }, 9000);
    }

    if (supported) {
      button.addEventListener("click", function () {
        on = !on;
        keep("localStorage", "askwj_voice", on ? "on" : "");
        quiet();
        show();
        tell("");
        statusLine.textContent = on ? T.voiceOn : T.voiceOff;
        if (on) {
          // Say so out loud: the visitor hears at once whether this device has a voice, and browsers that
          // only speak after a tap have had their tap.
          unlocked = true;
          heard = false;
          say(T.voiceHello);
          setTimeout(function () { if (on && !heard) giveUp(); }, 7000);
        }
      });
      // A page that is left mid-sentence would otherwise keep talking.
      window.addEventListener("pagehide", quiet);
    }
    show();

    return {
      // Called from the tap or key press that asks a question.
      begin: function () {
        quiet();
        if (on && !unlocked) {
          // Reading aloud was left on from an earlier visit: this press is the one that lets speech start.
          unlocked = true;
          say(".", true);
        }
      },
      stop: quiet,
      // Called as the answer grows; `whole` is true once it has all arrived.
      hear: function (answer, whole) {
        if (!on) return;
        var fresh = answer.slice(spoken);
        var found = sentences(fresh);
        found.parts.forEach(function (part) { say(part); });
        spoken += found.rest;
        if (whole && spoken < answer.length) {
          say(answer.slice(spoken));
          spoken = answer.length;
        }
      },
      speaking: function () { return on && live.length > 0; },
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
      notice.replaceChildren(document.createTextNode(T.unreachable));
      var retry = el("button", "", T.retry);
      retry.type = "button";
      retry.addEventListener("click", reconnect);
      notice.appendChild(retry);
      notice.hidden = false;
    } else {
      notice.hidden = true;
    }
    if (pending) showWaiting(pending);
    var mood = phase === "idle" && voice.speaking() ? "speaking" : phase; // Capy nods while it reads aloud
    if (mood !== "speaking" && (engine === "waking" || engine === "down")) mood = "asleep";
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

  // Vercel and the database can take tens of seconds to start after a quiet spell.
  // A preview may appear while the original request is pending. It never creates a second request.
  var startupTimeout = 45000;
  function showWaiting(view) {
    var who = names();
    view.body.classList.add("is-waiting");
    var asleep = engine === "waking" || engine === "down";
    view.body.replaceChildren(el("span", "waiting"), document.createTextNode(asleep ? T.wakingTurn(who.mascot) : T.thinking(who.mascot)));
    if (view.preview) {
      var sample = el("div", "prepared-preview");
      window.renderMarkdown(sample, view.preview.answer, { citations: false });
      view.body.append(el("p", "", T.preview), sample);
    }
  }

  function fetchSite() {
    var timer = new AbortController();
    var timeout = setTimeout(function () { timer.abort(); }, startupTimeout);
    return fetch(API + "/api/site", { mode: "cors", credentials: "omit", cache: "no-store", signal: timer.signal })
      .then(function (response) {
        if (!response.ok) throw new Error("status " + response.status);
        return response.json();
      })
      .finally(function () { clearTimeout(timeout); });
  }

  // One attempt per connection. A failed or sleeping deployment must not block prepared answers.
  function wake() {
    var slow = setTimeout(function () { setEngine("waking"); }, 1800);
    return fetchSite().then(function (data) {
      setEngine("awake");
      return data;
    }, function (error) {
      setEngine("down");
      throw error;
    }).finally(function () { clearTimeout(slow); });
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
    if (engine === "down") setEngine("waking");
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
    // Says so when an answer was stopped or cut off. Visitors are not asked whether an answer was right:
    // they cannot know, and judging the answers is the owner's.
    var note = el("div", "turn-note");
    note.hidden = true;
    turn.appendChild(q);
    turn.appendChild(a);
    turn.appendChild(note);
    transcript.insertBefore(turn, before || null);
    return { turn: turn, body: body, note: note };
  }

  function paintAnswer(view, answer) {
    view.body.classList.remove("is-waiting");
    window.renderMarkdown(view.body, answer, { citations: false });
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
    // Local answers and topic suggestions remain usable after the live quota runs out.
  }

  // Remember public starter choices only, never custom visitor text or live answers.
  // "after" anchors a local turn to the last live turn when the transcript is restored.
  var lastLiveId = "";
  var localTurns = [];
  var lastPrepared = null;

  function paintPrepared(view, item, related) {
    view.turn.dataset.source = related ? "related" : "prepared";
    view.body.classList.remove("is-error");
    paintAnswer(view, item.answer);
    view.body.removeAttribute("aria-busy");
    view.note.textContent = related ? T.related : T.prepared;
    view.note.hidden = false;
    lastPrepared = item;
  }

  function rememberPrepared(item, after) {
    localTurns.push({ question: item.question, after: after });
    localTurns = localTurns.slice(-40);
    keep("sessionStorage", "askwj_prepared", JSON.stringify(localTurns));
  }

  function restorePrepared() {
    var stored;
    try { stored = JSON.parse(kept("sessionStorage", "askwj_prepared")); } catch (e) { return; }
    if (!prepared || !Array.isArray(stored)) return;
    stored.slice(-40).forEach(function (entry) {
      var item = entry && typeof entry.question === "string" && prepared.exact(entry.question);
      if (!item || (entry.after && (!conversationId || !ID.test(entry.after)))) return;
      var view = buildTurn(item.question);
      view.turn.dataset.after = entry.after || "";
      paintPrepared(view, item, false);
      localTurns.push({ question: item.question, after: entry.after || "" });
    });
    if (localTurns.length) setChatting(true);
  }

  // The server has no record of a prepared turn. Give the next live question just
  // enough context to resolve "which one?" without sending a second chat request.
  function withContext(question, limit) {
    if (!lastPrepared) return question;
    var other = prepared.related(question, lang);
    if (other && other !== lastPrepared) return question;
    var subject = lastPrepared.question;
    var summary = lastPrepared.answer.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
    var prefix = lang === "zh" ? "\n\n上一条预设问答：" : "\n\nPrevious portfolio topic: ";
    var short = question + prefix + subject;
    var full = short + " " + summary;
    // For short, referential follow-ups include the list the visitor just read.
    if (full.length <= limit && /\b(it|they|them|one|those|these|that|this|which|first|second|third|more)\b|这个|那个|哪些|其中|更多|第[一二三]|具体/i.test(question)) return full;
    return short.length <= limit ? short : question;
  }

  function offerPrepared(view, question) {
    var related = prepared.related(question, lang);
    if (related) {
      paintPrepared(view, related, true);
      statusLine.textContent = T.related;
      voice.hear(related.answer, true);
    } else {
      var list = el("ul", "starters");
      renderStarters(prepared.questions(lang), list);
      view.body.classList.remove("is-error", "is-waiting");
      view.body.removeAttribute("aria-busy");
      view.body.replaceChildren(el("p", "", T.choices), list);
      statusLine.textContent = T.choices;
    }
  }

  function showError(view, message) {
    if (pending === view) pending = null;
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
    voice.begin();
    var local = prepared && prepared.exact(question);
    if (local) {
      paintPrepared(view, local, false);
      rememberPrepared(local, lastLiveId);
      statusLine.textContent = T.prepared;
      voice.hear(local.answer, true);
      scrollToEnd();
      if (window.matchMedia("(pointer: fine)").matches) input.focus();
      return;
    }
    setBusy(true);
    controller = new AbortController();
    var signal = controller.signal;
    pending = view;
    setPhase("thinking");

    var answer = "";
    var failed = false;
    var finished = false;
    var stopped = false;
    var frame = 0;
    var timedOut = false;
    var timer;
    var previewTimer = setTimeout(function () {
      if (pending !== view || !prepared) return;
      view.preview = prepared.related(question, lang);
      if (!view.preview) return;
      var stick = nearBottom();
      showWaiting(view);
      statusLine.textContent = T.preview;
      if (stick) scrollToEnd();
    }, 2500);
    function watchdog(ms) {
      clearTimeout(timer);
      timer = setTimeout(function () { timedOut = true; controller.abort(); }, ms);
    }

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
        lastLiveId = data.turn_id || "";
        lastPrepared = null;
      } else if (event === "error") {
        failed = true;
        if (frame) cancelAnimationFrame(frame);
        showError(view, (data.code && T.errors[data.code]) || data.message || T.generic);
      }
    }

    try {
      if (quota.left === 0 || navigator.onLine === false) throw new Error("Live chat unavailable");
      watchdog(startupTimeout + 15000); // allow for the visit and history calls after startup
      // A user can retry after an outage. Never replay a POST automatically if its reply was lost.
      await Promise.race([engine === "down" ? reconnect() : session, stoppedBy(signal)]);
      if (quota.left === 0 || site.model_connected === false) throw new Error("Live chat unavailable");
      watchdog(startupTimeout);
      var response = await api("/api/chat", {
        method: "POST",
        body: JSON.stringify({ message: withContext(question, limit), conversation_id: conversationId, src: src, lang: lang }),
        signal: signal,
      });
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
        while (!finished && !failed) {
          var chunk = await reader.read();
          if (chunk.done) break;
          watchdog(25000);
          buffer = (buffer + decoder.decode(chunk.value, { stream: true })).replace(/\r\n/g, "\n");
          var boundary;
          while (!finished && !failed && (boundary = buffer.indexOf("\n\n")) !== -1) {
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
      if (signal.aborted && !timedOut) {
        stopped = true;
        if (!answer) showError(view, T.stopped);
      } else if (!failed) {
        failed = true;
        showError(view, engine === "down" ? T.unreachable : T.dropped);
      }
    }

    clearTimeout(timer);
    clearTimeout(previewTimer);
    pending = null; // the wait is over, however it ended
    if (frame) cancelAnimationFrame(frame);
    if (!failed && !stopped && !answer.trim()) {
      failed = true;
      showError(view, T.droppedEarly);
    }
    // A manual Stop should stay stopped. An incomplete stream is never a complete answer.
    if (prepared && !stopped && (failed || !finished)) {
      voice.stop();
      offerPrepared(view, question);
      scrollToEnd();
    } else if (!failed && answer) {
      paintAnswer(view, answer);
      view.body.removeAttribute("aria-busy");
      if (finished) {
        voice.hear(answer, true);
        statusLine.textContent = T.ready;
      } else {
        // Stopped by the visitor or cut off mid-stream: say so instead of presenting it as complete.
        voice.stop();
        view.note.replaceChildren(el("span", "", stopped ? T.stoppedEarly : T.cutOff));
        view.note.hidden = false;
        statusLine.textContent = T.incomplete;
      }
    } else {
      voice.stop();
    }
    controller = null;
    setBusy(false);
    showQuota();
    setPhase("idle"); // if the answer is still being read aloud, Capy nods until that ends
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
    localTurns = [];
    lastPrepared = null;
    lastLiveId = "";
    keep("sessionStorage", "askwj_prepared", "");
    transcript.replaceChildren();
    setChatting(false);
    showQuota();
    window.scrollTo({ top: 0 });
    if (window.matchMedia("(pointer: fine)").matches) input.focus();
  });

  // A reload or a return visit shows the conversation so far (the engine only returns this visitor's own).
  function restoreHistory() {
    var requested = conversationId;
    return api("/api/history?conversation_id=" + encodeURIComponent(requested))
      .then(function (response) {
        if (!response.ok) throw new Error("status " + response.status);
        return response.json();
      })
      .then(function (data) {
        historyLoaded = true;
        quota.left = data.questions_left;
        quota.limit = data.questions_limit;
        showQuota();
        if (requested !== conversationId) return;
        if (!data.turns || !data.turns.length) {
          if (!data.conversation_id && !busy) {
            conversationId = "";
            keep("sessionStorage", "askwj_conversation", "");
          }
          return;
        }
        var atEnd = nearBottom();
        setChatting(true);
        // Merge history without erasing a question asked while the service was waking.
        var cursor = transcript.firstElementChild;
        function skipLocal(after) {
          while (cursor && cursor.dataset.after === after) cursor = cursor.nextElementSibling;
        }
        skipLocal("");
        data.turns.forEach(function (turn) {
          var question = turn.question.split(/\n\n(?:Previous portfolio topic: |上一条预设问答：)/)[0];
          var view = buildTurn(question, cursor);
          paintAnswer(view, turn.answer);
          view.body.removeAttribute("aria-busy");
          if (turn.complete === false) {
            view.note.textContent = T.incomplete;
            view.note.hidden = false;
          }
          lastLiveId = turn.turn_id;
          skipLocal(lastLiveId);
        });
        if (!cursor && transcript.lastElementChild.dataset.source !== "prepared") lastPrepared = null;
        if (atEnd) scrollToEnd();
      })
      .catch(function () {});
  }

  applySite();
  restorePrepared();
  resizeInput();
  reconnect();
})();
