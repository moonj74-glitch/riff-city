/* Story threads between places: who is talking about you around Riff City, crew profile
   cards, and links from finished missions to the arcade. All characters are invented. */
(function (RC) {
  'use strict';
  const { h } = RC.ui;
  const M = RC.model;

  // The next person who wants to see you, by the next unfinished mission.
  const NEXT = {
    block: ['dee', 'The speakers are hooked up and the whole Block is just standing around. Come help me build a groove!'],
    rooftop: ['rosa', 'I could hear your groove all the way up on the roof. Come up! I have a call that needs an answer.'],
    laundromat: ['mo', 'Your melody floats nicely. Now it needs a floor to stand on. I am at Spin Cycle: bring your ears.'],
    junction: ['ines', 'My students heard your bass line through the laundromat window. Come to Junction Hall. We count in threes and fours here.'],
    studio: ['sam', 'Beats, melody, chords, meter: you have all the pieces. Come to Echo Studio and we will turn them into a song.'],
    festival: ['dee', 'The festival is on the roof and the whole crew is playing. Guess who is headlining? You.'],
  };
  const AFTER = [
    ['dee', 'The whole neighborhood is still humming your song. What are you making next?'],
    ['rosa', 'I keep catching people on the stairs singing your answer to my call.'],
    ['mo', 'The dryers at Spin Cycle have never sounded so in time.'],
    ['ines', 'My Thursday class asked for "the one from the festival" again.'],
    ['sam', 'Come by the Studio any time. The tape is always rolling.'],
  ];

  const story = {};
  // Lines for the map: the main thread first, then what else is going on.
  story.lines = (st) => {
    const out = [];
    const next = M.MISSIONS.find((id) => !st.progress.done[id]);
    if (next) out.push({ who: NEXT[next][0], text: NEXT[next][1], main: true });
    else out.push(Object.assign({ main: true }, (([who, text]) => ({ who, text }))(AFTER[Math.floor((st.updatedAt || 0) / 60000) % AFTER.length])));
    const t = st.town;
    const c2 = st.case2;
    if (RC.kase.isComplete(t) && RC.kase2.isComplete(c2)) out.push({ who: 'sam', text: 'Two windows, two stories. People on Crate Lane are counting to five out loud now.' });
    else if (RC.kase.isComplete(t) && c2.opened) out.push({ who: 'sam', text: 'The "Take Five" window is waiting. ' + c2.evidence.length + ' of 4 cards found so far.' });
    else if (RC.kase.isComplete(t)) out.push({ who: 'sam', text: 'People keep stopping at the record shop window. Come by Crate Lane: I have an idea for the next one.' });
    else if (t.evidence.length) out.push({ who: 'sam', text: 'You are onto something at Crate Lane. ' + t.evidence.length + ' of 4 cards found so far.' });
    else out.push({ who: 'sam', text: 'Something is going on at Crate Lane Records. The window display is empty and everybody has a theory.' });
    const A = RC.arcade;
    const open = A.CABINETS.filter((c) => A.cabinetOpen(st, c));
    const waiting = A.LEVELS.filter((l) => A.isOpen(st, l) && !st.arcade.done[l.id]).length;
    if (!open.length && !A.doneCount(st.arcade)) out.push({ who: 'juno', text: 'A few games at the Riff Arcade are free play right now. The other cabinets plug in as you finish missions.' });
    else if (waiting) out.push({ who: 'juno', text: waiting + ' level' + (waiting === 1 ? ' is' : 's are') + ' waiting at the Riff Arcade.' });
    else if (A.doneCount(st.arcade) === A.LEVELS.length) out.push({ who: 'juno', text: 'You cleared every cabinet in the arcade. I am building more. Probably.' });
    else out.push({ who: 'juno', text: 'You cleared every cabinet that is plugged in. The next one plugs in after your next mission.' });
    return out;
  };

  // Crew profiles: invented characters, consistent with what they say in their missions.
  story.PROFILES = {
    dee: { place: 'The Block', bio: 'Runs the speakers on the Block and never starts a party without checking the bass first. Also runs the DJ workshop, where the history is real even though Dee is not.',
      taught: 'Pulse, beats and bars, the backbeat, loops and arrangement.', quote: 'Count it out loud. The grid is just counting you can see.', cab: 'beat' },
    rosa: { place: 'The Rooftop', bio: 'Keyboard player. Practices on the Rooftop because the neighbors asked her to, and answers every melody she hears.',
      taught: 'Pitch, note names, the staff, steps and leaps, call and response.', quote: 'Sing it before you write it.', cab: 'melody' },
    mo: { place: 'Spin Cycle Laundromat', bio: 'Bass player. Says bass is the floor everybody stands on, and claims the dryers keep perfect time.',
      taught: 'The bass line\'s job, triads, chord changes, the tonic and progressions.', quote: 'Find the root, and the bass knows where to stand.', cab: 'harmony' },
    ines: { place: 'Junction Hall', bio: 'Dance teacher. Can tell threes from fours before the first bar is over, and teaches the waltz on Thursdays.',
      taught: 'Meter in 3 and 4, the waltz, other ways of grouping beats, and syncopation.', quote: 'Feel where your feet want to land.', cab: 'meter' },
    sam: { place: 'Echo Studio', bio: 'Recording engineer at Echo Studio and a serious record collector. Hangs around Crate Lane Records more than anyone else.',
      taught: 'Timbre, synthesis and decay, dynamics, texture and song sections.', quote: 'Listen to how a sound starts and how it fades.', cab: 'sound' },
    juno: { place: 'Riff Arcade', bio: 'Rescues old arcade cabinets and rewires them to play music. Learned to read notes from cabinet manuals. Wears her spare visor on her head, just in case.',
      taught: 'Short challenges in every cabinet, and the Note Reader.', quote: 'No coins, no timers, no game over.', cab: 'reader' },
  };
  story.showProfile = (who) => {
    const p = story.PROFILES[who];
    const m = who === 'juno' ? RC.arcadeUI.JUNO : RC.ui.MENTORS[who];
    const cab = RC.arcade.cabinet(p.cab);
    const face = who === 'juno'
      ? RC.ui.svg(`<svg class="portrait juno" viewBox="-36 -176 72 80" width="96" height="107" aria-hidden="true">${RC.townArt.defs()}${RC.townArt.comicFigure(m.look)}</svg>`)
      : RC.ui.portrait(who, 96);
    RC.ui.dialog({
      title: m.name,
      body: h('div.profile', h('div.profile-face', face),
        h('div', h('p.eyebrow', m.role + ' · ' + p.place),
          h('p', p.bio),
          h('p', h('b', 'Taught you: '), p.taught),
          h('blockquote', '"' + p.quote + '"'),
          h('p.small.muted', 'In the Riff Arcade: the ' + cab.title + ' cabinet. Invented Riff City character.'))),
      actions: [h('button.btn.primary', { type: 'button', onclick: () => RC.ui.closeDialog() }, 'Close')],
    });
  };
  // The map's "Around town" block.
  story.block = (st) => {
    const lines = story.lines(st);
    const name = (who) => (who === 'juno' ? 'Juno' : RC.ui.MENTORS[who].name);
    const face = (who) => (who === 'juno'
      ? RC.ui.svg(`<svg class="portrait juno" viewBox="-36 -176 72 80" width="36" height="40" aria-hidden="true">${RC.townArt.defs()}${RC.townArt.comicFigure(RC.arcadeUI.JUNO.look)}</svg>`)
      : RC.ui.portrait(who, 36));
    return h('div.side-block.around-town', h('h3', 'Around town'),
      h('ul.town-talk', lines.map((l) => h('li' + (l.main ? '.main' : ''), face(l.who), h('p', h('b', name(l.who) + ': '), l.text)))));
  };
  // What the mentor says when you visit a finished place. The first line whose condition
  // holds is used, so later progress brings new remarks that mention the rest of the cast.
  const done = (st, id) => Boolean(st.progress.done[id]);
  const cabCleared = (st, cab) => RC.arcade.LEVELS.some((l) => l.cab === cab && st.arcade.done[l.id]);
  const VISIT = {
    block: [
      [(st) => done(st, 'festival'), 'Every block party from now on starts with your track. That is the rule now.'],
      [(st) => cabCleared(st, 'beat'), 'Juno says you have been on the Beat Machine. Bring those grooves back to the Block.'],
      [(st) => done(st, 'rooftop'), 'Rosa says your answer is stuck in her head. It is stuck in mine too.'],
      [() => true, 'The Block is still bouncing to your arrangement. Turn it up!'],
    ],
    rooftop: [
      [(st) => RC.kase.isComplete(st.town), 'Sam told me about your record shop display. One song, many forms. I love that.'],
      [(st) => done(st, 'laundromat'), 'Mo put chords under our call and response. It sounds like a real song now.'],
      [() => true, 'The pigeons have started bobbing to your melody. I am not joking.'],
    ],
    laundromat: [
      [(st) => done(st, 'studio'), 'Sam came by to record the dryers for your song. I am still not sure he was kidding.'],
      [(st) => done(st, 'junction'), 'Ines tried to waltz to my bass line. It did not go well. She says it was my fault.'],
      [() => true, 'Closing time sounds better with your progression. The dryers agree.'],
    ],
    junction: [
      [(st) => done(st, 'festival'), 'You headlined, and my dancers were right at the front.'],
      [(st) => done(st, 'studio'), 'Sam wants to record my class stomping in threes. We have been practicing.'],
      [() => true, 'My Thursday class still counts your waltz: one two three, one two three.'],
    ],
    studio: [
      [(st) => RC.kase.isComplete(st.town), 'Your window display at Crate Lane is the best thing on that street. Do not tell the shop I said so.'],
      [(st) => !st.town.evidence.length, 'When you have a minute, go look at the window of Crate Lane Records. Something is up.'],
      [() => true, 'Your song is still on the big speakers. I keep hearing new things in it.'],
    ],
    festival: [
      [(st) => RC.arcade.doneCount(st.arcade) === RC.arcade.LEVELS.length, 'You cleared the whole arcade too? Juno is going to need a bigger prize shelf.'],
      [() => true, 'The roof is still shaking. Thank you for headlining.'],
    ],
  };
  story.visitLine = (id, st) => {
    const list = VISIT[id];
    if (!list) return null;
    const hit = list.find(([cond]) => { try { return cond(st); } catch (e) { return false; } });
    return hit ? hit[1] : null;
  };
  story.VISIT = VISIT;

  // The arcade cabinet a finished mission plugs in, if any.
  story.cabinetFor = (missionId) => RC.arcade.CABINETS.filter((c) => c.unlock === missionId);

  RC.story = story;
})(globalThis.RC || (globalThis.RC = {}));
