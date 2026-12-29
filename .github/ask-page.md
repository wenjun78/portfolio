# The Ask page (`ask/`)

`https://wenjun78.github.io/portfolio/ask/` is the chat front end of this site: Capy the capybara in a river
at night, a question box, and answers about Wen Jun that arrive as they are written.

## How it works

- **The page is static.** Everything in `ask/` is plain HTML, CSS and JavaScript served by GitHub Pages. No
  key, token or secret is in this repo.
- **Live chat comes first.** Every selected question goes to the API, including follow-ups. The page
  never previews saved text while a live answer is pending. The visitor sees no running count.
- **Prepared answers** in `prepared.js` cover matching questions after the daily visitor or site limit.
  A notice explains who pays for live responses. If no prepared answer matches, the page offers the actual
  supported questions. Temporary failures are labelled separately. The next live follow-up can include
  the previous saved topic for context.
- **The Vercel project is `ask-wj`.** The GitHub repository remains `wenjun78/ask_wj`. Its production
  API domain is `https://ask-wj-rs7s.vercel.app`. Keep the API meta tag, content security policy and
  preconnect link in `index.html` aligned with that domain. The engine allows only the portfolio origin
  on visitor routes and keeps dashboard access separate.
- **No cookie crosses sites.** The page keeps its own visitor id in the browser (`localStorage`): it sends
  `X-Visitor: new` on its first call, stores the id the engine replies with, and sends that from then on. The
  id is what the daily allowance and the conversation history hang on.
- **Visitors are not asked to judge answers.** There is no "Was this answer right?" under an answer and the
  page sends no rating; the engine refuses one sent to it anyway. A visitor cannot know whether an answer
  about Wen Jun is right, so that is his to say, in the engine's dashboard. Do not add a public vote here.
- **The policy is strict.** The page may load its own files and connect to the engine, nothing else: no inline
  script or style, no third-party requests (the three typefaces are in `ask/fonts/`, with their licences).
- **Cold starts** can delay a live answer. The page uses local copy from `site.js` while the engine
  connects. Stop cancels the pending question. No scheduled wake-up calls are required.

## Switching conversations

The Chats button beside Ask opens a list for this tab. New chat keeps the old conversation available.
Each thread has its own draft, transcript and follow-up context in memory. On reload the page reads
conversation IDs and public card choices from session storage. It requests live history for the
selected conversation with the existing visitor ID. Custom text and drafts stay out of browser storage.
Switching never submits a question or resets the visitor’s daily allowance. Keep `chats.js` and
`chats.css` in sync with the standalone chat.

## Suggested questions

The page draws three starters from the bilingual question bank, including a question about Wen Jun’s expertise. After a question, it uses the visible
conversation to suggest three related questions. Shuffling, changing language and restoring a chat
do not send questions. Only a click on a question or a form submission starts a turn. The suggestions
do not create their own record of a visitor’s questions. Keep `questions.js` and `prepared.js` in sync
with the engine’s `app/static/` copies.

## The river

Night Shift uses a single portrait for the landing page and the small avatar in each answer.
The pose mesh in `swim.js` separates Capy from the riverbank, rolls his shoulders through the
water and animates the head, jaw and ears. A Canvas renderer handles browsers without WebGL.
The front layer adds blinking, fireflies, a falling drop and the wake. Capy leans in for a
question and lifts his chin as the reply arrives. The same scene shrinks to an avatar in mobile
chats. The animation pauses when the
page is hidden or the portrait scrolls out of view. Visitors who prefer reduced motion see the
still portrait. Keep the artwork and canvas coordinates aligned when changing the image.

## Reading aloud

Read aloud uses the browser's Web Speech API. It favours lighter English and Mandarin voices and
raises pitch further for generic voices. Available voices, audio processing and support for pitch
vary by device. A short capybara call plays once after the opt-in greeting. The switch turns off
with a notice if speech fails to start. Answers are read one sentence at a time as they arrive.
Speech boundaries give the jaw extra movement when the browser supplies them.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page, its policy and the engine's address |
| `ask.css` | Responsive layout with the river above the chat on narrow or tall screens |
| `ask.js` | The chat: languages, the visitor id, waking the engine, streaming, reading aloud |
| `prepared.js` | Bilingual questions, prepared answers and suggested follow-ups |
| `questions.js` | Shuffled starters and a collapsible follow-up list above the composer |
| `night-shift.webp` | Capy’s portrait and chat avatar |
| `scene.js` | Swim cycle, responses to chat and speech, fireflies, eyelids and water |
| `swim.js` | Textured pose mesh with WebGL and Canvas renderers |
| `capy-call.mp3` | Short greeting sound, loaded only when enabling speech |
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
   the published page in a browser and tests six random starter choices per language with simulated API responses. Run it by hand with "ask" ticked to also ask one starter question, here
   and on the engine's own page (which must not ask visitors to judge an answer either).

Text that also lives in the engine (name, tagline, introduction, starter questions, links, disclosure) is
changed in `ask_wj/site.json`; then run `python scripts/export_site.py ../portfolio/ask/site.js` there and
commit the result here. When changing a question, update its pair in `prepared.js` too. The file checks enforce this. LinkedIn is the only contact link in both copies. Keep email and phone details out of the page and replies.

Another site that should show the chat has to be added to `origins` in `ask_wj/site.json` first.
