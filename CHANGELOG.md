# Changelog

## 1.8.1 — 2026-11-22 (bug fixes before the playtest; not published)

Fixes from a read-only audit of the whole game, at Jason's request ("Fix them now"). Save
format unchanged (schema 5); one new side key, `riffcity.undo.v2`, holds the undo copy.

- **"Restore previous save" really undoes a risky change.** A song import, a restore or an erase
  keeps its copy in an undo slot that the once-a-minute rolling backup never overwrites. Before,
  any save more than a minute later replaced that copy, so the old song or progress could be lost.
- **A second tab can no longer overwrite newer progress.** If another tab of this version saved
  after this page last read or wrote the save, this page stops saving and says to reload.
- **Rooftop Reply accepts the right notes in any octave**: "Names on the keys" (after middle C,
  any octave of the named letter counts; middle C itself is described as the first key on the
  left, which it is), "Echo me", and the first two notes of "Answer the call".
- **Tempo changes in Rooftop Reply, Bass and Harmony and Studio Time are kept** (they were
  dropped when the mission finished).
- **Arcade "Next"** only offers a level that is open (it could send you to a locked level and
  back to the lobby).
- **Computer-key notes** no longer play into a keyboard hidden behind an open dialog.
- **Studio Beats tab**: the dancers keep dancing, and switching Pattern A/B stops the music so the
  play button is right.
- **Kick sounds** follow a restored save, an imported song or an erase; the title screen uses the
  save chosen after a damaged-save choice (it used the old one).
- **"Erase everything"** says the truth when the browser is not saving.
- **Sources**: the Time Out link opened a Wikipedia disambiguation page and now points to the album
  article; the Istanbul card's "March 1958" is sourced to the Brubeck Collection tour itinerary.
  All Counting in Five links were opened and checked (docs/SOURCES.md).

## 1.8.0 — 2026-11-21 (planned features, built on Jason's computer; not published)

Built on 1.7.2 (build `1.7.2+c07539ce`). Scope ranked by the GPT owner chat (RCv39) after Jason
asked for the planned levels and features. Save format unchanged (schema 5): new level ids use
the arcade's existing store, and older versions keep them untouched. Holds unchanged.

- **Meter Mixer, 5 new levels (6/8 and 7/8)**: "Two Big Beats" (6/8 as two groups of three),
  "Twos or Threes?" (3/4 versus 6/8: both have six eighth notes, grouped differently; listening
  level with a picture hint), "Your 6/8 Groove", "Two, Two, Three" (one 7/8 grouping, 2 + 2 + 3,
  labelled as one of several) and "Your 7/8 Groove". Grids now carry explicit group metadata,
  so counts, bold group starts, screen-reader names ("pulse 5, start of group 3"), the playable
  example and the answer checks all use the same groups.
- **Chord Lab, 4 new levels in other keys**: "Home in G" (G major), "Sharp Thinking" (D major, the
  first chord with a black key, F♯), "Home in A Minor" and "Which One Ends at Home?" (G major,
  F major, A minor and C major; listening level with a picture hint). The Studio's chord
  palette stays in C; D major exists only for these levels.
- **Song codes (Studio > Share)**: copy one song as a `RIFFSONG1:` code and open a friend's code.
  A song code holds only the Studio music (no progress, look or name unless a title is typed).
  Opening one plays it first; "Put it in my Studio" replaces only the Studio music, after the
  current save is copied to the previous-save slot. Every field is validated with the save
  repair rules; damaged, oversized, newer or non-song codes change nothing. Titles are text.
- **Printable teacher and parent guide** (About > "Open the printable teacher guide"): missions
  and their steps, every arcade cabinet and level (new ones starred), Crate Lane, ways in for
  every player, discussion prompts and how saving and sharing actually work. Built from the
  game's own data; prints only the guide; contains no player data.
- **Neon shades** stay unlocked at 39 cleared levels (every level before 1.8), so adding levels
  never re-locks shades a player already earned.
- After Vibe's review (RCv42) and the GPT owner chat's sign-off (RCv44): a song code never
  replaces the Studio song unless a recoverable copy is kept first. The dialog says "This replaces
  your Studio song" with Cancel; the current song is saved, then copied to the previous-save slot.
  When this browser is not saving, the song can be heard but not put in the Studio. The 6/8 and
  7/8 goal reads "Kick only where each group starts".
- Held, not built: a bell-pattern (Ewe gankogui) level. GPT's review asked for a precise,
  attributed transcription and context first; a generic 12-pulse grid is not enough.

## 1.7.2 — 2026-11-15 (one more phone fix; not published)

- **Arcade levels on phones**: the goal checklist now comes before the work (it was about 1,000 px
  down the page, below the whole drum grid), and the "level clear" card scrolls into view when
  you finish. No level, check or save change.

## 1.7.1 — 2026-11-15 (phone polish at Jason's request while ChatGPT was down; not published)

Built on 1.7.0 (build `1.7.0+80554a89`). Save format unchanged (schema 5). No gameplay,
story or content change; holds unchanged.

- **Phone bottom bar in missions**: the Map, Previous and Continue bar stays at the bottom of the
  screen on phones and shows checklist progress ("1/2 done", "✓ Ready"). Tapping it scrolls to
  the checklist, so a player no longer has to scroll down to learn whether a change counted.
  Previous is a compact ‹ on phones (still announced as "Previous step").
- **DJ decks side by side on phones**: in Block Party's "stretch the break", both copies and all
  four buttons are on screen together, so nobody has to scroll between records while one plays.
- **Look picker**: locked looks show a lock icon (was "Headphones(locked)" with no space), are
  announced as locked, and a line explains how looks unlock.
- **Small buttons**: segment buttons (such as the "f" dynamic) are at least 40 px wide.
- Checked, nothing to change: text contrast on the title, look picker, map, a mission, the
  arcade, a level, Crate Lane and Settings in light and dark (only icons and a screen-reader
  label fell under 4.5:1, and those meet the 3:1 rule for graphics).

## 1.7.0 — 2026-11-10 (phone polish and fixes from the VG AUTONOMYv1 session; not published)

Built on 1.6.0 (build `1.6.0+428e5736`), unchanged as a package. Save format unchanged (schema 5).

- Festival no longer crashes (blank screen) when a repaired save lost the Studio song; every
  mission run now fills in missing parts on reopen.
- Phones: keyboards wider than ten white keys show one row per octave (chord keys on a 375 px
  screen went from 22/13 px to 44/31 px wide); black keys slightly wider on narrow screens.
- Touch: tapping a chord key did nothing in Chromium touch emulation (the tap's click arrived with
  detail 0 and pressed it a second time). Keys and the Crate Lane pad now ignore a click that
  follows a pointer press. Present since before 1.6.0. Not checked on a real iPhone.
- Crate Lane: grid path-finding replaces "jump to the destination when stuck" (40 walked routes,
  no jumps); a ring shows where you tapped; people turn to face you and nod while talking; the
  nearest person sways gently; leaving the street while it had focus no longer throws an error.
- Crate Lane performance (emulated 10x slower CPU, not a real phone): the camera slides the
  street with a GPU transform instead of changing the viewBox each frame, the box is measured only
  on resize, and the hopping markers moved to an HTML layer. Walking 39 -> 55 fps; standing
  still, paint went from about 800 ms per 3 s to 0.
- Arcade "Name That Note": the "Show me" guide now includes middle C and D below the staff. Since
  1.4.2 the question pool included middle C, which the guide did not show, so it could not be
  answered from the pictures with sound off (and its browser test failed whenever it came up).

## 1.6.0 — 2026-11-06 (the complete edition, at Jason's request; not published)

Built on 1.5.1 (build `1.5.1+fd24f6d3`), which stays unchanged as a package. Save format
unchanged (schema 5). No story or level changes.

- **The unreleased 1.0 "final look" work is now in the game.** It was made after 1.0.0 shipped
  and kept out of every release since (the original folder and its ZIPs are unchanged):
  - **A mix that cannot clip**: a headroom trim, gentle compression and a fast limiter on the
    master output, with rebalanced keys, lead, bell, bass and pad levels. Measured on a dense full
    song at the default volume: peak 0.84 (was 0.93 into a compressor that could clip at full
    volume), about 4 dB quieter on average. The trim is 0.6 rather than the original 0.45, which
    was about 6 dB quieter and could be too soft on phone speakers.
  - **Tap-along practice**: optional, in Block Party's pulse step and as a Practice tab in the
    Studio. Tap with every beat or with 2 and 4, choose a relaxed, normal or tight window, and see
    early or late in milliseconds. It never blocks progress, and it says plainly that Bluetooth
    and other device delay cannot be measured.
  - **"What you made" cards** after each mission (drum grids, call and answer on a staff, the
    progression, the waltz and groove, the song strip), and the full song sheet after the festival.
  - **Confetti that shows**: Crate Lane has thrown confetti since 1.1.0, but it had no style, so it
    was invisible. It now shows there and after missions (hidden with Reduce motion).
  - **About**: notes for teachers and parents, and the keyboard controls.
  - **P** plays or stops the main music on screen (not on Crate Lane, where letters walk).
- **An installable app.** The web version now includes an icon (original drawing), a web app
  manifest and an offline worker. Served from a web address it can be added to a home screen and
  plays with no internet after the first visit; Settings explains how on iPhone, iPad, Android and
  computers, and warns that an iPhone home-screen app keeps its own saves (use a save code to move
  them). Opened from a file or as the claude.ai page, nothing changes.

## 1.5.1 — 2026-11-06 (polish after 1.5.0, not published)

Built on 1.5.0 (build `1.5.0+d53170e9`), which stays unchanged as a package. Save format unchanged
(schema 5). No new levels or story content.

- **Play buttons fixed everywhere**: a play button that had not been pressed yet showed "■ Stop"
  while any other music played, and pressing it stopped the music instead of playing its own
  version (seen in both of Mo's demonstrations, and possible on any screen with several play
  buttons). A button now reacts only to its own music. Present since before 1.5.0.
- **5/4 pin**: solving "Counting in Five" unlocks a new look (a small badge with a 5), shown on
  the case-solved card, like the Record pin from the poster wall.
- **Counting lights fit a phone**: Mo's five and nine lights now show numbers in one row with the
  strong beat of each group marked; the words still appear in the line below.
- **Reliable sound test**: the snare versus hi-hat brightness check used a measure that saturates
  for noise (both near 0.38), so it failed about half the time. It now uses slope energy, which
  separates them clearly (about 0.97 versus 1.15). The sounds themselves did not change.

## 1.5.0 — 2026-11-06 (continued after Jason's approval, not published)

Built on 1.4.2 (build `1.4.2+2a7b8d80`), which stays unchanged as a package. No new arcade levels.

- **A second Crate Lane case, "Counting in Five"**, about the Dave Brubeck Quartet's "Take Five".
  It opens after "The Song That Came Back": Sam asks for help with the next shop window. Four new
  cards in the same four places (a rhythm in nine heard in Istanbul, 1958; "Take Five", written by
  Paul Desmond and recorded July 1, 1959, counted 3 + 2; the 1961 hit single; the four players
  and the cancelled 1960 concerts). The same notebook pages: a date timeline, a statement backed
  by evidence (four accurate, four that teach what to check, including "dates are not reasons"),
  a headline, a featured card and the window. New lines for Sam, Mo, the archive volunteer and
  the neighbors; a new window display and card art; a "Where sources differ" note.
- **Mo's second demonstration**: an original groove counted in five (3 + 2), then in nine
  (2 + 2 + 2 + 3), with lights that show the groups. Sound is optional.
- **Both cases stay solved**: a switch in the case panel and notebook moves between them, and
  either display can go back in the shop window. The map card, "Around town" and the save
  preview mention the second case.
- **Save schema 5** (adds the second case). Schema 4 saves (1.4.1, 1.4.2) are archived exactly
  before updating; 1.4.2 sees schema 5 as newer and leaves it untouched (tested with the real
  1.4.2 page). A second case recorded before the first is solved is treated as damaged and reset,
  after the original is kept.
- History sources for the case are listed in docs/SOURCES.md, with how sure each claim is.

## 1.4.2 — 2026-11-05 (repairs from ChatGPT's portfolio review of 1.4.0, not published)

Built on 1.4.1. No new levels; save format unchanged (schema 4).

- **"How Many Beats?" drawings fixed**: the groups (2 to 5 beats) were drawn inside a 4/4 bar with
  a time signature, so a five-beat group appeared inside a four-beat measure. Groups are now drawn
  as groups: no time signature, no barlines, spaced by their own length. Reading levels that are
  real 4/4 bars keep their time signature.
- **Replay variety**: every listening and reading quiz has a pool of 6 to 9 questions (was 4), and
  each play asks 4 in a new order, never repeating within a play. All answers are unit-checked
  against the notes, chords, tempos and pictures.
- **Saves across versions**: progress on arcade levels a version does not know (added by a newer
  version) is now kept in the save instead of being removed; it is just not shown or counted.
  1.4.2 adds no level ids, so nothing is lost moving between 1.4.1 and 1.4.2.

## 1.4.1 — 2026-11-01 (changes in response to the RCv29 review, not published)

Built on 1.4.0 (build `1.4.0+d64b1548`), which stays unchanged as a package. No new levels.

- **Free play from the start**: six arcade levels are open before any mission (Four on the Floor,
  Copy Cat, Higher or Lower?, Which Way?, Tempo Check, Name That Sound), marked FREE PLAY. The
  rest still unlock with missions.
- **Accurate credit for listening**: on the 11 listening levels, a clear with sound on and no
  picture hints is recorded separately as "by ear" (🎧). A clear that used "Show me" or sound off
  still counts as cleared, and the game says so plainly ("Cleared with the pictures. That shows
  you can read it."). Reading levels (note names, step or leap, beat counting) are not ear levels.
- **Save schema 4** (adds the by-ear records). Saves from 1.2 to 1.4 (schema 3) and 1.1 (schema 2)
  have their exact text archived before they are updated. Older versions see a schema 4 save as
  newer and leave it untouched: they no longer drop progress they do not understand.
- **Theory wording**: three teaching sentences made precise (eighth rests, leaps, inversion);
  every theory statement in the arcade is now listed with how it was checked (docs/SOURCES.md).

## 1.4.0 — 2026-11-01 (continued at Jason's request, not published)

Built on 1.3.0 (build `1.3.0+1d29933f`). Earlier packages unchanged.

- **Rhythm Reader**, an eighth arcade cabinet (opens after Rooftop Reply, sponsored by Ines):
  real rhythm notation on one line with a 4/4 time signature. Quarter Notes, Eighth Notes (with
  beams), Half Notes and Eighth Rests: read the bar and put a kick on every note. Which Rhythm?:
  hear a kick pattern and pick the matching bar. How Many Beats?: add up notes and rests. "Show
  me" writes each symbol's beats underneath or draws what you heard as grid dots, so everything
  works with sound off. 39 levels in all.
- **Neon shades** for clearing every level (after the visor at 6 and gold headphones at 20).
- **Graphics**: Echo Studio banner with Sam and your own figure dancing to whatever plays in the
  Studio; comic titles on the map and the Studio.

## 1.3.0 — 2026-11-01 (built at Jason's request after 1.2.0, not published)

Built on 1.2.0 (build `1.2.0+60f9e1ce`). The 1.1.0 and 1.2.0 packages were left unchanged.

- **16 more arcade levels (33 in all)** and a seventh cabinet, **Note Reader** (opens after
  Rooftop Reply): Name That Note, Higher or Lower?, Step or Leap?. New elsewhere: Rest Stop and
  Drum Fill (Beat Machine); Climb the Scale, Same Shape Higher (a sequence) and Which Way?
  (Melody Maze); Build F Major, Build D Minor and Major or Minor? (Chord Lab); Off-Beat Claps and
  Tempo Check (Meter Mixer); Who's Playing? (Sound Check); Copy Cat Pro and Build the Energy
  (Encore). Every new listening question also has a picture, so the arcade still works with
  sound off. Gold headphones unlock at 20 levels.
- **Story and characters**: Juno, a new invented character, runs the arcade (illustrated
  interior, prize shelf, lines that follow your progress). Each cabinet is sponsored by a crew
  member with a tip and reactions in their own voice. The map has an "Around town" panel where
  the next mentor invites you over and Sam and Juno point to Crate Lane and the arcade. Mentors
  say new things on place visits as the story moves on, and mention each other. Tap a crew
  member for a profile card. Finishing a mission names the arcade cabinet it plugs in.
- **Graphics**: every scene and the title now use the comic characters from Crate Lane, and the
  avatar picker shows your full comic figure on a small stage.
- No save format change (schema 3, same as 1.2).

## 1.2.0 — 2026-10-31 (built after the 1.1.0 pilot at Jason's request, not published)

Built on 1.1.0 (build `1.1.0+5a5dc3a9`). The 1.1.0 packages were left unchanged.

- **Riff Arcade**: 17 short challenge levels in six cabinets, each plugging in after a mission:
  Beat Machine (Four on the Floor, Half-Time, Sixteen Steps, Copy Cat), Melody Maze (Stairway,
  Big Leap, Mirror Melody), Chord Lab (Minor Mood, Coming Home, Busy Bass), Meter Mixer (Threes or
  Fours?, Oom-pah-pah in 3/4, The Push), Sound Check (Name That Sound, Mix Ears) and Encore (Remix,
  Full Groove). No timers or lives; live goal checklists with pointed hints; every listening
  question has a visual hint, so the arcade can be finished with sound off. Levels work on a copy,
  so the player's own music is never changed. Clearing 6 levels unlocks the Arcade visor.
- **Graphics**: the neighborhood map is redrawn in Crate Lane's comic style (inked three-quarter
  buildings, halftone ground, roads, park, water, trees and lamps; finished places light up), and
  every mission scene and the title now use ink outlines, a halftone sky, lit skyline windows and
  water towers. Comic logo on the title screen.
- **Save schema 3** (adds arcade progress). A 1.1 save (schema 2) has its exact text archived
  before it is updated; if that copy cannot be kept, nothing is written. Riff City 1.1 sees a
  schema 3 save as "newer" and leaves it alone. `RIFFCITY2:` codes from 1.1 still import.
- Commander Penny's optional illustrated ending is still deferred.

## 1.1.0 — 2026-10-31 (pilot candidate, not published)

Built from the released 1.0.0 source (build `1.0.0+31fe47d7`). The unreleased "final look"
work is not included.

- **Crate Lane**, a new block reached from the map: a record shop, a neighborhood archive with
  a poster wall, and a courtyard stage, drawn in a comic style from a fixed three-quarter view.
  Walk with arrow keys, W A S D, the on-screen pad or a tap; E or Enter looks or talks; a
  "Go to" list walks you anywhere.
- **The Song That Came Back**, an investigation: three recording cards (Columbia 1946, Sun
  July 1954, Decca September 1954) and one source card (Richard D. Smith's Library of Congress
  essay). Put the recordings in recorded order, back up a statement with evidence, choose a
  headline and a featured card, preview, and install the shop's new window display. Several
  displays are valid; wrong choices get a pointer to the evidence, never a penalty.
- Optional: Mo's newly composed demonstration of counting in three and in four (labeled
  "Original demonstration—not the historical recording"), and a poster-wall observation
  puzzle with made-up posters that unlocks the Record pin. The case can be finished with
  sound off.
- **Save generation 2** (`riffcity.save.v2`, schema 2, `RIFFCITY2:` codes). A 1.0 save is copied
  in once; the exact 1.0 text is archived first and the 1.0 keys are never written or deleted.
  Damaged saves are kept and the player chooses what to load; saves from a newer version are
  never changed or overwritten (also when a newer version saves in another tab). Failed
  writes are reported and never shown as saved. Download a backup file, restore one with a
  preview, and `RIFFCITY1:` codes from 1.0 still load. Saves made by 1.1.0 do not open in Riff City 1.0.
- Deferred: Commander Penny's optional illustrated musical ending. No approved Penny art exists in
  the source and no substitute was drawn, so that ending is not active. Everything else is playable.

## 1.0.0 — 2026-10-18

First release.

- Six complete missions: Block Party, Rooftop Reply, Bass and Harmony, Rhythm Junction,
  Studio Time and the Rooftop Festival.
- The Studio for free creation after each mission, with every tool unlocked after the festival.
- Neighborhood map with soundtracks made from the player's music, three hidden found sounds,
  avatar looks unlocked by missions, crew and glossary.
- Sourced history in four missions: early Bronx DJ practice, the staff, the waltz, the TR-808.
- Local saving with automatic backup, repair of damaged saves, save codes, replay with keep/discard,
  and protected erase.
- All audio synthesized in the browser with Web Audio, scheduled on the audio clock.
