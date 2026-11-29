// Hidden games (Kuba, 2026-11-29): a host can hide any game so that only the hosts (ADMINS) and the players on that
// game's own list see it, to try a new game out before everyone gets it. For everybody else a hidden game is not
// there at all: no hub card or Today tile, not on the Game wheel, the rankings, the table lists, the plaza signs or
// the game pages for search engines, and its tables can't be made, joined or invited to. Tables already open when a
// game is hidden carry on for the people at them.
// Kept in DATA_DIR/hidden.json as { v: 1, games: { id: [pid, ...] }, known: [id, ...] }: a game is hidden while it has
// an entry; the array is who else may see it.
// New games start hidden (Kuba, 2026-11-29): known lists every game the server has seen. A game that is not on it at
// start (one that just arrived with an update) is hidden until a host shows it in the panel. The first start with no
// known list (the update that brought this) counts every game there as known, so nothing already out disappears. Profile ids never leave the server: the hosts' tab names people by their public tag.
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR, profiles, tagOf, byTag, isAdmin } from './store.js';

const FILE = path.join(DATA_DIR, 'hidden.json');
export const MAX_PEOPLE = 60; // per game
let games = {};               // id -> [pid]
let ids = new Set();          // the games that can be hidden (server.js hands them over)
let known = null;             // every game this server has seen; null until load()

/** Every id that can be hidden: the table games and the Today puzzles. */
let unfinished = new Set(); // ids that start hidden even on a brand new server (the Arena, until it is opened to everyone)
export function setIds(list, startHidden = []) { ids = new Set(list); unfinished = new Set(startHidden); }
export function load() {
  try {
    const d = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    if (d?.games && typeof d.games === 'object') for (const [id, v] of Object.entries(d.games)) if (Array.isArray(v)) games[id] = v.filter(x => typeof x === 'string');
    if (Array.isArray(d?.known)) known = new Set(d.known.filter(x => typeof x === 'string'));
  } catch (e) { if (e.code !== 'ENOENT') console.error('could not read', FILE, e.message); }
  const fresh = [...ids].filter(id => known ? !known.has(id) : unfinished.has(id));
  for (const id of fresh) { games[id] ||= []; console.log(`new game ${id}: hidden until a host shows it (Admin panel, Hidden games)`); }
  if (!known || fresh.length) { known = new Set([...(known || []), ...ids]); save(); }
}

function save() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(FILE + '.tmp', JSON.stringify({ v: 1, games, known: [...(known || ids)] }));
    fs.renameSync(FILE + '.tmp', FILE);
  } catch (e) { console.error(`could not save ${FILE}:`, e.message); }
}

/** Is this game hidden at all (from anyone)? */
export const isHidden = id => Object.hasOwn(games, id);
/** May this profile see and play the game? */
export const canSee = (p, id) => !isHidden(id) || isAdmin(p) || (!!p?.user && games[id].includes(p.pid));
/** What the page needs: hide = hidden games this player must not see; test = hidden games they may see (marked). */
export function access(p) {
  const hide = [], test = [];
  for (const id of Object.keys(games)) (canSee(p, id) ? test : hide).push(id);
  return { hide, test };
}
/** Hidden games this player may see (for their own table list). */
export const seenHidden = p => Object.keys(games).filter(id => canSee(p, id));
export const anyHidden = () => Object.keys(games).length > 0;

/** The hosts' tab: every hidden game with the people on its list. */
export function list() {
  return Object.entries(games).map(([id, pids]) => ({ id, people: pids.map(pid => profiles.get(pid)).filter(Boolean)
    .map(p => ({ pt: tagOf(p), name: p.name, user: p.user || '', color: p.color, av: p.av })) }));
}

/** A host's change. m: { op: 'hide'|'show', game } or { op: 'add', game, user } or { op: 'del', game, pt }. Returns { ok } or { err }. */
export function change(admin, m) {
  if (!isAdmin(admin)) return { err: 'Only hosts can do that.' };
  const id = String(m.game ?? '');
  if (!ids.has(id)) return { err: 'No such game.' };
  if (m.op === 'hide') { if (!isHidden(id)) games[id] = []; }
  else if (m.op === 'show') delete games[id];
  else if (m.op === 'add') {
    if (!isHidden(id)) return { err: 'Hide the game first.' };
    const q = String(m.user ?? '').trim().replace(/^@/, '').toLowerCase();
    const p = q && [...profiles.values()].find(x => x.user && x.user.toLowerCase() === q);
    if (!p) return { err: 'No account with that username.' };
    if (games[id].includes(p.pid)) return { ok: true };
    if (games[id].length >= MAX_PEOPLE) return { err: 'That list is full.' };
    games[id].push(p.pid);
  } else if (m.op === 'del') {
    if (!isHidden(id)) return { ok: true };
    const p = byTag(m.pt); if (!p) return { ok: true };
    games[id] = games[id].filter(x => x !== p.pid);
  } else return { err: 'No such change.' };
  save();
  return { ok: true };
}
/** A deleted account leaves every list. */
export function forget(pid) {
  let ch = false;
  for (const id of Object.keys(games)) if (games[id].includes(pid)) { games[id] = games[id].filter(x => x !== pid); ch = true; }
  if (ch) save();
}
