/* Minimal, safe Markdown renderer.
   Model output is untrusted, so this never touches innerHTML: every node is created
   explicitly and text goes in through textContent. Supports paragraphs, lists,
   block quotes, code, bold, italic, links and [n] citation markers. */
(function () {
  "use strict";

  var INLINE = new RegExp(
    [
      "(`[^`\\n]+`)", // 1 code
      "(\\*\\*[^*\\n]+\\*\\*)", // 2 bold
      "(\\*[^*\\s][^*\\n]*\\*)", // 3 italic
      "(\\[([^\\]\\n]+)\\]\\((https?:\\/\\/[^\\s)]+)\\))", // 4 link, 5 label, 6 url
      "(\\[(\\d{1,2})\\])", // 7 citation, 8 number
      "(https?:\\/\\/[^\\s<>()。，、：；？！《》（）【】“”‘’\\[\\]]*[^\\s<>()。，、：；？！《》（）【】“”‘’\\[\\].,;:!?'\"])", // 9 bare url
    ].join("|"),
    "g"
  );

  // Justified text leaves wide gaps in the line before a long web address, which cannot break. Offer the
  // browser a place to break after each "/" or "." inside one: a <wbr>, which copied text does not carry.
  var LONG_WORD = /\S{18,}/;
  function soft(parent, text) {
    if (!LONG_WORD.test(text)) {
      parent.appendChild(document.createTextNode(text));
      return;
    }
    text.split(/(\s+)/).forEach(function (word) {
      var pieces = word.length >= 18 ? word.match(/[^\/.]*[\/.]+|[^\/.]+$/g) : null;
      if (!pieces || pieces.length < 2) {
        parent.appendChild(document.createTextNode(word));
        return;
      }
      pieces.forEach(function (piece, index) {
        if (index) parent.appendChild(document.createElement("wbr"));
        parent.appendChild(document.createTextNode(piece));
      });
    });
  }

  function link(href, label) {
    var a = document.createElement("a");
    a.href = href;
    soft(a, label);
    a.target = "_blank";
    a.rel = "noopener noreferrer nofollow";
    return a;
  }

  function inline(text, parent, options) {
    var last = 0;
    var match;
    INLINE.lastIndex = 0;
    while ((match = INLINE.exec(text)) !== null) {
      if (match.index > last) soft(parent, text.slice(last, match.index));
      var node;
      if (match[1]) {
        node = document.createElement("code");
        node.textContent = match[1].slice(1, -1);
      } else if (match[2]) {
        node = document.createElement("strong");
        node.textContent = match[2].slice(2, -2);
      } else if (match[3]) {
        node = document.createElement("em");
        node.textContent = match[3].slice(1, -1);
      } else if (match[4]) {
        node = link(match[6], match[5]);
      } else if (match[7]) {
        var number = parseInt(match[8], 10);
        if (options.citations === false) {
          node = document.createTextNode(""); // citations switched off: drop the marker, keep the text
        } else if (options.onCite && options.citable && options.citable[number]) {
          node = document.createElement("button");
          node.type = "button";
          node.className = "cite";
          node.textContent = String(number);
          node.setAttribute("aria-label", "Show source " + number);
          node.addEventListener("click", options.onCite.bind(null, number));
        } else if (options.onCite) {
          node = document.createTextNode(""); // a number that matches no note: drop it
        } else {
          node = document.createTextNode(match[7]);
        }
      } else if (match[9]) {
        node = link(match[9], match[9]);
      }
      parent.appendChild(node);
      last = INLINE.lastIndex;
    }
    if (last < text.length) soft(parent, text.slice(last));
  }

  // A stale response or a restored turn must be safe before it reaches the DOM or read-aloud.
  // Match incomplete domains too, as model output arrives in pieces. Preserve metrics like mAP@50.
  function publicText(value) {
    var text = String(value || "");
    if (!/[@＠]|%40|&#(?:64|x40);|[\[(]at[\])]|mailto:/i.test(text)) return text;
    var replacement = document.documentElement.lang.startsWith("zh") ? "〔邮箱已隐藏〕" : "[email hidden]";
    return text
      .replace(/\[[^\]\n]*\]\(\s*mailto:[^)\s]*\)?/gi, replacement)
      .replace(/(?:mailto:\s*)?[\w.%+-]{1,128}\s*(?:[@＠]|%40|&#(?:64|x40);|[\[(]at[\])])\s*[\w.-]*(?:\s*[\[(]dot[\])]\s*[\w.-]+)*/gi,
        function (match) { return /^(?:m?ap|recall|precision|ndcg|hit|top|accuracy)@\d+(?:\.\d+)?\.?$/i.test(match) ? match : replacement; })
      .replace(/mailto:\S*/gi, replacement);
  }
  window.publicChatText = publicText;

  function render(target, markdown, options) {
    options = options || {};
    var fragment = document.createDocumentFragment();
    var source = publicText(markdown).replace(/\r\n/g, "\n");
    if (options.citations === false) {
      // Citations switched off: remove the markers and the space before them, so
      // "queries [1]." reads "queries." (markers followed by "(" are links, kept).
      source = source.replace(/[ \t]*\[\d{1,2}\](?!\()/g, "");
    }
    var lines = source.split("\n");
    var paragraph = [];
    var list = null;
    var quote = [];
    var code = null;

    function flushParagraph() {
      if (!paragraph.length) return;
      var p = document.createElement("p");
      inline(paragraph.join(" "), p, options);
      fragment.appendChild(p);
      paragraph = [];
    }
    function flushQuote() {
      if (!quote.length) return;
      var block = document.createElement("blockquote");
      inline(quote.join(" "), block, options);
      fragment.appendChild(block);
      quote = [];
    }
    function flushAll() {
      flushParagraph();
      flushQuote();
      list = null;
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (code !== null) {
        if (/^\s*```/.test(line)) {
          var pre = document.createElement("pre");
          var codeNode = document.createElement("code");
          codeNode.textContent = code.join("\n");
          pre.appendChild(codeNode);
          fragment.appendChild(pre);
          code = null;
        } else {
          code.push(line);
        }
        continue;
      }
      if (/^\s*```/.test(line)) {
        flushAll();
        code = [];
        continue;
      }
      if (!line.trim()) {
        flushAll();
        continue;
      }
      var item = /^\s*(?:([-*•])|(\d{1,3})[.)])\s+(.*)$/.exec(line);
      if (item) {
        flushParagraph();
        flushQuote();
        var tag = item[1] ? "UL" : "OL";
        if (!list || list.tagName !== tag) {
          list = document.createElement(tag);
          fragment.appendChild(list);
        }
        var li = document.createElement("li");
        inline(item[3], li, options);
        list.appendChild(li);
        continue;
      }
      var heading = /^\s*#{1,6}\s+(.*)$/.exec(line);
      if (heading) {
        flushAll();
        var p = document.createElement("p");
        var strong = document.createElement("strong");
        strong.textContent = heading[1].replace(/\*\*/g, "");
        p.appendChild(strong);
        fragment.appendChild(p);
        continue;
      }
      var quoted = /^\s*>\s?(.*)$/.exec(line);
      if (quoted) {
        flushParagraph();
        list = null;
        quote.push(quoted[1]);
        continue;
      }
      if (list && /^\s{2,}\S/.test(line) && list.lastChild) {
        list.lastChild.appendChild(document.createTextNode(" "));
        inline(line.trim(), list.lastChild, options);
        continue;
      }
      flushQuote();
      list = null;
      paragraph.push(line.trim());
    }
    if (code !== null) {
      var openPre = document.createElement("pre");
      openPre.textContent = code.join("\n");
      fragment.appendChild(openPre);
    }
    flushAll();
    target.replaceChildren(fragment);
  }

  window.renderMarkdown = render;
})();
