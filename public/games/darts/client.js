// Sky Darts game view: HUD over the 3D board. Renders what the server says; turns your pointer into an aim,
// a hold into a steady hand, and letting go into a throw.
import { myBurst, seatBurst } from '../../winfx.js';
import { sfx } from '../../sfx.js';
import { L, cnt, word } from '../../i18n.js';
import { avatarHtml } from '../../avatar.js';
import { againHtml, paidHtml, paintPaid } from '../../again.js';
import { reactHtml } from '../../react.js';
import { nameHtml, titleHtml, frameCls, pbRowCls, pbRows, rowBg } from '../../cosmetics.js';
import { tagPlacer, tagFace, tagCls, tagBg } from '../../nametag.js';
import { R, DARTS, MS, HAND, score, outText, checkout } from './rules.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = {
  sound: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  mute: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
  door: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/></svg>',
};
const ORD = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
const clampAim = v => Math.max(-R.frame, Math.min(R.frame, v));

let cssLoaded = false;
function loadCss() {
  if (cssLoaded) return; cssLoaded = true;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./darts.css', import.meta.url).href;
  document.head.append(l);
}

export function mount(app, ctx) {
  loadCss();
  document.body.classList.add('in-game');
  app.innerHTML = `<div class="sdt">
    <canvas class="g3d" aria-hidden="true"></canvas>
    <div class="tags" aria-hidden="true"></div>
    <div class="hud">
      <div class="tl"><span class="chip" id="sdt-info"></span></div>
      <div class="tr"><span class="tcode" id="sdt-code"></span>
        <button type="button" class="round" data-a="mute" aria-label="${L(`Toggle sound`, `Włącz lub wyłącz dźwięk`)}">${sfx.muted ? I.mute : I.sound}</button>
        <button type="button" class="round" data-a="rules" aria-label="${L(`How to play`, `Jak grać`)}">?</button>
        <button type="button" class="round" data-a="leave" aria-label="${L(`Leave table`, `Odejdź od stołu`)}">${I.door}</button></div>
      <div class="banner" id="sdt-banner" aria-live="polite"></div>
      <div class="shout" id="sdt-big" aria-live="assertive"></div>
      <ol class="list" id="sdt-list" aria-label="${L(`Players`, `Gracze`)}"></ol>
      <div class="turn" id="sdt-turn"></div>
    </div>
    <canvas class="confetti" aria-hidden="true"></canvas>
    <div class="results" hidden></div>
  </div>`;
  const root = app.querySelector('.sdt'), $ = id => root.querySelector('#' + id);
  const canvas = root.querySelector('.g3d'), tagsEl = root.querySelector('.tags'), placer = tagPlacer(tagsEl);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let S = null, Rm = ctx.room(), scene = null, destroyed = false, gid = null, lastEv = 0, live = null, lastCue = 0;
  let tagEls = [], tagKey = '', resultsTimer = 0, bigTimer = 0, endsAt = 0, lastTick = -1, sent = 0, shown = [], shownDarts = 0;
  // the aim: where you point (board units), what is steering it, and since when the hand has been held still
  const aim = { x: 0, y: .3, cursor: null, holdAt: 0, touch: null, key: false, lab: '', dartN: -1, warned: false };

  import('./scene3d.js').then(m => {
    if (destroyed) return;
    scene = m.createScene(canvas, { onFrame, onCue });
    if (S) sync();
  }).catch(err => { console.warn('3D unavailable', err); root.classList.add('flat'); render(); });

  const setHtml = (el, html) => { if (el._h !== html) { el._h = html; el.innerHTML = html; } };
  const me = () => (S && S.me >= 0 ? S.seats[S.me] : null);
  const nameOf = i => esc(S.seats[i]?.name);
  const youOr = i => (i === S.me ? 'You' : nameOf(i));
  const myTurn = () => S && S.ph === 'play' && S.stage === 'aim' && S.turn === S.me && me() && !me().bot;
  const canThrow = () => myTurn() && Date.now() - sent > 1200;
  const dbl = () => S.out === 'double', small = () => innerWidth < 700;

  function sync() {
    if (!scene || !S) return;
    scene.setSeats(S.seats, S.me);
    scene.setState(S);
  }

  function onFrame(info) {
    live = info;
    // the mouse steers the aim directly; keep it under the cursor even while the camera settles
    if (myTurn()) {
      if (aim.cursor && !aim.touch) { const p = scene.toBoard(aim.cursor[0], aim.cursor[1]); if (p) { aim.x = clampAim(p[0]); aim.y = clampAim(p[1]); } }
      if (aim.keys) { const k = aim.keys, sp = .012; aim.x = clampAim(aim.x + ((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)) * sp); aim.y = clampAim(aim.y + ((k.ArrowUp ? 1 : 0) - (k.ArrowDown ? 1 : 0)) * sp); }
      scene.setAim({ x: aim.x, y: aim.y, hold: aim.holdAt ? performance.now() - aim.holdAt : -1 });
      const rem = S.seats[S.me].rem, way = rem <= 180 ? checkout(rem, DARTS - S.darts.length, dbl()) : null;
      scene.setHint(way ? way[0] : null); // glow on the bed to go for when you can finish this turn
    } else { scene.setAim(null); scene.setHint(null); }
    const lab = info.aimLab ? score(info.aimLab[0], info.aimLab[1]).lab : '';
    if (lab !== aim.lab) { aim.lab = lab; const el = root.querySelector('#sdt-aim'); if (el) el.textContent = lab || '–'; }
    for (let i = 0; i < tagEls.length; i++) {
      const t = info.tags[i], el = tagEls[i]; if (!t || !el) continue;
      if (!t.show) { if (!el.hidden) el.hidden = true; continue; }
      if (el.hidden) el.hidden = false;
      placer.add(el, t.x, t.y);
    }
  }

  function buildTags() {
    const key = S.seats.map(p => p.name + p.color).join('|') + S.me;
    if (key !== tagKey) {
      tagKey = key;
      tagsEl.innerHTML = S.seats.map((p, i) => `<div class="sdt-tag${i === S.me ? ' sdt-you' : ''}${tagCls(p)}" hidden>${tagFace(p)}<span class="cnt"></span>${tagBg(p)}</div>`).join('');
      tagEls = [...tagsEl.children]; placer.reset();
    }
    S.seats.forEach((p, i) => {
      const el = tagEls[i]; if (!el) return;
      el.classList.toggle('now', i === S.turn && S.ph === 'play');
      const sp = el.lastElementChild, v = String(shown[i] ?? p.rem); if (sp.textContent !== v) sp.textContent = v;
    });
  }
  function floatAt(x, y, text, cls = '') {
    const f = document.createElement('div');
    f.className = 'sdt-pts ' + cls; f.textContent = text;
    f.style.left = `${x}px`; f.style.top = `${y}px`;
    root.append(f); setTimeout(() => f.remove(), 1300);
  }
  const settle = () => { shown = S.seats.map(p => p.rem); shownDarts = S.darts.length; };

  // A cue from the 3D scene: a dart has been thrown, or has just landed.
  function onCue(c) {
    if (!S) return;
    if (c.k === 'throw') { sfx.whoosh(); return; }
    if (c.k !== 'hit' || c.n === lastCue) return;
    lastCue = c.n;
    settle(); render();
    const who = youOr(c.s), mine = c.s === S.me;
    if (c.v) sfx.thunk(); else sfx.place();
    floatAt(c.sx, c.sy - 26, c.lab === 'Miss' ? L('Miss', 'Pudło') : c.lab, c.bust ? 'bad' : c.m === 3 ? 't' : c.m === 2 ? 'd' : c.v ? '' : 'bad');
    if (c.out) { sfx.win(); big(mine ? L('Game shot!', 'Zwycięski rzut!') : L('Checkout!', 'Zakończenie!'), L(`${who} finish${mine ? '' : 'es'} from ${c.got}`, mine ? `Kończysz z ${c.got}` : `${who} kończy z ${c.got}`), 2400); if (mine) confetti(); }
    else if (c.bust) { sfx.bad(); big(L('Bust!', 'Fura!'), L(`${bustWhy(c)} ${mine ? 'You go' : who + ' goes'} back to ${S.seats[c.s].rem}.`, `${bustWhy(c)} ${mine ? 'Wracasz' : who + ' wraca'} do ${S.seats[c.s].rem}.`), 3000); }
    else if (c.fin && c.got === 180) { sfx.win(); big('180!', L(`${who} hit${mine ? '' : 's'} the maximum`, mine ? 'Trafiasz maksimum' : `${who} trafia maksimum`), 2000); if (mine) confetti(); else if (!scene && !seatBurst(c.s)) confetti(false); }
    else if (c.num === 25 && c.m === 2) { sfx.set(); big(L('Bullseye!', 'W dziesiątkę!'), '', 1100); }
    else if (c.fin && c.got >= 100) { sfx.set(); big(L('Ton!', 'Setka!'), L(`${who} score${mine ? '' : 's'} ${c.got}`, mine ? `Zdobywasz ${c.got}` : `${who} zdobywa ${c.got}`), 1300); }
    else if (c.m === 3 && c.num >= 17) sfx.set();
  }

  // Why a dart went bust, in plain words: the score before it, and what it would have left.
  function bustWhy(c) {
    const before = S.turnFrom - S.darts.slice(0, c.i).reduce((t, d) => t + d.v, 0), left = before - c.v;
    if (left < 0) return L(`${c.lab} is more than the ${before} left.`, `${c.lab} to więcej niż pozostałe ${before}.`);
    if (left === 1) return L('That leaves 1, and no double makes 1.', 'Zostaje 1, a żaden double nie daje 1.');
    const d = before === 50 ? 'Bull' : before % 2 === 0 && before <= 40 ? `D${before / 2}` : '';
    return L(`The last dart must be a double${d ? `: ${before} needs ${d}` : ''}.`, `Ostatnia lotka musi trafić w double${d ? `: na ${before} potrzeba ${d}` : ''}.`);
  }

  // ----- rendering -----
  function renderList() {
    if (!S) return;
    setHtml($('sdt-list'), S.seats.map((p, i) => {
      const now = i === S.turn && S.ph === 'play';
      const legs = S.legsTo > 1 ? `<em>${'●'.repeat(p.legs)}${'○'.repeat(Math.max(0, S.legsTo - p.legs))}</em>` : '';
      return `<li class="${pbRowCls(p.fl)} ${now ? 'now' : ''}${i === S.me ? ' me' : ''}">${avatarHtml(p.color, p.av, 30, frameCls(p.fl))}<b>${nameHtml(p.name, p.fl)}</b>${legs}<span>${shown[i] ?? p.rem}</span>${rowBg(p.fl)}</li>`;
    }).join(''));
    pbRows($('sdt-list'));
  }

  function renderTurn() {
    const el = $('sdt-turn');
    if (!S || S.ph !== 'play') { setHtml(el, ''); el.hidden = true; return; }
    el.hidden = false;
    const p = S.seats[S.turn], ds = S.darts.slice(0, shownDarts), bust = ds.some(d => d.bust), sum = bust ? 0 : ds.reduce((t, d) => t + d.v, 0);
    const left = shown[S.turn] ?? p.rem, slots = Array.from({ length: DARTS }, (_, k) => {
      const d = ds[k]; return `<i class="${d ? (d.bust ? 'bad' : d.m === 3 ? 't' : d.m === 2 ? 'd' : d.v ? 'hit' : 'bad') : k === ds.length && S.stage === 'aim' ? 'next' : ''}">${d ? esc(d.lab) : ''}</i>`;
    }).join('');
    const hint = S.stage === 'aim' && !bust ? outText(left, DARTS - ds.length, dbl()) : '';
    const mine = myTurn(), touch = matchMedia('(pointer: coarse)').matches;
    const flat = root.classList.contains('flat');
    el.classList.toggle('mine', !!mine);
    setHtml(el, `<div class="row">${avatarHtml(p.color, p.av, 34, frameCls(p.fl))}<div class="slots">${slots}</div><div class="sum">${L(`<b>${bust ? 'Bust' : sum}</b><small>this turn</small>`, `<b>${bust ? 'Fura' : sum}</b><small>ta kolejka</small>`)}</div><div class="sum left">${L(`<b>${left}</b><small>left</small>`, `<b>${left}</b><small>zostało</small>`)}</div></div>
      ${hint ? `<div class="out">${L(`${!dbl() ? 'Finish' : hint.includes(' ') ? 'Way out, double last' : 'Finish on the double'}: `, `${!dbl() ? 'Zakończenie' : hint.includes(' ') ? 'Droga do końca, double na koniec' : 'Zakończ na double'}: `)}<b>${esc(hint)}</b></div>` : ''}
      ${mine ? (flat ? '<button type="button" class="btn big r" data-a="lob">' + L('Throw', 'Rzuć') + '</button>'
        : `<div class="tip"><span>${L(`Aiming at <b id="sdt-aim">${esc(aim.lab) || '–'}</b>`, `Celujesz w <b id="sdt-aim">${esc(aim.lab) || '–'}</b>`)}</span><span>${L(`${touch ? 'Drag to aim, hold still to steady, lift to throw' : 'Hold the button to steady your hand, let go to throw'}`, `${touch ? 'Przeciągnij, żeby celować, przytrzymaj, żeby uspokoić rękę, puść, żeby rzucić' : 'Przytrzymaj przycisk, żeby uspokoić rękę, puść, żeby rzucić'}`)}</span></div>`) : ''}`);
  }

  function renderBanner() {
    const el = $('sdt-banner'); let msg = '';
    if (!S) return;
    const secs = Math.max(0, Math.ceil((endsAt - performance.now()) / 1000));
    if (S.ph === 'end') msg = S.win >= 0 ? L(`${youOr(S.win)} win${S.win === S.me ? '' : 's'}!`, `${S.win === S.me ? 'Wygrana!' : `Wygrywa ${nameOf(S.win)}!`}`) : '';
    else if (myTurn()) msg = L(`Your throw · ${small() ? `${S.darts.length + 1}/${DARTS}` : `dart ${S.darts.length + 1} of ${DARTS}`}${S.left >= 0 ? ` · ${secs}s` : ''}`, `Twój rzut · ${small() ? `${S.darts.length + 1}/${DARTS}` : `lotka ${S.darts.length + 1} z ${DARTS}`}${S.left >= 0 ? ` · ${secs} s` : ''}`);
    else if (S.turn === S.me) msg = me()?.bot ? L('A bot is throwing for you', 'Bot rzuca za ciebie') : L('Your throw', 'Twój rzut');
    else msg = L(`${nameOf(S.turn)} is throwing`, `Rzuca ${nameOf(S.turn)}`);
    if (el.textContent !== msg) el.textContent = msg;
    el.classList.toggle('hot', !!myTurn());
  }

  function render() {
    if (!S) return;
    const rd = Math.min(S.round, S.rounds);
    $('sdt-info').textContent = small() ? L(`${S.legsTo > 1 ? `Leg ${S.leg} · ` : ''}Round ${rd}/${S.rounds}`, `${S.legsTo > 1 ? `Leg ${S.leg} · ` : ''}Runda ${rd}/${S.rounds}`) : L(`${S.legsTo > 1 ? `Leg ${S.leg} · ` : ''}Round ${rd} of ${S.rounds} · ${S.start} ${S.out === 'double' ? 'double out' : 'any finish'}`, `${S.legsTo > 1 ? `Leg ${S.leg} · ` : ''}Runda ${rd} z ${S.rounds} · ${S.start} ${S.out === 'double' ? 'double out' : 'dowolne zakończenie'}`);
    $('sdt-code').textContent = Rm?.code || '';
    buildTags(); renderList(); renderTurn(); renderBanner();
  }

  function big(text, sub = '', ms = 1400) {
    const el = $('sdt-big');
    el.innerHTML = `<b>${text}</b>${sub ? `<span>${sub}</span>` : ''}`;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(bigTimer); bigTimer = setTimeout(() => el.classList.remove('show'), ms);
  }

  function playEv(e) {
    if (e.t === 'sit') { sfx.join?.(); ctx.toast(e.s === S.me ? L('You took over a bot. Your throw is coming up!', 'Przejmujesz miejsce bota. Zaraz twój rzut!') : L(`${nameOf(e.s)} took over a bot`, `${nameOf(e.s)} przejmuje miejsce bota`)); }
    else if (e.t === 'leg') { sfx.draw(); ctx.toast(L(`${youOr(e.w)} took the leg. Leg ${e.k} starts!`, `${e.w === S.me ? 'Leg dla ciebie' : `Leg wygrywa ${nameOf(e.w)}`}. Zaczyna się leg ${e.k}!`)); }
    else if (e.t === 'cap') ctx.toast(L(`Last round over: ${youOr(e.s)} had the least left and take${e.s === S.me ? '' : 's'} the leg`, `Koniec ostatniej rundy: ${e.s === S.me ? 'masz najmniej do końca i wygrywasz lega' : `${nameOf(e.s)} ma najmniej do końca i wygrywa lega`}`));
    else if (e.t === 'end') {
      if (e.w === S.me) { sfx.win(); confetti(); }
      clearTimeout(resultsTimer); resultsTimer = setTimeout(showResults, 3000);
    }
  }

  function update(s) {
    if (destroyed) return;
    const fresh = s.gid !== gid, prevDart = S?.dart?.n;
    S = s;
    if (fresh) {
      gid = s.gid; hideResults(); clearTimeout(resultsTimer); lastTick = -1; lastCue = s.last?.n || 0;
      lastEv = s.ev?.length ? s.ev[s.ev.length - 1].n : 0;
      if (s.ph === 'end') showResults(); else sfx.draw();
    }
    // a dart's score shows when it lands (the scene's cue), not when it is let go
    const inAir = scene && !reduced && !fresh && s.stage === 'fly' && s.last && s.last.ago < MS.fly && s.last.n !== lastCue;
    if (!inAir) settle(); else shownDarts = Math.max(0, s.darts.length - 1);
    endsAt = performance.now() + Math.max(0, s.left);
    if (s.dart && s.dart.n !== prevDart) { // a new dart is up
      aim.holdAt = 0; aim.touch = null; aim.key = false; lastTick = -1; sent = 0;
      if (myTurn() && !fresh && s.dart.k === 0) sfx.turn();
    }
    render(); sync();
    if (!scene && s.last && s.last.n !== lastCue && !fresh) onCue({ k: 'hit', ...s.last, sx: innerWidth / 2, sy: innerHeight * .4 });
    if (!fresh) for (const e of s.ev || []) if (e.n > lastEv) { lastEv = e.n; playEv(e); }
  }

  // ----- results -----
  function showResults() {
    if (!S || S.ph !== 'end' || !S.res) return;
    const el = root.querySelector('.results'), w = S.win;
    const myPlace = S.me >= 0 ? S.res.order.indexOf(S.me) + 1 : 0;
    el.innerHTML = `<div class="sheet">
      <h2>${L(`${w === S.me ? 'You win the match!' : `${nameOf(w)} wins!`}`, `${w === S.me ? 'Wygrywasz mecz!' : `Wygrywa ${nameOf(w)}!`}`)}</h2>
      <p>${L(`${myPlace ? (myPlace === 1 ? 'Steady hand, sharp eye. ' : `You came ${ORD(myPlace)}. `) : ''}${S.start} ${S.out === 'double' ? 'double out' : 'any finish'}${S.legsTo > 1 ? `, first to ${S.legsTo} legs` : ''}.`, `${myPlace ? (myPlace === 1 ? 'Pewna ręka, bystre oko. ' : `Twoje miejsce: ${myPlace}. `) : ''}${S.start} ${S.out === 'double' ? 'double out' : 'dowolne zakończenie'}${S.legsTo > 1 ? `, do ${S.legsTo} wygranych legów` : ''}.`)}</p>
      <ol class="score">${S.res.order.map((i, n) => {
        const p = S.seats[i], st = p.st, avg = st.darts ? (st.scored / st.darts * 3).toFixed(1) : '0';
        const main = S.legsTo > 1 ? `${p.legs}<small>${word(p.legs, 'leg', 'legs', 'leg', 'legi', 'legów')}</small>` : p.rem === 0 ? L('Out!<small>finished</small>', 'Koniec!<small>zakończone</small>') : `${p.rem}<small>${L('left', 'zostało')}</small>`;
        return `<li class="${pbRowCls(p.fl)} ${n === 0 ? 'won' : ''}" style="animation-delay:${n * 90}ms"><i class="pos">${n + 1}</i>${avatarHtml(p.color, p.av, 44, frameCls(p.fl))}
          <div class="who"><b>${nameHtml(p.name, p.fl)}${i === S.me ? L(' (you)', ' (ty)') : ''}</b><span>${L(`avg ${avg} · best turn ${st.best}${st.t180 ? ` · ${st.t180}× 180` : ''} · ${st.busts} bust${st.busts === 1 ? '' : 's'}`, `średnia ${avg} · najlepsza kolejka ${st.best}${st.t180 ? ` · ${st.t180}× 180` : ''} · fury: ${st.busts}`)}</span></div>
          <strong>${main}</strong>${paidHtml(Rm, i)}${rowBg(p.fl)}</li>`;
      }).join('')}</ol>
      <div class="againbox">${againHtml(ctx, Rm, L('Play again', 'Zagraj jeszcze raz'))}</div></div>`;
    pbRows(el); el.hidden = false; votes = (Rm?.again || []).length;
  }
  let votes = 0;
  function paintAgain() {
    const box = root.querySelector('.results:not([hidden]) .againbox'); if (!box) return;
    paintPaid(root.querySelector('.results'), Rm);
    const n = (Rm?.again || []).length;
    if (n > votes) sfx.pop();
    votes = n; box.innerHTML = againHtml(ctx, Rm, L('Play again', 'Zagraj jeszcze raz'));
  }
  function hideResults() { root.querySelector('.results').hidden = true; }

  function react(m) {
    if (!S) return;
    const i = S.seats.findIndex(p => p.id === m.id), t = live?.tags?.[i];
    const f = document.createElement('div');
    f.className = 'floaty'; f.innerHTML = reactHtml(m.k);
    const x = t?.show ? t.x : innerWidth / 2 + (Math.random() * 120 - 60), y = t?.show ? t.y - 60 : innerHeight * .7;
    f.style.left = `${x - 32}px`; f.style.top = `${y - 64}px`;
    root.append(f); setTimeout(() => f.remove(), 1600);
  }

  function confetti(own = true) {
    if (own && myBurst()) return; // the player's own win effect from the Wardrobe, when they have one on
    const cv = root.querySelector('.confetti'), g = cv.getContext('2d');
    if (reduced) return;
    const q = Math.min(1.5, devicePixelRatio || 1); cv.width = innerWidth * q; cv.height = innerHeight * q; g.scale(q, q); // full phone resolution is 4x the pixels for no visible gain
    const cols = ['#ff8fab', '#ffb547', '#7ed3b2', '#9aa8ff', '#fff4e2', '#e5543b'];
    const ps = Array.from({ length: 140 }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .45, vx: (Math.random() - .5) * 16, vy: -Math.random() * 16 - 6, r: Math.random() * 6.28, vr: (Math.random() - .5) * .4, s: 6 + Math.random() * 8, c: cols[Math.random() * cols.length | 0], round: Math.random() < .4 }));
    let t = 0;
    const step = () => {
      g.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of ps) {
        p.vy += .45; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c;
        if (p.round) { g.beginPath(); g.arc(0, 0, p.s / 2, 0, 6.28); g.fill(); } else g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        g.restore();
      }
      if (++t < 200 && !destroyed) requestAnimationFrame(step); else cv.width = cv.height = 0;
    };
    step();
  }

  const timer = setInterval(() => {
    if (!S || S.ph !== 'play') return;
    renderBanner();
    if (myTurn()) {
      if (S.left >= 0) { const n = Math.ceil((endsAt - performance.now()) / 1000); if (n !== lastTick && n <= 5 && n > 0) { lastTick = n; sfx.tick(); } }
      // the arm is getting tired: a little warning tick
      if (aim.holdAt && performance.now() - aim.holdAt > HAND.tire && !aim.warned) { aim.warned = true; sfx.warn(); }
    }
  }, 200);

  // ----- throwing -----
  function startHold() { if (!canThrow() || aim.holdAt) return false; aim.holdAt = performance.now(); aim.warned = false; return true; }
  function letGo() {
    if (!aim.holdAt) return;
    const hold = performance.now() - aim.holdAt; aim.holdAt = 0;
    if (!canThrow() || !scene) return;
    sent = Date.now();
    ctx.act({ t: 'throw', x: +aim.x.toFixed(4), y: +aim.y.toFixed(4), ms: Math.round(scene.dartMs()), hold: Math.round(hold) });
  }
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { aim.cursor = [e.clientX, e.clientY]; aim.touch = null; return; }
    const t = aim.touch; if (!t || t.id !== e.pointerId || !scene) return;
    const k = scene.pxPerUnit() || 200;
    aim.x = clampAim(aim.x + (e.clientX - t.x) / k); aim.y = clampAim(aim.y - (e.clientY - t.y) / k);
    t.x = e.clientX; t.y = e.clientY;
  });
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') { if (e.button !== 0) return; aim.cursor = [e.clientX, e.clientY]; aim.touch = null; }
    else { aim.cursor = null; aim.touch = { id: e.pointerId, x: e.clientX, y: e.clientY }; }
    if (startHold()) { try { canvas.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); }
  });
  const onUp = e => { if (e.pointerType !== 'mouse' && aim.touch?.id !== e.pointerId) return; aim.touch = null; letGo(); };
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', () => { aim.touch = null; aim.holdAt = 0; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
  const onKey = e => {
    if (e.target.closest?.('input, textarea, button') || !myTurn()) return;
    if (ARROWS.includes(e.key)) { e.preventDefault(); aim.cursor = null; (aim.keys ||= {})[e.key] = true; }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) { aim.key = true; startHold(); } }
  };
  const onKeyUp = e => {
    if (ARROWS.includes(e.key) && aim.keys) aim.keys[e.key] = false;
    else if ((e.key === ' ' || e.key === 'Enter') && aim.key) { aim.key = false; letGo(); }
  };
  addEventListener('keydown', onKey); addEventListener('keyup', onKeyUp);

  root.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const a = b.dataset.a;
    if (a === 'lob') { if (canThrow()) { sent = Date.now(); ctx.act({ t: 'throw', x: 0, y: .3 }); } } // no 3D on this device: a plain throw at the board
    else if (a === 'mute') { const m = sfx.toggle(); b.innerHTML = m ? I.mute : I.sound; }
    else if (a === 'rules') { sfx.click(); ctx.rules(); }
    else if (a === 'leave') { sfx.click(); ctx.leave(); }
    else if (a === 'again') { sfx.click(); ctx.again(); }
    else if (a === 'playagain') { sfx.click(); ctx.vote(b.getAttribute('aria-pressed') !== 'true'); }
    else if (a === 'lobby') { sfx.click(); ctx.toLobby(); }
    else if (a === 'sit') { sfx.click(); ctx.sit?.(b.getAttribute('aria-pressed') !== 'true'); }
  });
  root.addEventListener('pointerover', e => {
    const b = e.target.closest('.btn, .round');
    if (b && !b.disabled && !b.contains(e.relatedTarget)) sfx.hover();
  });

  return {
    update,
    room(r) { Rm = r; if (S) render(); paintAgain(); },
    react,
    destroy() { destroyed = true; document.body.classList.remove('in-game'); removeEventListener('keydown', onKey); removeEventListener('keyup', onKeyUp); clearInterval(timer); clearTimeout(resultsTimer); clearTimeout(bigTimer); scene?.dispose(); },
  };
}
