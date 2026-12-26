// A one-off measurement, not part of the page check: how long the engine takes for a request that does not
// touch its database and for one that does. The difference, divided by the round trips the second one makes,
// is how far the engine is from its database.
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "..", "..", "ask", "index.html"), "utf8");
const engine = process.env.ASK_ENGINE || (html.match(/name="ask-api" content="([^"]+)"/) || [])[1];
const ORIGIN = "https://wenjun78.github.io";
const AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 ask-page-monitor/1.0";

async function sample(label, request, times) {
  const took = [];
  let last;
  for (let i = 0; i < times; i++) {
    const { url, options } = request();
    const began = performance.now();
    const response = await fetch(url, { ...options, headers: { "User-Agent": AGENT, Origin: ORIGIN, ...(options.headers || {}) } });
    const body = await response.text();
    took.push(Math.round(performance.now() - began));
    last = { response, body };
  }
  const where = (last.response.headers.get("x-vercel-id") || "").split("::").slice(0, -1).join(" > ");
  console.log("timing: " + label.padEnd(30) + took.map((ms) => String(ms).padStart(5)).join("") + "   least " + Math.min(...took) + " ms   " + last.response.status + " " + where);
  return { least: Math.min(...took), ...last };
}

(async () => {
  console.log("timing: engine " + engine);
  await sample("warm-up (health check)", () => ({ url: engine + "/healthz", options: {} }), 2);
  const none = await sample("no database (/api/site)", () => ({ url: engine + "/api/site", options: {} }), 6);
  let visitor = "new";
  const visit = () => ({
    url: engine + "/api/visit",
    options: { method: "POST", headers: { "Content-Type": "application/json", "X-Visitor": visitor }, body: JSON.stringify({ path: "/timing", src: "", referrer: "" }) },
  });
  const first = await sample("database, new visitor", visit, 1);
  try { visitor = JSON.parse(first.body).visitor || visitor; } catch {}
  const some = await sample("database, same visitor", visit, 5);
  const history = await sample("database read (/api/history)", () => ({ url: engine + "/api/history", options: { headers: { "X-Visitor": visitor } } }), 5);
  console.log("timing: a request that writes to the database takes " + (some.least - none.least) + " ms longer than one that does not; one that reads, " + (history.least - none.least) + " ms longer");
})().catch((error) => { console.error(error); process.exit(1); });
