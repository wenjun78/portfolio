// Gives each of the Ask page's own files a ?v=<hash of its content> in ask/index.html.
// GitHub Pages lets a browser keep a file for ten minutes, so without this a visitor can get today's page
// with yesterday's script. Run it after changing anything in ask/:
//     node .github/scripts/ask-stamp.cjs           rewrites ask/index.html
//     node .github/scripts/ask-stamp.cjs --check   exits 1 if ask/index.html is out of date
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const folder = path.join(__dirname, "..", "..", "ask");
const STAMPED = ["ask.css", "chats.css", "chats.js", "site.js", "md.js", "swim.js", "scene.js", "prepared.js", "questions.js", "ask.js", "capy.svg", "night-shift.webp", "capy-call.mp3"];

function stamp(html) {
  for (const name of STAMPED) {
    const hash = crypto.createHash("sha256").update(fs.readFileSync(path.join(folder, name))).digest("hex").slice(0, 10);
    const reference = new RegExp('((?:href|src)=")' + name.replace(".", "\\.") + '(?:\\?v=[0-9a-f]+)?(")', "g");
    if (!reference.test(html)) throw new Error("ask/index.html does not load " + name);
    html = html.replace(reference, "$1" + name + "?v=" + hash + "$2");
  }
  return html;
}

module.exports = { stamp, folder, STAMPED };

if (require.main === module) {
  const file = path.join(folder, "index.html");
  const current = fs.readFileSync(file, "utf8");
  const stamped = stamp(current);
  if (process.argv.includes("--check")) {
    if (stamped !== current) {
      console.error("ask/index.html is out of date: run  node .github/scripts/ask-stamp.cjs");
      process.exit(1);
    }
    console.log("ask/index.html names the current version of every file it loads.");
  } else if (stamped !== current) {
    fs.writeFileSync(file, stamped);
    console.log("ask/index.html updated.");
  } else {
    console.log("ask/index.html was already up to date.");
  }
}
