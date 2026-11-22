/* Crate Lane, second case: "Counting in Five". Pure.
   Facts on the cards are limited to what the listed sources support (see docs/SOURCES.md).
   Characters on Crate Lane are invented; the musicians, recordings and events are real.
   It opens after the first case is solved and uses the same notebook pages. */
(function (RC) {
  'use strict';
  const C = RC.model.CASE2;

  const REGISTRY_URL = 'https://www.loc.gov/programs/national-recording-preservation-board/recording-registry/';

  const CARDS = {
    istanbul: {
      id: 'istanbul', kind: 'event', where: 'archive-table', short: 'the Istanbul card (1958)',
      label: 'Istanbul', when: 'March 1958', year: '1958',
      title: 'A rhythm counted in nine',
      by: 'Dave Brubeck on a U.S. State Department tour',
      facts: [['Where', 'Istanbul, Turkey'], ['When', 'March 1958'], ['Counted', 'In nine, grouped 2 + 2 + 2 + 3']],
      notes: ['On the tour, Brubeck heard street musicians playing a rhythm counted in nine.',
        'He later built "Blue Rondo à la Turk" on that rhythm. It opens the quartet\'s 1959 album Time Out.'],
      source: 'Brubeck described this in interviews (University of the Pacific, Brubeck Oral History Project).',
      refs: ['wiki_bluerondo', 'pacific_turkey', 'brubeck_tour1958'],
    },
    take5: {
      id: 'take5', kind: 'recording', where: 'crate', short: 'the "Take Five" card (1959)',
      label: 'Take Five', when: 'Recorded July 1, 1959', year: '1959',
      title: 'Take Five',
      by: 'The Dave Brubeck Quartet',
      facts: [['Label', 'Columbia'], ['Recorded', 'July 1, 1959, in New York'], ['Written by', 'Paul Desmond'], ['Counted', 'In five (5/4), felt as 3 + 2']],
      notes: ['It is on the album Time Out, which the Library of Congress added to the National Recording Registry in 2005.'],
      source: 'Recording details as listed for the Time Out sessions; Registry year from the Library of Congress.',
      refs: ['loc_takefive', 'wiki_takefive', 'wiki_timeout'],
    },
    chart: {
      id: 'chart', kind: 'chart', where: 'counter', short: 'the chart card (1961)',
      label: 'Hit single', when: 'October 1961', year: '1961',
      title: '"Take Five" on the charts',
      by: 'A chart page kept at the shop counter',
      facts: [['Single', 'Released again in May 1961'], ['Highest place', 'No. 25 on the Billboard Hot 100, October 1961']],
      notes: ['It reached the chart about two years after it was recorded.',
        'It is often described as the first jazz single to sell a million copies.'],
      source: 'Chart position as reported in Billboard\'s Hot 100 for October 1961.',
      refs: ['wiki_takefive'],
    },
    quartet: {
      id: 'quartet', kind: 'people', where: 'binder', short: 'the quartet card',
      label: 'The quartet', when: '', year: '',
      title: 'The Dave Brubeck Quartet',
      by: 'An archive card about the four players',
      facts: [['Paul Desmond', 'alto saxophone'], ['Dave Brubeck', 'piano'], ['Eugene Wright', 'bass'], ['Joe Morello', 'drums']],
      notes: ['In 1960 the quartet had a tour booked at 25 colleges in the South. Most of them refused to let the band play with Eugene Wright, who was Black.',
        'Brubeck would not replace him, and those concerts were cancelled.'],
      differ: 'Where sources differ: accounts give 22 or 23 cancelled concerts.',
      source: 'Reported in Brubeck\'s own interviews and in later histories of the quartet.',
      refs: ['daedalus_klotz', 'pacific_band'],
    },
  };

  const EXPLANATIONS = {
    'desmond-wrote': {
      text: 'Paul Desmond wrote "Take Five," and the quartet recorded it counted in five.',
      accurate: true, needs: ['take5'], allows: ['take5', 'quartet'],
    },
    'nine-first': {
      text: 'Before "Take Five" was recorded, Brubeck heard a rhythm counted in nine in Istanbul.',
      accurate: true, needs: ['istanbul', 'take5'], allows: ['istanbul', 'take5', 'chart'],
    },
    'hit-later': {
      text: '"Take Five" became a hit single in 1961, about two years after it was recorded.',
      accurate: true, needs: ['take5', 'chart'], allows: ['istanbul', 'take5', 'chart'],
    },
    'stood-by-wright': {
      text: 'In 1960 Brubeck cancelled concerts rather than replace the quartet\'s bass player, Eugene Wright.',
      accurate: true, needs: ['quartet'], allows: ['quartet', 'take5'],
    },
    'brubeck-wrote': {
      text: 'Dave Brubeck wrote "Take Five."',
      accurate: false, check: ['take5'],
      fix: 'Look at the Take Five card again. Whose name is next to "Written by"? The band is named after Brubeck, but that is a different question.',
    },
    'instant-hit': {
      text: '"Take Five" was a hit the same summer it was recorded.',
      accurate: false, check: ['take5', 'chart'],
      fix: 'Compare the recorded date on the Take Five card with the date on the chart card. How far apart are they?',
    },
    'street-take-five': {
      text: 'The street musicians in Istanbul were playing "Take Five."',
      accurate: false, check: ['istanbul'],
      fix: 'Read the Istanbul card. What did Brubeck hear, and how was it counted? "Take Five" is counted in five, and it was recorded later.',
    },
    'dates-prove-why': {
      text: 'The dates prove the Istanbul trip is why "Take Five" is in five.',
      accurate: false, check: ['istanbul', 'take5'],
      fix: 'Dates show the order things happened, not the reasons. None of these cards says why Paul Desmond wrote a tune in five.',
    },
  };

  const HEADLINES = {
    'counting-five': { text: 'Counting in five', ok: true },
    'five-and-a-hit': { text: 'Five beats to a bar, and a hit', ok: true },
    'one-quartet': { text: 'Four players, one quartet', ok: true },
    'brubeck-topped': { text: 'Brubeck\'s own tune tops the charts', ok: false, check: ['take5', 'chart'],
      fix: 'Two things to check: who wrote the tune (the Take Five card) and how high it went (the chart card).' },
    'always-four': { text: 'Jazz is always counted in four', ok: false, check: ['take5', 'istanbul'],
      fix: 'Compare how the Take Five card and the Istanbul card say the music is counted.' },
  };

  const NAMES = { istanbul: 'the Istanbul card (1958)', take5: 'the Take Five card (1959)', chart: 'the chart card (1961)', quartet: 'the quartet card' };
  const NEED_HINT = {
    istanbul: 'Attach the card about the rhythm Brubeck heard in Istanbul.',
    take5: 'Attach the Take Five card: it has the recorded date, the writer and the count.',
    chart: 'Attach the chart card: it shows when the single became a hit.',
    quartet: 'This statement is about the four players. Attach the quartet card.',
  };
  // Spots on Crate Lane where this case's cards are, and how people describe them.
  const AT = { crate: 'take5', counter: 'chart', 'archive-table': 'istanbul', binder: 'quartet' };
  const HINT = {
    take5: 'the crate out front of the shop', chart: 'the shop counter, through the door',
    istanbul: 'the table at the archive', quartet: 'the binder at the archive',
  };
  const KIND_LABEL = { event: 'Event card', recording: 'Recording card', chart: 'Chart card', people: 'People card' };

  const kase = {
    id: 'five', TITLE: 'Counting in Five', CARDS, EXPLANATIONS, HEADLINES, NAMES, REGISTRY_URL, AT, HINT, KIND_LABEL,
    IDS: C, FEATURABLE: C.CARDS, TL: C.TIMELINE,
    TEXT: {
      timelineHelp: 'Put the three dated cards in time order, earliest first. Choose a card, then choose a place on the timeline. Choose a placed card to move it.',
      timelineOk: '✓ In time order: Istanbul (March 1958), "Take Five" recorded (July 1, 1959), the hit single (October 1961).',
      featureHelp: 'Choose a headline and a card to feature, check the preview, then put it in the window.',
    },
  };
  kase.chip = (id) => [CARDS[id].label, CARDS[id].when || CARDS[id].by];
  kase.when = (id) => CARDS[id].when;
  kase.hint = (id) => HINT[id];
  kase.cardTitle = (id) => KIND_LABEL[CARDS[id].kind];

  // ---------- Rules (pure functions of the case state) ----------
  kase.checkTimeline = (cs) => {
    const t = cs.timeline;
    const filled = t.every(Boolean);
    const right = filled && t.every((id, i) => id === C.ORDER[i]);
    let hint = '';
    if (!filled) hint = 'Place all three dated cards on the timeline.';
    else if (!right) hint = t[0] !== 'istanbul' ? 'Which card has the earliest date? Check the year on each card.'
      : 'Compare the Take Five card and the chart card: 1959 comes before 1961.';
    return { filled, right, hint };
  };

  kase.checkExplanation = (cs) => {
    const e = EXPLANATIONS[cs.explanation];
    if (!e) return { ok: false, hint: 'Pick a statement for the window.' };
    if (!e.accurate) return { ok: false, inaccurate: true, hint: e.fix, check: e.check };
    const missing = e.needs.filter((id) => !cs.attached.includes(id));
    const extra = cs.attached.filter((id) => !e.allows.includes(id));
    if (missing.length) return { ok: false, hint: NEED_HINT[missing[0]], missing };
    if (extra.length) return { ok: false, hint: 'The ' + NAMES[extra[0]].replace(/^the /, '') + ' doesn\'t speak to this statement. Take it off, or pick a different statement.', extra };
    return { ok: true, hint: '' };
  };

  kase.checkHeadline = (id) => {
    const h = HEADLINES[id];
    if (!h) return { ok: false, hint: 'Choose a headline for the window.' };
    return h.ok ? { ok: true, hint: '' } : { ok: false, hint: h.fix, check: h.check };
  };

  kase.readiness = (cs) => {
    const allFound = C.CARDS.every((id) => cs.evidence.includes(id));
    const tl = kase.checkTimeline(cs);
    const ex = kase.checkExplanation(cs);
    const hl = kase.checkHeadline(cs.headline);
    const feat = C.CARDS.includes(cs.featured) && cs.evidence.includes(cs.featured);
    return {
      items: [
        { id: 'evidence', label: 'Find all four cards', met: allFound, hint: allFound ? '' : 'Found ' + cs.evidence.length + ' of 4. Look around the shop and the archive.' },
        { id: 'timeline', label: 'Put the three dated cards in time order', met: tl.right, hint: tl.hint },
        { id: 'explain', label: 'Back up one statement with evidence', met: ex.ok, hint: ex.hint },
        { id: 'headline', label: 'Choose an accurate headline', met: hl.ok, hint: hl.hint },
        { id: 'featured', label: 'Choose a card to feature', met: feat, hint: feat ? '' : 'Pick one of the four cards.' },
      ],
      ready: allFound && tl.right && ex.ok && hl.ok && feat,
    };
  };

  kase.install = (cs, now) => {
    if (!kase.readiness(cs).ready) return false;
    cs.installed = { headline: cs.headline, featured: cs.featured, explanation: cs.explanation };
    cs.shown = true;
    if (!cs.completedAt) cs.completedAt = now || Date.now();
    return true;
  };
  kase.isComplete = (cs) => Number.isFinite(cs.completedAt) && Boolean(cs.installed);
  kase.isOpen = (cs) => Boolean(cs.opened);

  // Validate a stored case object. Unknown or invalid values are counted in `fixed`.
  // `firstSolved` is whether the first case is solved: the second cannot be open before it.
  kase.repair = (raw, firstSolved) => {
    const t = RC.model.newCase2();
    let fixed = 0;
    if (raw === undefined) return { cs: t, fixed: 0 };
    const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
    if (!isObj(raw)) return { cs: t, fixed: 1 };
    const known = Object.keys(t);
    Object.keys(raw).forEach((k) => { if (!known.includes(k)) fixed++; });
    ['opened', 'shown', 'demoHeard'].forEach((k) => { if (typeof raw[k] === 'boolean') t[k] = raw[k]; else if (raw[k] !== undefined) fixed++; });
    const idList = (k, allowed) => {
      if (raw[k] === undefined) return;
      if (!Array.isArray(raw[k])) { fixed++; return; }
      const seen = [];
      raw[k].forEach((x) => { if (allowed.includes(x) && !seen.includes(x)) seen.push(x); else fixed++; });
      t[k] = seen;
    };
    idList('talked', C.PEOPLE);
    idList('evidence', C.CARDS);
    idList('attached', C.CARDS);
    t.attached = t.attached.filter((id) => t.evidence.includes(id));
    if (raw.timeline !== undefined) {
      const tl = raw.timeline;
      if (Array.isArray(tl) && tl.length === 3) {
        const used = [];
        t.timeline = tl.map((x) => {
          if (x === null) return null;
          if (C.TIMELINE.includes(x) && !used.includes(x) && t.evidence.includes(x)) { used.push(x); return x; }
          fixed++;
          return null;
        });
      } else fixed++;
    }
    const oneOf = (k, allowed) => { if (raw[k] === null || raw[k] === undefined) return; if (allowed.includes(raw[k])) t[k] = raw[k]; else fixed++; };
    oneOf('explanation', C.EXPLANATIONS);
    oneOf('headline', C.HEADLINES);
    oneOf('featured', C.CARDS);
    if (raw.installed !== null && raw.installed !== undefined) {
      const i = raw.installed;
      const valid = isObj(i) && HEADLINES[i.headline] && HEADLINES[i.headline].ok && C.CARDS.includes(i.featured) &&
        EXPLANATIONS[i.explanation] && EXPLANATIONS[i.explanation].accurate && Object.keys(i).length === 3;
      if (valid) t.installed = { headline: i.headline, featured: i.featured, explanation: i.explanation };
      else fixed++;
    }
    if (raw.completedAt !== null && raw.completedAt !== undefined) {
      if (Number.isFinite(raw.completedAt) && raw.completedAt > 0) t.completedAt = raw.completedAt;
      else fixed++;
    }
    if (t.completedAt && !t.installed) {
      t.installed = { headline: 'counting-five', featured: 'take5', explanation: 'desmond-wrote' };
      fixed++;
    }
    if (t.installed && !t.completedAt) { t.completedAt = Date.now(); fixed++; }
    if (t.shown && !t.installed) { t.shown = false; fixed++; }
    // A solved or started second case means the player opened it.
    if (!t.opened && (t.completedAt || t.evidence.length || t.talked.length)) { t.opened = true; fixed++; }
    // The second case opens only after the first: reset anything recorded before that.
    if (t.opened && !firstSolved) { fixed++; return { cs: RC.model.newCase2(), fixed }; }
    return { cs: t, fixed };
  };

  kase.summary = (cs) => {
    if (kase.isComplete(cs)) return 'Counting in Five solved; window headline: "' + HEADLINES[cs.installed.headline].text + '"';
    if (cs.evidence.length) return 'Counting in Five in progress: ' + cs.evidence.length + ' of 4 cards found';
    return cs.opened ? 'Counting in Five started' : 'Counting in Five not started';
  };

  RC.kase2 = kase;
})(globalThis.RC || (globalThis.RC = {}));
