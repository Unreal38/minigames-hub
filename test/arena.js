// The Arena (public/arena.js, server/arena.js): seasons and rating maths; the band is hidden from a fresh server on, so
// only hosts and its testers get ranked tables, the ranked Pet Battles queue and the season boards; ranked Beacon tables
// take six accounts and nothing else; a ranked Pet Battle moves both season ratings and shows on the board and profile.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { seasonOf, seasonLabel, daysLeft, delta, tierOf, tierName, sameCut, START, TIERS } from '../public/arena.js';
const PORT = 21900 + (Math.random() * 900 | 0);
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'cozy-arena-'));
const wait = ms => new Promise(r => setTimeout(r, ms));
let srv;
const fail = m => { console.error('FAIL', m); srv?.kill(); process.exit(1); };
const until = async (f, what, ms = 8000) => { const t0 = Date.now(); while (!f()) { await wait(30); if (Date.now() - t0 > ms) fail('timeout: ' + what); } };

// ---- the rules ----
let s = seasonOf('2026-11-29');
if (s.id !== 'winter-2026' || s.end !== '2027-02-28') fail('winter 2026 ' + JSON.stringify(s));
if (seasonOf('2027-01-10').id !== 'winter-2026' || seasonOf('2027-03-01').id !== 'spring-2027' || seasonOf('2027-06-01').id !== 'summer-2027' || seasonOf('2027-09-01').id !== 'autumn-2027' || seasonOf('2027-11-14').id !== 'autumn-2027' || seasonOf('2027-11-15').id !== 'winter-2027') fail('season starts');
if (seasonOf('2028-01-01').end !== '2028-02-29') fail('a leap year winter ends on 29 Feb');
if (seasonLabel('winter-2026', true) !== 'Zima 2026' || seasonLabel('spring-2027', false) !== 'Spring 2027') fail('season names');
if (daysLeft('2026-11-29', '2027-02-28') !== 91) fail('days left');
if (delta(10, 1000, 1000, true) + delta(10, 1000, 1000, false) !== 0 || delta(10, 1000, 1000, true) <= 0) fail('even match is zero-sum');
if (delta(0, 1000, 1000, true) <= delta(10, 1000, 1000, true)) fail('placement games move faster');
if (delta(10, 1400, 1000, true) >= delta(10, 1000, 1400, true)) fail('beating a stronger side pays more');
if (tierOf(START) !== 1 || tierOf(0) !== 0 || tierOf(99999) !== TIERS.length - 1 || tierName(3, true) !== 'Błyskawica') fail('tiers');
if (sameCut(0) !== 1 || sameCut(2) !== .5 || sameCut(4) !== 0) fail('same-opponent cut');

// ---- the server ----
srv = spawn('node', ['server/server.js'], { env: { BOT_PAY: 'full', ...process.env, PORT, HOST: '127.0.0.1', DATA_DIR, ADMINS: 'boss', GEO: 'off', FARM_TEST: '1' }, stdio: 'inherit' }); await wait(900);
function player(name) {
  const p = { name, me: null, auth: null, room: null, rooms: null, hide: null, hidden: null, rk: null, card: null, errs: [], farm: null, last: null, fought: null, battle: null };
  p.ready = new Promise(res => {
    const ws = p.ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
    p.send = m => ws.send(JSON.stringify(m));
    ws.onopen = () => p.send({ t: 'hello', name, color: '#ff8fab' });
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.t === 'me') { p.me = m.me; if (m.arena) p.moved = m.arena; res(p); }
      if (m.t === 'auth') p.auth = m;
      if (m.t === 'room') p.room = m.room;
      if (m.t === 'aq') p.aq = m;
      if (m.t === 'state') p.state = m.s;
      if (m.t === 'rooms') p.rooms = m.rooms;
      if (m.t === 'hide') p.hide = m;
      if (m.t === 'hidden') p.hidden = m;
      if (m.t === 'rankings') p.rk = m;
      if (m.t === 'player') p.card = m.p;
      if (m.t === 'err') p.errs.push(m.msg);
      if (m.t === 'farm') { p.last = m; if (m.farm) p.farm = m.farm; if (m.battle) p.battle = m.battle; if (m.rpick) p.rpick = m.rpick; if (m.did === 'fought') p.fought = m; }
    };
  });
  p.reg = async user => { p.auth = null; p.send({ t: 'register', user, pass: 'hunter22' }); await until(() => p.auth, 'register ' + user); if (p.auth.err) fail('register ' + user + ' ' + p.auth.err); };
  p.farmDo = async a => { p.last = null; p.send({ t: 'farm', a }); await until(() => p.last, 'farm reply to ' + JSON.stringify(a)); return p.last; };
  p.change = async m => { p.hidden = null; p.send({ t: 'hide', ...m }); await until(() => p.hidden, 'hide ' + m.op); return p.hidden; };
  return p;
}
const boss = player('Boss'), ana = player('Ana'), bea = player('Bea'), gus = player('Gus');
await Promise.all([boss, ana, bea, gus].map(p => p.ready));
await boss.reg('boss'); await ana.reg('ana'); await bea.reg('bea');
for (const p of [ana, bea]) { await p.farmDo({ t: 'open' }); await p.farmDo({ t: 'starter', sp: 'puddlepup' }); }
await until(() => boss.me.admin, 'boss is a host');

// hidden from the first start: the host sees it marked as a test, players get nothing of it
if (!boss.me.test?.includes('arena') || !boss.me.ar || boss.me.ar.s !== seasonOf(boss.me.today).id) fail('the host sees the Arena ' + JSON.stringify([boss.me.test, boss.me.ar]));
if (!ana.me.hide?.includes('arena') || ana.me.ar) fail('a player does not');
ana.send({ t: 'create', game: 'beacon', ranked: true }); ana.send({ t: 'rankings', game: 'ar-p' }); ana.send({ t: 'farm', a: { t: 'queue', ranked: true, pets: [ana.farm.pets[0].id] } }); await wait(400);
if (ana.room || ana.rk || ana.last?.did === 'queue') fail('a player without the Arena made a ranked table, read its board or joined its queue');
let r = await ana.farmDo({ t: 'fight', mode: 'practice', pets: [ana.farm.pets[0].id] });
if (!r.err) fail('without the Arena, practice still needs a Training Yard');

// testers
for (const u of ['ana', 'bea']) { r = await boss.change({ op: 'add', game: 'arena', user: u }); if (r.err) fail('add ' + u + ' ' + r.err); }
await until(() => ana.me.ar && ana.me.test?.includes('arena') && bea.me.ar, 'testers get the season');
if (ana.me.ar.b || ana.me.ar.p || ana.me.ar.end !== seasonOf(ana.me.today).end) fail('a fresh season record ' + JSON.stringify(ana.me.ar));

// ranked Beacon Brawl: a queue, never a hand-made table; six accounts start straight on the pick screen
ana.send({ t: 'create', game: 'beacon', ranked: true }); await wait(300);
if (ana.room) fail('nobody opens a ranked table by hand');
gus.send({ t: 'aq', on: true }); await wait(300); if (gus.aq) fail('no queue without the Arena');
ana.send({ t: 'aq', on: true }); await until(() => ana.aq?.n === 1, 'ana waits');
bea.send({ t: 'aq', on: true }); await until(() => ana.aq.n === 2 && bea.aq?.n === 2 && bea.aq.of === 6, 'two wait');
ana.send({ t: 'create', game: 'ttt' }); await until(() => ana.room && bea.aq.n === 1, 'opening a table leaves the queue');
ana.send({ t: 'leave' }); await until(() => !ana.room, 'left');
bea.send({ t: 'aq', on: false }); await until(() => bea.aq.on === false, 'bea stops');
const more = ['cy', 'di', 'ed'].map(n => player(n)); await Promise.all(more.map(p => p.ready));
for (const p of more) { await p.reg(p.name + 'acct'); r = await boss.change({ op: 'add', game: 'arena', user: p.name + 'acct' }); if (r.err) fail('add ' + r.err); }
await until(() => more.every(p => p.me.ar), 'more testers');
const six = [boss, ana, bea, ...more];
for (const p of six) { p.aq = null; p.send({ t: 'aq', on: true }); await wait(60); }
await until(() => six.every(p => p.room && p.state), 'six players get a match');
if (six.some(p => p.room.code !== ana.room.code || !p.room.ranked || p.room.state !== 'play' || p.state.stage !== 'pick' || !p.state.ranked || p.aq.on !== false)) fail('the queue starts a ranked match on the pick screen ' + JSON.stringify([ana.room.state, ana.state.stage]));
gus.send({ t: 'rooms' }); await until(() => gus.rooms, 'table list'); if (gus.rooms.some(x => x.code === ana.room.code)) fail('a ranked match is not on the open tables list');
for (const p of six) p.send({ t: 'leave' });
await until(() => six.every(p => !p.room), 'all left');

// Pet Battles from the hub: no buildings needed, and the ranked queue only meets the ranked queue
r = await ana.farmDo({ t: 'fight', mode: 'practice', pets: [ana.farm.pets[0].id] });
if (r.err || !r.battle) fail('practice from the Arena needs no Training Yard ' + r.err);
// the hub's team window: the pets, the saved team; a practice battle left half way never blocks the next one
r = await ana.farmDo({ t: 'team', way: 'practice' });
if (r.team?.way !== 'practice' || r.team.pets.length !== 1 || r.team.pets[0].el !== 'Tide' || r.team.def[0] !== ana.farm.pets[0].id || r.team.live) fail('team window ' + JSON.stringify(r.team));
r = await ana.farmDo({ t: 'fight', mode: 'practice', pets: [ana.farm.pets[0].id], fresh: true });
if (r.err || !r.battle || r.battle.over !== null) fail('from the hub a new battle replaces the one left behind ' + r.err);
await ana.farmDo({ t: 'bquit' });
r = await ana.farmDo({ t: 'pals' }); if (!Array.isArray(r.pals)) fail('friends to challenge');
r = await ana.farmDo({ t: 'queue', ranked: true, pets: [ana.farm.pets[0].id] });
if (r.did !== 'queue' || !r.ranked || r.wait < 60_000) fail('ranked queue ' + JSON.stringify(r));
r = await bea.farmDo({ t: 'queue', pets: [bea.farm.pets[0].id] });
if (r.did !== 'queue' || r.ranked || r.battle) fail('a quick search never meets a ranked one');
await bea.farmDo({ t: 'unqueue' });
await ana.farmDo({ t: 'unqueue' });
// from the hub the search comes first: both get a team pick once they have met, and the battle starts when both are ready
r = await ana.farmDo({ t: 'rqueue', fresh: true });
if (r.did !== 'queue' || !r.ranked) fail('ranked search without a team ' + JSON.stringify(r));
ana.battle = null; bea.send({ t: 'farm', a: { t: 'rqueue', fresh: true } });
await until(() => ana.rpick && bea.rpick, 'both get the team pick');
if (ana.rpick.foe !== 'Bea' || !ana.rpick.team.pets.length || ana.rpick.left < 10_000 || ana.battle) fail('team pick ' + JSON.stringify(ana.rpick));
r = await ana.farmDo({ t: 'fight', mode: 'practice', pets: [ana.farm.pets[0].id] }); if (!r.err) fail('nothing else starts during the pick');
r = await ana.farmDo({ t: 'rpick', pets: [ana.farm.pets[0].id] }); if (r.did !== 'rpick' || ana.battle) fail('one side ready waits for the other');
bea.send({ t: 'farm', a: { t: 'rpick', pets: [bea.farm.pets[0].id] } });
await until(() => ana.battle && bea.battle, 'ranked battle starts');
if (!ana.battle.ranked || !bea.battle.ranked || !ana.battle.live) fail('a ranked live battle');
bea.send({ t: 'farm', a: { t: 'bquit' } }); await until(() => ana.fought && bea.fought, 'battle over');
const up = ana.fought.prize.ar, down = bea.fought.prize.ar;
if (!ana.fought.prize.won || !up || !down || up.m !== 'p' || up.d <= 0 || down.d >= 0 || up.r !== START + up.d || down.r !== START + down.d || up.n !== 1) fail('leaving is a loss and both ratings move ' + JSON.stringify([up, down]));

// the board, the profile card and "me" carry it
ana.me = null; ana.send({ t: 'rankings', game: 'ar-p' }); await until(() => ana.rk, 'board');
if (ana.rk.game !== 'ar-p' || ana.rk.rows.length !== 2 || !ana.rk.rows[0].me || ana.rk.rows[0].ar !== up.r || ana.rk.rows[0].at !== up.t || ana.rk.season !== seasonOf(boss.me.today).id) fail('season board ' + JSON.stringify(ana.rk));
bea.send({ t: 'player', pt: ana.rk.rows[0].pt }); await until(() => bea.card, 'card');
if (bea.card.ar?.p?.r !== up.r || bea.card.ar.p.n !== 1 || bea.card.ar.b) fail('profile card ' + JSON.stringify(bea.card.ar));
gus.send({ t: 'player', pt: ana.rk.rows[0].pt }); await until(() => gus.card, 'card for a guest');
if (gus.card.ar) fail('people without the Arena do not see ratings yet');

// shown to everyone: the test ratings are wiped
r = await boss.change({ op: 'show', game: 'arena' });
await until(() => gus.me.ar && !gus.me.hide?.includes('arena') && ana.me?.ar, 'everyone gets the Arena');
if (ana.me.ar.p || ana.me.ar.hist.length) fail('test ratings wiped when the Arena opens ' + JSON.stringify(ana.me.ar));
ana.rk = null; ana.send({ t: 'rankings', game: 'ar-p' }); await until(() => ana.rk, 'board again');
if (ana.rk.rows.length) fail('an empty board after the wipe');
gus.errs.length = 0; gus.send({ t: 'aq', on: true }); await until(() => gus.errs.length, 'guest refused');
if (gus.aq || !/account/.test(gus.errs[0])) fail('guests can not queue for ranked');

console.log('arena ok');
srv.kill(); process.exit(0);
