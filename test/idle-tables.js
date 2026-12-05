// Idle tables test (Kuba, 2026-12-05): a finished table, or a waiting room, closes after a quiet spell even when a
// forgotten tab is still open on it, so the hub's table list never keeps a dead "Just finished" table for hours.
// A table where people still chat or vote stays open.
import { spawn } from 'node:child_process';
const PORT = 27080 + (Math.random() * 900 | 0);
const srv = spawn('node', ['server/server.js'], { env: { BOT_PAY: 'full', ...process.env, PORT, HOST: '127.0.0.1', DATA_DIR: `/tmp/ct-test-${PORT}`, GEO: 'off', END_IDLE_MS: '1500', LOBBY_IDLE_MS: '2500' }, stdio: 'inherit' });
const wait = ms => new Promise(r => setTimeout(r, ms));
const fail = m => { console.error('FAIL', m); srv.kill(); process.exit(1); };
const until = async (f, what, ms = 8000) => { const t0 = Date.now(); while (!f()) { await wait(30); if (Date.now() - t0 > ms) fail('timeout: ' + what); } };
await wait(700);
function player(name) {
  const p = { name, room: null, s: null, rooms: [], errs: [] };
  p.connect = () => new Promise(res => {
    const ws = p.ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
    p.send = m => ws.send(JSON.stringify(m));
    ws.onopen = () => p.send({ t: 'hello', name, color: '#ff8fab' });
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.t === 'me') res(p);
      if (m.t === 'room') { p.room = m.room; if (!m.room) p.s = null; }
      if (m.t === 'state') p.s = m.s;
      if (m.t === 'rooms') p.rooms = m.rooms;
      if (m.t === 'err') p.errs.push(m.msg);
    };
  });
  return p;
}
const [ana, bo, cy] = await Promise.all(['Ana', 'Bo', 'Cy'].map(n => player(n).connect()));

// 1. A waiting room nobody touches closes; one where someone chats stays.
ana.send({ t: 'create', game: 'ttt', opts: { mode: 'classic', to: 1, timer: 10 } });
bo.send({ t: 'create', game: 'ttt', opts: { mode: 'classic', to: 1, timer: 10 } });
await until(() => ana.room && bo.room, 'create');
const t0 = Date.now();
while (Date.now() - t0 < 4000) { bo.send({ t: 'chat', text: 'still here' }); await wait(600); }
if (ana.room) fail('an untouched waiting room should have closed');
if (!ana.errs.some(e => /closed after a while/.test(e))) fail('Ana was not told why the table closed');
if (!bo.room) fail('a waiting room with chat must stay open');
bo.send({ t: 'leave' }); await until(() => !bo.room, 'bo leaves');

// 2. A finished game with the page still open closes after the quiet spell and leaves the table list.
cy.send({ t: 'create', game: 'ttt', opts: { mode: 'classic', to: 1, timer: 10, bots: 'chill' } });
await until(() => cy.room, 'cy create');
cy.send({ t: 'start' });
await until(() => cy.s?.ph === 'play', 'start');
for (let i = 0; i < 3000 && cy.s?.ph === 'play'; i++) {
  if (cy.s.stage === 'play' && cy.s.turn === cy.s.me) { const free = cy.s.board.findIndex(x => x < 0); const mv = cy.s.mv; cy.send({ t: 'act', a: { t: 'place', c: free } }); for (let k = 0; k < 40 && cy.s?.mv === mv && cy.s?.ph === 'play'; k++) await wait(25); }
  else await wait(50);
}
if (cy.s?.ph !== 'end') fail('match did not finish');
const code = cy.room.code;
await until(() => ana.rooms.some(r => r.code === code && r.state !== 'lobby'), 'finished table listed');
await wait(700);
if (!cy.room) fail('closed too early');
await until(() => !cy.room, 'finished table closed with the page open', 5000);
await until(() => !ana.rooms.some(r => r.code === code), 'finished table gone from the list');
console.log('OK idle tables: quiet waiting rooms and finished tables close, busy ones stay');
srv.kill(); process.exit(0);
