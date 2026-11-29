// The Arena (Kuba, 2026-11-29): the site's competitive home, with two modes that run on Pet Farm pets: Beacon Brawl (3v3,
// mode 'b') and Pet Battles (1v1, mode 'p'). Both share one season clock and the same rating rules; each keeps its own rating.
// This file is the shared rules: seasons, tiers and the rating maths. The server side is server/arena.js.

export const MODES = ['b', 'p'];
export const MODE_GAME = { b: 'beacon', p: 'battle' };
// Four seasons a year, on the site's season dates (public/avatar.js SEASONS); autumn takes September up to the winter drop.
// A winter is named after the year it starts in: Winter 2026 runs 15 Nov 2026 to 28 Feb 2027.
const STARTS = [[301, 'spring'], [601, 'summer'], [901, 'autumn'], [1115, 'winter']]; // month * 100 + day
export const SEASON_NAME = { winter: ['Winter', 'Zima'], spring: ['Spring', 'Wiosna'], summer: ['Summer', 'Lato'], autumn: ['Autumn', 'Jesień'] };
/** The season a day ('YYYY-MM-DD') falls in: { id: 'winter-2026', key, year, end: 'YYYY-MM-DD' (its last day) }. */
export function seasonOf(day) {
  const [y, m, d] = String(day).split('-').map(Number), at = m * 100 + d;
  let i = STARTS.length - 1; while (i >= 0 && at < STARTS[i][0]) i--;
  const key = i < 0 ? 'winter' : STARTS[i][1], year = i < 0 ? y - 1 : y;
  const next = STARTS[(i + 1 + STARTS.length) % STARTS.length][0], ny = key === 'winter' ? year + 1 : year;
  const end = new Date(Date.UTC(ny, Math.floor(next / 100) - 1, next % 100) - 86400_000);
  return { id: `${key}-${year}`, key, year, end: end.toISOString().slice(0, 10) };
}
export const seasonLabel = (id, pl) => { const [key, year] = String(id).split('-'); return `${(SEASON_NAME[key] || [key, key])[pl ? 1 : 0]} ${year}`; };
export const daysLeft = (day, end) => Math.max(0, Math.round((Date.parse(end) - Date.parse(day)) / 86400_000));

// Tiers, lowest first: [key, rating it starts at, name, Polish name, colour]. Everyone starts a season at START.
export const START = 1000;
export const TIERS = [
  ['breeze', 0, 'Breeze', 'Bryza', '#9fd8f5'],
  ['cloud', 950, 'Cloud', 'Obłok', '#e8eef5'],
  ['storm', 1100, 'Storm', 'Burza', '#8f9bd6'],
  ['bolt', 1250, 'Lightning', 'Błyskawica', '#ffd34d'],
  ['aurora', 1400, 'Aurora', 'Zorza', '#7be0b0'],
  ['star', 1550, 'Star', 'Gwiazda', '#ff9fd0'],
];
export const tierOf = r => { let t = 0; for (let i = 0; i < TIERS.length; i++) if (r >= TIERS[i][1]) t = i; return t; };
export const tierName = (t, pl) => TIERS[Math.max(0, Math.min(TIERS.length - 1, t | 0))][pl ? 3 : 2];
export const tierCol = t => TIERS[Math.max(0, Math.min(TIERS.length - 1, t | 0))][4];
/** How far through its tier a rating is, 0..1 (the top tier counts 150 points as full). */
export const tierPart = r => { const t = tierOf(r), lo = TIERS[t][1], hi = TIERS[t + 1]?.[1] ?? lo + 150; return Math.max(0, Math.min(1, (r - lo) / (hi - lo))); };

// Rating: Elo. PLACE games at the start of a season move faster so a player finds their tier quickly; a season badge
// needs BADGE_MIN ranked games. FLOOR: nobody drops below it.
export const PLACE = 5, K_PLACE = 48, K = 28, BADGE_MIN = 5, FLOOR = 600;
export const expect = (mine, theirs) => 1 / (1 + 10 ** ((theirs - mine) / 400));
/** The change for one player: rating r after n season games, against a side rated `theirs` (`ours` = own side's rating, the player's own in 1v1). */
export const delta = (n, ours, theirs, won) => Math.round((n < PLACE ? K_PLACE : K) * ((won ? 1 : 0) - expect(ours, theirs)));
// Boosting: wins against the very same opponent(s) count less within one day. SAME_FULL games in full, then half, then nothing.
export const SAME_FULL = 2, SAME_HALF = 4;
export const sameCut = met => met < SAME_FULL ? 1 : met < SAME_HALF ? .5 : 0;
