// First-day funnel (Kuba, 2026-12-03): how far brand new browsers get on the day they first arrive, so the hosts can
// see whether newcomers from search start a game. Only daily totals are kept, never who: no tokens, addresses, names
// or pages on disk. The browsers seen today are held in memory alone (forgotten at midnight and on a restart).
// Steps, each counted once per new browser: new (first visit), search (came from a search engine), page (landed on a
// game's own page), played (sat at a started game or opened a solo game or daily puzzle), finished (finished a game,
// level or puzzle), acct (made an account). Kept 30 days in DATA_DIR/funnel.json; the Admin panel's First visits tab.
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from './store.js';
import { dayOf } from './day.js';

export const STEPS = ['new', 'search', 'page', 'played', 'finished', 'acct'];
const FILE = path.join(DATA_DIR, 'funnel.json'), KEEP = 30;
let days = {};              // 'YYYY-MM-DD' -> { new, search, page, played, finished, acct }
const fresh = new Map();    // token -> { day, done: Set } for browsers first seen today (memory only)
let saveT = null;

export function load() {
  try { const d = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (d?.days && typeof d.days === 'object') days = d.days; }
  catch (e) { if (e.code !== 'ENOENT') console.error('could not read', FILE, e.message); }
}
function save() {
  clearTimeout(saveT); saveT = null;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(FILE + '.tmp', JSON.stringify({ v: 1, days }));
    fs.renameSync(FILE + '.tmp', FILE);
  } catch (e) { console.error(`could not save ${FILE}:`, e.message); }
}
const saveSoon = () => { if (!saveT) saveT = setTimeout(save, 5000); };
export const flush = () => { if (saveT) save(); };

function bump(day, s) {
  const d = days[day] ||= Object.fromEntries(STEPS.map(k => [k, 0]));
  d[s] = (d[s] | 0) + 1;
  const keep = Object.keys(days).sort().slice(-KEEP); if (keep.length < Object.keys(days).length) days = Object.fromEntries(keep.map(k => [k, days[k]]));
  saveSoon();
}
function forgetOld(day) { for (const [t, e] of fresh) if (e.day !== day) fresh.delete(t); }

/** A browser seen for the first time ever. from = { ref: 'search' | 'link' | '', land: 'page' | 'home' } from the page. */
export function arrive(token, from = {}) {
  const day = dayOf(); forgetOld(day);
  if (fresh.size > 50_000) return; // a flood of new guests: stop holding more in memory
  const e = { day, done: new Set(['new']) }; fresh.set(token, e); bump(day, 'new');
  if (from.ref === 'search') { e.done.add('search'); bump(day, 'search'); }
  if (from.land === 'page') { e.done.add('page'); bump(day, 'page'); }
}
/** A later step by this browser; counted only if it arrived today and has not done that step yet. */
export function step(token, s) {
  const e = fresh.get(token); if (!e || !STEPS.includes(s) || e.done.has(s) || e.day !== dayOf()) return;
  e.done.add(s); bump(e.day, s);
}
/** The hosts' tab: the last 30 days, newest first. */
export const view = () => Object.keys(days).sort().reverse().map(day => ({ day, ...days[day] }));
// Tests only
export const _reset = () => { days = {}; fresh.clear(); };
