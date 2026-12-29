/* Shared with the standalone chat. Each tab owns its list. The API checks visitor
   ownership when a live conversation is resumed after a reload. */
window.chatSwitcher = function (prefix, switchChat) {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var dialog = $("chat-dialog");
  var input = $("question");
  var transcript = $("transcript");
  var validId = /^[a-f0-9]{32}$/;
  var key = prefix + "_chats";
  var zh = false;

  function publicTurns(id, turns) {
    if (!Array.isArray(turns) || !window.AskPrepared) return [];
    var result = [];
    turns.slice(-40).forEach(function (turn) {
      if (!turn || typeof turn.question !== "string") return;
      var item = window.AskPrepared.exact(turn.question);
      if (!item || (turn.after && (!id || !validId.test(turn.after)))) return;
      result.push({ question: item.question, after: turn.after || "" });
    });
    return result;
  }

  function create(record) {
    var id = record && validId.test(record.id) ? record.id : "";
    return {
      id: id, local: publicTurns(id, record && record.local),
      loaded: false, lastLiveId: "", lastPrepared: null, nodes: null, draft: "",
    };
  }

  function read() {
    try {
      var store = window.sessionStorage;
      var saved = JSON.parse(store.getItem(key));
      if (saved && Array.isArray(saved.items) && saved.items.length) return saved;
      // Upgrade the previous one-conversation format without losing an open chat.
      return { active: 0, items: [{
        id: store.getItem(prefix + "_conversation"),
        local: JSON.parse(store.getItem(prefix + "_prepared")),
      }] };
    } catch (error) { return { active: 0, items: [null] }; }
  }
  var saved = read();
  var chats = saved.items.map(create);
  var current = chats[saved.active] || chats[0];

  // Drafts, titles, custom questions and responses live in memory only.
  function save() {
    var keep = chats.filter(function (c) { return c === current || c.id || c.local.length; });
    var items = keep.map(function (c) { return { id: c.id, local: publicTurns(c.id, c.local) }; });
    try {
      sessionStorage.setItem(key, JSON.stringify({ active: keep.indexOf(current), items: items }));
      sessionStorage.removeItem(prefix + "_conversation");
      sessionStorage.removeItem(prefix + "_prepared");
    } catch (error) { /* Switching still works in memory when storage is disabled. */ }
  }

  function select(next) {
    if ($("chats").disabled) return;
    dialog.close();
    if (next === current) return;
    current.nodes = Array.from(transcript.children);
    current.draft = input.value;
    if (!current.nodes.length && !current.id && !current.local.length && !current.draft) {
      chats.splice(chats.indexOf(current), 1);
    }
    if (!next) {
      next = create();
      chats.push(next);
    }
    current = next;
    var cached = next.nodes !== null;
    transcript.replaceChildren.apply(transcript, next.nodes || []);
    next.nodes = null;
    input.value = next.draft;
    input.setCustomValidity("");
    save();
    switchChat(next, cached);
  }

  function translate(lang) {
    zh = lang === "zh";
    $("chats").textContent = zh ? "对话" : "Chats";
    $("chat-heading").textContent = zh ? "本标签页的对话" : "Chats in this tab";
    $("chat-close").setAttribute("aria-label", zh ? "关闭" : "Close");
    $("chat-new").textContent = zh ? "新对话" : "New chat";
  }

  function open() {
    var list = $("chat-list");
    list.replaceChildren();
    chats.forEach(function (c, i) {
      var first = c === current ? transcript.firstElementChild : c.nodes && c.nodes[0];
      var draft = c === current ? input.value : c.draft;
      if (!first && !c.id && !c.local.length && !draft) return;
      var question = first && first.querySelector(".q-text");
      var title = question && question.textContent;
      if (!title && c.local.length && !c.local[0].after) title = c.local[0].question;
      if (!title && !c.id && draft) title = zh ? "草稿" : "Draft";
      var button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-current", String(c === current));
      var number = document.createElement("span");
      number.textContent = String(i + 1).padStart(2, "0");
      var label = document.createElement("span");
      label.textContent = title || (zh ? "对话 " : "Chat ") + (i + 1);
      button.append(number, label);
      if (c === current) {
        var mark = document.createElement("span");
        mark.textContent = zh ? "当前" : "Current";
        button.append(mark);
      }
      button.addEventListener("click", function () { select(c); });
      list.prepend(button);
    });
    $("chat-help").textContent = list.childElementCount
      ? (zh ? "选择对话继续提问。关闭标签页后，此列表将清空。" : "Pick up where you left off. This list clears when you close the tab.")
      : (zh ? "提问后，可以在这里切换对话。" : "Once you ask a question, you can switch between chats here.");
    dialog.showModal();
    list.scrollTop = 0;
  }

  $("chats").addEventListener("click", open);
  $("chat-close").addEventListener("click", function () { dialog.close(); });
  [$("chat-new"), $("restart")].forEach(function (button) {
    button.addEventListener("click", function () { select(null); });
  });
  save();
  return { get current() { return current; }, translate: translate, save: save };
};
