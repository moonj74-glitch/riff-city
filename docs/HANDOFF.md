# RIFF CITY — HANDOFF 15 (1.8.1)

Bug fixes from a read-only audit, before Jason's playtest (details in CHANGELOG 1.8.1). Changed:
`04-storage.js` (undo slot `riffcity.undo.v2`, stale-tab guard via the `known` save text,
mode `stale`), `03-requirements.js` and `14-m2-rooftop.js` (octaves), mission `owns` (bpm),
`24-arcade.js` (Next), `09-editors.js` (keys behind dialogs), `20-app.js` (Studio tab, kicks,
title state, erase text), `12-refs.js`, `03c-case2.js` (sources). Not changed: save schema,
missions' content, holds. Audit items not done: none of the confirmed ones are left; the Crate
Lane UI and some arcade builders were only skimmed by the audit.

Four-venue plan (RCv47) is still waiting for Jason's playtest confirmation. Note for step 1: In the
Studio's adapter was designed for 1.4.1 and needs a `venues` save slice (a schema change with
migration), a wardrobe list (the city has one accessory) and a song list (the city has one
Studio song).

---

# RIFF CITY — HANDOFF 14 (1.8.0)

Development moved to a local clone on Jason's computer (RIFF-CITY-HANDOFF.md, RCv35). Jason asked
for the planned levels, features and options to be built; the GPT owner chat ranked them (RCv39).
Branch `claude/riff-city-1.8-polish`, not merged, not published, not pushed. Details in CHANGELOG
1.8.0.

| What | Where |
|---|---|
| Grouped meters (6/8, 7/8): level data, checks, quiz | `03b-arcade.js` (`SIX`, `SEVEN`, `groupCheck`, `SIXES_QUIZ`) |
| Group-aware step grid | `09-editors.js` `StepGrid` option `groups` (counts, bold starts, gaps, labels) |
| Example player, group dots, `sixes` and `homeq` quizzes | `24-arcade.js` (`groupSource`, `groupDots`, `examplePanel`, `QUIZ`) |
| Keys: D major chord (levels only), key levels, `HOME_QUIZ` | `01-theory.js` (`CHORDS.D`, not in `CHORD_ORDER`), `03b-arcade.js` |
| Song codes | `04-storage.js` (`exportSong`, `importSong`), `20-app.js` (Studio Share tab, `openSong`) |
| Teacher guide and print CSS | `20-app.js` (`showGuide`), `styles.css` (`@media print`) |
| Neon shades fixed at 39 | `03b-arcade.js` `REWARDS`, `08-ui.js` `ACCESSORIES` |

Decisions: song import replaces the Studio song (with the previous save kept) instead of adding
"a new creation", because the save holds one composition and a creations list would be a save
format change. Bell-pattern level held (needs a sourced transcription). Rig stays in C.

Not checked: a real phone or Safari, listening to the new examples and quizzes, a printed paper
copy (print media was checked in Chromium), and whether the new levels are fun.

---

# RIFF CITY — HANDOFF 13 (1.7.1)

Phone polish at Jason's request ("improve this in any way") while ChatGPT was down. Branch
`claude/riff-city-1.8-polish`, started from `setup/riff-city-v1.7-source` at feba5f0. Not merged,
not published. No gameplay, story or content change; city expansion, microphone and Penny's
ending holds unchanged. Details in CHANGELOG 1.7.1. Changed: `11-runner.js` (bottom bar),
`20-app.js` (look picker), `styles.css`, version files, tests, docs.

---

# RIFF CITY — HANDOFF 12 (1.7.0)

Phone polish from the VG AUTONOMYv1 session (stopped at Jason's wrap-up request, then finished
on "Finish 1.7.0: run full tests and package the ZIPs"). Not published, no repository. 1.6.0
stays unchanged as a package. Details in CHANGELOG.

Changed: `09-editors.js` (octave-row keyboards, tap handling), `11-runner.js` and
`18-m6-festival.js` (missing song), `22-town.js` (path-finding, facing and nods, camera by
transform, marker layer, focus guards, test hooks `debug` and `findPath`), `24-arcade.js`
(reading guide), `styles.css`, tests (`polish17.test.mjs` new; arcade guide check).

Left as they are: 16-step grid cells are 28 px wide on a phone (16 columns); the "f" dynamics
button is 27 px. Not checked: a real iPhone or iPad, Safari, listening, and whether it is fun.
Penny's ending is still held.

---

# RIFF CITY — HANDOFF 11 (1.6.0, the complete edition)

Jason: "Please make the full and complete app with all components and improve anything you can."
Not published, no repository. 1.5.1 stays unchanged as a package.

"All components" was read as: the one built component that never shipped (the 1.0 "final look"
work, Layer C, in /home/user/riff-city) plus what an app needs that a web page lacks (home-screen
install and offline play). Details in CHANGELOG.

| Part | Where |
|---|---|
| Mix chain, practice timing helper | `05-audio.js` (`masterChain`, `MIX_TRIM = 0.6`, `eventTime`), `06-transport.js` (`schedule` event) |
| Tap-along practice | `19-practice.js` (from Layer C, unchanged), Block Party step, Studio tab in `20-app.js` |
| Mission cards, confetti | `09-editors.js` (mini pictures), each mission's `card`, `11-runner.js`, `styles.css` |
| About, P shortcut, Settings app section | `20-app.js` |
| Installable app | `26-install.js`, `src/static/`, `tools/build.mjs` (manifest, sw.js), `tools/make-icons.mjs` |

Not ported from Layer C: two scene-layout spans and a moon position written for the old flat
scenes (the scenes were redrawn in 1.2.0), and its removal of helpers the current code uses.

Still held, not started: **Penny's ending** (Commander Penny's illustrated musical ending). It needs
approved art and Jason's specific go-ahead; "all components" was not taken as that approval.

Needs a person: listen to the new mix; install on Penny's iPhone from a hosted copy (Safari, Share,
Add to Home Screen; the home-screen app has its own saves); the 1.5.0 source check; playtest.

---

# RIFF CITY — HANDOFF 10 (1.5.1)

Polish after 1.5.0, from Jason's "Please continue". Not published, no repository. 1.5.0 stays
unchanged as a package. Details in CHANGELOG. Changed: `09-editors.js` (play button), `08-ui.js`
and `21-town-art.js` (5/4 pin), `20-app.js` (pin unlock), `22-town.js` (pin note, number lights),
`styles.css`, tests. The play-button fix is shared by every screen; the full suite passed after it.

Still needs a person: the 1.5.0 source check (docs/SOURCES.md), the 1960 card wording for ages
12-15, and a playtest.

---

# RIFF CITY — HANDOFF 9 (1.5.0)

Continued after Jason approved the project-isolation report and said "Please continue". Not
published, no repository. 1.4.2 stays unchanged as a package.

Why this work: RCv29 asked for playtesting before more levels, and named "keep music history
central" as the concern not yet answered in code. 1.5.0 adds no arcade levels; it adds the second
history case that HANDOFF 7 called the natural next big addition.

| What | Where |
|---|---|
| Case rules and texts (pure) | `src/js/03c-case2.js` (`RC.kase2`), ids in `02-model.js` (`CASE2`, `newCase2`) |
| Shared case presentation | `03a-case.js` gains `id`, `TITLE`, `AT`, `TL`, `TEXT`, `chip`, `when`, `hint`, `cardTitle` |
| Street, notebook, talk, Mo's five/nine demo | `22-town.js` (active case `S.caseId`; the street state stays in `state.town`) |
| Window display and card art | `21-town-art.js` (`windowDisplay2`, `card5`) |
| Saves | schema 5, `state.case2`; `04-storage.js` archives schema 4 first |
| Map, story, About, sources | `20-app.js`, `25-story.js`, `12-refs.js`, `docs/SOURCES.md` |

Holds kept: no Juno or Penny storyline changes; the six missions and the first case are unchanged
in content. The 1960 cancelled-tour card is hard
history told plainly for ages 12 to 15; ChatGPT or Jason should confirm the wording is right for
Penny's age.

Needs a person: open each new source link (the build machine could not), confirm the claims table
in `docs/SOURCES.md`, and playtest whether the second case is fun. Not checked: listening, Safari,
real devices.

---

# RIFF CITY — HANDOFF 8 (1.4.2)

Repairs from the VG PORTFOLIOv1 review of 1.4.0. Not published, no repository. Story and
character holds unchanged: no Juno or Penny storyline changes; all six missions untouched.

| Review item | 1.4.2 |
|---|---|
| "How Many Beats?" drew 2-5 beat groups inside a 4/4 measure | `rhythmSvg(..., { group: true })`: no time signature or barlines, spacing by the group's length. 4/4 reading bars unchanged. |
| Repeated arcade questions | Pools of 6-9 per quiz; `arcade.pickQuiz` asks 4, shuffled, each play. |
| Downgrade removing newer arcade progress | Since 1.4.1 (schema 4) older versions leave a newer save untouched. 1.4.2 also keeps unknown level ids inside the same schema, so a later version adding levels does not lose progress in 1.4.2. Limitation: 1.4.1 itself (never released) would still drop level ids it does not know; 1.4.2 adds none. |

---

# RIFF CITY — HANDOFF 7 (1.4.1)

Changes made in response to ChatGPT's RCv29 review of 1.4.0. 1.4.0 stays unchanged as a package.
No new levels: RCv29 asked for playtesting before more content. Not published, no repository.

| RCv29 concern | What 1.4.1 does |
|---|---|
| Some arcade play should be available right away | Six levels are free play before any mission (`free: true` in `03b-arcade.js`). |
| Picture answers are not listening skill | `ear: true` levels record a separate "by ear" clear only with sound on and no "Show me". Clears with pictures are described as reading. |
| Older versions discarded newer arcade progress | Schema 4. Older versions treat it as newer and leave it untouched. Schema 2 and 3 saves are archived exactly before updating. Tested against the real 1.1.0 and 1.4.0 pages. |
| Music theory needs checking | Every arcade theory statement listed with its check in `docs/SOURCES.md`; three sentences corrected. |
| Keep music history central | Not changed in code. Crate Lane keeps its map pin, side card and "Around town" line. A second history case is the natural next big addition, after playtesting. |

What remains unverified: how fun it is, listening, Safari and real devices.

---

# RIFF CITY — HANDOFF 6 (1.4.0)

Continued at Jason's request after 1.3.0. Not published, no repository. Earlier handoffs follow.

## What changed from 1.3.0

- **Rhythm Reader cabinet** (6 levels, 39 in all). `rhythmSvg` in `24-arcade.js` draws one bar
  of 4/4 notation: quarter and half notes, beamed eighths (a single eighth gets a flag),
  quarter, half and eighth rests. `03b-arcade.js` holds the pure parts (`DUR`, `rhythmSteps`,
  `rhythmBeats`) and the levels. Unit tests check every bar adds to 4 beats, every reading level
  is solved by its own notation and rejects a shifted copy, and every "Which Rhythm?" choice
  sounds different. (Testing caught one: a held half note and a rest both sound the same on a
  kick, so that choice was replaced.)
- **Neon shades** at all levels (`unlockArcade` follows the level count).
- **Studio banner** (Sam and the player dance to Studio playback) and comic titles on map and Studio.

## Downgrade note

Saves stay schema 3. Opening a 1.4 save in 1.2 or 1.3 (neither was ever given to players) would
drop arcade levels that version does not know, after keeping the original in the recovery list.
If 1.2 or 1.3 ever ships, bump the schema in the next release instead.

---

# RIFF CITY — HANDOFF 5 (1.3.0)

Jason asked Claude to keep going after 1.2.0: more arcade levels, better graphics, a stronger
story and characters. 1.3.0 is that work. Not published, no repository. 1.2.0, 1.1.0 and 1.0.0
handoffs follow below.

## What changed from 1.2.0

- **Arcade: 33 levels, 7 cabinets.** New cabinet: Note Reader (staff reading, opens after
  Rooftop Reply). New level kinds: chord building on a keyboard, an eighth-note grid, and six
  new quiz types (melody shape, note names, higher/lower, step/leap, major/minor with a
  half-step picture, tempo with dot spacing). All checks are pure and unit tested.
- **Juno** (new, invented): runs the Riff Arcade. Proposed character; like the archive volunteer,
  her name and look are Claude's suggestion and can be changed. Her look is built from the same
  comic figure parts as everyone else.
- **Crew in the arcade:** Dee (Beat Machine), Rosa (Melody Maze), Mo (Chord Lab), Ines (Meter
  Mixer), Sam (Sound Check), Juno (Note Reader), the whole crew (Encore). Each has a tip and
  short reactions written to match how they speak in their missions.
- **Story threads** (`25-story.js`): "Around town" on the map (the next mentor invites you; Sam
  and Juno point to Crate Lane and the arcade); progress-aware mentor lines on place visits that
  mention other characters; crew profile cards; mission-complete screens name the arcade cabinet
  that plugs in. All of it is invented-character dialogue; no history claims.
- **Graphics:** comic figures in every scene and on the title (same palettes as portraits, crowd
  dancing still follows the music), comic avatar preview, illustrated arcade interior.
- No save change: still schema 3. Gold headphones (20 levels) join the visor (6 levels).

## Files changed from 1.2.0

New: `src/js/25-story.js`, `tests/e2e/story.test.mjs`. Changed: `03b-arcade.js` (16 levels, Note
Reader, second reward), `24-arcade.js` (rewritten: scene, Juno, sponsors, new kinds and quizzes),
`08-ui.js` (comic scene figures, gold headphones), `10-react.js` (dancing works for comic figures),
`11-runner.js` (visit lines, arcade notice), `20-app.js` (Around town, crew buttons, comic avatar
preview), `21-town-art.js` (gold headphones, color options), `styles.css`, version files, tests.

---

# RIFF CITY — HANDOFF 4 (1.2.0)

For Jason, ChatGPT and any Claude session that picks this up next. The 1.1.0 and 1.0.0
handoffs follow below.

## Why there is a 1.2.0

After the 1.1.0 pilot was packaged exactly as planned (RCv25), Jason asked Claude to use the
remaining capacity to make the game as complete as possible: more levels and better graphics.
1.2.0 is that work, kept separate so 1.1.0 can be reviewed and shipped on its own. 1.2.0 is
**not published** and has **no repository**.

## What 1.2.0 adds

- **Riff Arcade** (map pin top left, and "Explore any time"): 17 levels in six cabinets. A
  cabinet plugs in when its mission is done: Beat Machine (Block Party), Melody Maze (Rooftop
  Reply), Chord Lab (Bass and Harmony), Meter Mixer (Rhythm Junction), Sound Check (Studio Time),
  Encore (Rooftop Festival). Kinds: drum grids in 4/4 and 3/4, melodies (piano roll and keyboard),
  chord progressions, a bass line, an arrangement, and three listening quizzes.
  - Goals are live checklists with hints that name the exact beat or note to change.
  - No timers, scores or lives. A cleared level stays cleared; replaying never removes it.
  - Every level works on a copy of the player's music, so nothing they made is changed.
  - Every listening question has a "Show me" picture, so the arcade can be finished with sound off.
  - Clearing 6 levels unlocks the Arcade visor (avatar and Crate Lane figure).
- **Graphics**: comic map (`23-map-art.js`) and comic restyle of every mission scene and the title.
  Same map positions and controls as before; finished places light up.
- **Save schema 3** (`arcade: { done: { levelId: time } }`), in the same `riffcity.save.v2` key.
  A schema 2 save from 1.1 is archived exactly in `riffcity.migration.v2` before 1.2 writes;
  if the archive fails, 1.2 does not write. 1.1 treats schema 3 as newer and never writes over it.

## Files changed from 1.1.0

New: `src/js/03b-arcade.js`, `src/js/23-map-art.js`, `src/js/24-arcade.js`, `tests/unit/arcade.test.mjs`,
`tests/e2e/arcade.test.mjs`, `tests/fixtures/riff-city-v1.1.0.html`.
Changed: `00-core.js` (version), `02-model.js` (schema 3, arcade state), `04-storage.js` (schema 2
upgrade path), `08-ui.js` (visor, comic scenes), `20-app.js` (map art, arcade pin/card/route, import
wording, visor lock), `21-town-art.js` (visor), `styles.css`, `package.json`, unit test loader,
storage tests (schema numbers, upgrade tests) and saves browser tests (1.1 page test).

## Still open

The same checks as 1.1.0 (listening, Safari and real devices, a person opening the sources),
plus a look at the arcade's one genre sentence (see `docs/SOURCES.md`). Penny's ending remains
deferred. Possible next steps: more arcade levels (6/8, notation reading), a second Crate Lane case.

---

# RIFF CITY — HANDOFF 3 (1.1.0 pilot candidate)

## 1.1.0 at a glance

- **Status:** pilot candidate, **not published**, no repository. Build id is shown in About and in
  `dist/BUILD.txt`.
- **Baseline:** the released 1.0.0 source ZIP (build `1.0.0+31fe47d7`). The unreleased "final look"
  work in the original project folder (gain/limiter mix changes, `19-practice.js`, summary cards)
  is **not** included. That folder and both 1.0.0 ZIPs were left unchanged.
- **New:** Crate Lane (map pin beside the Block, open from the start) and the case "The Song That Came Back"; save generation 2.
- **Deferred:** Commander Penny's optional illustrated musical ending. The source has no approved
  Penny art, and none was drawn. Nothing else depends on it.

## Crate Lane: how it plays

1. Walk in (arrow keys, W A S D, on-screen pad, or tap). The shop window asks "One song, many forms?"
   and Sam can explain. Nothing is locked: the player can look and talk in any order.
2. Inspecting the crate (Columbia), the counter (Decca), the archive table (Sun) and the archive
   binder (Smith essay) puts each card into the notebook automatically.
3. Notebook: Timeline (select a card, then a slot; no dragging), Statement (choose one, attach
   cards), Window (headline and featured card, readiness checklist, preview, install).
4. Installing changes the window art and what people say. The case is complete once and stays
   complete; rearranging later only changes the display.
5. Optional: Mo's demo (newly composed; counts in three, then four), and the poster wall
   (made-up posters; spotting the record on the roof poster unlocks the Record pin).

Accurate statements: "came back in four" (needs Columbia + Sun), "Monroe recorded it again,
three then four" (needs Sun + Decca), "the essay describes Monroe's 1954 recording as responding
to Presley's hit" (needs the essay card). Accurate headlines: "One song, three arrangements",
"The song that came back", "Who recorded it first? The earliest of these three". "First" always
means the earliest of these three recordings.

## Saving in 1.1.0

| Key | What it holds |
|---|---|
| `riffcity.save.v2` | the save (schema 2) |
| `riffcity.backup.v2` | previous good save (rolling, and before every risky change) |
| `riffcity.migration.v2` | up to 3 exact copies of the 1.0 keys taken before copying; never overwritten |
| `riffcity.recovery.v2` | up to 5 damaged or repaired originals |
| `riffcity.v2.started` | marks that v2 has been used, so 1.0 data is never imported again |

- 1.0 keys (`riffcity.save.v1`, `riffcity.backup.v1`, `riffcity.corrupt.v1`) are read once and never
  written or deleted. A 1.0 page can keep running beside 1.1.0; neither erases the other's progress,
  and 1.0 changes made after the copy are not imported.
- A damaged v2 save is kept and the title screen offers the previous save or a fresh start. A
  save with a newer schema is never changed; this page stops saving and says so (also if a newer
  version writes in another tab while this one is open).
- Codes `RIFFCITY2:` (and 1.0's `RIFFCITY1:`) and backup files use the same validation. Every
  restore shows a preview and keeps the current save as the previous save first.
- Schema number (2) is separate from the app version (1.1.0).

## Files changed from 1.0.0

New: `src/js/03a-case.js`, `src/js/21-town-art.js`, `src/js/22-town.js`, `tests/unit/case.test.mjs`,
`tests/e2e/town.test.mjs`, `tests/e2e/saves.test.mjs`, `tests/fixtures/riff-city-v1.0.0.html`.
Changed: `00-core.js` (version), `02-model.js` (schema 2, town state), `04-storage.js` (rewritten),
`08-ui.js` (Record pin), `12-refs.js` (two sources), `20-app.js` (map pin, settings save section,
recovery choices, About), `page.html` (display font), `styles.css`, `package.json`, unit test loader,
storage and content tests, and two robustness tests whose 1.0 expectations changed by design
(see `docs/TESTING.md`).

## Before anyone plays it widely

1. Someone opens both Library of Congress links in `docs/SOURCES.md` and confirms the case wording.
   The build environment could not open loc.gov; the facts were checked through search excerpts.
2. Listening, Safari, iPhone/iPad and Android checks (none were done).
3. Decide on Penny's ending and the archive volunteer's name and look (provisional drawing now).

---

# RIFF CITY — HANDOFF 2 (after the v1.0.0 release)

## Where things are

- **Version:** 1.0.0, build `1.0.0+31fe47d7`. The version must match in `src/js/00-core.js`
  (`RC.VERSION`) and `package.json`; the build refuses a mismatch.
- **Published:** https://claude.ai/artifact/M8ZBBwG5mYDfSaRC3BHKat (private claude.ai Artifact,
  version 1). Only Jason can open it until Jason uses the page's **Share** menu (the plan allows
  "anyone with the link").
- **Source and packages:** `riff-city-v1.0.0-source.zip` (everything) and
  `riff-city-v1.0.0-web.zip` (just the single-file game for any static host), in `release/`.
- **Where it was built:** Claude Code in a claude.ai cloud container. The handoff asked for
  Work/computer, but this message reached that same cloud session. The container is temporary,
  so **download the two ZIP files**; they are the durable copy. Nothing was put on Jason's
  computer or iCloud, and no GitHub repository was created (the session's GitHub token was invalid).

## What shipped (all playable, none placeholder)

| # | Mission | Place / mentor (invented) | Teaches | History |
|---|---|---|---|---|
| 1 | Block Party | The Block / Dee | pulse vs rhythm, beats and bars, subdivision, backbeat in 4/4, loops, variation, arrangement | Bronx DJ workshop: Cindy Campbell, Kool Herc, the break, Merry-Go-Round, disputed dates, Flash, Theodore, what is simplified |
| 2 | Rooftop Reply | The Rooftop / Rosa | pitch direction, note names, keyboard to staff, steps and leaps, echoing phrases, call and response | origins of the staff, Guido of Arezzo |
| 3 | Bass and Harmony | Spin Cycle Laundromat / Mo | the bass's role, locking with the kick, triads (C, F, G, Am) and major/minor, hearing chord changes, tonic in context, progression, bass on chord roots | none |
| 4 | Rhythm Junction | Junction Hall / Ines | 3/4 vs 4/4 (grid changes shape), the waltz, syncopation, transfer listening | the Viennese waltz, Ländler debate, Blue Danube; aksak rhythms and Ewe bell patterns |
| 5 | Studio Time | Echo Studio / Sam | timbre, synthesis and decay (808 Lab), dynamics, texture, sections, full arrangement | the TR-808 |
| 6 | Rooftop Festival | Festival stage / whole crew | soundcheck, full performance to a final hit, then free creation | — |

Also shipped: the Studio for free creation (tabs unlock as missions finish), the neighborhood map
(each finished place plays the player's music), three hidden found sounds, avatar looks unlocked by
missions, glossary, replay with "keep new / keep earlier", local saving with backup and repair,
save codes, a protected erase, volume and mute, sound captions, reduced motion and note-name settings.

## Key decisions (and why)

- **Plain browser game, no libraries.** It runs as one HTML file anywhere, including the claude.ai
  Artifact host, and keeps the code readable for future sessions.
- **All sound synthesized.** No licensing questions, works offline, and it ties directly to the
  808 history in Mission 5. Drum hits are pre-rendered with OfflineAudioContext; pitched
  instruments are synthesized live.
- **Audio clock scheduling** with a 120 ms lookahead; visuals follow the same timeline via
  requestAnimationFrame. One transport at a time; each playback gets its own output bus that is
  faded and disconnected on stop, so nothing overlaps or hangs. Backgrounding pauses.
- **No latency calibration claim.** Required progress never depends on split-second timing:
  composition and listening tasks are untimed, and the DJ workshop's timing help is on by default.
- **Requirements test the asked-for feature only** and accept many solutions (for example any
  backbeat with snare or clap on 2 and 4 and none on 1 or 3). Dancers react to instruments,
  accents, density and section changes, never to a score.
- **Visual aids everywhere.** Every listening question has a "Show me" visual hint (dots, staff,
  accent patterns, waveforms, meters); one question about which ending sounds finished accepts
  any answer. Reading visual rhythm and notation counts as a real skill.
- **History cards are labeled** Real history / Where sources differ / In the game, with sources
  on each card. Historical people have no invented dialogue.
- **Saving is local only** (localStorage, with try/catch everywhere). That suits 13-year-olds'
  privacy and works for signed-out viewers. A save code covers moving progress or blocked storage.

## Verification

See `docs/TESTING.md`. Short version: 28/28 unit tests and 25/25 browser tests pass, including
the whole campaign through the real interface. The deployed Artifact document was confirmed
byte-identical to the build and ran the main flow in Chromium. **Not yet done:** human listening,
real phones and tablets (Safari in particular), and play inside the claude.ai viewer (it is
private, so the test browser could not open it).

## Before sharing widely

1. Jason opens the link and plays Mission 1 (the checklist in `docs/TESTING.md`).
2. Someone opens each source in `docs/SOURCES.md` and confirms the wording (Claude could only
   check them through search excerpts).
3. Ideally a music teacher, and for the DJ material someone from hip hop education, reviews the
   history cards.
4. Use the Share menu on the Artifact page to let testers in.

## How to change it

1. Unzip the source, run `npm test`.
2. Edit files in `src/` (missions are `src/js/13-…` to `18-…`; text and history live there).
3. Bump the version in both places if the text or behavior changed, then `npm run build`.
4. Republish `dist/riff-city.html` to the same Artifact URL (from a Claude conversation, pass the URL
   above as `url`), or upload `dist/standalone/index.html` to any static host.
5. Run `npm run test:e2e` before publishing.

## Possible future expansions (not in this release)

Rhythm in more meters (6/8, 7/8 aksak, a 12-pulse bell pattern taught on its own terms), more
chords and keys, real rhythm notation (stems, flags, rests), recording or importing sounds,
sharing a song with friends, multiplayer, a Roblox version, and teacher materials.
