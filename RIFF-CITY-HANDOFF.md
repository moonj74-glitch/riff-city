# Riff City — handoff to a new programming chat (RCv35)

Written 2026-11-16 by the Claude Code cloud session that built versions 1.1.0 to 1.7.2.
Jason is moving development from that cloud session to a programming chat on his own computer.
This document is the whole briefing; you should not need anything else to continue.

Start your first reply with: `Received by: [your actual AI or tool name]`.
If you cannot read something this document points to (the repository, a branch, a file), say so
in that first reply instead of assuming.

---

## 1. What Riff City is

A browser music game for beginners aged about 12 to 15. The player builds beats, melodies,
chords, bass lines and a full song across six missions in a small 2D comic-style neighborhood;
every finished place then plays back the music the player made. Real music history is woven in
with sources. Jason's daughter Penny is the first player.

What is in the game now (version 1.7.2):

- **Six missions**, in order: Block Party (rhythm, DJ breaks), Rooftop Reply (melody, staff, call
  and response), Bass and Harmony (chords, bass), Rhythm Junction (3/4, syncopation, meters),
  Studio Time (sound, the TR-808, arranging a song), Rooftop Festival (performing the song).
- **Studio**: free creation with every tool earned, including tap-along practice.
- **Crate Lane**: a walkable street with two music-history cases solved with evidence cards,
  a timeline, a statement backed by evidence and a shop-window display:
  "The Song That Came Back" ("Blue Moon of Kentucky") and, after it, "Counting in Five"
  (the Dave Brubeck Quartet's "Take Five").
- **Riff Arcade**: 39 short levels in 8 cabinets (beats, melody, chords, meter, sound, note
  reading, rhythm reading, encore); some free play from the start; "by ear" credit.
- Avatar looks unlocked by play, crew profiles, "Around town" story lines, glossary.
- Saves in the browser (no accounts), save codes and backup files, an installable offline app
  when served from https.

Technology: plain JavaScript (no framework, **no runtime dependencies**), Web Audio synthesis
(every sound is generated live; no recordings), SVG art. `tools/build.mjs` concatenates
`src/` into single-file pages. Tests use Node's built-in test runner and Playwright (Chromium).

## 2. Who does what

- **Jason** sets creative direction, approves scope and judges whether it is fun (with Penny).
- **GPT owner chat** owns scope and continuity:
  https://chatgpt.com/c/6ad3f55c-8b88-83e8-8de4-95782dc261d9
- **Claude Code** builds one authorized player outcome at a time (that is now you).
- **Vibe Code** does independent checks of a pinned commit:
  https://chat.mistral.ai/code/01a1b2d2-6274-7558-92ea-ff2017b9c6c0/01a1cad6-4921-7641-b6f7-0a56d3d1bbb3

Jason uses the installed **VG WORKFLOWv2** game workflow (skill "jason-moon-game-workflow"
where available). Its rules that matter most here:

- A review request is read-only. Build only what Jason (or the GPT owner relaying him) authorizes.
- Track three things separately: the build Jason can play, the development branch and commit,
  and what is deployed.
- Report tests exactly: which build, which command, which environment, pass/fail/skipped.
  Code reading, headless browser tests, phone emulation, real-device play and Jason's playtest
  are different kinds of evidence. Never claim a test or device check that did not happen.
- Each handoff or return ends with two short lines: the project code and revision, then
  `This goes to [recipient].` Handoff revisions for this game use **RCvN** (see section 9).

## 3. Where everything is

**Authoritative source: the private GitHub repository `moonj74-glitch/riff-city`.**
Nothing important lives only in the old cloud session.

| Branch | Commit | What it is |
|---|---|---|
| `claude/riff-city-1.8-polish` | `4a3dd55d15c0d3c2fbd5a791f7d636f950603e9b` (plus the commit that adds this file) | **Latest work: version 1.7.2.** Continue from here. Not merged. |
| `setup/riff-city-v1.7-source` | `feba5f06597082104a6c7846fe0d26bd0645dfc0` | Verified v1.7.0 source checkpoint and the three-chat setup record. |
| `main` | `e72f7ed276e0341b0904c482cba0e496a2ac5bef` | Older verified v1.4.1 single-file snapshot (`index.html`). Do not change without Jason's say-so. |

On the working branch, the repository root still contains main's v1.4.1 files (`index.html`,
`HOW-TO-HOST.txt`, `SOURCE-CHECKPOINT.json`). **The current game is `dist/standalone/index.html`,**
built from `src/`. `SOURCE-CHECKPOINT-v1.7.0.json` lists the hash of every v1.7.0 file.
`PROJECT-COORDINATION.md` is the shared coordination record: keep its existing text and add to
the end.

Release packages (delivered to Jason as file cards; not in git, because `.gitignore` excludes
`release/` and `*.zip`):

| File | SHA-256 |
|---|---|
| `riff-city-v1.7.2-web.zip` (folder to play or host) | `d2fa12cf2e6fe0cb93434352f3b64f620c5b5b57243c4dafb374c1261b40ddc0` |
| `riff-city-v1.7.2-source.zip` | `61dcfda875ea56bc52bc55d8ae2aefa339a25cf7a16286047e365bd804b78733` |

Rebuilding from the source ZIP gives a byte-identical `dist/standalone/index.html`.

## 4. Versions: playable, development, deployed

- **Playable now:** 1.7.2, build id `1.7.2+c07539ce` (shown in the game's About). Open
  `dist/standalone/index.html` in Chrome or Edge, or the same file from the web ZIP.
- **Development:** branch `claude/riff-city-1.8-polish`, as above.
- **Deployed:** only **1.0.0** (build `1.0.0+31fe47d7`), as a private claude.ai Artifact
  (https://claude.ai/artifact/M8ZBBwG5mYDfSaRC3BHKat). Versions 1.1.0 to 1.7.2 have **never been
  published**. Publishing is a separate decision for Jason.

Version history, briefly: 1.0.0 six missions (published) → 1.1.0 Crate Lane and its first case,
save generation 2 → 1.2.0 Riff Arcade, comic map and scenes → 1.3.0 Juno, story threads, comic
figures → 1.4.0 rhythm notation (39 levels) → 1.4.1 free play, "by ear" credit, save schema 4 →
1.4.2 quiz variety, beat-group drawings → 1.5.0 second Crate Lane case, schema 5 → 1.5.1 play
button fix, 5/4 pin → 1.6.0 mix limiter, tap-along practice, mission summary cards, installable
offline app → 1.7.0 phone fixes, Crate Lane path-finding and performance → 1.7.1 and 1.7.2 phone
navigation polish. Full detail is in `CHANGELOG.md`; design decisions per version are in
`docs/HANDOFF.md` (newest first).

## 5. How to build, run and test on a computer

Requires Node 18 or newer (tested on Node 22). No `npm install` is needed for the game itself.

```
git clone https://github.com/moonj74-glitch/riff-city
cd riff-city
git checkout claude/riff-city-1.8-polish

node tools/build.mjs                     # writes dist/ and prints the build id
node --test tests/unit/*.test.mjs        # 74 unit tests, a few seconds
```

Expected build line: `Built Riff City 1.7.2+c07539ce: page 639 KB`. The build id is a hash of
`src/js`, `src/styles.css` and `src/static`, so it changes only when the source changes
(`dist/BUILD.txt` also records a time stamp, which changes on every build).

Browser tests need Playwright and its Chromium, which are not in the repository:

```
npm install --no-save playwright
npx playwright install chromium
node --test --test-concurrency=1 tests/e2e/*.test.mjs   # 74 browser tests, about 4 to 5 minutes
```

`tests/e2e/harness.mjs` loads `playwright` from `node_modules` first (falling back to a path
that only existed in the cloud session). Screenshots go to `tests/e2e/shots/` (ignored by git).
To serve the game over http: `python -m http.server 8080 --directory dist/standalone`, then
visit http://localhost:8080 (needed for the install and offline features).

On Windows (PowerShell or Command Prompt), put quotes around the test patterns so Node expands
them itself: `node --test "tests/unit/*.test.mjs"` and
`node --test --test-concurrency=1 "tests/e2e/*.test.mjs"`. (Checked: the quoted unit pattern runs
all 74 tests. Passing just the folder, `tests/unit/`, does not work.)

## 6. Code map

```
src/page.html            page shell (title, fonts, mount points)
src/styles.css           all styles; light and dark themes from tokens
src/static/              app icons (icon.svg and PNGs drawn by tools/make-icons.mjs)
src/js/00-core.js        namespace RC, version (RC.VERSION), utilities, event bus
src/js/01-theory.js      notes, chords, scales (pure)
src/js/02-model.js       data model and save schema (pure)
src/js/03-requirements.js  step checks (pure)
src/js/03a-case.js       Crate Lane case 1 rules and texts (pure)
src/js/03b-arcade.js     arcade levels and checks (pure)
src/js/03c-case2.js      Crate Lane case 2 rules and texts (pure)
src/js/04-storage.js     saving, migration, backups, save codes
src/js/05-audio.js       Web Audio synthesis and the master limiter
src/js/06-transport.js   audio-clock scheduler
src/js/07-sources.js     music sources (what plays where)
src/js/08-12             UI helpers and characters, editors (grids, keyboard, staff), reactions,
                         mission runner, history references
src/js/13-18             the six missions
src/js/19-practice.js    tap-along practice
src/js/20-app.js         title, map, Studio, Settings, About, routing, boot
src/js/21-town-art.js    Crate Lane art;  22-town.js  Crate Lane screen (walking, path-finding,
                         notebook, both cases, Mo's demonstrations)
src/js/23-map-art.js     map art;  24-arcade.js  arcade screens;  25-story.js  story lines
src/js/26-install.js     installable app (only in the standalone page over https/localhost)
tools/build.mjs          build;  tools/make-icons.mjs  redraws PNG icons
tests/unit               pure-module tests (loaded through tests/unit/load.mjs)
tests/e2e                Playwright tests; tests/fixtures holds the real 1.0.0, 1.1.0, 1.4.0 and
                         1.4.2 pages for save-compatibility tests
docs/HANDOFF.md          per-version decisions;  docs/SOURCES.md  every history claim and source
docs/TESTING.md          per-version test records
```

## 7. Rules and holds that stay in force

Do not start any of these without Jason's explicit, specific go-ahead:

- **Penny's ending** (Commander Penny's illustrated musical ending): held. Needs approved art.
- **No changes to the Juno or Penny storylines.**
- **City expansion** (new places or areas): held.
- **Microphone** features: held.
- **No deployment, publishing or public sharing**; no merge into `main`; no purchases or paid
  services.
- Keep Riff City separate from Jason's other games; do not change other repositories.

Design and content rules:

- Keep the established 2D comic style. Do not convert to 3D.
- All characters (Dee, Rosa, Mo, Ines, Sam, Juno, the Crate Lane neighbors and volunteer) are
  invented. History content must be sourced and listed in `docs/SOURCES.md`; contested or
  uncertain points are labelled ("Where sources differ", "often described as"). No historical
  recordings, lyrics or album art are used; all music is original and synthesized.
- Learning must never require hearing or quick timing: every listening question has a picture
  hint; timing help is on by default.
- **Saves:** schema 5 in localStorage key `riffcity.save.v2` (with backup, recovery and migration
  keys). Older saves are copied exactly before any upgrade; a save from a newer version is never
  overwritten (also across browser tabs). Do not change the save format without a tested
  migration and Jason's approval.
- No model names in the repository. Commit messages end with the session's attribution lines.

## 8. Where we are in the process

- 1.7.2 is a **candidate waiting for Jason's playtest**. ChatGPT's earlier review asked for real
  play before adding more content, and no person has played the game since the 1.1.0 pilot.
- **Credited tests for build `1.7.2+c07539ce`** (2026-11-15, Linux, Node 22, headless Chromium):
  unit 74/74, browser 74/74. Phone layouts were checked by emulation only.
- **Not yet checked:** a real iPhone or iPad, Safari, listening to the mix, and fun.
- **Open items, none started:**
  - A person should open the "Counting in Five" source links and confirm the claims table in
    `docs/SOURCES.md`. The cloud session could only check them through search results.
  - Jason or ChatGPT should confirm the 1960 cancelled-concerts card is worded right for
    ages 12 to 15.
  - Small: 16-step grid cells are about 28 px wide on a phone (16 columns); left as is.

## 9. Your first actions

1. Reply `Received by: [your name]`, and confirm you can read the repository and the branch.
2. Clone, check out `claude/riff-city-1.8-polish`, and confirm the commit you are on.
3. Run `node tools/build.mjs` and check the build id is `1.7.2+c07539ce`.
4. Run the unit tests. If you set up Playwright, also run the browser suite.
5. Report what ran and what passed. Then wait for Jason's instruction; do not start new work.

**Next player test (owner: Jason, with Penny if he likes):** play 1.7.2 for about 20 minutes:
Block Party, one arcade level, and the start of the first Crate Lane case. Success check: Jason
reports whether each was found and finished without help, plus one fun moment and one confusing
or boring one. That report decides the next fix.

Handoff numbering: the last return from the cloud session was RCv34; this document is RCv35;
your first return is RCv36.

RCv35
This goes to the new Riff City programming chat (Claude Code on Jason's computer).
