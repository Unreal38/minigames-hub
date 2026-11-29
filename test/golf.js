// Mini Golf Party test: checks every hole and the physics, plays whole rounds on a fake clock, then a table over the real WebSocket server.
import { spawn } from 'node:child_process';
import * as golf from '../server/games/golf.js';
import { genSpec } from '../server/games/golfgen.js';
import { HOLES, buildHole, simulate, tileAt, MAX_STROKES, CAP_SCORE } from '../public/games/golf/course.js';

const fail = m => { console.error('FAIL', m); process.exit(1); };
const players = [{ id: 'a', name: 'Ana', color: '#ff8fab', av: [0, 0, 0, 0] }, { id: 'b', name: 'Bo', color: '#7ed3b2', av: [1, 1, 1, 1] }];

// holes: a tee and a cup, every tile can reach the cup, and no shot ever leaves the course
for (let i = 0; i < HOLES.length; i++) for (const mirror of [false, true]) {
  const H = buildHole(i, mirror);
  if (!H.tee || !H.cup) fail(`hole ${i} has no tee or cup`);
  for (const row of H.t) for (const T of row) if (T && H.dist[T.r * H.cols + T.c] > 1e8) fail(`hole ${i}: a tile cannot reach the cup`);
  for (let k = 0; k < 120; k++) {
    const r = simulate(H, H.tee.x, H.tee.z, k * .37, .3 + (k % 8) / 10, k * .7, k + 1);
    if (!Number.isFinite(r.x) || !Number.isFinite(r.z) || !tileAt(H, r.x, r.z)) fail(`hole ${i}: ball left the course`);
    if (r.path.length < 4 || r.path.length > 14 * 30 * 2 + 8 || r.ms > 15000) fail(`hole ${i}: bad path`);
    if (r.sunk && Math.hypot(r.x - H.cup.x, r.z - H.cup.z) > .01) fail('sunk ball is not in the cup');
  }
}
// random holes: always playable, with a sensible par, and not all alike
{
  const names = new Set(), used = [];
  for (let k = 0; k < 25; k++) {
    const spec = golf.makeHole(used), H = buildHole(spec);
    if (!H.tee || !H.cup || spec.par < 2 || spec.par > 5) fail('random hole is broken');
    for (const row of H.t) for (const T of row) if (T && H.dist[T.r * H.cols + T.c] > 1e8) fail('random hole: a tile cannot reach the cup');
    names.add(spec.name);
  }
  if (names.size < 25) fail('random holes repeat a name in one round');
}
// harder holes later in the round, and every new piece shows up somewhere; random shots on them always end on the course
{
  const seen = new Set(), pars = [[], []];
  for (let k = 0; k < 40; k++) {
    const d = k % 2, spec = golf.makeHole([], d), H = buildHole(spec, k % 4 > 1);
    pars[d].push(spec.par); for (const t of spec.tags || []) seen.add(t);
    if (spec.par < 2 || spec.par > 5) fail('random hole par out of range');
    for (const row of H.t) for (const T of row) if (T && H.dist[T.r * H.cols + T.c] > 1e8) fail('random hole: a tile cannot reach the cup');
    for (let j = 0; j < 30; j++) {
      const r = simulate(H, H.tee.x, H.tee.z, j * .41, .2 + (j % 8) / 10, j * .9, j + 1);
      if (!Number.isFinite(r.x) || !tileAt(H, r.x, r.z) || r.ms > 15000) fail('random hole: ball left the course or never stopped: ' + spec.name);
      if (!r.water && !r.sunk && tileAt(H, r.x, r.z).push) fail('ball came to rest on a speed arrow: ' + spec.name);
    }
  }
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  if (avg(pars[1]) <= avg(pars[0])) fail(`last holes are not harder: par ${avg(pars[0])} vs ${avg(pars[1])}`);
  for (let k = 0; k < 400; k++) for (const t of genSpec(k / 400).tags) seen.add(t);
  for (const t of ['ice', 'boost', 'slide', 'pets', 'tunnel', 'hump', 'guard']) if (!seen.has(t)) fail('never made a hole with ' + t);
}
// the new pieces: ice slides further, arrows push, a tunnel moves the ball, gates and pets bounce it
{
  const flat = ch => buildHole({ name: 't', par: 3, map: ['.....', '..H..', ...Array(10).fill('.....'), ch.repeat(5), '.....', '..T..', '.....'].slice(0, 16) });
  const grass = flat('.'), ice = buildHole({ name: 'i', par: 3, map: ['.....', '..H..', ...Array(13).fill('iiiii'), '..T..', '.....'] });
  const g = simulate(grass, 0, grass.tee.z, .02, .25, 0, 1), i = simulate(ice, 0, ice.tee.z, .02, .25, 0, 1);
  if (Math.abs(i.z - ice.tee.z) < Math.abs(g.z - grass.tee.z) * 1.4) fail('ice does not slide further than grass');
  const up = buildHole({ name: 'b', par: 3, map: ['.....', '..H..', '.....', '.....', '.....', '.....', '.....', '..^..', '..^..', '..^..', '.....', '..T..', '.....'] });
  const plain = buildHole({ name: 'b', par: 3, map: ['.....', '..H..', '.....', '.....', '.....', '.....', '.....', '.....', '.....', '.....', '.....', '..T..', '.....'] });
  if (simulate(up, up.tee.x, up.tee.z, 0, .15, 0, 1).z >= simulate(plain, plain.tee.x, plain.tee.z, 0, .15, 0, 1).z - .5) fail('speed arrows do not push the ball');
  const mir = buildHole({ name: 'm', par: 3, map: ['..H..', '.....', '>>>>.', '.....', '..T..'] }, true);
  if (mir.t[2][1].push[0] !== -1 || mir.t[2][0].k !== '.') fail('arrows are not turned round on a mirrored hole');
  const tun = buildHole({ name: 'u', par: 3, map: ['.....', '..H..', '.....', '..Q..', '#####', '.....', '..P..', '.....', '..T..', '.....'] });
  if (!tun.tunnel || tun.dist[tun.tunnel.a.r * tun.cols + tun.tunnel.a.c] > 1e8) fail('a tile beyond a tunnel cannot be reached');
  const tr = simulate(tun, tun.tee.x, tun.tee.z, 0, .3, 0, 1);
  if (tr.z > tun.tunnel.b.z || !tr.fx.some(f => f[1] === 't') || !tr.fx.some(f => f[1] === 'u')) fail('the ball did not go through the tunnel');
  const gate = buildHole({ name: 'g', par: 3, map: ['.....', '..H..', '.....', '.....', '.....', '.....', '..T..', '.....'], slide: [{ c: 2, r: 4, hl: 2.4, amp: 0, w: 1 }] });
  if (simulate(gate, gate.tee.x, gate.tee.z, 0, .4, 0, 1).z < gate.slides[0].z || !simulate(gate, gate.tee.x, gate.tee.z, 0, .4, 0, 1).fx.some(f => f[1] === 'g')) fail('a gate did not stop the ball');
  const pet = buildHole({ name: 'k', par: 3, map: ['.....', '..H..', '.....', '.....', '.....', '.....', '..T..', '.....'], pets: [{ sp: 'mossbun', c: 2, r: 4, amp: 0, w: 1 }] });
  if (!simulate(pet, pet.tee.x, pet.tee.z, 0, .4, 0, 1).fx.some(f => f[1] === 'k')) fail('a pet did not bounce the ball');
}
// the next random hole is made on a helper thread while the current one is played
{
  const G = golf.create(players, { holes: 3, seats: 2 });
  await new Promise(r => setTimeout(r, 4000));
  let now = Date.now();
  for (let i = 0; i < 4000 && G.hi === 0; i++) { now += 150; golf.tick(G, now); }
  if (G.hi !== 1 || !G.order[1]?.map || G.order[1].diff !== .5) fail('second hole missing or not made for its place in the round');
}
// a ball going far too fast skips over the cup instead of dropping in
{
  const H = buildHole(0), r = simulate(H, H.cup.x, H.cup.z + 1.5, 0, 1, 0, 3);
  if (r.sunk && r.path.length < 30) fail('a full power putt dropped straight in');
  const slow = simulate(H, H.cup.x, H.cup.z + 1.5, 0, .2, 0, 3);
  if (!slow.sunk) fail('a gentle straight putt did not drop');
}
// the same shot always gives the same path
{
  const H = buildHole(6), a = simulate(H, H.tee.x, H.tee.z, .2, .8, 1, 5), b = simulate(H, H.tee.x, H.tee.z, .2, .8, 1, 5);
  if (JSON.stringify(a) !== JSON.stringify(b)) fail('physics is not repeatable');
}

function play(opts) {
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    const G = golf.create(players, opts);
    const o = golf.cleanOpts(opts);
    if (G.seats.length !== Math.max(2, o.seats) || G.order.length !== o.holes) fail('wrong seats or holes');
    if (golf.act(G, 0, { t: 'shot', ang: 0, pow: .5 })) fail('putted before the hole opened');
    for (let i = 0; i < 400000 && G.ph === 'play'; i++) {
      now += 150;
      if (G.stage === 'bet' && (golf.act(G, 0, { t: 'bet', on: 0, amt: 10 }) || golf.act(G, 0, { t: 'skip' }))) fail('golf has no bets any more');
      if (G.stage === 'play') {
        const b = G.balls[0];
        if (G.turn !== 0 && golf.act(G, 0, { t: 'shot', ang: 0, pow: .5 })) fail('putted out of turn');
        if (G.turn === 0 && now >= G.turnFrom) { // seat 0 putts roughly at the cup, seat 1 never plays (the game putts for them)
          const H = G.H, before = b.strokes;
          if (golf.act(G, 0, { t: 'shot', ang: 99, pow: 3 }) || golf.act(G, 0, { t: 'shot', ang: 'x', pow: .5 })) fail('bad shot accepted');
          if (!golf.act(G, 0, { t: 'shot', ang: Math.atan2(H.cup.x - b.x, -(H.cup.z - b.z)) + (Math.random() - .5) * .3, pow: .25 + Math.random() * .5 })) fail('shot refused');
          if (golf.act(G, 0, { t: 'shot', ang: 0, pow: .5 })) fail('putted while the ball was rolling');
          if (G.turn >= 0 && G.turn !== 0 && G.turn !== (G.balls.findIndex((x, i) => i > 0 && !x.sunk && !x.out))) fail('turn did not pass to the next ball');
          if (b.strokes <= before || b.strokes > MAX_STROKES) fail('stroke count wrong');
          if (!tileAt(H, b.x, b.z)) fail('ball rests off the course');
        }
      }
      const was = G.stage; golf.tick(G, now);
      if (was === 'play' && G.stage === 'done') {
        const R = G.holeRes;
        if (R.scores.some(s => s < 1 || s > CAP_SCORE)) fail('bad hole scores');
        if (R.win >= 0 && R.scores[R.win] !== Math.min(...R.scores)) fail('hole winner did not have the fewest strokes');
      }
      JSON.stringify(golf.view(G, 0));
    }
    if (G.ph !== 'end') fail('round did not end');
    const r = golf.results(G);
    if (r.filter(x => x.win).length !== 1 || !r[G.win].win) fail('results disagree');
    if (G.res.totals[G.win] !== Math.min(...G.res.totals)) fail('winner does not have the fewest strokes');
    if (G.cards.some(c => c.length !== o.holes)) fail('scorecards incomplete');
    if (r.some(x => 'coinNet' in x) || !r[1].idle || r[0].idle) fail('results wrong');
    if ('coins' in golf.view(G, 0).seats[0] || golf.meta.bank) fail('golf still has a coin wallet');
    return G;
  } finally { Date.now = realNow; }
}
const g1 = play({ holes: 3, seats: 4, course: 'classic' });
const g3 = play({ holes: 3, seats: 4 });
if (g3.opts.course !== 'random' || g3.order.some(o => typeof o !== 'object')) fail('default course is not random');
console.log('3 holes: winner', g1.seats[g1.win].name, 'totals', g1.res.totals.join(' '));
const g2 = play({ holes: 9, seats: 6, bots: 'sharp', course: 'classic' });
console.log('9 holes, sharp bots: winner', g2.seats[g2.win].name, 'totals', g2.res.totals.join(' '), 'par', g2.res.par);
// bots finish holes in a sensible number of strokes
if (g2.res.totals.slice(2).some(t => t > g2.res.par + 22)) fail('sharp bots are hopeless: ' + g2.res.totals);

// a splash is the putt plus one penalty stroke, and the penalty is sent to every player so it can be shown
{
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const G = golf.create(players, { holes: 9, seats: 2, course: 'classic' });
    let found = null;
    for (let h = 0; h < 9 && !found; h++) {
      G.H = buildHole(h); G.H.key = 't' + h;
      for (let k = 0; k < 600 && !found; k++) { const ang = k * .113, pow = .2 + (k % 9) / 10; if (simulate(G.H, G.H.tee.x, G.H.tee.z, ang, pow, 0, 1).water) found = { ang, pow }; }
    }
    if (!found) fail('no classic hole has reachable water');
    let hit = false;
    for (let k = 0; k < 40 && !hit; k++) { // the server rolls its own random seed, so keep trying the same water shot
      G.stage = 'play'; G.holeAt = now; G.turn = 0; G.turnFrom = now; G.turnEnd = now + 25000;
      G.balls = G.seats.map(() => ({ x: G.H.tee.x, z: G.H.tee.z, strokes: 0, pen: 0, sunk: 0, out: false, busy: 0, shot: null, think: 0 }));
      if (!golf._shoot(G, 0, found.ang, found.pow, now)) fail('test water shot refused');
      hit = G.balls[0].shot.water;
    }
    if (!hit) fail('water shot never splashed');
    const b = G.balls[0], v = golf.view(G, 1).seats[0];
    if (b.strokes !== 2 || b.pen !== 1 || b.shot.pen !== 1) fail('a splash should be 1 putt + 1 penalty');
    if (v.pen !== 1 || v.shot.pen !== 1 || v.strokes !== 2) fail('other players are not told about the penalty');
  } finally { Date.now = realNow; }
}

// a watcher takes over a bot at the next hole and keeps its score
{
  const G = golf.create(players, { holes: 3, seats: 4 });
  golf.seatWatcher(G, { id: 'c', name: 'Cy', color: '#9aa8ff', av: [2, 2, 2, 2] }, true);
  if (G.seats.some(s => s.id === 'c')) fail('watcher seated mid-hole');
  let now = Date.now();
  for (let i = 0; i < 4000 && G.hi === 0; i++) { now += 150; golf.tick(G, now); }
  if (G.hi !== 1 || !G.seats.some(s => s.id === 'c' && s.human && !s.bot)) fail('watcher was not seated at the next hole');
}

// over the wire
const PORT = 19080 + (Math.random() * 900 | 0);
const srv = spawn('node', ['server/server.js'], { env: { BOT_PAY: 'full', ...process.env, PORT, HOST: '127.0.0.1', DATA_DIR: `/tmp/ct-test-${PORT}` }, stdio: 'inherit' });
const bail = m => { srv.kill(); fail(m); };
await new Promise(r => setTimeout(r, 600));
const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
let room = null, state = null;
const send = m => ws.send(JSON.stringify(m));
ws.onopen = () => send({ t: 'hello', name: 'Ana', color: '#ff8fab' });
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'room') room = m.room; if (m.t === 'state') state = m.s; };
const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(300);
send({ t: 'create', game: 'golf', opts: { holes: 3, seats: 6, timer: 10 } });
await wait(300);
if (room?.game !== 'golf' || room.opts.holes !== 3 || room.opts.seats !== 6 || 'timer' in room.opts) bail('room options wrong');
send({ t: 'opts', opts: { seats: 2 } }); await wait(200);
if (room.opts.seats !== 2 || room.opts.holes !== 3) bail('option change lost');
send({ t: 'start' });
for (let i = 0; i < 40 && state?.game !== 'golf'; i++) await wait(250); // a random hole takes a moment to make
if (state?.game !== 'golf' || state.seats.length !== 2 || state.stage !== 'bet' || state.holes !== 3) bail('game did not start');
for (let i = 0; i < 20 && state.stage !== 'play'; i++) await wait(300);
if (state.stage !== 'play') bail('hole never opened');
for (let i = 0; i < 80 && state.seats[state.me].strokes < 1; i++) { await wait(300); send({ t: 'act', a: { t: 'shot', ang: 0, pow: .5 } }); }
await wait(300);
const me = state.seats[state.me];
if (!('turn' in state) || me.strokes < 1 || !me.shot?.path?.length) bail('putt did not happen');
console.log('OK');
srv.kill(); process.exit(0);
