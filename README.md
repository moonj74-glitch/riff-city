# Riff City

A browser music game for beginners (about age 13 and up). Players build beats,
melodies, chords, bass lines and a full song across six missions in a small 2D
neighborhood, and each finished place starts playing the music the player made.
Real music history (early Bronx DJ practice, the staff, the waltz, the TR-808)
is woven into the missions with sources.

- Version: **1.7.2** (build id shown in About). **Not published.**
  1.1.0 added Crate Lane and the investigation "The Song That Came Back", plus save generation 2.
  1.2.0 added the Riff Arcade and comic-style map and scene art. 1.3.0 added Juno, story threads
  between places and comic figures everywhere. 1.4.0 adds rhythm notation: 39 levels in 8 cabinets. 1.4.1 adds free play, honest "by ear" credit and save schema 4. 1.4.2 fixes the beat-group drawings, varies quiz questions and keeps newer arcade progress. 1.5.0 adds a second Crate Lane case, "Counting in Five" (the Dave Brubeck Quartet's "Take Five"), and save schema 5. 1.5.1 fixes play buttons that said "Stop" for someone else's music, adds a 5/4 pin for solving the second case and makes a flaky sound test reliable. 1.6.0 is the complete edition: the unreleased 1.0 "final look" work (a mix that cannot clip, tap-along practice, a card of what you made after each mission, teacher notes, the P shortcut) and an installable app that plays offline. 1.7.0 is phone polish: bigger keys, taps that register, path-finding and smoother walking on Crate Lane, and three crash or content fixes. 1.7.1 adds a phone bottom bar with checklist progress, side-by-side DJ decks on phones and clearer locked looks; 1.7.2 puts arcade goals before the work on phones.
- The published 1.0.0 (build `1.0.0+31fe47d7`, private claude.ai Artifact
  https://claude.ai/artifact/M8ZBBwG5mYDfSaRC3BHKat) is unchanged.
- No accounts, no tracking, no outside code libraries. Every sound is synthesized live in the browser.

## Play it locally

Open `dist/standalone/index.html` in a current Chrome, Edge, Firefox or Safari.
Or serve it: `npm run serve`, then visit http://localhost:8080. Served from a web address (https, or localhost),
it can be installed to a home screen and plays offline after the first visit.

## Build and test

Requires Node 18+ (tested on Node 22). Nothing to install for the game itself.

```
npm run build        # src/ -> dist/riff-city.html (Artifact page) and dist/standalone/index.html
npm test             # 74 unit tests: theory, requirement checks, saving, both cases, arcade, content and sources
npm run test:e2e     # builds, then 74 browser tests in headless Chromium (needs Playwright)
node tools/make-icons.mjs   # only when src/static/icon.svg changes: redraws the PNG app icons
```

End-to-end tests use Playwright's Chromium. The tests look for `playwright` in
node_modules and fall back to `/opt/node-tools/node_modules/playwright`.

## Deploy

- **claude.ai Artifact:** publish `dist/riff-city.html`. The host adds the document skeleton.
  (1.1.0 to 1.7.2 have not been published. Publishing is a separate decision.)
- **Any static host** (Netlify, GitHub Pages, a school server): upload the whole `dist/standalone/` folder
  (index.html, manifest, offline worker, icons). index.html alone still works as a single file; the other
  files add home-screen install and offline play. Web fonts load from Google Fonts, are kept for offline
  use once loaded, and fall back to system fonts.

## Project layout

```
src/page.html            page shell (title, fonts, mount points)
src/styles.css           all styles; light and dark themes from tokens
src/js/00-07             core, theory, data model, requirement checks, saving, audio engine, transport, music sources
src/js/03a-case.js       the Crate Lane case: cards, statements, headlines, checks and save repair (no UI)
src/js/03c-case2.js      the second Crate Lane case, "Counting in Five" (same shape, no UI)
src/js/03b-arcade.js     Riff Arcade levels and their checks (no UI)
src/js/08-12             UI helpers and characters, editors, visual reactions, mission runner, history sources
src/js/13-18             the six missions
src/js/20-app.js         title, map, studio, settings, routing, boot
src/js/21-town-art.js    Crate Lane drawings (comic style SVG)
src/js/22-town.js        Crate Lane screen: walking, talking, notebook, window display, Mo's demo
src/js/23-map-art.js     comic-style neighborhood map drawings
src/js/24-arcade.js      Riff Arcade screens: Juno, cabinets, levels, listening and reading quizzes
src/js/19-practice.js    tap-along practice (optional, never blocks progress)
src/js/25-story.js       story threads: "Around town", visit lines, crew profiles
src/js/26-install.js     installable app: manifest link and offline worker, standalone web version only
src/static/              app icons (icon.svg and the PNGs drawn from it)
tools/build.mjs          build script (two dist pages, plus manifest, offline worker and icons)
tools/make-icons.mjs     redraws the PNG icons from icon.svg
tests/unit, tests/e2e    automated tests
tests/fixtures           the 1.0.0, 1.1.0, 1.4.0 and 1.4.2 pages, used to test saves across versions
docs/                    handoff, sources, testing notes
```

See `docs/HANDOFF.md` for status, decisions and next steps.
