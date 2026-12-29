/* Ask Capy: the chat.

   The chat tries the live API for every question, including starters. Public answers shipped with the page
   cover exhausted allowances and outages. The engine named in <meta name="ask-api"> (the ask_wj service)
   answers this site's origin only. No cookie crosses sites, so the page keeps its own visitor id: it sends
   X-Visitor: new on its first call, stores the id the engine replies with, and sends that from then on.
   The engine sleeps when nobody has asked for a while; the page says so rather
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
  var cards = window.questionCards(renderStarters);
  var notice = $("notice");

  // First paint comes from the copy shipped with the page (site.js); the engine's copy replaces it.
  var site = window.ASK_SITE || { name: "", suggestions: [], links: [] };

  var STRINGS = {
    en: {
      title: function (mascot, first) { return "Ask WJ | A portfolio you can interview"; },
      headline: function (mascot, first) {
        var name = el("span", "", first);
        name.appendChild(el("i", "", "."));
        return ["Ask ", el("em", "", mascot), " about ", name];
      },
      scene: function (mascot) { return mascot + " the capybara watching fireflies over the river at night"; },
      placeholder: function (first) { return "Ask a question"; },
      placeholderShort: function (first) { return "Ask Capy"; },
      questionLabel: "Your question",
      ask: "Ask", stop: "Stop", askLabel: "Ask the question", stopLabel: "Stop the answer",
      restart: "New conversation", restartShort: "New chat", restartLabel: "Start a new conversation",
      switchTo: "中文", switchLabel: "切换到中文",
      voice: "Read aloud", voiceOn: "Answers will be read aloud.", voiceOff: "Reading aloud is off.",
      voiceHello: "Hey, it’s Capy! I’ll read my answers aloud.",
      voiceNone: "This device has no voice to read with, so reading aloud is off.",
      portfolio: "Portfolio",
      brandLabel: function (name) { return name + ": back to the portfolio"; },
      waking: function (mascot) { return mascot + " is connecting…"; },
      wakingTurn: function (mascot) { return mascot + " is waking up…"; },
      thinking: function (mascot) { return mascot + " is thinking…"; },
      unreachable: "Live chat is unavailable. Prepared answers still work.",
      retry: "Reconnect",
      prepared: "Prepared answer from Wen Jun’s portfolio.",
      related: "Live answer unavailable. This prepared answer covers a related topic.",
      choices: "I don’t have a prepared answer for that question. Try one of these instead, or come back later for a live answer.",
      tooLong: function (n) { return "Keep questions under " + n + " characters."; },
      generic: "Something went wrong. Please try again.",
      stopped: "Stopped.", dropped: "The connection dropped. Please try again.",
      droppedEarly: "The connection dropped before an answer arrived. Please try again.",
      ready: "Answer ready.", incomplete: "Answer incomplete.",
      stoppedEarly: "Stopped before the answer finished.", cutOff: "The answer was cut off. Ask again to get the rest.",
      errors: {
        rate: "Please wait a minute before asking another live question.",
        site_limit: "We’ve reached today’s budget for live answers. I’ll use prepared answers where I can.",
        visitor_limit: "You’ve used today’s live questions. Wen Jun covers the API costs to keep this demo free. I’ll use prepared answers where I can.",
        model: "The assistant is having trouble right now. Please try again in a moment.",
      },
    },
    zh: {
      title: function (mascot, first) { return "向 " + mascot + " 了解 " + first; },
      headline: function (mascot, first) { return ["想了解 ", el("span", "", first), "？问问 ", el("em", "", mascot), "。"]; },
      scene: function (mascot) { return "水豚 " + mascot + " 在夜色中的河里看着萤火虫"; },
      placeholder: function (first) { return "用中文或英文问问 Capy"; },
      placeholderShort: function (first) { return "问问 Capy"; },
      questionLabel: "你的问题",
      ask: "提问", stop: "停止", askLabel: "提交问题", stopLabel: "停止回答",
      restart: "新对话", restartShort: "新对话", restartLabel: "开始新对话",
      switchTo: "English", switchLabel: "Switch to English",
      voice: "朗读", voiceOn: "回答将会朗读。", voiceOff: "已关闭朗读。",
      voiceHello: "嗨，我是水豚！我来读给你听。",
      voiceNone: "这台设备没有可用的朗读语音，朗读已关闭。",
      portfolio: "作品集",
      brandLabel: function (name) { return name + "：返回作品集"; },
      waking: function (mascot) { return mascot + " 正在连接…"; },
      wakingTurn: function (mascot) { return mascot + " 正在醒来…"; },
      thinking: function (mascot) { return mascot + " 正在思考…"; },
      unreachable: "实时问答暂时不可用，仍可查看预设回答。",
      retry: "重新连接",
      prepared: "来自 Wen Jun 作品集的预设回答。",
      related: "暂时无法实时回答，以下是相关主题的预设回答。",
      choices: "我还没有为这个问题准备答案。可以先选择以下问题，或稍后再来实时提问。",
      tooLong: function (n) { return "问题请控制在 " + n + " 个字符以内。"; },
      generic: "出了点问题，请再试一次。",
      stopped: "已停止。", dropped: "连接中断，请再试一次。",
      droppedEarly: "回答还没开始连接就中断了，请再试一次。",
      ready: "回答完成。", incomplete: "回答不完整。",
      stoppedEarly: "回答在完成前被停止。", cutOff: "回答被截断了，再问一次可以看到剩余部分。",
      errors: {
        rate: "短时间内提问太多了，请稍等一分钟再试。",
        site_limit: "今天的实时问答预算已用完。接下来我会尽量用预设回答。",
        visitor_limit: "你今天的实时提问次数已用完。Wen Jun 自费承担 API 费用，让大家免费体验。接下来我会尽量用预设回答。",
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
  var chats = window.chatSwitcher("askwj", switchChat);
  var thread = chats.current;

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
    var sentence = /[^.!?。！？]+[.!?。！？]+["”’)）」』]*\s*/g;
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
    $("headline").replaceChildren(...T.headline(who.mascot, who.first));
    // The owner's introduction, in two parts: what Capy is (above the question box) and its limits (below).
    var intro = introParts(tr.intro || site.intro);
    $("lede").textContent = intro[0];
    $("rules").textContent = intro[1];
    $("rules").hidden = !intro[1];
    $("scene").setAttribute("aria-label", T.scene(who.mascot));
    $("owner-name").textContent = who.first;
    chats.translate(lang);
    var tagline = $("owner-tagline");
    tagline.replaceChildren();
    (tr.tagline || site.tagline || "").split(/(?<=\.)\s+/).forEach(function (phrase, i) {
      if (i) tagline.append(" ");
      tagline.appendChild(el("span", "", phrase));
    });
    $("brand").setAttribute("aria-label", T.brandLabel(who.first));
    $("disclosure").textContent = tr.disclosure || site.disclosure || "";
    $("question-label").textContent = T.questionLabel;
    $("portfolio-link").textContent = T.portfolio;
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
      if (!item || !/^https:\/\//i.test(item.url) || /[@＠]|%40|mailto:/i.test(item.url + item.label)) return;
      var a = el("a", "", window.publicChatText((tr.links && tr.links[item.label]) || item.label));
      a.href = item.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      links.appendChild(a);
    });

    cards.translate(lang, tr.suggestions && tr.suggestions.length ? tr.suggestions : site.suggestions);
    showEngine();
  }

  // Leave enough room for Chats and Ask on the same row as the text.
  var narrow = window.matchMedia("(max-width: 600px), (min-width: 901px) and (max-width: 1280px)");
  function showPlaceholder() {
    var first = names().first;
    var tight = narrow.matches && (lang === "zh" || document.body.classList.contains("is-chatting"));
    input.placeholder = tight ? T.placeholderShort(first) : T.placeholder(first);
    resizeInput();
  }
  if (narrow.addEventListener) narrow.addEventListener("change", showPlaceholder);

  function renderStarters(list, questions) {
    list.replaceChildren();
    questions.forEach(function (text) {
      var item = el("li");
      var button = el("button", "starter");
      button.type = "button";
      button.appendChild(el("span", "", text));
      button.disabled = busy;
      button.addEventListener("click", function () { ask(text, true); });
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
    var call = $("capy-call");
    var greetingTimer = 0;

    function plain(text) {
      return window.publicChatText(text)
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/\[\d{1,2}\](?!\()/g, "")
        .replace(/\[([^\]\n]+)\]\(https?:\/\/[^\s)]+\)/g, "$1")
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
    // Web Speech exposes no timbre setting. Prefer lighter voices by name,
    // and use extra pitch when only a generic or lower register is available.
    var light = /\b(samantha|ava|allison|karen|moira|tessa|serena|zira|jenny|aria|michelle|emma|sonia|libby|hazel|female|ting[ -]?ting|mei[ -]?jia|huihui|yaoyao|xiaoxiao|xiaoyi|xiaoshuang|xiaomeng|xiaohan|hsiaochen)\b|google us english|普通话|晓晓|晓伊|慧慧|婷婷/i;
    function tune(utterance) {
      var zh = /[\u3400-\u9fff]/.test(utterance.text);
      var target = zh ? "zh-CN" : "en-US";
      var best = null, high = -1;
      (synth.getVoices() || []).forEach(function (v) {
        var code = String(v.lang || "").replace(/_/g, "-").toLowerCase();
        if (zh ? !/^(zh|cmn)(-|$)/.test(code) || /-(hk|mo|yue)(-|$)/.test(code) : !/^en(-|$)/.test(code)) return;
        var score = (light.test(v.name) ? 24 : 0) + (v.localService ? 8 : 0) +
          (code === target.toLowerCase() || (zh && /-hans|-cn/.test(code)) ? 5 : 0) +
          (/natural|premium|enhanced/i.test(v.name) ? 3 : 0) + (v.default ? 1 : 0);
        if (score > high) { best = v; high = score; }
      });
      if (best) utterance.voice = best;
      utterance.lang = best ? best.lang.replace(/_/g, "-") : target;
      var lift = /[?!！？][”’"']?$/.test(utterance.text) ? .05 : 0;
      utterance.pitch = (best && light.test(best.name) ? 1.24 : 1.43) + lift;
      utterance.rate = zh ? 1.02 : 1.05;
    }

    function settle() {
      if (live.length) return;
      if (watch) clearInterval(watch);
      watch = 0;
      showEngine();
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
    function say(text, silent, greeting) {
      text = silent ? text : plain(text);
      if (!text) return;
      var utterance = new window.SpeechSynthesisUtterance(text);
      tune(utterance);
      if (silent) utterance.volume = 0;
      utterance.onstart = function () {
        if (!live.includes(utterance)) return;
        lastSign = Date.now();
        if (!silent) heard = true;
        if (!silent && scene.syllable) scene.syllable();
      };
      utterance.onboundary = function () {
        if (!live.includes(utterance)) return;
        lastSign = Date.now();
        if (!silent && scene.syllable) scene.syllable();
      };
      utterance.onerror = function () { finish(utterance); };
      utterance.onend = function () {
        // A single soft call signs off the opt-in greeting, never a reply.
        if (greeting && on && heard && live.length === 1 && live[0] === utterance) {
          call.play().catch(function () { /* Some devices restrict audio after speech. */ });
        }
        finish(utterance);
      };
      live.push(utterance);
      lastSign = Date.now();
      if (!watch) watch = setInterval(patrol, 1000);
      synth.speak(utterance);
      if (live.length === 1) showEngine();
    }
    function quiet() {
      clearTimeout(greetingTimer);
      if (!call.paused) call.pause();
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
      synth.getVoices(); // Start asynchronous discovery before the first tap.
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
          call.load();
          say(T.voiceHello, false, true);
          greetingTimer = setTimeout(function () { if (on && !heard) giveUp(); }, 7000);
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
        answer = window.publicChatText(answer);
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

  // Only a confirmed daily limit pauses requests. Its expiry comes from the server and
  // survives a new conversation. Reloading the page rechecks the visitor's history.
  var limitCode = "";
  var resumeAt = 0;
  var resumeTimer;
  function noteLimit(data) {
    if (data.code === "site_limit" || data.code === "visitor_limit") limitCode = data.code;
    else if (data.questions_left === 0 && !data.code) limitCode = "visitor_limit";
    else return;
    var seconds = Number(data.retry_after);
    resumeAt = Date.now() + (seconds > 0 && seconds <= 86400 ? seconds : 60) * 1000;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(showEngine, resumeAt - Date.now() + 100);
  }

  function limited() {
    return Date.now() < resumeAt;
  }

  function showEngine() {
    var who = names();
    if (limited() && !busy) {
      notice.textContent = T.errors[limitCode];
      notice.hidden = false;
    } else if (engine === "waking") {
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
    var mood = phase === "idle" && voice.speaking() ? "speaking" : phase;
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
  var startupTimeout = 45000;
  function showWaiting(view) {
    var who = names();
    view.body.classList.add("is-waiting");
    var asleep = engine === "waking" || engine === "down";
    view.body.replaceChildren(el("span", "waiting"), document.createTextNode(asleep ? T.wakingTurn(who.mascot) : T.thinking(who.mascot)));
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

  var session = null; // settles once the engine is awake and knows this visitor
  function connect() {
    return wake()
      .then(function (data) {
        applySite(data);
        return visit();
      })
      .then(function () { return thread.loaded ? null : restoreHistory(); });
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
    var mark = el("span", "capy-mini");
    mark.setAttribute("aria-hidden", "true");
    var portrait = el("img");
    portrait.alt = "";
    portrait.src = $("portrait").src;
    mark.appendChild(portrait);
    return mark;
  }

  function nearBottom() {
    return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160;
  }
  function scrollToEnd() {
    window.scrollTo({ top: document.documentElement.scrollHeight });
  }

  function setBusy(value) {
    busy = value;
    $("restart").disabled = value;
    $("chats").disabled = value;
    document.querySelectorAll(".starter").forEach(function (button) { button.disabled = value; });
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
    var fineprint = document.querySelector(".fineprint");
    var footer = value ? $("dock") : $("main");
    if (fineprint.parentNode !== footer) footer.appendChild(fineprint);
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
    toggle.appendChild(el("span", "q-text", window.publicChatText(question)));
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

  // Remember public starter choices only, never custom visitor text or live answers.
  // "after" anchors a local turn to the last live turn when the transcript is restored.
  function paintPrepared(view, item, related) {
    view.turn.dataset.source = related ? "related" : "prepared";
    view.body.classList.remove("is-error");
    paintAnswer(view, item.answer);
    view.body.removeAttribute("aria-busy");
    view.note.textContent = related ? T.related : T.prepared;
    view.note.hidden = false;
    thread.lastPrepared = item;
  }

  function rememberPrepared(item, after) {
    thread.local.push({ question: item.question, after: after });
    thread.local = thread.local.slice(-40);
    chats.save();
  }

  function restorePrepared() {
    thread.local.forEach(function (entry) {
      var item = prepared.exact(entry.question);
      var view = buildTurn(item.question);
      view.turn.dataset.after = entry.after;
      paintPrepared(view, item, false);
    });
  }

  // The server has no record of a prepared turn. Give the next live question just
  // enough context to resolve "which one?" without sending a second chat request.
  function withContext(question, limit) {
    if (!thread.lastPrepared || prepared.exact(question) || prepared.contactReply(question, lang)) return question;
    var other = prepared.related(question, lang);
    if (other && other !== thread.lastPrepared) return question;
    var subject = thread.lastPrepared.question;
    var summary = thread.lastPrepared.answer.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
    var prefix = lang === "zh" ? "\n\n上一条预设问答：" : "\n\nPrevious portfolio topic: ";
    var short = question + prefix + subject;
    var full = short + " " + summary;
    // For short, referential follow-ups include the list the visitor just read.
    if (full.length <= limit && /\b(it|they|them|one|those|these|that|this|which|first|second|third|more)\b|这个|那个|哪些|其中|更多|第[一二三]|具体/i.test(question)) return full;
    return short.length <= limit ? short : question;
  }

  function offerPrepared(view, question, reason) {
    var exact = prepared.exact(question) || prepared.contactReply(question, lang, thread.lastPrepared);
    // When the daily allowance is spent, never pass a topical guess off as the answer.
    var item = exact || (!limited() && prepared.related(question, lang));
    var explanation = limited() ? T.errors[limitCode] : reason || T.unreachable;
    if (item) {
      paintPrepared(view, item, !exact);
      if (exact) {
        view.turn.dataset.after = thread.lastLiveId;
        rememberPrepared(exact, thread.lastLiveId);
      }
      statusLine.textContent = explanation + " " + view.note.textContent;
      voice.hear(statusLine.textContent + " " + item.answer, true);
    } else {
      var list = el("ul", "starters");
      renderStarters(list, prepared.questions(lang));
      view.body.classList.remove("is-error", "is-waiting");
      view.body.removeAttribute("aria-busy");
      view.body.replaceChildren(el("p", "", T.choices), list);
      statusLine.textContent = explanation + " " + T.choices;
    }
    // Daily limits and offline notices already have a persistent status under the composer.
    if (!limited() && engine !== "down") view.body.prepend(el("p", "fallback-reason", explanation));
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

  async function ask(question, fromCard) {
    question = window.publicChatText(question.trim());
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
    cards.update();
    if (!fromCard) input.value = "";
    resizeInput();
    scrollToEnd();
    voice.begin();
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
        thread.id = data.conversation_id;
        thread.loaded = true;
        chats.save();
        remember(data.visitor);
        noteLimit(data);
      } else if (event === "delta") {
        if (!answer) {
          pending = null;
          setPhase("speaking");
        }
        answer += data.text;
        if (!frame) frame = requestAnimationFrame(paint);
      } else if (event === "done") {
        finished = true;
        thread.lastLiveId = data.turn_id || "";
        thread.lastPrepared = null;
      } else if (event === "error") {
        failed = true;
        if (frame) cancelAnimationFrame(frame);
        noteLimit(data);
        showError(view, T.errors[data.code] || T.errors.model);
      }
    }

    try {
      if (limited() || navigator.onLine === false) throw new Error("Live chat unavailable");
      watchdog(startupTimeout + 15000); // allow for the visit and history calls after startup
      // A user can retry after an outage. Never replay a POST automatically if its reply was lost.
      await Promise.race([engine === "down" ? reconnect() : session, stoppedBy(signal)]);
      if (limited() || site.model_connected === false) throw new Error("Live chat unavailable");
      watchdog(startupTimeout);
      var response = await api("/api/chat", {
        method: "POST",
        body: JSON.stringify({ message: withContext(question, limit), conversation_id: thread.id, src: src, lang: lang }),
        signal: signal,
      });
      if (!response.ok || !response.body) {
        var detail = response.status === 429 ? T.errors.rate : T.unreachable;
        try {
          var payload = await response.json();
          if (payload.code && T.errors[payload.code]) detail = T.errors[payload.code];
          noteLimit(payload);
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
        showError(view, engine === "down" || site.model_connected === false || navigator.onLine === false ? T.unreachable : T.dropped);
      }
    }

    clearTimeout(timer);
    pending = null; // the wait is over, however it ended
    if (frame) cancelAnimationFrame(frame);
    if (!failed && !stopped && !answer.trim()) {
      failed = true;
      showError(view, T.droppedEarly);
    }
    // A manual Stop should stay stopped. An incomplete stream is never a complete answer.
    var atEnd = nearBottom();
    if (prepared && !stopped && (failed || !finished)) {
      voice.stop();
      offerPrepared(view, question, failed ? view.body.textContent : T.cutOff);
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
    setPhase("idle");
    if (atEnd) scrollToEnd();
    if (window.matchMedia("(pointer: fine)").matches) input.focus({ preventScroll: true });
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

  function switchChat(next, cached) {
    voice.stop();
    setPhase("idle");
    statusLine.textContent = "";
    thread = next;
    if (!cached) restorePrepared();
    var active = !!transcript.firstElementChild;
    setChatting(active);
    if (active) cards.update();
    else if (session) cards.reset();
    resizeInput();
    if (active) scrollToEnd();
    else window.scrollTo({ top: 0 });
    if (session && window.matchMedia("(pointer: fine)").matches) input.focus({ preventScroll: true });
    if (session && thread.id && !thread.loaded) {
      // Wait for visit() and any previous read before continuing a restored chat.
      session = (engine === "down" ? reconnect() : session).then(function () {
        if (thread === next && !thread.loaded) return restoreHistory();
      });
      session.catch(function () {});
    }
  }

  // A reload or a return visit shows the conversation so far (the engine only returns this visitor's own).
  function restoreHistory() {
    var target = thread;
    var requested = thread.id;
    return api("/api/history?conversation_id=" + encodeURIComponent(requested))
      .then(function (response) {
        if (!response.ok) throw new Error("status " + response.status);
        return response.json();
      })
      .then(function (data) {
        if (thread !== target || requested !== thread.id || thread.loaded) return;
        if (data.conversation_id && data.conversation_id !== requested) return;
        thread.loaded = true;
        noteLimit(data);
        showEngine();
        if (!data.turns || !data.turns.length) {
          if (!data.conversation_id && !busy) {
            thread.id = "";
            chats.save();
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
          thread.lastLiveId = turn.turn_id;
          skipLocal(thread.lastLiveId);
        });
        if (!cursor && transcript.lastElementChild.dataset.source !== "prepared") thread.lastPrepared = null;
        cards.update();
        if (atEnd) scrollToEnd();
      })
      .catch(function () {});
  }

  applySite();
  switchChat(thread, false);
  reconnect();
})();
