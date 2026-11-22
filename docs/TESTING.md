# Riff City v1.8.1 — testing record

Run on 2026-11-22 on Jason's PC (Windows 11, Node 26.13.1, Playwright 1.65.1 headless Chromium),
other sessions loading the CPU (about 77%).

```
node --test --test-concurrency=1 "tests/e2e/*.test.mjs"    # build 1.8.1+5a93869d: tests 81, pass 81, fail 0 (about 5.5 min)
node tools/build.mjs                                       # final: Built Riff City 1.8.1+725c6738 (adds one code comment only)
node --test "tests/unit/*.test.mjs"                        # final build: tests 83, pass 83, fail 0
node --test --test-concurrency=1 "tests/e2e/features18.test.mjs"   # final build: tests 7, pass 7, fail 0
```

New unit tests: the undo copy survives rolling backups (fake clock, 3 minutes of saves); a stale
tab is refused and the newer save is untouched; a stale tab cannot erase it; restoring the undo
copy can itself be undone with no later progress lost; "Answer the call" accepts E5 then G4. New
browser test: "Next" after Four on the Floor (before Block Party) leads to an open level.
Vibe's review (RCv49/RCv50) raised two medium findings that these tests show are not bugs
(clearSave already refuses in a stale tab; the undo copy is meant to be the pre-change state and
restoring it is reversible). Not covered: real devices, Safari, listening, fun.

---

# Riff City v1.8.0 — testing record

**Playtest candidate `1.8.0+285104de`** (GPT RCv44: no song replacement without a recoverable
copy). Only `openSong` in `20-app.js` changed after the full run below, so focused checks were run:

```
node --test "tests/unit/*.test.mjs"                                                        # tests 79, pass 79, fail 0
node --test --test-concurrency=1 "tests/e2e/features18.test.mjs" "tests/e2e/saves.test.mjs"   # saves 10/10 passed; features18 had 1 test-timing failure (autosave time stamp), fixed in the test
node --test --test-concurrency=1 "tests/e2e/features18.test.mjs"                           # tests 6, pass 6, fail 0
```

The song code test now restores the previous save through Settings and finds the old song,
look and progress; with storage blocked a song code can be heard but not put in the Studio.
The full browser suite was not rerun on this build.

**Build `1.8.0+8f109a8f`** (after Vibe's RCv42 review fixes), same PC and tools, CPU about
97% busy from other sessions:

```
node tools/build.mjs                                       # Built Riff City 1.8.0+8f109a8f: page 664 KB
node --test "tests/unit/*.test.mjs"                        # tests 79, pass 79, fail 0
node --test --test-concurrency=1 "tests/e2e/*.test.mjs"    # tests 80, pass 80, fail 0 (about 22 min under load)
```

Added for the review fixes: with storage blocked, the song-import dialog does not promise a kept
copy, and the import works for that visit. The earlier record below is for the first 1.8.0 build.

First 1.8.0 build: run on 2026-11-21 against build `1.8.0+c9297170` on Jason's PC (Windows 11, Node 26.13.1,
Playwright 1.65.1 headless Chromium), branch `claude/riff-city-1.8-polish`, other game sessions
running at the same time (CPU about 83% busy).

```
node tools/build.mjs                                       # Built Riff City 1.8.0+c9297170: page 664 KB
node --test "tests/unit/*.test.mjs"                        # tests 79, pass 79, fail 0
node --test --test-concurrency=1 "tests/e2e/*.test.mjs"    # tests 79, pass 77, fail 2
node --test --test-concurrency=1 "tests/e2e/audio.test.mjs" "tests/e2e/robustness.test.mjs"   # rerun: tests 15, pass 15, fail 0
```

The two full-run failures were real-time timing checks ("live scheduling ... exact spacing": one
gap of 0.35 s; "transport ... no step was scheduled late": 1 late step). 1.8 does not change the
transport or audio code, and both passed when rerun; read them as load on a shared PC, not as
passes on that first run.

New in `tests/e2e/features18.test.mjs` (5): the 7/8 grid shows 1* 2 3* 4 5* 6 7, playback
schedules seven steps per bar and loops, and the level clears by keyboard; 6/8 at 375x667 has no
sideways scrolling and "Twos or Threes?" clears with sound off from the pictures (not counted as
by ear); D major rejects F natural and accepts F♯; a song code moves one song into a fresh
browser intact after reload (progress, look untouched, previous save kept), a damaged code
changes nothing and an HTML title shows as text; the teacher guide prints alone (print media)
with no player data. Unit tests (5 new): meter checks, the 3/4-6/8 pool, key levels and home
quiz, neon shades at 39, song code round trip and rejection. Not covered: real devices, Safari,
listening, a paper print, fun.

---

# Riff City v1.7.2 — testing record

Run on 2026-11-15 against build `1.7.2+c07539ce` (Linux container, Node 22, headless Chromium),
branch `claude/riff-city-1.8-polish`.

```
node --test tests/unit/*.test.mjs                        # tests 74, pass 74, fail 0
node --test --test-concurrency=1 tests/e2e/*.test.mjs    # tests 74, pass 74, fail 0 (about 260 s)
```

New: at 375x667 with touch, "Four on the Floor" shows its goal above the grid, eight taps clear
it, and the "level clear" card comes into view. Not covered: real devices, Safari, listening, fun.

---

# Riff City v1.7.1 — testing record

Run on 2026-11-15 against build `1.7.1+c7b26b22` (Linux container, Node 22, headless Chromium),
on branch `claude/riff-city-1.8-polish` of moonj74-glitch/riff-city.

```
node tools/build.mjs                                     # Built Riff City 1.7.1+c7b26b22: page 639 KB
node --test tests/unit/*.test.mjs                        # tests 74, pass 74, fail 0
node --test --test-concurrency=1 tests/e2e/*.test.mjs    # tests 73, pass 73, fail 0 (about 259 s)
```

New in `tests/e2e/polish17.test.mjs` (2): at 375x667 with touch, the mission bar is sticky at the
bottom, shows "1/2 done", changes to "✓ Ready" after four taps on the grid, and tapping it brings
the checklist into view; the two decks share one row; a locked look is announced "Headphones,
locked". Phone screenshots of the title, look picker, map and every step of Block Party, Rooftop
Reply, Studio Time and Rhythm Junction were looked over; a contrast scan ran in light and dark.

Not covered: real iPhone or iPad, Safari, listening, fun.

---

# Riff City v1.7.0 — testing record

Run on 2026-11-10 against build `1.7.0+80554a89` (Linux container, Node 22, headless Chromium).

```
node tools/build.mjs                                     # Built Riff City 1.7.0+80554a89: page 636 KB
node --test tests/unit/*.test.mjs                        # tests 74, pass 74, fail 0
node --test --test-concurrency=1 tests/e2e/*.test.mjs    # tests 71, pass 71, fail 0 (about 257 s)
```

The first full run on build `1.7.0+5b18a84c` had one failure: the arcade reading test could not
answer "Name That Note" when the middle C question came up, because the guide lacked middle C.
After the guide fix, the arcade file passed 4 runs and the full suite passed. A fixed check now
compares every quiz note with the guide, so it no longer depends on which question is drawn.

New in `tests/e2e/polish17.test.mjs` (4): the festival with a lost song; the two-row keyboard at
375 px with key sizes and touch taps; one row on a wide screen; every Crate Lane route exists,
three long walks without jumps, people facing you, and leaving with the street focused.

Session measurements (scratch scripts, not in the suite): a sweep of every mission step, place,
arcade level, Studio tab, Crate Lane and the dialogs at 375x667 and 390x844 (no sideways
scrolling anywhere; small targets listed in HANDOFF 12); touch taps on each kind of control; 40
walked Crate Lane routes; frame timing at 4x and 10x CPU slowdown (all screens 60 fps at 4x; at
10x Crate Lane walking rose from 39 to 55 fps after the camera and marker changes).

Not covered: real iPhone or iPad, Safari, listening, fun.

---

# Riff City v1.6.0 — testing record

Run on 2026-11-06 (Linux container, Node 22, headless Chromium). Build id is in dist/BUILD.txt.

```
node tools/build.mjs                                     # Built Riff City 1.6.0
node --test tests/unit/*.test.mjs                        # tests 74, pass 74, fail 0
node --test --test-concurrency=1 tests/e2e/*.test.mjs    # tests 67, pass 67, fail 0 (about 233 s)
```

New: `tests/e2e/complete.test.mjs` (4: practice judging against the real transport's scheduled
beats in relaxed and tight windows; the Studio Practice tab at phone width with keyboard tapping;
P on a place and its absence on Crate Lane, plus the new About sections; the mastered full song
stays under 0.9 peak and is clearly audible); `tests/e2e/install.test.mjs` (3: from a local web
server the worker is ready, the manifest and all icon sizes load, and after going offline the page
reloads with its save; from disk nothing installs and Settings says why; the claude.ai page has no
app links). The campaign test now checks every mission's "what you made" card, that confetti
pieces have a size, and that the practice opens in Block Party without blocking Continue. Mix
levels were measured at trims 0.45, 0.6 and 0.75 (peaks 0.74, 0.84, 0.93).

Not covered: listening to the new mix, Safari and real devices (including the iPhone home-screen
install), and whether any of it is fun.

---

# Riff City v1.5.1 — testing record

Run on 2026-11-06 against build `1.5.1+fd24f6d3` (Linux container, Node 22, headless Chromium).

```
node tools/build.mjs                                     # Built Riff City 1.5.1+fd24f6d3: page 601 KB
node --test tests/unit/*.test.mjs                        # tests 74, pass 74, fail 0
node --test --test-concurrency=1 tests/e2e/*.test.mjs    # tests 60, pass 60, fail 0 (about 229 s)
node --test tests/e2e/audio.test.mjs (5 runs)            # tests 6, pass 6 each time
```

New checks in `tests/e2e/case2.test.mjs`: after one demonstration version stops, the others say
"▶ ..." and the next press plays that version (it used to stop instead); the solved card names the
5/4 pin, the look picker unlocks it and draws it; the case switch works from the keyboard; at
phone width the nine counting lights stay in one row with no sideways scrolling. The brightness
values behind the audio fix were measured over 8 page loads (snare 0.953 to 0.987, hi-hat 1.150).
Phone screenshots in dark mode were looked over for the second case.

Not covered: listening, Safari, real devices, and whether the case is fun.

---

# Riff City v1.5.0 — testing record

Run on 2026-11-06 against build `1.5.0+d53170e9` (Linux container, Node 22, headless Chromium).

```
node tools/build.mjs                                     # Built Riff City 1.5.0+d53170e9: page 600 KB
node --test tests/unit/*.test.mjs                        # tests 74, pass 74, fail 0
node --test --test-concurrency=1 tests/e2e/*.test.mjs    # tests 60, pass 59, fail 1 (about 221 s)
node --test tests/e2e/audio.test.mjs (3 more runs)       # tests 6, pass 6 each time
```

The one failure was the existing audio check "kick darker than snare, snare darker than
hi-hat" (snare 0.390 vs hi-hat 0.382). The audio code and that test are unchanged from 1.4.2, the
same test passed in the previous full run of this version and in three reruns; the snare and
hi-hat noise measurements are close, so the check is occasionally flaky. Not fixed in 1.5.0.

New: `tests/unit/case2.test.mjs` (8: ids, wording that the sources support, attributed claims,
timeline, every statement and headline, solving and re-installing, save repair, schema 4 to 5);
`tests/e2e/case2.test.mjs` (4: the case opens only after the first and is played to the end with
corrections, switching cases and the window, reload; Mo's five/nine demonstration and its lights,
stopping on close; a save claiming the second case early is repaired with the original kept;
phone width with no sideways scrolling); and in `saves.test.mjs`, the real 1.4.2 page: its schema 4
save is archived exactly, updated, the second case is kept, and 1.4.2 afterwards writes nothing.
Save tests now use schema 6 as "newer". The window display and card art were checked in
screenshots (one overflow and one overlap found and fixed).

Not covered: listening, Safari, real devices, and whether the case is fun.

---

# Riff City v1.4.2 — testing record

Run on 2026-11-05 against build `1.4.2+2a7b8d80` (Linux container, Node 22, headless Chromium).

```
node tools/build.mjs                                     # Built Riff City 1.4.2+2a7b8d80: page 561 KB
node --test tests/unit/*.test.mjs                        # tests 66, pass 66, fail 0
node --test --test-concurrency=1 tests/e2e/*.test.mjs    # tests 55, pass 55 (one save test first failed
                                                         # on a hard-coded version string; fixed, then 9/9)
```

New: pool sizes and no repeats within a play over 12 seeded replays per quiz; beat groups are not
all 4/4 and every count is a choice; progress on an unknown (newer) level survives load and save,
by ear included; in the browser, three replays of "How Many Beats?" do not all match, each group is
drawn without a 4/4 time signature, and a 4/4 reading bar keeps its time signature.

Not covered: listening, Safari and real devices.

---

# Riff City v1.4.1 — testing record

Run on 2026-11-01 against build `1.4.1+e2b6d648` (same environment as before).

```
node tools/build.mjs                                     # Built Riff City 1.4.1+e2b6d648: page 556 KB
node --test tests/unit/*.test.mjs                        # tests 63, pass 63, fail 0
node --test --test-concurrency=1 tests/e2e/*.test.mjs    # tests 54, pass 54, fail 0 (about 226 s)
```

New: by-ear records (only listening levels, only after a clear, once, validated on load); free
play open before any mission; schema 3 saves archived then updated. In the browser: a fresh
player clears free levels with no mission done; sound on and no hints gives 🎧, opening "Show me"
or muting does not, and the clear card says which; the real 1.4.0 page's save is upgraded with
every level kept and its exact text archived, and 1.4.0 then reports a newer save and writes nothing.

---

# Riff City v1.4.0 — testing record

Run on 2026-11-01 against build `1.4.0+d64b1548` (same environment as before).

```
node tools/build.mjs                                     # Built Riff City 1.4.0+d64b1548: page 552 KB
node --test tests/unit/*.test.mjs                        # tests 61, pass 61, fail 0
node --test --test-concurrency=1 tests/e2e/*.test.mjs    # tests 52, pass 52, fail 0 (about 182 s)
```

New: rhythm notation unit tests (+2); a muted browser test that reads every Rhythm Reader bar
from the drawing itself (note-head positions), matches "Which Rhythm?" choices to the hint's dots
and adds up the written beat counts; the Studio banner surviving tab switches; Neon shades locked
until every level is cleared and then drawn on the figure. Phone width (390 px) checked for the
new screens with no sideways scrolling.

---

# Riff City v1.3.0 — testing record

Run on 2026-11-01 against build `1.3.0+1d29933f` (same environment as before: Linux cloud
container, Node 22.22.0, headless Chromium through Playwright 1.56).

```
node tools/build.mjs                                     # Built Riff City 1.3.0+1d29933f: page 539 KB
node --test tests/unit/*.test.mjs                        # tests 59, pass 59, fail 0
node --test --test-concurrency=1 tests/e2e/*.test.mjs    # tests 50, pass 50, fail 0 (about 178 s)
```

New in 1.3.0:
- Unit (+5): the 16 new levels (valid answers pass, near misses fail with the right hint), every
  new quiz answer checked against its notes, chords and tempos, rewards and the new cabinet.
- Browser (+5): reading, chord and tempo quizzes finished muted by reading the pictures (the
  note name is read off the drawn staff, the step or leap from note heights); chord building,
  the scale and the 8-step grid through the interface; Around town, crew and Juno profiles, and
  the gold headphones at 20; visit lines changing with progress; the map's story thread for every
  mission; the comic avatar preview. The campaign test now also checks that finishing Block Party
  names the Beat Machine cabinet.

Not covered, as before: listening, Safari and real devices, and the claude.ai viewer.

---

# Riff City v1.2.0 — testing record

Run on 2026-10-31 against build `1.2.0+60f9e1ce`, same environment as 1.1.0 (Linux cloud
container, Node 22.22.0, headless Chromium through Playwright 1.56).

```
node tools/build.mjs                                     # Built Riff City 1.2.0+60f9e1ce: page 494 KB
node --test tests/unit/*.test.mjs                        # tests 54, pass 54, fail 0
node --test --test-concurrency=1 tests/e2e/*.test.mjs    # tests 45, pass 45, fail 0 (about 175 s)
```

Every 1.1.0 test still runs and passes (schema numbers in the save tests changed from 2 to 3,
and "newer version" cases now use schema 4). New in 1.2.0:

- `tests/unit/arcade.test.mjs` (7 tests): all 17 levels are well formed and none starts solved;
  for each level, several valid answers pass and near misses fail with the right hint; quiz
  answers are consistent with their pictures; completion is recorded once; cabinets open with
  missions; saved arcade progress is validated.
- `tests/unit/storage.test.mjs` (+4): a 1.1 save (schema 2) is archived exactly before it is
  updated, and only once; a failed archive blocks writing; arcade progress round-trips and bad
  arcade data is repaired after the original is kept; 1.1 codes import, schema 4 is refused.
- `tests/e2e/arcade.test.mjs` (5 tests): cabinets locked until their mission; a level cleared by
  mouse with hints along the way, undo/redo, completion recorded once and kept after reload, the
  player's music unchanged; a melody level by keyboard only and the copy level from its visual
  hint; all three quizzes finished muted using only the visual hints; one live sound bus, nothing
  left playing after leaving, the visor unlocking at six levels; phone size with touch, no
  sideways scrolling, arcade buttons at least 44 px.
- `tests/e2e/saves.test.mjs` (+1): the real 1.1.0 page (`tests/fixtures/riff-city-v1.1.0.html`,
  build `1.1.0+5a5dc3a9`, from the 1.1.0 web ZIP) saves; 1.2.0 updates it after archiving the exact
  text; the 1.1.0 page then reports a newer save and does not overwrite it.

Not covered, as before: listening, Safari and real devices, and the claude.ai viewer.

---

# Riff City v1.1.0 — testing record

Run on 2026-10-31 against build `1.1.0+5a5dc3a9`, in a Linux cloud container (Node 22.22.0,
headless Chromium through Playwright 1.56). The 1.0.0 record is at the end.

```
node tools/build.mjs                                     # Built Riff City 1.1.0+5a5dc3a9: page 427 KB
node --test tests/unit/*.test.mjs                        # tests 43, pass 43, fail 0
node --test --test-concurrency=1 tests/e2e/*.test.mjs    # tests 39, pass 39, fail 0 (about 160 s)
```

The browser tests run against the newly built `dist/standalone/index.html`, not the 1.0.0 page.

## Baseline suites carried over from 1.0.0

All 1.0.0 unit and browser tests were run against the 1.1.0 candidate: the whole six-mission
campaign through the interface, replay, alternative answers, bypass attempts, reload mid-mission,
blocked storage, transport stress, phone size, keyboard, and the offline audio renders. They pass.

Changed by design, and stated here so nobody mistakes it for a quiet fix:

- `robustness.test.mjs`, "damaged storage": 1.0 moved a damaged 1.0 save to `riffcity.corrupt.v1`.
  1.1.0 never writes 1.0 keys, so the test now checks that the damaged text stays at
  `riffcity.save.v1` and that an exact copy is in `riffcity.migration.v2`.
- `robustness.test.mjs`, "erase / save codes": copied codes now start `RIFFCITY2:` (was `RIFFCITY1:`).
- `content.test.mjs`: the version check reads `package.json` instead of the literal 1.0.0.
- `storage.test.mjs` was rewritten for save generation 2 (15 tests, below).

## New in 1.1.0

**The case** (`tests/unit/case.test.mjs`, pure logic): card data agrees with itself; timeline
checks (by recorded date); each accurate statement needs its own evidence and each inaccurate one
gets a pointer; headlines; install is idempotent and completion is set once; save repair rejects
cards the player never found and invalid displays.

**Saving** (`tests/unit/storage.test.mjs`, 15 tests): a new player; a 1.0 save copied once with the
exact 1.0 text archived and 1.0 keys untouched; changes made later by a 1.0 page never imported,
also after an erase; a full migration archive is never overwritten (nothing is written); a failed
archive write stops the copy; a broken 1.0 main save falls back to the 1.0 backup; a damaged v2
save is kept and nothing is written until the player chooses; a newer-schema save is neither
repaired nor overwritten, including when it appears in another tab after load; unknown content is
preserved before repair; if preservation fails a repaired save is not written; failed writes keep
the last save and never report "Saved"; blocked storage; codes and backup files (v2 round trip,
1.0 codes, junk, newer saves); field-by-field repair.

**Saves across real pages** (`tests/e2e/saves.test.mjs`): the released 1.0.0 page
(`tests/fixtures/riff-city-v1.0.0.html`, build `1.0.0+31fe47d7`, taken from the 1.0.0 web ZIP) and
the 1.1.0 page served from one HTTP origin.
1. A save made by the 1.0.0 page is migrated: every creation identical, progress and look kept,
   the 1.0 save byte-for-byte unchanged and archived.
2. The 1.0.0 page saving after v2 exists does not change the v2 bytes; town progress survives and
   the old page's later edits are not imported.
3. A newer-schema save: title message, nothing written, still untouched after the page closes.
4. A newer version saving in another tab is not overwritten by this tab, also on unload.
5. A damaged v2 save: kept in the recovery list, nothing written until the player chooses the
   previous save.
6. Failed storage writes: warning shown, Settings never says "Saved", last good save kept.
7. Imports through Settings: junk refused; a `RIFFCITY1:` code shows a preview and replaces only
   after confirmation, keeping the current save as the previous save; a downloaded backup file
   (`riff-city-backup-YYYY-MM-DD.txt`) restores town and music.

**Crate Lane through the interface** (`tests/e2e/town.test.mjs`):
1. The whole case, archive first, with wrong timeline, statement and headline choices corrected.
2. A different collection order and a different valid display; completion survives rearranging
   and reload.
3. Reload in the middle keeps evidence and timeline.
4. Mo's demonstration: labeled "Original demonstration—not the historical recording."; five quick
   presses leave one live sound bus; it stops when the panel closes and when you leave; the
   player's music is untouched.
5. The poster puzzle: made-up posters, found once, the Record pin unlocks once.
6. Keyboard only: arrow keys walk, E uses, the notebook is fully operable, the case completes.
7. Phone size (390 x 844, touch): no sideways scrolling, the notebook is a full-screen sheet, the
   pad walks, and every town button and pad button is at least 44 px.

No script errors were recorded in any browser test.

## What the tests cannot show

- **Nobody has listened** to Mo's demonstration or the rest of 1.1.0. Renders and bus counts check
  timing and cleanup, not whether it sounds good.
- **No Safari, Firefox, iPhone, iPad, Android or other real device** was tested. Only headless
  Chromium at desktop and phone sizes.
- **The two Library of Congress documents were not opened** (loc.gov was unreachable from the build
  environment); see `docs/SOURCES.md`.
- **Not published**, so nothing was tested inside the claude.ai viewer.

---

# Riff City v1.0.0 — testing record

Run on 2026-10-18 against build `1.0.0+31fe47d7`. Results: 28 of 28 unit tests and 25 of 25 browser
tests passed. Coverage: theory, every mission requirement with alternative and failing answers,
saving, content and sources; the full campaign through the interface including the DJ workshop and
the festival performance; robustness, transport, phone size, keyboard and offline audio renders.

## Manual check list for real devices

1. Open the page, press Start the Music: sound plays. On iPhone, check the side switch.
2. Mission 1: the grid plays in time while you edit it; Before/Now switches what you hear.
3. DJ workshop: complete three break extensions with timing help on.
4. Switch apps for a few seconds, come back: the top bar says Paused; Resume works.
5. Close the tab, reopen: Continue appears and your work is there.
6. Rotate a phone: nothing scrolls sideways.
7. Turn on a screen reader and check the grid labels ("Snare, beat 2").
8. Crate Lane: walk with the pad and by tapping; find the four cards; finish the window display.
9. Mo's demo: the count lights follow the music; leaving Crate Lane stops it.
10. If you still have a 1.0 save in this browser, open 1.1.0: your music and missions are there.
