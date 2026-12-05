// "What's new" (Co nowego): the hub's news panel under Open tables. Entries ship with the code, so nobody has to type
// them on the site: a change that players would notice adds or updates its line here in the same PR.
//
// THE RULE (Kuba, 2026-12-01), for every thread that changes the site:
// - Add a line only for something a player would notice: a new game, a new feature, a game that plays or looks
//   clearly different, or a fix for something players complained about. Server work, speed-ups, tests, small visual
//   tweaks and anything invisible get no line.
// - One line per game or feature. If the same `key` already has an entry from the last 7 days, update that entry
//   (merge the text, move `d` to today) instead of adding a second one. Many fix rounds on one game = one line.
// - Write both languages (pl, en), one or two short sentences, in players' words (no PR numbers, no code names).
// - `g` is the game or feature id the line is about (GAMES id, 'mp', 'farm', 'arena'...): players who cannot see a
//   hidden game never see its line. Leave it out for site-wide changes.
// - The panel shows lines from the last 28 days, newest first; older lines can be deleted from this file.
//
// key: what the line is about (merge rule above). d: the day (Warsaw) of the latest change. ico: one emoji.
export const NEWS = [
  { key: 'tables-idle', d: '2026-12-05', ico: '🧹',
    pl: { t: 'Porządek na liście stołów', x: 'Skończone stoły, przy których nikt nie zaczął nowej gry ani nie pisał, zamykają się po 10 minutach. Puste poczekalnie znikają po 30 minutach.' },
    en: { t: 'A tidier table list', x: 'Finished tables where nobody started a new game or chatted now close after 10 minutes. Quiet waiting rooms close after 30 minutes.' } },
  { key: 'quickplay', d: '2026-12-03', ico: '▶️',
    pl: { t: 'Zagraj od razu', x: 'Nowy przycisk „Zagraj teraz z botami” na górze strony od razu zaczyna krótką grę. Goście mogą też grać w gry solo i dzienne zagadki bez zakładania konta.' },
    en: { t: 'Play right away', x: 'A new “Play now with bots” button at the top starts a short game at once. Guests can also play the solo games and daily puzzles without making an account.' } },
  { key: 'pop', g: 'pop', d: '2026-12-01', ico: '🐾',
    pl: { t: 'Pet Pop', x: 'Bele siana stoją teraz w miejscu i są rozłożone po środku półki, zamiast osuwać się na dół. Poziomy z belami w ramach dają też trochę więcej ruchów.' },
    en: { t: 'Pet Pop', x: 'Hay bales now stay put and are spread over the middle of the shelf instead of sinking to the bottom. Levels with framed bales also give a few more moves.' } },
  { key: 'hub', d: '2026-12-01', ico: '🏝️',
    pl: { t: 'Nowa strona główna', x: 'Czat otwiera się w okienku w lewym dolnym rogu, Rankingi mają własny ekran, a tutaj zobaczysz, co nowego na stronie.' },
    en: { t: 'New main page', x: 'The chat opens in a pop-up in the bottom-left corner, Rankings have their own screen, and this panel shows what’s new on the site.' } },
  { key: 'beacon', g: 'beacon', d: '2026-12-01', ico: '⚔️',
    pl: { t: 'Bitwa o Latarnię', x: 'Zapalonej latarni pilnuje teraz zwierzak twojej drużyny, a obozy przy rzece mają wejście tylko przez wysoką trawę. Nowy ekran wyboru na PC, superataki zależą od żywiołu i roli. Na razie gramy tylko 3 na 3.' },
    en: { t: 'Beacon Brawl', x: 'A lamp you light is now guarded by a pet of your team, and the camps by the river can only be entered through tall grass. New PC pick screen, and ultimates follow element and role. For now it is 3 against 3 only.' } },
  { key: 'trail', g: 'trail', d: '2026-11-30', ico: '🎉',
    pl: { t: 'Szlak przyjaźni', x: 'Ładniejsza mapa szlaku: wyraźniejsze kamienie i nic na siebie nie nachodzi.' },
    en: { t: 'Friendship Trail', x: 'A nicer trail map: clearer stones, and nothing overlaps any more.' } },
  { key: 'farm-lodge', g: 'farm', d: '2026-11-30', ico: '🐾',
    pl: { t: 'Farma zwierzaków', x: 'Z Domku możesz wypuścić kilka zwierzaków naraz. Listy zwierzaków mają więcej sortowań i szukanie po imieniu.' },
    en: { t: 'Pet Farm', x: 'Set several pets free from the Pet Lodge at once. Pet lists have more ways to sort and a name search.' } },
  { key: 'mp-colour', g: 'mp', d: '2026-11-30', ico: '❓',
    pl: { t: 'Zagadkowy zwierzak', x: 'Wskazówka koloru pokazuje oba kolory futra, więc widać, kiedy jesteś blisko.' },
    en: { t: 'Mystery Pet', x: 'The colour clue shows both coat colours, so you can see when you’re close.' } },
];

const DAY = 86_400_000;
const dayOf = d => Date.parse(d + 'T12:00:00Z');
export const NEWS_DAYS = 28, NEW_DAYS = 3;
// The lines a player should see: not about a game hidden from them, from the last 28 days, newest first.
export function newsFor(hid, now = Date.now()) {
  return NEWS.filter(n => !(n.g && hid(n.g)) && now - dayOf(n.d) < NEWS_DAYS * DAY).sort((a, b) => dayOf(b.d) - dayOf(a.d));
}
export const isFresh = (n, now = Date.now()) => now - dayOf(n.d) < NEW_DAYS * DAY;
