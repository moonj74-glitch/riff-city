# Riff City v1.5.0 — history sources and claims

How these were checked: the build environment could not open web pages directly
(its network policy blocked the sites). Each claim was checked against web
search results that quote or summarize the listed pages. The Red Bull Music
Academy interview was read in full by ChatGPT earlier in the project; Claude saw
it only through search excerpts. **Before a wide public release, a person should
open each link and confirm the wording below.** Source ids match `src/js/12-refs.js`.

Card types in the game: **Real history** (sourced), **Where sources differ**
(disagreements), **In the game** (what is invented or simplified).

## Mission 1 — Block Party: DJ workshop

| Claim in the game | Sources |
|---|---|
| In August 1973 Cindy Campbell organized a back-to-school party in the rec room of 1520 Sedgwick Avenue, the Campbell family's building in the Bronx, to raise money for school clothes. | smithsonian_party, wapo_party, britannica_herc |
| Clive Campbell (DJ Kool Herc) played the records; the two are siblings. Many people celebrate August 11, 1973 as hip hop's birthday. | britannica_herc, wapo_party |
| Herc was born in Kingston, Jamaica, moved to the Bronx in 1967, and built a bass-heavy sound system shaped by Jamaican sound-system culture. | rbma_herc, grammy_herc (and Wikipedia's DJ Kool Herc article seen in search) |
| Dancers waited for the break; a break is where most of the band drops out and the rhythm carries on, usually drums and percussion, sometimes with bass or guitar. | rbma_herc, wiki_break |
| Herc played breaks back to back on two turntables with two copies of one record and called it the Merry-Go-Round. | chang_longreads, britannica_herc |
| *Where sources differ:* the start date is uncertain; in at least one account Herc placed the start of break-beat playing in 1974. | psf_dates |
| *Where sources differ:* a widely shared "1973 flyer" is probably not an original from that time. | psf_flyer |
| Grandmaster Flash developed the Quick Mix Theory (cutting between two copies on the beat) and marked records with crayon or tape to find the break by sight. | wiki_flash, npr_flash |
| Grand Wizzard Theodore is generally credited with discovering the scratch in the mid-1970s as a young teenager. (Sources differ on 1975 versus 1977; the game says "mid-1970s".) | npr_theodore |
| *In the game:* Dee and the record are invented; timing help and digital looping are explained as simplifications. | — |

## Mission 2 — Rooftop Reply: the staff

| Claim | Sources |
|---|---|
| Some 11th-century Italian manuscripts used a red line for F and a yellow line for C, with more lines added later. | basel_staff |
| Guido of Arezzo, writing around 1025, is closely tied to a staff with lines a third apart and to teaching with the syllables ut, re, mi, fa, sol, la from a hymn; scholars debate how much he invented. | ebsco_guido, basel_staff |
| "Today's do-re-mi grew from those syllables." | General knowledge (ut was later replaced by do); not quoted from the listed sources. |

## Mission 4 — Rhythm Junction: the waltz and other meters

| Claim | Sources |
|---|---|
| The waltz is a turning couple dance in 3/4; the Viennese waltz took shape in Vienna in the late 1700s; balls during the Congress of Vienna (1814 to 1815) helped spread it. | bphil_waltz |
| *Where sources differ:* the Ländler was long called the waltz's ancestor; newer research treats them as sibling dances. | bphil_waltz |
| Johann Strauss II wrote "On the Beautiful Blue Danube", Op. 314, in 1867, first as a choral piece for the Vienna Men's Choral Association, then arranged for orchestra. | britannica_danube |
| Turkish and Balkan dance rhythms combine groups of 2 and 3 (such as 2+2+3, seven pulses), often called aksak, Turkish for "limping". | wiki_aksak |
| Ewe drumming from southeastern Ghana is guided by a repeating bell pattern on the gankogui double bell, often written in 6/8 or 12/8 in teaching materials. | folkways_ewe |

## Mission 5 — Studio Time: the TR-808

| Claim | Sources |
|---|---|
| Roland made the TR-808 Rhythm Composer from 1980 to 1983; it made its sounds with analog synthesis, not samples. | wiki_808 |
| It was programmed with 16 step buttons; sounds could be tuned and their decay changed. | wiki_808, cdm_kikumoto |
| A team led by Tadao Kikumoto designed it; memory chips for sampled sounds were expensive, so they built a drum synthesizer. | wiki_808, cdm_kikumoto |
| It sold poorly at first; after production ended in 1983 used units became cheap, and hip hop and electronic producers made its sound famous. | wiki_808, smithsonian_808 |
| *In the game:* Riff City's synthesis is original code, not a copy of the 808's circuits or recordings. | — |

## Crate Lane — The Song That Came Back (new in 1.1.0)

How these were checked: the build environment could not open loc.gov (the name did not
resolve), so neither Library of Congress document below was opened directly. The facts were
checked against web search results that quote or summarize them, and match the case facts
ChatGPT supplied in the plan (RCv25). **A person should open both links and confirm the
wording before the case is shown widely.**

- smith_bluemoon: Richard D. Smith, essay on "Blue Moon of Kentucky", Library of Congress,
  National Recording Registry.
  https://www.loc.gov/static/programs/national-recording-preservation-board/documents/BlueMoonOfKentuky_Smith.pdf
- loc_registry_2002: National Recording Registry, the 2002 selections, Library of Congress
  Information Bulletin (2003). https://loc.gov/loc/lcib/0401/nrr-02.html

| Claim in the game | Sources |
|---|---|
| Bill Monroe wrote "Blue Moon of Kentucky." | smith_bluemoon |
| Bill Monroe and his Blue Grass Boys recorded it for Columbia on September 16, 1946, as a slow waltz in three. | smith_bluemoon |
| Elvis Presley, Scotty Moore and Bill Black recorded it for Sun in July 1954, in four, as an upbeat arrangement. | smith_bluemoon |
| Monroe recorded it again for Decca on September 4, 1954, starting as a waltz in three and changing into four. | smith_bluemoon |
| "Of these three recordings, this is the earliest" (Columbia). The game never says "first ever." | dates above |
| *Attributed interpretation:* the essay describes Monroe's September 1954 recording as responding to Presley's hit. The game presents this as what the essay says, not as a proven fact. | smith_bluemoon |
| Monroe's recording was among the Registry's 2002 selections, announced in 2003. | loc_registry_2002 |
| *In the game:* Sam, Mo, the archive volunteer, the shop, the archive, the posters, the window display and all card art are invented. The poster details are fictional and are not evidence. Mo's demonstration is newly composed for the game and labeled "Original demonstration—not the historical recording." No historical recording or lyrics are used. Release dates are not used; the timeline is by recorded date only. | — |

## Riff Arcade (new in 1.2.0)

The arcade teaches music skills, not history. One sentence names musical styles and has no
source in the game; it is general music knowledge that a reviewer should confirm:
"A kick on every beat is called 'four on the floor.' You hear it in disco and house music."
Everything else in the arcade is musical description (beats, steps and leaps, chords, meter,
timbre, dynamics, texture). A son clave level was considered and left out because it would
need a cultural source. All arcade music is newly composed or made by the player. 1.3.0 adds only musical
descriptions (scales, sequences, triads, half steps, tempo in BPM, note names on the treble
staff) and invented-character dialogue (Juno and the crew); no new history claims. 1.4.0 adds
standard rhythm notation (note and rest values in 4/4); no history claims.

## Music theory in the arcade: what each statement says and how it was checked

"Unit" means an automated test checks the content against the rule; "Reviewed" means checked by
reading against standard music theory (no automated check is possible for the wording itself).
All statements assume 4/4 or 3/4 with the quarter note as the beat, the treble staff and C major,
which is what the game uses. A music teacher should still read this list.

| Statement (where) | Check |
|---|---|
| Sixteenths split a beat into four: 1 e and a (Sixteen Steps, Drum Fill) | Unit: grid steps; Reviewed |
| Backbeat on 2 and 4; half-time moves it to beat 3 (Half-Time, others) | Unit: checks; Reviewed |
| Syncopation: an accent off the beat with the next beat left empty (The Push) | Matches the game glossary; Reviewed |
| A rest is a planned silence (Rest Stop) | Reviewed |
| Step = next letter name; leap skips at least one (Stairway, Step or Leap?) | Unit: letter distance for every answer |
| Five letter names, like C to G (Big Leap) | Unit: letter distance 4 or more |
| Mirror answer = inversion of each move (Mirror Melody) | Unit: directions compared move by move |
| C major scale: C D E F G A B C, eight notes (Climb the Scale) | Unit |
| A sequence repeats a shape at a new height (Same Shape, Higher) | Unit: shape and start notes |
| Treble staff: lines E G B D F, spaces F A C E (Name That Note) | Unit: every answer equals the note's letter; Reviewed |
| Triad: skip a letter each time; F major F A C, D minor D F A (Build F/D) | Unit: pitch classes checked by `req.triad` |
| Major 4 then 3 half steps, minor 3 then 4 (Major or Minor?) | Unit: answers equal each chord's quality; picture computed from the chord |
| G to C at the end sounds like arriving home in C (Coming Home) | Reviewed (V to I in C major) |
| Every chord has a root; bass starts on it (Busy Bass) | Unit: `req.bassRoots` |
| 3/4: three beats per bar; strong first beat (Oom-pah-pah, Threes or Fours?) | Unit: answers equal each loop's meter |
| On-beats are the numbers, off-beats the "ands" (Off-Beat Claps) | Unit |
| Tempo is beats per minute; higher BPM is faster (Tempo Check) | Unit: answer is the higher BPM |
| Timbre, dynamics, texture definitions (Sound Check) | Match the game glossary; quiz answers unit-checked |
| Quarter = 1 beat, half = 2, eighth = ½, rests the same (Rhythm Reader) | Unit: every bar adds to 4 beats; reading levels solved by their notation |
| Two eighths in one beat are beamed; a lone eighth has a flag (notation drawing) | Reviewed in screenshots |
| An eighth rest on the beat puts the next note on the "and" (Eighth Rests) | Unit: notation steps; wording corrected in 1.4.1 |
| After a big leap, turning back is a common melody-writing habit (Big Leap) | Reviewed; wording corrected in 1.4.1 (it is a habit, not a rule) |
| "Four on the floor ... disco and house" (Four on the Floor) | General music knowledge, not sourced in the game; reviewer should confirm |

## Recordings and permissions

Riff City uses no recordings from any source. Smithsonian Folkways lesson plans
(folkways_lessons) were a research starting point only; their recordings are not
used and educational availability does not grant reuse rights.

## Crate Lane — Counting in Five (new in 1.5.0)

**Checked on 2026-11-22 (1.8.1):** every linked page was opened and read. The claims below are
supported by the pages listed, with these notes: the Time Out link was fixed (it opened a
disambiguation page; it now points to "Time Out (Dave Brubeck Quartet album)", which gives the
three session dates, Columbia's 30th Street Studio, the 2005 National Recording Registry entry and
the track order); "March 1958" is now sourced to the Brubeck Collection's tour itinerary; Klotz
gives 22 schools and the oral-history interviewer gives 23 of 25 dates, which the game already
shows as a disagreement. The 1960 card's wording for ages 12 to 15 still needs a person's look.

How these were checked: the build environment could not open the pages (Wikipedia, loc.gov and
blogs.loc.gov did not resolve). Each claim was checked against web search results that quote or
summarize the listed pages, as for the first case. **A person should open each link and confirm
the wording before the case is shown widely.** Nothing here was supplied by ChatGPT; it is new
research and needs the independent check the project uses for history text.

- loc_takefive: Song Stories: Time Out for "Take Five", Library of Congress NLS Music Notes, 2020.
- wiki_takefive, wiki_timeout, wiki_bluerondo: the Wikipedia articles "Take Five", "Time Out
  (album)" and "Blue Rondo à la Turk" (used for dates, chart figures and the Istanbul story; they
  cite Billboard, Columbia session information and the Library of Congress).
- pacific_turkey, pacific_band: Brubeck Oral History Project, University of the Pacific.
- daedalus_klotz: Kelsey A. K. Klotz, "Dave Brubeck's Southern Strategy", Daedalus.

| Claim in the game | Sources | How sure |
|---|---|---|
| Paul Desmond wrote "Take Five"; the Dave Brubeck Quartet recorded it for Columbia. | loc_takefive, wiki_takefive | Several sources agree. |
| It was recorded on July 1, 1959, in New York (Columbia's 30th Street Studio); the Time Out sessions were June 25, July 1 and August 18, 1959. | wiki_takefive, wiki_timeout | Search results agree; no conflict found. |
| It is in 5/4 and is felt as 3 + 2 (the piano vamp: "1, 2, 3; 1, 2"). | wiki_takefive and teaching sources seen in search | Widely stated; some musicians count other groupings of five, so the card says "felt as". |
| Time Out was added to the National Recording Registry in 2005. | wiki_timeout (citing the Library of Congress) | Search results agree. The Registry page itself was not opened. |
| Released again as a single in May 1961, it reached No. 25 on the Billboard Hot 100 (October 9, 1961). | wiki_takefive | From search excerpts of Wikipedia; the Billboard chart itself was not seen. |
| *Attributed:* "often described as the first jazz single to sell a million copies." | wiki_takefive | Widely repeated; no certification record was seen, so the game attributes it. |
| In March 1958, on a U.S. State Department tour, Brubeck heard street musicians in Istanbul playing a rhythm in nine, grouped 2 + 2 + 2 + 3; he later built "Blue Rondo à la Turk" on it, the opening track of Time Out. | wiki_bluerondo, pacific_turkey, brubeck_tour1958, wiki_timeout | Brubeck's own account; details of the story (who said what) vary, so the game keeps to what he heard. March 1958: the Brubeck Collection itinerary lists Istanbul on March 26, 1958 (added in 1.8.1). Opening track: Time Out track listing. The piece itself alternates three 2+2+2+3 bars with a 3+3+3 bar; the game names only the 2+2+2+3 grouping Brubeck described. |
| Paul Desmond (alto saxophone), Dave Brubeck (piano), Eugene Wright (bass), Joe Morello (drums). | wiki_takefive, wiki_timeout | Standard. |
| In 1960 the quartet had a 25-date college tour in the South; most of the schools refused to let the band play with Eugene Wright, who was Black; Brubeck would not replace him and those concerts were cancelled. | daedalus_klotz, pacific_band | Core story agreed. |
| *Where sources differ:* 22 or 23 cancelled concerts. | daedalus_klotz and other accounts seen in search | Shown as a disagreement. |
| *In the game:* Sam, Mo, the volunteer, the neighbors, the chart page at the counter, the archive cards and all card art are invented. Mo's groove in five and nine is original, labeled "Original demonstration—not the historical recording", and uses its own chords (not the record's). No recording, melody or lyrics from "Take Five" or "Blue Rondo à la Turk" are used. The game never says the Istanbul trip is why "Take Five" is in five; one wrong statement teaches exactly that dates are not reasons. | — | — |
