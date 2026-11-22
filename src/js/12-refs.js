/* Sources for the history content. Each history card lists the ids it relies on.
   See docs/SOURCES.md for what each source was used to support. */
(function (RC) {
  'use strict';
  RC.REFS = {
    loc_takefive: { title: 'Song Stories: Time Out for "Take Five"', pub: 'Library of Congress, NLS Music Notes, May 2020', url: 'https://blogs.loc.gov/nls-music-notes/2020/05/song-stories-time-out-for-take-five/' },
    wiki_takefive: { title: 'Take Five', pub: 'Wikipedia (recording date, writer, chart position)', url: 'https://en.wikipedia.org/wiki/Take_Five' },
    wiki_timeout: { title: 'Time Out (album)', pub: 'Wikipedia (sessions, National Recording Registry 2005)', url: 'https://en.wikipedia.org/wiki/Time_Out_(Dave_Brubeck_Quartet_album)' },
    wiki_bluerondo: { title: 'Blue Rondo à la Turk', pub: 'Wikipedia (the 1958 Istanbul story, 2+2+2+3)', url: 'https://en.wikipedia.org/wiki/Blue_Rondo_%C3%A0_la_Turk' },
    brubeck_tour1958: { title: '1958 State Department Tour (itinerary: Istanbul, March 26, 1958)', pub: 'The Brubeck Collection', url: 'https://www.brubeckcollection.org/Detail/occurrences/1832' },
    pacific_turkey: { title: 'Dave and Iola Brubeck on jam sessions in India and Turkey in 1958', pub: 'Brubeck Oral History Project, University of the Pacific', url: 'https://scholarlycommons.pacific.edu/bohp/9' },
    pacific_band: { title: 'Dave Brubeck on the challenges of having an integrated band', pub: 'Brubeck Oral History Project, University of the Pacific', url: 'https://scholarlycommons.pacific.edu/bohp/26' },
    daedalus_klotz: { title: 'Dave Brubeck\'s Southern Strategy (Kelsey A. K. Klotz)', pub: 'Daedalus, American Academy of Arts & Sciences', url: 'https://www.amacad.org/publication/daedalus/dave-brubecks-southern-strategy' },
    smithsonian_party: { title: 'How Hip-Hop Was Born 50 Years Ago at a Block Party in the Bronx', pub: 'Smithsonian Magazine, 2023', url: 'https://www.smithsonianmag.com/smithsonian-institution/how-the-block-party-became-an-urban-phenomenon-180980560/' },
    wapo_party: { title: 'DJ Kool Herc, Cindy Campbell threw a party that birthed hip-hop 50 years ago', pub: 'The Washington Post, Aug 10, 2023', url: 'https://www.washingtonpost.com/history/2023/08/10/hip-hop-50-kool-herc-cindy-campbell-bronx-party/' },
    npr_party: { title: '50 years ago, teenagers partied in the Bronx and gave rise to hip-hop', pub: 'NPR, Jul 11, 2023', url: 'https://www.npr.org/2023/07/11/1186407223/50-years-ago-teenagers-partied-in-the-bronx-and-gave-rise-to-hip-hop' },
    britannica_herc: { title: 'DJ Kool Herc', pub: 'Encyclopaedia Britannica', url: 'https://www.britannica.com/biography/Kool-Herc' },
    rbma_herc: { title: 'Interview: DJ Kool Herc', pub: 'Red Bull Music Academy Daily, Jan 2018', url: 'https://daily.redbullmusicacademy.com/2018/01/kool-herc-interview/' },
    grammy_herc: { title: 'DJ Kool Herc & Cindy Campbell celebrate hip-hop\'s 50th anniversary', pub: 'GRAMMY.com, 2023', url: 'https://www.grammy.com/news/dj-kool-herc-cindy-campbell-50th-anniversary-of-hip-hop-interview-jamaican-roots' },
    chang_longreads: { title: 'On DJ Kool Herc and a seminal moment in hip-hop history (excerpt from Jeff Chang, Can\'t Stop Won\'t Stop)', pub: 'Longreads, 2015', url: 'https://longreads.com/2015/08/04/on-dj-kool-herc-and-a-seminal-moment-in-hip-hop-history/' },
    psf_dates: { title: 'Kool Herc\'s historic moment, detailed (series by J. Vognsen)', pub: 'Perfect Sound Forever, 2021', url: 'https://www.furious.com/perfect/koolherc.html' },
    psf_flyer: { title: 'Hip hop history or hearsay? (series by J. Vognsen)', pub: 'Perfect Sound Forever', url: 'https://www.furious.com/perfect/koolherc4.html' },
    wiki_break: { title: 'Break (music)', pub: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Break_(music)' },
    wiki_flash: { title: 'Grandmaster Flash', pub: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Grandmaster_Flash' },
    npr_flash: { title: 'Fresh Air celebrates 50 years of hip-hop: Grandmaster Flash', pub: 'NPR, Aug 28, 2023', url: 'https://www.npr.org/2023/08/28/1195668291/fresh-air-celebrates-50-years-of-hip-hop-grandmaster-flash' },
    npr_theodore: { title: 'A young Grand Wizzard Theodore and the invention of record scratching', pub: 'NPR, Dec 9, 2023', url: 'https://www.npr.org/2023/12/09/1218415793/in-1977-a-12-year-old-invented-record-scratching-and-changed-hip-hop-forever' },
    ebsco_guido: { title: 'Guido d\'Arezzo', pub: 'EBSCO Research Starters', url: 'https://www.ebsco.com/research-starters/biography/guido-darezzo/' },
    basel_staff: { title: 'Lines and staff: early forms of musical notation', pub: 'University of Basel, From Ink to Sound', url: 'https://tales.nmc.unibas.ch/en/from-ink-to-sound-32/from-sound-to-ink-early-forms-of-musical-notation-188/lines-and-staff-949' },
    bphil_waltz: { title: '11 facts about the Viennese waltz', pub: 'Berliner Philharmoniker', url: 'https://berliner-philharmoniker.de/en/stories/11-facts-viennese-waltz' },
    britannica_danube: { title: 'The Blue Danube, Op. 314', pub: 'Encyclopaedia Britannica', url: 'https://www.britannica.com/topic/The-Blue-Danube' },
    wiki_aksak: { title: 'Aksak', pub: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Aksak' },
    folkways_ewe: { title: 'Experiences for Ghanaian music (Ewe bell patterns)', pub: 'Smithsonian Folkways, Tools for Teaching', url: 'https://folkways.si.edu/experiences-ghanaian-middle-school-general-students/world/music/tools-for-teaching/smithsonian' },
    wiki_808: { title: 'Roland TR-808', pub: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Roland_TR-808' },
    smithsonian_808: { title: 'The history of the TR-808 drum machine', pub: 'Smithsonian Magazine', url: 'https://www.smithsonianmag.com/arts-culture/history-tr-808-drum-machine-180975205/' },
    cdm_kikumoto: { title: 'Tadao Kikumoto on designing the 808', pub: 'CDM (Create Digital Music)', url: 'https://cdm.link/tadeo-kikumoto-808-day/' },
    smith_bluemoon: { title: '"Blue Moon of Kentucky"—Bill Monroe and his Blue Grass Boys (essay by Richard D. Smith)', pub: 'Library of Congress, National Recording Registry', url: 'https://www.loc.gov/static/programs/national-recording-preservation-board/documents/BlueMoonOfKentuky_Smith.pdf' },
    loc_registry_2002: { title: 'National Recording Registry: the 2002 selections', pub: 'Library of Congress Information Bulletin, 2003', url: 'https://loc.gov/loc/lcib/0401/nrr-02.html' },
    folkways_lessons: { title: 'Smithsonian Folkways lesson plans', pub: 'Smithsonian Folkways', url: 'https://folkways.si.edu/lesson-plans' },
  };

  // A history card. kind: 'real' (sourced history), 'debate' (where sources differ), 'game' (what the game invents or simplifies).
  RC.historyCard = (card) => {
    const { h } = RC.ui;
    const badge = { real: 'Real history', debate: 'Where sources differ', game: 'In the game' }[card.kind];
    const refs = (card.refs || []).map((id) => RC.REFS[id]).filter(Boolean);
    return h('article.hcard.' + card.kind,
      h('p.badge', badge),
      h('h4', card.title),
      card.body.map((p) => h('p', p)),
      refs.length ? h('details.refs', h('summary', 'Sources (' + refs.length + ')'),
        h('ul', refs.map((r) => h('li', h('a', { href: r.url, target: '_blank', rel: 'noopener noreferrer' }, r.title), ' · ', r.pub)))) : null);
  };
})(globalThis.RC || (globalThis.RC = {}));
