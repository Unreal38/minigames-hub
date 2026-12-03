// First-day funnel (server/funnel.js): a new browser from search that lands via a game page, plays a bot game to the
// end and makes an account is counted once per step; a returning browser is not new; only daily totals reach disk.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const PORT = 20900 + (Math.random() * 900 | 0);
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'cozy-fun-'));
const wait = ms => new Promise(r => setTimeout(r, ms));
let srv;
const boot = async () => { srv = spawn('node', ['server/server.js'], { env: { BOT_PAY: 'full', ...process.env, PORT, HOST: '127.0.0.1', DATA_DIR, GEO: 'off' }, stdio: 'inherit' }); await wait(700); };
const stop = async () => { const done = new Promise(r => srv.once('exit', r)); srv.kill('SIGTERM'); await done; };
const fail = m => { console.error('FAIL', m); srv?.kill(); process.exit(1); };
const until = async (f, what, ms = 8000) => { const t0 = Date.now(); while (!f()) { await wait(50); if (Date.now() - t0 > ms) fail('timeout: ' + what); } };

function visit(token, extra = {}) {
  const p = { token, msgs: [] };
  p.ready = new Promise(res => {
    const ws = p.ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
    ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', token, name: 'X', color: '#ff8fab', ...extra }));
    ws.onerror = () => {};
    ws.onmessage = e => { const m = JSON.parse(e.data); p.msgs.push(m); if (m.t === 'welcome') { p.token = m.token; res(); } };
  });
  p.send = m => p.ws.send(JSON.stringify(m));
  p.close = () => p.ws.close();
  return p;
}

await boot();
const a = visit(undefined, { ref: 'search', land: 'page' }); await a.ready;
a.send({ t: 'hay', a: { t: 'open' } }); // a solo game opened counts as played
await until(() => a.msgs.some(m => m.t === 'hay' && m.s), 'hay open');
a.send({ t: 'hay', a: { t: 'open' } }); await wait(150); // twice is still once
a.send({ t: 'register', user: 'newbie', pass: 'apple123' }); await until(() => a.msgs.some(m => m.t === 'auth'), 'register');
const b = visit(); await b.ready; // plain visitor from nowhere
const b2 = visit(b.token, { ref: 'search' }); await b2.ready; // the same browser again: not new, not from search
a.close(); b.close(); b2.close(); await wait(200);
await stop();

const saved = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'funnel.json'), 'utf8'));
const days = Object.values(saved.days);
if (days.length !== 1) fail('one day ' + JSON.stringify(saved));
const d = days[0];
if (d.new !== 2 || d.search !== 1 || d.page !== 1 || d.played !== 1 || d.acct !== 1 || d.finished !== 0) fail('counts ' + JSON.stringify(d));
const text = JSON.stringify(saved);
if (text.includes(a.token) || text.includes(b.token) || text.includes('newbie')) fail('who was saved, not only totals');
fs.rmSync(DATA_DIR, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
console.log('funnel ok');
