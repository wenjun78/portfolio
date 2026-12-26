# The Ask page (`ask/`)

`https://wenjun78.github.io/portfolio/ask/` is the chat front end of this site: Capy the capybara in a river
at night, a question box, and answers about WenJun that arrive as they are written.

## How it works

- **The page is static.** Everything in `ask/` is plain HTML, CSS and JavaScript served by GitHub Pages. No
  key, token or secret is in this repo.
- **Prepared answers run locally.** The six starter questions in English and Chinese use public text in
  `prepared.js`. They work without the API, even at zero quota. Only the public starter choices are kept in
  session storage. The next live follow-up includes the preceding topic for context. If the API fails, the
  page offers a labelled related answer or six choices. It never resends a chat request automatically.
- **Other questions go to the engine**, the `ask_wj` service (`https://ask-wj-rs7s.vercel.app`, named in
  `<meta name="ask-api">`, in the policy and in the early connection: all three in `index.html`). The page
  calls it from the visitor's browser. The engine answers this site's origin
  and no other, on its visitor routes only, and never offers its dashboard API to any site.
- **No cookie crosses sites.** The page keeps its own visitor id in the browser (`localStorage`): it sends
  `X-Visitor: new` on its first call, stores the id the engine replies with, and sends that from then on. The
  id is what the daily allowance and the conversation history hang on.
- **Visitors are not asked to judge answers.** There is no "Was this answer right?" under an answer and the
  page sends no rating; the engine refuses one sent to it anyway. A visitor cannot know whether an answer
  about WenJun is right, so that is his to say, in the engine's dashboard. Do not add a public vote here.
- **The policy is strict.** The page may load its own files and connect to the engine, nothing else: no inline
  script or style, no third-party requests (the two typefaces are in `ask/fonts/`, with their licences).
- **The engine starts when it is asked.** Since 26 Dec 2026 it runs on Vercel, which starts it for a request
  and stops it when none come; the first reply after a quiet spell takes longer, because the engine and its
  database both have to start. The page is complete meanwhile (`site.js` is its own copy of the page copy),
  and the visitor can use a prepared answer immediately. For a custom question, a related preview appears
  after 2.5 seconds when available. The first live text replaces it. The connection can take up to 45 seconds
  before the page offers offline help. Stop cancels the pending question.
  Before that the engine ran on Render's free plan, which stopped it when idle and took about a minute to
  start it. The Ask page does not need scheduled wake-up requests on Vercel.

## The river

`scene.js` draws the scene on two canvases. The fireflies are the page's progress indicator: each is an
oscillator with its own pace, coupled to the others the way Kuramoto's model couples oscillators. Left alone
they blink out of step; while Capy thinks, the coupling rises and the whole tree flashes together within a
second or two; while the answer arrives they pulse slowly; then they drift apart again. While the engine is
waking they are dim and Capy's eyes are shut. Synchronous fireflies are a real sight on Malaysia's mangrove
rivers. With "reduce motion" set, the scene is a still picture for each state.

Capy is the drawing in `capy.svg`, redrawn in the canvas shape for shape so the water can cover its chin.

## Reading aloud

The page reads answers with the voices of the visitor's own device (nothing is sent anywhere for it).
Switching it on says so out loud, so the visitor hears at once whether the device has a voice; a device that
takes the words and stays silent gets the switch turned off again with a line saying why. Answers are read a
sentence at a time, as they arrive.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page, its policy and the engine's address |
| `ask.css` | Layout: the river beside the chat from 980px, a band above it below that |
| `ask.js` | The chat: languages, the visitor id, waking the engine, streaming, reading aloud |
| `prepared.js` | Public bilingual answers and topic matches for an outage |
| `scene.js` | The river, Capy and the fireflies |
| `md.js` | Renders answers safely (a copy of `app/static/md.js` in `ask_wj`) |
| `site.js` | The page's copy of the engine's page copy (written by `ask_wj/scripts/export_site.py`) |
| `preview.jpg` | The picture shown when the link is shared |

## Changing it

1. Edit the files.
2. `node .github/scripts/ask-stamp.cjs` gives each file its `?v=` in `index.html`, so a visitor never runs
   a new page with an old script.
3. Run `node .github/scripts/ask-smoke.cjs --files` and, with Playwright and Chromium installed,
   `node .github/scripts/ask-offline.cjs`. The latter intercepts all network requests.
4. Push. `Ask page check` (`.github/workflows/ask-check.yml`) checks the files, then waits for Pages and opens
   the published page in a browser and tries all 12 starter buttons with chat requests blocked. Run it by hand with "ask" ticked to also ask one starter question, here
   and on the engine's own page (which must not ask visitors to judge an answer either).

Text that also lives in the engine (name, tagline, introduction, starter questions, links, disclosure) is
changed in `ask_wj/site.json`; then run `python scripts/export_site.py ../portfolio/ask/site.js` there and
commit the result here. When changing a question, update its pair in `prepared.js` too. The file checks enforce this. An email address never goes into this repo: the engine sends the links.

Another site that should show the chat has to be added to `origins` in `ask_wj/site.json` first.
