# Riff City

Private development repository for Riff City.

The accepted runnable v1.4.1 source snapshot will be checkpointed here with its file hashes. The current game saves are outside this repository.

GPT owns scope and continuity. Claude Code builds one authorized playable outcome. Vibe checks a pinned commit independently. Each return must state the source commit, build, actual tests, remaining gaps, next action and exact recipient. Put the complete prompt or download locator at the bottom, followed by the project code and revision and “This goes to [recipient].”

Setup work authorizes repository and chat links. Game changes, deployment, public sharing and purchases require their current applicable authority. Retain the original builds, existing saves and current project holds.

## Source checkpoint: v1.7.0 (RCv32, 2026-11-11)

- Branch `setup/riff-city-v1.7-source`, rooted on `main` e72f7ed276e0341b0904c482cba0e496a2ac5bef. Not merged.
- Source commit: `1945b03655cdb5334c7114e75e49ec863ab184b5` (complete v1.7.0 source tree; per-file SHA-256 in `SOURCE-CHECKPOINT-v1.7.0.json`).
- Package: `riff-city-v1.7.0-source.zip`, SHA-256 a37ef487c4f601d51724d4aaae135cafded5634b7d1a008aeb838847abbf0b4c; web package `riff-city-v1.7.0-web.zip`, SHA-256 d2a0c185b053a242d993997f0c1206be2e076b3055ed58f23f5fd2792bd0663d. Build `1.7.0+80554a89`.
- Credited tests: 2026-11-10 on that build, unit 74/74 and browser 71/71 (Linux, Node 22, headless Chromium). Not retested for this checkpoint. No real-device, Safari or human playtest.
- The repository root still holds the v1.4.1 single-file snapshot (`index.html`); the v1.7.0 game is `dist/standalone/` (built from `src/` with `node tools/build.mjs`).
- Deployed: only 1.0.0 as a private claude.ai Artifact. 1.1.0 to 1.7.0 are unpublished.
- Holds unchanged: city/microphone/Penny's ending, no deployment or public release, no Juno or Penny storyline changes.

## Linked development chats — verified setup 2026-11-11

- GPT Work: https://chatgpt.com/c/6ad3f55c-8b88-83e8-8de4-95782dc261d9
- Claude Code: https://claude.ai/code/session_013sWazXqJMm22ASDDEjj8YE
- Vibe Code: https://chat.mistral.ai/code/01a1b2d2-6274-7558-92ea-ff2017b9c6c0/01a1cad6-4921-7641-b6f7-0a56d3d1bbb3
- Authoritative candidate source: `setup/riff-city-v1.7-source` at `89d8d29c6a13a1280c892d1ba58422a64ba77c84`.
- Playable entry: `dist/standalone/index.html`.
- Next: Jason plays Block Party and the Crate Lane opening, noting one fun and one confusing moment. Keep city expansion, microphone and Penny ending holds.

All three chats have the installed VG WORKFLOWv2. Source/hash checks during setup are not gameplay, security, device or human-playtest passes. Preserve originals and saves. No implementation, merge, deployment, public sharing or spending starts from this receipt. Routine individual-game reports stay with the owner and Master Games, not HUB.

## Working branch: 1.7.1 phone polish (2026-11-15)

- Branch `claude/riff-city-1.8-polish`, from `setup/riff-city-v1.7-source` at feba5f0. Not merged.
- Requested by Jason directly ("improve this in any way") while the GPT owner chat was unavailable.
- Build `1.7.1+c7b26b22`: unit 74/74 and browser 73/73 (Linux, Node 22, headless Chromium). No device,
  Safari or human playtest. No gameplay or content change; holds unchanged; nothing deployed.
- Playable entry on this branch: `dist/standalone/index.html`.
- 1.7.2 (same branch): arcade goals before the work on phones. Build `1.7.2+c07539ce`: unit 74/74,
  browser 74/74 (headless Chromium). No device or human playtest.

## 1.8.0 on Jason's computer (2026-11-21)

- Development moved from the cloud session to a local clone (RCv35/RCv36). Jason asked for the planned levels and features; GPT owner chat ranked them (RCv39).
- Built: five 6/8 and 7/8 levels, four key levels, Studio song codes, printable teacher guide. Bell-pattern level held (needs a sourced transcription). Build `1.8.0+c9297170`.
- Tests: unit 79/79; browser 77/79 on a busy PC, the two timing failures passed on rerun (15/15). No device, Safari, listening or human playtest.
- Vibe independent review (RCv41/RCv42): two fixes applied (honest backup wording when storage is not writable; clearer 6/8-7/8 goal label); two findings checked and not bugs (steps are bar-relative; 39 was the 1.7.2 level count). Build `1.8.0+8f109a8f`: unit 79/79, browser 80/80.
- GPT RCv44: 1.8.0 is feature-complete for the playtest; song import must never replace without a recoverable copy. Done: listen-only when the browser is not saving; current song saved and copied before replacing; e2e test restores it. Playtest candidate `1.8.0+285104de`: unit 79/79, 1.8 browser tests 6/6, save tests 10/10 (full browser suite not rerun on this build).
- Committed locally on `claude/riff-city-1.8-polish`; not pushed, merged or published. Holds unchanged.

## 1.8.1 bug fixes (2026-11-22)

- Jason: "Fix them now" after a read-only audit (RCv48). Fixed: undo copy overwritten by the rolling backup; stale second tab overwriting newer progress; Rooftop octave checks; tempo kept in three missions; arcade Next; keys behind dialogs; Studio Beats tab; kick resync; erase message; Time Out link; March 1958 source.
- Vibe check RCv49/RCv50: verdict "fix first" on two findings; both checked and shown not to be bugs by unit tests (see docs/TESTING.md). One comment added.
- Build `1.8.1+725c6738`: unit 83/83; browser 81/81 on `1.8.1+5a93869d` (comment-only difference), 1.8 browser tests 7/7 on the final build. Committed locally; not pushed. Four-venue plan still waits for Jason's playtest confirmation.
