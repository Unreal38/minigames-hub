// Hidden games (server/hidden.js): a host hides a game; everyone else loses its tables, can't make, join or be invited
// to one, can't ask for its ranking, and search engines don't get its page; players on the game's list see it like a
// host. The setting survives a restart.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const PORT = 19980 + (Math.random() * 900 | 0);
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'cozy-hidden-'));
const wait = ms => new Promise(r => setTimeout(r, ms));
let srv;
const start = async () => { srv = spawn('node', ['server/server.js'], { env: { BOT_PAY: 'full', ...process.env, PORT, HOST: '127.0.0.1', DATA_DIR, ADMINS: 'Boss', GEO: 'off' }, stdio: 'inherit' }); await wait(900); };
const stop = async () => { srv.kill(); await new Promise(r => srv.once('exit', r)); };
const fail = m => { console.error('FAIL', m); srv?.kill(); process.exit(1); };
const until = async (f, what, ms = 8000) => { const t0 = Date.now(); while (!f()) { await wait(50); if (Date.now() - t0 > ms) fail('timeout: ' + what); } };

function player(name, token) {
  const p = { name, token, me: null, auth: null, room: null, rooms: null, hide: null, hidden: null, rk: null, pop: null, errs: [], inv: [] };
  p.connect = () => new Promise((res, rej) => {
    const ws = p.ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
    p.send = m => ws.send(JSON.stringify(m));
    ws.onopen = () => p.send({ t: 'hello', token: p.token, name, color: '#ff8fab' });
    ws.onerror = () => rej(new Error('ws error'));
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.t === 'welcome') p.token = m.token;
      if (m.t === 'me') { p.me = m.me; p.hide = { hide: m.me.hide, test: m.me.test }; res(p); }
      if (m.t === 'auth') p.auth = m;
      if (m.t === 'room') p.room = m.room;
      if (m.t === 'rooms') p.rooms = m.rooms;
      if (m.t === 'hide') p.hide = m;
      if (m.t === 'hidden') p.hidden = m;
      if (m.t === 'rankings') p.rk = m;
      if (m.t === 'pop') p.pop = m;
      if (m.t === 'tinvite') p.inv.push(m);
      if (m.t === 'err') p.errs.push(m.msg);
    };
  });
  p.ask = async m => { p.auth = null; p.send(m); await until(() => p.auth, m.t); return p.auth; };
  p.change = async m => { p.hidden = null; p.send({ t: 'hide', ...m }); await until(() => p.hidden, 'hide ' + m.op); return p.hidden; };
  return p;
}
const page = async u => (await fetch(`http://127.0.0.1:${PORT}${u}`)).text();

await start();
const boss = await player('Kuba').connect(), ana = await player('Ana').connect(), bea = await player('Bea').connect();
if ((await boss.ask({ t: 'register', user: 'boss', pass: 'apple123' })).ok !== 'register') fail('register boss');
if ((await ana.ask({ t: 'register', user: 'ana', pass: 'apple123' })).ok !== 'register') fail('register ana');
if ((await bea.ask({ t: 'register', user: 'bea', pass: 'apple123' })).ok !== 'register') fail('register bea');
await until(() => boss.me.admin, 'boss is a host');
// the Arena is the one thing hidden from the very first start (it is still being built)
if (ana.me.hide?.join() !== 'arena' || ana.me.test?.length || ana.me.ar) fail('only the Arena hidden at first ' + JSON.stringify(ana.me));
if (!(await page('/gry')).includes('/gry/kolko-i-krzyzyk')) fail('the game list links Tic-Tac-Toe at first');

// Not a host: no list, no changes.
ana.send({ t: 'hide', op: 'hide', game: 'ttt' }); ana.send({ t: 'hide', op: 'list' }); await wait(400);
if (ana.hidden) fail('a player saw or changed the hidden games');
if ((await boss.change({ op: 'hide', game: 'nope' })).err !== 'No such game.') fail('only real games can be hidden');

// The host hides Tic-Tac-Toe and Pet Pop.
let r = await boss.change({ op: 'hide', game: 'ttt' });
if (r.games.map(g => g.id).sort().join() !== 'arena,ttt') fail('ttt hidden ' + JSON.stringify(r));
await boss.change({ op: 'hide', game: 'pop' });
await until(() => ana.hide?.hide?.includes('ttt') && ana.hide.hide.includes('pop'), 'ana is told what she can not see');
if (!boss.hide.test?.includes('ttt') || boss.hide.hide?.length) fail('the host sees hidden games, marked ' + JSON.stringify(boss.hide));

// Nobody else can make a table of it, play the hidden solo game or ask for its ranking.
ana.errs = []; ana.send({ t: 'create', game: 'ttt' }); await until(() => ana.errs.length, 'create refused');
if (ana.errs[0] !== 'That game is not open yet.' || ana.room) fail('a hidden game table was made ' + ana.errs);
ana.send({ t: 'pop', a: { k: 'state' } }); await until(() => ana.pop, 'pop answer');
if (ana.pop.err !== 'That game is not open yet.') fail('hidden Pet Pop answered ' + JSON.stringify(ana.pop));
ana.rk = null; ana.send({ t: 'rankings', game: 'ttt' }); await wait(400);
if (ana.rk) fail('a hidden game ranking was sent');
ana.send({ t: 'rankings', game: 'ludo' }); await until(() => ana.rk, 'other rankings still work');

// The host's table: only the host's own list shows it; Ana can't join by code or be invited.
boss.send({ t: 'create', game: 'ttt' }); await until(() => boss.room?.code, 'host makes a table');
const code = boss.room.code;
await wait(2500);
ana.rooms = null; ana.send({ t: 'rooms' }); boss.rooms = null; boss.send({ t: 'rooms' });
await until(() => ana.rooms && boss.rooms, 'table lists');
if (ana.rooms.some(x => x.code === code)) fail('the hidden table is in a player list');
ana.errs = []; ana.send({ t: 'join', code }); await until(() => ana.errs.length, 'join refused');
if (ana.room) fail('joined a hidden game table by code');
boss.send({ t: 'friend', op: 'add', user: 'ana' }); ana.send({ t: 'friend', op: 'add', user: 'boss' }); await wait(500);
boss.errs = []; boss.send({ t: 'tinvite', pt: ana.me.pt }); await until(() => boss.errs.length, 'invite refused');
if (boss.errs[0] !== 'That friend can’t see this game yet.' || ana.inv.length) fail('invited to a hidden game ' + boss.errs);

// Search engines: no page, not in the list or the sitemap.
if ((await page('/gry')).includes('/gry/kolko-i-krzyzyk')) fail('hidden game in the game list');
if ((await page('/sitemap.xml')).includes('kolko-i-krzyzyk')) fail('hidden game in the sitemap');
if (!(await (await fetch(`http://127.0.0.1:${PORT}/gry/kolko-i-krzyzyk`)).status === 404)) fail('hidden game page still served');
if ((await page('/')).includes('Kółko i krzyżyk')) fail('hidden game in the home page list');

// Ana goes on the list: she sees it, its tables, and can join. Bea still can't.
if ((await boss.change({ op: 'add', game: 'ttt', user: 'nobody' })).err !== 'No account with that username.') fail('unknown user added');
r = await boss.change({ op: 'add', game: 'ttt', user: '@Ana' });
if (r.games.find(g => g.id === 'ttt').people[0]?.user !== 'ana') fail('ana on the list ' + JSON.stringify(r));
await until(() => ana.hide?.test?.includes('ttt') && !ana.hide.hide.includes('ttt'), 'ana now sees ttt');
await until(() => ana.rooms?.some(x => x.code === code), 'ana sees the table');
bea.rooms = null; bea.send({ t: 'rooms' }); await until(() => bea.rooms, 'bea list');
if (bea.rooms.some(x => x.code === code)) fail('bea sees the hidden table');
ana.send({ t: 'join', code }); await until(() => ana.room?.code === code, 'ana joins');
ana.send({ t: 'leave' }); await until(() => !ana.room, 'ana leaves');

// It is still hidden after a restart, with the same list.
await stop();
// A game the server has never seen before (here: Sky Pool taken off the known list) starts hidden after the restart.
const saved = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'hidden.json'), 'utf8'));
if (!saved.known?.includes('pool') || saved.games.pool) fail('every game known at first, none hidden by that ' + JSON.stringify(saved));
saved.known = saved.known.filter(x => x !== 'pool'); fs.writeFileSync(path.join(DATA_DIR, 'hidden.json'), JSON.stringify(saved));
await start();
const ana2 = await player('Ana', ana.token).connect(), boss2 = await player('Kuba', boss.token).connect(), bea2 = await player('Bea', bea.token).connect();
if (!ana2.me.test?.includes('ttt') || !ana2.me.hide?.includes('pop')) fail('ana access after restart ' + JSON.stringify(ana2.hide));
if (!bea2.me.hide?.includes('ttt')) fail('bea access after restart');
if (!bea2.me.hide?.includes('pool') || !boss2.me.test?.includes('pool')) fail('a new game starts hidden ' + JSON.stringify(bea2.me.hide));
if (!JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'hidden.json'), 'utf8')).known.includes('pool')) fail('the new game is known now');

// Removing Ana and showing the game again.
r = await boss2.change({ op: 'del', game: 'ttt', pt: ana2.me.pt });
if (r.games.find(g => g.id === 'ttt').people.length) fail('ana removed');
await until(() => ana2.hide?.hide?.includes('ttt'), 'ana lost ttt');
await boss2.change({ op: 'show', game: 'ttt' }); await boss2.change({ op: 'show', game: 'pop' }); await boss2.change({ op: 'show', game: 'pool' });
await until(() => bea2.hide?.hide?.join() === 'arena', 'bea sees everything again');
bea2.send({ t: 'create', game: 'ttt' }); await until(() => bea2.room?.code, 'bea makes a ttt table again');
if (!(await page('/gry')).includes('/gry/kolko-i-krzyzyk')) fail('the game list links Tic-Tac-Toe again');

console.log('hidden games OK');
srv.kill(); process.exit(0);
