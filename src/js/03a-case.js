/* Crate Lane case content and rules: "The Song That Came Back". Pure.
   Facts on the cards are limited to what the cited sources support (see docs/SOURCES.md).
   Characters on Crate Lane are invented; the recordings and the essay are real. */
(function (RC) {
  'use strict';
  const C = RC.model.CASE;

  const SMITH_URL = 'https://www.loc.gov/static/programs/national-recording-preservation-board/documents/BlueMoonOfKentuky_Smith.pdf';
  const REGISTRY_URL = 'https://loc.gov/loc/lcib/0401/nrr-02.html';

  const CARDS = {
    columbia: {
      id: 'columbia', kind: 'recording', where: 'crate', short: 'Columbia, 1946',
      title: 'Blue Moon of Kentucky',
      artist: 'Bill Monroe and his Blue Grass Boys',
      label: 'Columbia',
      recorded: 'September 16, 1946',
      year: '1946',
      count: 'three',
      countText: 'Counted in three: a slow waltz.',
      notes: ['Bill Monroe wrote the song.', 'Of these three recordings, this is the earliest.'],
    },
    sun: {
      id: 'sun', kind: 'recording', where: 'archive', short: 'Sun, July 1954',
      title: 'Blue Moon of Kentucky',
      artist: 'Elvis Presley, Scotty Moore and Bill Black',
      label: 'Sun',
      recorded: 'July 1954',
      year: '1954',
      count: 'four',
      countText: 'Counted in four: an upbeat arrangement.',
      notes: ['The trio took Monroe\'s slow waltz and played it in four.'],
    },
    decca: {
      id: 'decca', kind: 'recording', where: 'counter', short: 'Decca, Sept. 1954',
      title: 'Blue Moon of Kentucky',
      artist: 'Bill Monroe and his Blue Grass Boys',
      label: 'Decca',
      recorded: 'September 4, 1954',
      year: '1954',
      count: 'three-four',
      countText: 'Starts as a waltz in three, then changes into four.',
      notes: ['Monroe recorded his own song again, almost eight years after the Columbia recording.'],
    },
    smith: {
      id: 'smith', kind: 'source', where: 'binder', short: 'Smith essay',
      title: 'Essay on "Blue Moon of Kentucky"',
      author: 'Richard D. Smith',
      publisher: 'Library of Congress, National Recording Registry',
      says: [
        'Bill Monroe wrote "Blue Moon of Kentucky."',
        'The essay describes Monroe\'s September 1954 recording as responding to Presley\'s hit.',
        'The Registry selected Monroe\'s recording of the song in its 2002 selections, announced in 2003.',
      ],
      links: [{ text: 'Read Richard D. Smith\'s essay (Library of Congress)', url: SMITH_URL },
        { text: 'Library of Congress announcement of the 2002 Registry selections', url: REGISTRY_URL }],
    },
  };

  const EXPLANATIONS = {
    'came-back-in-four': {
      text: 'Monroe first recorded the song as a waltz in three. In 1954 it came back counted in four.',
      accurate: true, needs: ['columbia', 'sun'], allows: ['columbia', 'sun', 'decca'],
    },
    'monroe-again': {
      text: 'Later in 1954, after the trio\'s July recording, Monroe recorded the song again, starting in three and changing into four.',
      accurate: true, needs: ['sun', 'decca'], allows: ['columbia', 'sun', 'decca'],
    },
    'essay-response': {
      text: 'Richard D. Smith\'s essay describes Monroe\'s 1954 recording as responding to Presley\'s hit.',
      accurate: true, needs: ['smith'], allows: ['smith', 'sun', 'decca'],
    },
    'presley-wrote': {
      text: 'Elvis Presley wrote the song, and Monroe recorded it later.',
      accurate: false, check: ['columbia', 'smith'],
      fix: 'Look again at the Columbia card and the essay. Who wrote the song, and when is the earliest of these recordings?',
    },
    'monroe-first-1954': {
      text: 'Monroe\'s 1954 recording came first, and the trio followed it.',
      accurate: false, check: ['sun', 'decca'],
      fix: 'Compare the recorded dates on the Sun card and the Decca card. Which one was recorded first in 1954?',
    },
    'dates-prove-why': {
      text: 'The recording dates prove why Monroe changed his arrangement.',
      accurate: false, check: ['smith'],
      fix: 'Dates show the order things happened, not the reasons. Which piece of evidence talks about a reason, and whose view is it?',
    },
  };

  const HEADLINES = {
    'three-arrangements': { text: 'One song, three arrangements', ok: true },
    'came-back': { text: 'The song that came back', ok: true },
    'earliest-of-three': { text: 'Who recorded it first? The earliest of these three', ok: true },
    'elvis-wrote': { text: 'Elvis wrote a bluegrass classic', ok: false, check: ['columbia', 'smith'], fix: 'Check who wrote the song: the Columbia card and the essay both say.' },
    'same-every-time': { text: 'Same song, same beat, every time', ok: false, check: ['columbia', 'sun', 'decca'], fix: 'Compare how each recording card says the song is counted.' },
  };

  const NAMES = { columbia: 'the Columbia card (1946)', sun: 'the Sun card (July 1954)', decca: 'the Decca card (September 1954)', smith: 'the essay card' };
  const NEED_HINT = {
    columbia: 'Attach the card that shows the song as a waltz in three.',
    sun: 'Attach the card for the trio\'s recording in four.',
    decca: 'Attach the card for Monroe\'s second recording.',
    smith: 'This statement is about what the essay says. Attach the essay card.',
  };

  const kase = { CARDS, EXPLANATIONS, HEADLINES, NAMES, SMITH_URL, REGISTRY_URL };

  // ---------- Presentation shared with the second case (03c-case2.js) ----------
  kase.id = 'blue';
  kase.TITLE = 'The Song That Came Back';
  kase.IDS = C;
  kase.FEATURABLE = C.RECORDINGS;
  kase.TL = C.RECORDINGS;
  kase.AT = { crate: 'columbia', counter: 'decca', 'archive-table': 'sun', binder: 'smith' };
  kase.TEXT = {
    timelineHelp: 'Put the three recordings in the order they were recorded. Choose a card, then choose a place on the timeline. Choose a placed card to move it.',
    timelineOk: '✓ In recorded order: Columbia (1946), Sun (July 1954), Decca (September 1954).',
    featureHelp: 'Choose a headline and a recording card to feature, check the preview, then put it in the window.',
  };
  kase.chip = (id) => (CARDS[id].kind === 'source' ? ['Essay', CARDS[id].author] : [CARDS[id].label, CARDS[id].recorded]);
  kase.when = (id) => 'Recorded ' + CARDS[id].recorded;
  kase.hint = (id) => ({ columbia: 'the crate out front of the shop', decca: 'the shop counter, through the door', sun: 'the table at the archive', smith: 'the binder at the archive' })[id];
  kase.cardTitle = (id) => (CARDS[id].kind === 'source' ? 'Supporting source' : 'Recording card');

  // ---------- Rules (pure functions of the town state) ----------
  kase.has = (town, id) => town.evidence.includes(id);
  kase.recordingsFound = (town) => C.RECORDINGS.filter((id) => town.evidence.includes(id));

  // Timeline check: every slot filled, and in recorded order.
  kase.checkTimeline = (town) => {
    const t = town.timeline;
    const filled = t.every(Boolean);
    const right = filled && t.every((id, i) => id === C.ORDER[i]);
    let hint = '';
    if (!filled) hint = 'Place all three recording cards on the timeline.';
    else if (!right) {
      const wrong = t.findIndex((id, i) => id !== C.ORDER[i]);
      if (t[0] !== 'columbia') hint = 'Which card has the earliest recorded date? Check the year on each card.';
      else hint = 'Two recordings are from 1954. Compare their recorded dates: July comes before September.';
      if (wrong < 0) hint = '';
    }
    return { filled, right, hint };
  };

  // Explanation check: an accurate statement with the right evidence attached.
  kase.checkExplanation = (town) => {
    const e = EXPLANATIONS[town.explanation];
    if (!e) return { ok: false, hint: 'Pick a statement for the window.' };
    if (!e.accurate) return { ok: false, inaccurate: true, hint: e.fix, check: e.check };
    const missing = e.needs.filter((id) => !town.attached.includes(id));
    const extra = town.attached.filter((id) => !e.allows.includes(id));
    if (missing.length) return { ok: false, hint: NEED_HINT[missing[0]], missing };
    if (extra.length) return { ok: false, hint: 'The ' + NAMES[extra[0]].replace(/^the /, '') + ' doesn\'t speak to this statement. Take it off, or pick a different statement.', extra };
    return { ok: true, hint: '' };
  };

  kase.checkHeadline = (id) => {
    const h = HEADLINES[id];
    if (!h) return { ok: false, hint: 'Choose a headline for the window.' };
    return h.ok ? { ok: true, hint: '' } : { ok: false, hint: h.fix, check: h.check };
  };

  // Everything the display needs before it can go in the window.
  kase.readiness = (town) => {
    const allFound = C.CARDS.every((id) => town.evidence.includes(id));
    const tl = kase.checkTimeline(town);
    const ex = kase.checkExplanation(town);
    const hl = kase.checkHeadline(town.headline);
    const feat = C.RECORDINGS.includes(town.featured);
    return {
      items: [
        { id: 'evidence', label: 'Find all four pieces of evidence', met: allFound, hint: allFound ? '' : 'Found ' + town.evidence.length + ' of 4. Look around the shop and the archive.' },
        { id: 'timeline', label: 'Put the three recordings in recorded order', met: tl.right, hint: tl.hint },
        { id: 'explain', label: 'Back up one statement with evidence', met: ex.ok, hint: ex.hint },
        { id: 'headline', label: 'Choose an accurate headline', met: hl.ok, hint: hl.hint },
        { id: 'featured', label: 'Choose a recording card to feature', met: feat, hint: feat ? '' : 'Pick one of the three recording cards.' },
      ],
      ready: allFound && tl.right && ex.ok && hl.ok && feat,
    };
  };

  // Install the display. Completion is recorded only the first time.
  kase.install = (town, now) => {
    if (!kase.readiness(town).ready) return false;
    town.installed = { headline: town.headline, featured: town.featured, explanation: town.explanation };
    if (!town.completedAt) town.completedAt = now || Date.now();
    return true;
  };
  kase.isComplete = (town) => Number.isFinite(town.completedAt) && Boolean(town.installed);

  // Validate a stored town object. Unknown or invalid values are reported in `fixed`.
  kase.repairTown = (raw) => {
    const t = RC.model.newTown();
    let fixed = 0;
    if (raw === undefined) return { town: t, fixed: 0 };
    const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
    if (!isObj(raw)) return { town: t, fixed: 1 };
    const known = Object.keys(t);
    Object.keys(raw).forEach((k) => { if (!known.includes(k)) fixed++; });
    const bool = (k) => { if (typeof raw[k] === 'boolean') t[k] = raw[k]; else if (raw[k] !== undefined) fixed++; };
    ['arrived', 'noticed', 'demoHeard'].forEach(bool);
    const idList = (k, allowed, max) => {
      if (raw[k] === undefined) return;
      if (!Array.isArray(raw[k])) { fixed++; return; }
      const seen = [];
      raw[k].forEach((x) => { if (allowed.includes(x) && !seen.includes(x) && seen.length < max) seen.push(x); else fixed++; });
      t[k] = seen;
    };
    idList('talked', C.PEOPLE, C.PEOPLE.length);
    idList('evidence', C.CARDS, C.CARDS.length);
    idList('observed', C.POSTER_DETAILS, C.POSTER_DETAILS.length);
    idList('attached', C.CARDS, C.CARDS.length);
    t.attached = t.attached.filter((id) => t.evidence.includes(id));
    if (raw.timeline !== undefined) {
      const tl = raw.timeline;
      if (Array.isArray(tl) && tl.length === 3) {
        const used = [];
        t.timeline = tl.map((x) => {
          if (x === null) return null;
          if (C.RECORDINGS.includes(x) && !used.includes(x) && t.evidence.includes(x)) { used.push(x); return x; }
          fixed++;
          return null;
        });
      } else fixed++;
    }
    const oneOf = (k, allowed) => { if (raw[k] === null || raw[k] === undefined) return; if (allowed.includes(raw[k])) t[k] = raw[k]; else fixed++; };
    oneOf('explanation', C.EXPLANATIONS);
    oneOf('headline', C.HEADLINES);
    oneOf('featured', C.RECORDINGS);
    if (raw.installed !== null && raw.installed !== undefined) {
      const i = raw.installed;
      const valid = isObj(i) && HEADLINES[i.headline] && HEADLINES[i.headline].ok && C.RECORDINGS.includes(i.featured) &&
        EXPLANATIONS[i.explanation] && EXPLANATIONS[i.explanation].accurate && Object.keys(i).length === 3;
      if (valid) t.installed = { headline: i.headline, featured: i.featured, explanation: i.explanation };
      else fixed++;
    }
    if (raw.completedAt !== null && raw.completedAt !== undefined) {
      if (Number.isFinite(raw.completedAt) && raw.completedAt > 0) t.completedAt = raw.completedAt;
      else fixed++;
    }
    // A completed case always has a display in the window.
    if (t.completedAt && !t.installed) {
      t.installed = { headline: 'three-arrangements', featured: 'columbia', explanation: 'came-back-in-four' };
      fixed++;
    }
    if (t.installed && !t.completedAt) { t.completedAt = Date.now(); fixed++; }
    return { town: t, fixed };
  };

  // Short summary used by the restore preview.
  kase.summary = (town) => {
    if (kase.isComplete(town)) return 'Crate Lane case solved; window headline: "' + HEADLINES[town.installed.headline].text + '"';
    if (town.evidence.length) return 'Crate Lane case in progress: ' + town.evidence.length + ' of 4 pieces of evidence found';
    return town.arrived ? 'Crate Lane visited; case not started' : 'Crate Lane not visited yet';
  };

  RC.kase = kase;
})(globalThis.RC || (globalThis.RC = {}));
