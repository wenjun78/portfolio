/* Shared with the standalone chat. Read the rendered transcript in order, including
   restored turns. No model requests or extra storage are needed to browse questions. */
window.questionCards = function (render) {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var starters = $("starters");
  var followups = $("followups");
  var toggle = $("toggle-followups");
  var bank = window.AskPrepared;
  var language;
  var defaults = [];
  var starterCount = Number(starters.dataset.count) || 6;

  function draw(shuffle) {
    var history = Array.from($("transcript").querySelectorAll(".q-text"), function (q) { return q.textContent; });
    var chatting = history.length > 0;
    var list = chatting ? followups : starters;
    var previous = shuffle ? Array.from(list.children, function (li) { return li.textContent; }) : [];
    var questions = bank && bank.suggest
      ? bank.suggest(language, chatting ? 3 : starterCount, history, previous)
      : defaults.slice(0, chatting ? 3 : starterCount);
    // Even a visitor who has tried the whole bank can revisit it without resetting the chat.
    if (chatting && questions.length < 3 && bank && bank.suggest) {
      questions = bank.suggest(language, 3, history.slice(-12), previous);
    }
    var atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 10;
    $("next").hidden = !chatting || !questions.length;
    render(list, questions);
    list.scrollLeft = list.scrollTop = 0;
    if (chatting && atBottom && shuffle) window.scrollTo(0, document.documentElement.scrollHeight);
  }

  function translate(lang, suggestions) {
    defaults = suggestions || [];
    // A late /api/site response must not move a question under the visitor's pointer.
    if (language === lang) return;
    language = lang;
    var zh = lang === "zh";
    $("starters-label").textContent = zh ? "试试这些问题" : "Try a question";
    toggle.textContent = zh ? "继续追问" : "Follow-up questions";
    [$("shuffle"), $("shuffle-followups")].forEach(function (button) {
      button.querySelector("span").textContent = zh ? "换一组" : "Shuffle";
      button.hidden = !bank || !bank.suggest || (button.id === "shuffle-followups" && followups.hidden);
    });
    draw(false);
  }

  $("shuffle").addEventListener("click", function () { draw(true); });
  $("shuffle-followups").addEventListener("click", function () { draw(true); });
  toggle.addEventListener("click", function () {
    var atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 10;
    followups.hidden = !followups.hidden;
    toggle.setAttribute("aria-expanded", String(!followups.hidden));
    $("shuffle-followups").hidden = followups.hidden || !bank || !bank.suggest;
    if (atBottom) window.scrollTo(0, document.documentElement.scrollHeight);
  });

  return {
    translate: translate,
    update: function () { draw(false); },
    reset: function () {
      toggle.setAttribute("aria-expanded", "true");
      followups.hidden = false;
      $("shuffle-followups").hidden = !bank || !bank.suggest;
      followups.replaceChildren();
      draw(true);
    },
  };
};
