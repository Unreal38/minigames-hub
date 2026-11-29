// The Arena's ratings (public/arena.js has the rules): one rating per account, mode and season, kept on the profile as
// p.ar = { s: season id, b: { r, n, w, top }, p: { ... }, hist: [{ s, m, t }], d: { day, o: { pid: games today } } }.
// r = rating, n = ranked games this season, w = wins, top = best rating reached. When the season turns, every mode with
// BADGE_MIN games leaves a permanent badge in hist (season, mode, best tier) and the rating starts again.
import { profiles, scheduleSave, tagOf, flair, badge } from './store.js';
import { dayOf } from './day.js';
import { MODES, START, FLOOR, BADGE_MIN, seasonOf, tierOf, delta, sameCut } from '../public/arena.js';

const TOP = 25, HIST_MAX = 40;
let boards = null;
const fresh = () => ({ r: START, n: 0, w: 0, top: START });
export const season = () => seasonOf(dayOf());
/** The profile's Arena record for the season that is on now (made, or rolled over, when needed). Accounts only. */
export function rec(p) {
  if (!p?.user) return null;
  const s = season().id;
  if (!p.ar) { p.ar = { s, hist: [] }; profiles.get(p.pid); } // get() marks the profile as changed, for saving
  if (p.ar.s !== s) {
    for (const m of MODES) { const x = p.ar[m]; if (x && x.n >= BADGE_MIN) p.ar.hist.push({ s: p.ar.s, m, t: tierOf(x.top) }); delete p.ar[m]; }
    p.ar.hist = (p.ar.hist || []).slice(-HIST_MAX); p.ar.s = s; delete p.ar.d; boards = null; profiles.get(p.pid); scheduleSave();
  }
  return p.ar;
}
const modeOf = (p, m) => { const a = rec(p); return a ? (a[m] ||= fresh()) : null; };
const view = x => x ? { r: x.r, n: x.n, w: x.w, t: tierOf(x.r), top: tierOf(x.top) } : null;
/** For 'me': the season and both ratings (a mode never played ranked this season is null). */
export function mine(p) {
  const a = rec(p), s = season(); if (!a) return { s: s.id, end: s.end };
  return { s: s.id, end: s.end, b: view(a.b), p: view(a.p), hist: a.hist || [] };
}
/** For profile cards: this season's tiers and the badges of seasons past. */
export function pub(p) { const a = rec(p); return a && (a.b?.n || a.p?.n || a.hist?.length) ? { s: a.s, b: view(a.b), p: view(a.p), hist: a.hist || [] } : null; }
export const ratingOf = (p, m) => rec(p)?.[m]?.r ?? START;

// games met today, for the boosting cut
function met(p, pids) {
  const a = rec(p), day = dayOf(); if (a.d?.day !== day) a.d = { day, o: {} };
  const n = Math.max(0, ...pids.map(id => a.d.o[id] || 0));
  for (const id of pids) a.d.o[id] = (a.d.o[id] || 0) + 1;
  return n;
}
function apply(p, m, ours, theirs, won, foes) {
  const x = modeOf(p, m); if (!x) return null;
  let d = delta(x.n, ours, theirs, won); const cut = sameCut(met(p, foes));
  if (d > 0) d = Math.round(d * cut);
  const was = x.r; x.r = Math.max(FLOOR, x.r + d); x.n++; if (won) x.w++; x.top = Math.max(x.top, x.r);
  return { m, d: x.r - was, r: x.r, t: tierOf(x.r), was: tierOf(was), n: x.n, cut: won && cut < 1 ? cut : undefined };
}
/** A finished ranked match between two sides of profile ids; win = 0 or 1. Returns Map pid -> { m, d, r, t, was, n }. */
export function rate(m, sideA, sideB, win) {
  const ps = ids => ids.map(id => profiles.get(id)).filter(p => p?.user), A = ps(sideA), B = ps(sideB), out = new Map();
  if (!A.length || !B.length) return out;
  const avg = L => L.reduce((n, p) => n + ratingOf(p, m), 0) / L.length, ra = avg(A), rb = avg(B);
  // in 1v1 a side's rating is the player's own; in a team each player moves by the team's expectation
  for (const p of A) out.set(p.pid, apply(p, m, ra, rb, win === 0, B.map(x => x.pid)));
  for (const p of B) out.set(p.pid, apply(p, m, rb, ra, win === 1, A.map(x => x.pid)));
  boards = null; scheduleSave();
  return out;
}
/** Two fair teams out of profile ids, by rating: best with worst, snake style. Returns [teamA, teamB]. */
export function balance(m, pids) {
  const by = [...pids].sort((a, b) => ratingOf(profiles.get(b), m) - ratingOf(profiles.get(a), m)), T = [[], []], sum = [0, 0];
  for (const id of by) { const i = T[0].length >= Math.ceil(by.length / 2) ? 1 : T[1].length >= Math.ceil(by.length / 2) ? 0 : sum[0] <= sum[1] ? 0 : 1; T[i].push(id); sum[i] += ratingOf(profiles.get(id), m); }
  return T;
}
/** The season leaderboard of one mode, in the shape of store.leaderboard. */
export function board(m, pid) {
  boards ||= {};
  if (!boards[m]) {
    const rows = [];
    for (const p of profiles.values()) { const x = p.user && rec(p)?.[m]; if (!x?.n) continue;
      rows.push({ pid: p.pid, pt: tagOf(p), name: p.name, color: p.color, av: p.av, fl: flair(p), guest: false, ...badge(p), xp: p.xp || 0, games: x.n, wins: x.w, ar: x.r, at: tierOf(x.r), rate: Math.round(100 * x.w / x.n) }); }
    boards[m] = rows.sort((a, b) => b.ar - a.ar || b.wins - a.wins || a.games - b.games);
  }
  const rows = boards[m], strip = ({ pid: id, ...r }, i) => ({ ...r, pos: i + 1, me: id === pid }), at = rows.findIndex(r => r.pid === pid);
  return { game: 'ar-' + m, season: season().id, total: rows.length, rows: rows.slice(0, TOP).map(strip), mine: at >= TOP ? strip(rows[at], at) : null };
}
/** Throws every rating and badge away (the hosts' test games, when the Arena is shown to everyone). */
export function wipe() { for (const p of profiles.values()) if (p.ar) delete p.ar; boards = null; scheduleSave(); }
