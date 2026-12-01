// Beacon Brawl game view: the teams, pet pick and loading screens, then the match HUD over the 3D isle: the score and
// the clock, your pet's hearts and level, the power buttons with their cooldowns, your bag and the shop, the minimap,
// your team strip, the shouts and the kill feed, the first-match guide, damage numbers and acorn pops, the phone
// controls, and the results. Your own pet walks here (click or tap the ground; the same map and pathing as the server,
// rules.js) and its spot goes to the server about ten times a second; everything else comes from the server.
import { sfx, audioCtx } from '../../sfx.js';
import { wxIcon, WEATHER } from '../../weather.js';
import { L, cnt } from '../../i18n.js';
import { avatarHtml } from '../../avatar.js';
import { againHtml, paidHtml, paintPaid } from '../../again.js';
import { reactHtml } from '../../react.js';
import { nameHtml, frameCls, pbRowCls, pbRows, rowBg } from '../../cosmetics.js';
import { tagPlacer, tagFace, tagCls, tagBg } from '../../nametag.js';
import { petImg, petPics } from '../../petpic.js';
import { morph } from '../../morph.js';
import { icon, rIcon } from './icons.js';
import {
  Q, MATCH, HEROES, HERO_KEYS, ROLES, RN, powerName, STARTER, STARTERS, AB, CDS, cdOf, elsOf, matchup, MOVES, abOf, ITEMS, ITEM_KEYS, BAG, SEEDS_MAX, BELL, ELS, BEATS, EL_COL, TEAM_COL, HOME_R,
  stat, costFor, bagAfter, mapOf, findPath, stepTo, blocked, los, moveEnd, DASH_SPD, inIsle,
  MAX_LV, XP_NEED, LIGHT_ROLE, AB_LV, RECALL, BUILDS, buildOn, PICK_TURN,
} from './rules.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SV = (d, w = 22) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  sound: SV('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'),
  mute: SV('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>'),
  door: SV('<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/>'),
  bag: SV('<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>', 20),
  star: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.2 6.5L12 17.2l-5.8 3.2 1.2-6.5L2.5 9.3l6.6-.8z" fill="#ffd34d" stroke="#3b2219" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  acorn: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 10c0-3 3-5 7-5s7 2 7 5z" fill="#8a5a3a" stroke="#3b2219" stroke-width="1.6"/><path d="M6.5 10h11c0 5-2.5 9-5.5 9s-5.5-4-5.5-9z" fill="#e8a65a" stroke="#3b2219" stroke-width="1.6"/><path d="M12 5V3" stroke="#3b2219" stroke-width="1.8" stroke-linecap="round"/></svg>',
};
const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
const KINDS = ['h', 'm', 't', 'B', 'c', 'w', 'd'];
const ELN = { Tide: ['Tide', 'Fala'], Ember: ['Ember', 'Żar'], Leaf: ['Leaf', 'Liść'], Stone: ['Stone', 'Kamień'], Spark: ['Spark', 'Iskra'] };
// what each role does in a match, for the role guide under the role buttons on the pick screen
const ROLE_JOB = { Guardian: ['Go into fights first and guard your Lookouts.', 'Wchodź do walki pierwszy i pilnuj swoich wież.'], Bruiser: ['Chase foes that stray from their team.', 'Goń wrogów, którzy odeszli od swojej drużyny.'],
  Sharpshooter: ['Walk a road with your parade and bop baby pets for acorns.', 'Idź drogą ze swoją paradą i zbieraj żołędzie za małe zwierzaki.'], Caster: ['Clear parades fast and hit groups with powers.', 'Szybko rozbijaj parady i trafiaj mocami w grupy.'],
  Helper: ['Walk with your Sharpshooter and keep them safe.', 'Chodź ze swoim Strzelcem i dbaj o niego.'], Prowler: ['Roam the woods, then jump out at foes on the roads.', 'Krąż po lesie i wyskakuj na wrogów na drogach.'] };
const ROLE_N = { Any: ['Any', 'Każdy'], Guardian: ['Guardian', 'Strażnik'], Bruiser: ['Bruiser', 'Zawadiaka'], Sharpshooter: ['Sharpshooter', 'Strzelec'], Caster: ['Caster', 'Czarodziej'], Helper: ['Helper', 'Pomocnik'], Prowler: ['Prowler', 'Tropiciel'] };
const ROLE_TIP = { Guardian: ['Stands in front of friends and stops foes.', 'Stoi przed przyjaciółmi i zatrzymuje wrogów.'], Bruiser: ['Fights up close and can take hits.', 'Walczy z bliska i wytrzyma ciosy.'],
  Sharpshooter: ['Stays behind and hits from far away.', 'Stoi z tyłu i bije z daleka.'], Caster: ['Keeps its distance and hits with powers.', 'Trzyma dystans i bije mocami.'],
  Helper: ['Stays near a friend and keeps them up.', 'Jest blisko przyjaciela i go leczy.'], Prowler: ['Lives in the woods: beats wild camps for firefly jars that light lamps at once.', 'Żyje w lesie: pokonuje dzikie obozy dla słoików ze świetlikami, które od razu zapalają latarnie.'] };
const STN = { hp: ['Hearts', 'Serca'], bite: ['Bite', 'Gryz'], glow: ['Glow', 'Blask'], shell: ['Shell', 'Pancerz'], zip: ['Zip', 'Zwinność'], pep: ['Pep', 'Werwa'], haste: ['Haste', 'Pośpiech'], sap: ['Sap', 'Sok'], heal: ['Heals', 'Leczenie'], ambush: ['Ambush hit', 'Atak z zasadzki'] };
const PCT = new Set(['glow', 'shell', 'zip', 'pep', 'haste', 'sap', 'heal', 'ambush']);
const ln = a => L(a[0], a[1]);
// what each power does, in plain words
function powerText(hero, k) {
  const kind = abOf(hero, k), A = AB[kind];
  if (A.ult) { // an ultimate: the role's shape, then what the element (and a bred pet's second element) does
    const sh = { Guardian: [`A wall round you (${A.r} m): shields friends in it (${A.shield}) and hits foes (${A.dmg}).`, `Mur wokół ciebie (${A.r} m): daje przyjaciołom tarczę (${A.shield}) i trafia wrogów (${A.dmg}).`],
      Bruiser: [`Slam the ground round you (${A.r} m) and hit every foe hard (${A.dmg}).`, `Uderzasz w ziemię wokół siebie (${A.r} m) i mocno trafiasz każdego wroga (${A.dmg}).`],
      Sharpshooter: [`A lance ${A.r} m down a line that goes through every foe (${A.dmg}).`, `Lanca na ${A.r} m w linii, która przechodzi przez każdego wroga (${A.dmg}).`],
      Caster: [`A big ring thrown up to ${A.r} m away (${A.dmg}).`, `Wielki krąg rzucony do ${A.r} m (${A.dmg}).`],
      Helper: [`A blessing up to ${A.r} m away: heals friends in it (${A.heal}) and hits foes (${A.dmg}).`, `Dar rzucony do ${A.r} m: leczy przyjaciół (${A.heal}) i trafia wrogów (${A.dmg}).`],
      Prowler: [`Strike everything round you (${A.dmg}), then run much faster for ${A.zoom} s.`, `Trafiasz wszystko wokół (${A.dmg}), a potem biegasz dużo szybciej przez ${A.zoom} s.`] }[A.ult.role];
    const fx = [A.knock ? [`Shoves foes ${A.knock} m away.`, `Odpycha wrogów o ${A.knock} m.`] : null, A.burn ? [`Foes burn for ${A.burn} s.`, `Wrogowie płoną ${A.burn} s.`] : null, A.root ? [`Holds foes for ${A.root} s.`, `Trzyma wrogów ${A.root} s.`] : null,
      A.slow ? [`Slows foes for ${A.slow} s.`, `Spowalnia wrogów na ${A.slow} s.`] : null, A.shield && A.ult.role !== 'Guardian' ? (A.t === 'line' ? [`Shields you (${A.shield}).`, `Daje ci tarczę (${A.shield}).`] : [`Shields friends in it (${A.shield}).`, `Daje przyjaciołom tarczę (${A.shield}).`]) : null].filter(Boolean);
    return [sh, ...fx].map(ln).join(' ');
  }
  const T = {
    dash: [`Roll forward ${A.r} m and hit everything on the way (${A.dmg}).`, `Toczysz się ${A.r} m naprzód i trafiasz wszystko po drodze (${A.dmg}).`],
    leap: [`Jump to a spot up to ${A.r} m away, even over walls.`, `Skaczesz w miejsce do ${A.r} m, nawet przez mury.`],
    hopback: [`Hop ${A.r} m back, away from where you aim.`, `Odskakujesz ${A.r} m do tyłu, od miejsca celowania.`],
    heal: [`Heal yourself and friends within ${A.r} m (${A.heal}).`, `Leczysz siebie i przyjaciół w promieniu ${A.r} m (${A.heal}).`],
    root: [`Hit the first foe in a line (${A.dmg}) and hold it in place for 1.5 s.`, `Trafiasz pierwszego wroga na linii (${A.dmg}) i trzymasz go 1,5 s.`],
    pull: [`Hit the first foe in a line (${A.dmg}) and pull it to you.`, `Trafiasz pierwszego wroga na linii (${A.dmg}) i przyciągasz go.`],
    blink: [`Pop to a spot up to ${A.r} m away, even over walls.`, `Przenosisz się w miejsce do ${A.r} m, nawet przez mury.`],
    stomp: [`Hit everything round you (${A.dmg}) and hold it for 1 s.`, `Trafiasz wszystko wokół (${A.dmg}) i trzymasz to 1 s.`],
    puddle: [`Throw a puddle up to ${A.r} m: hits (${A.dmg}) and slows foes in it.`, `Rzucasz kałużę do ${A.r} m: trafia (${A.dmg}) i spowalnia wrogów.`],
    triple: [`Three quick shots at the first foe in a line (3 × ${A.dmg}).`, `Trzy szybkie strzały w pierwszego wroga na linii (3 × ${A.dmg}).`],
    burst: [`Burst a circle of foes up to ${A.r} m away (${A.dmg}).`, `Wybuch w kręgu wrogów do ${A.r} m (${A.dmg}).`],
    bolt: [`One long shot at the first foe in a line, up to ${A.r} m (${A.dmg}).`, `Jeden daleki strzał w pierwszego wroga na linii, do ${A.r} m (${A.dmg}).`],
    drain: [`Bite the first foe in a line (${A.dmg}) and heal for most of what it took.`, `Gryziesz pierwszego wroga na linii (${A.dmg}) i leczysz się większością zadanych obrażeń.`],
    scorch: [`Hit the first foe in a line (${A.dmg}) and set it on fire for ${A.burn} s.`, `Trafiasz pierwszego wroga na linii (${A.dmg}) i podpalasz go na ${A.burn} s.`],
    chill: [`Hit the first foe in a line (${A.dmg}) and slow it for ${A.slow} s.`, `Trafiasz pierwszego wroga na linii (${A.dmg}) i spowalniasz go na ${A.slow} s.`],
    spin: [`Spin and hit everything round you (${A.dmg}); foes walk slower for a moment.`, `Wirujesz i trafiasz wszystko wokół (${A.dmg}); wrogowie przez chwilę chodzą wolniej.`],
    gust: [`Blow every foe round you ${A.knock} m away (${A.dmg}).`, `Zdmuchujesz wrogów wokół siebie na ${A.knock} m (${A.dmg}).`],
    tuck: [`Curl up behind a shield that soaks ${A.shield} damage for 4 s.`, `Zwijasz się za tarczą, która przyjmuje ${A.shield} obrażeń przez 4 s.`],
    cheer: [`Shield yourself and friends within ${A.r} m (${A.shield}) for 4 s.`, `Tarcza dla ciebie i przyjaciół w promieniu ${A.r} m (${A.shield}) na 4 s.`],
    zoom: [`Run much faster for ${A.zoom} s.`, `Biegasz dużo szybciej przez ${A.zoom} s.`],
    flare: [`A small circle up to ${A.r} m away (${A.dmg}) that sets foes on fire.`, `Mały krąg do ${A.r} m (${A.dmg}), który podpala wrogów.`],
    snare: [`A small circle up to ${A.r} m away (${A.dmg}) that holds foes for ${A.root} s.`, `Mały krąg do ${A.r} m (${A.dmg}), który trzyma wrogów ${A.root} s.`],
    mend: [`Heal friends in a circle up to ${A.r} m away (${A.heal}).`, `Leczysz przyjaciół w kręgu do ${A.r} m (${A.heal}).`],
  }[kind];
  return T ? ln(T) : '';
}
const pName = (hero, k) => ln(powerName(hero, k));
const TIPS = [['Hit a baby pet just as it faints for acorns.', 'Dobij małego zwierzaka, gdy mdleje: dostaniesz żołędzie.'], ['Tall grass hides you until you attack.', 'Wysoka trawa ukrywa cię, dopóki nie zaatakujesz.'],
  ['Walk home to heal and shop (B).', 'Wróć do domu, żeby się wyleczyć i coś kupić (B).'], ['Lookouts hit hard. Let your parade walk in first.', 'Wieże biją mocno. Niech parada wejdzie pierwsza.'],
  ['Every element beats one other: Tide > Ember > Leaf > Stone > Spark > Tide.', 'Każdy żywioł bije jeden inny: Fala > Żar > Liść > Kamień > Iskra > Fala.'], ['Stand by a lantern post to light its glade. It must touch your light.', 'Stań przy latarni, żeby rozświetlić polanę. Musi stykać się z waszym światłem.'],
  ['Wild pets move in wherever a lamp goes dark. Beat the guard, then stand by the post.', 'Dzikie zwierzaki wprowadzają się tam, gdzie latarnia zgaśnie. Pokonaj strażnika, potem stań przy latarni.'],
  ['A Beacon burns too bright to snuff before 10:00. Use the time to grow and spread your light.', 'Przed 10:00 Latarnia świeci zbyt jasno, by ją zgasić. Wykorzystaj ten czas na rozwój i światło.'],
  ['A team 3 lamps behind lights faster, levels faster and floats home sooner. A comeback is always on.', 'Drużyna, która ma o 3 latarnie mniej, szybciej zapala, szybciej awansuje i szybciej wraca do gry. Zawsze da się odrobić straty.'],
  ['Lit glades pay your whole team acorns and heal you when you rest in them.', 'Rozświetlone polany dają drużynie żołędzie i leczą, gdy w nich odpoczywasz.'],
  ['Cut their chain of light: glades cut off from home slowly go dark.', 'Przetnij ich łańcuch światła: polany odcięte od domu powoli gasną.'],
  ['Beat a wild camp for a firefly jar: step into a lamp you can light and it lights at once.', 'Pokonaj dziki obóz, a dostaniesz słoik ze świetlikami: wejdź z nim do latarni, a od razu się zapali.'],
  ['A firefly jar also shields your own lamp for 30 s while they try to take it.', 'Słoik ze świetlikami chroni też waszą latarnię przez 30 s, gdy rywale próbują ją przejąć.'],
  ['The Nimbowhale comes to the Heart lamp after 4 minutes. Calm it for a jar for everyone.', 'Chmurowal przylatuje nad Serce po 4 minutach. Uspokój go, a każdy z drużyny dostanie słoik.'],
  ['Your parade walks to the lamps at the edge of your light.', 'Wasza parada idzie do latarni na skraju waszego światła.'],
  ['Lamps surrounded by your light are quick for you to light and slow for them to take.', 'Latarnie otoczone waszym światłem zapalacie szybko, a rywale przejmują je powoli.'],
  ['Light the glade next to their home, then stand at their Beacon to snuff it.', 'Rozświetl polanę obok ich domu, potem stań przy ich Latarni, żeby ją zgasić.'],
  ['In the storm Lookouts crumble, and once both fall their Beacon is open.', 'W czasie sztormu wieże się kruszą, a gdy obie padną, ich Latarnia stoi otworem.']];

let cssLoaded = false;
function loadCss() {
  if (cssLoaded) return; cssLoaded = true;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./beacon.css', import.meta.url).href;
  document.head.append(l);
}
const LS = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

// ---------- snappy sounds, made on the spot ----------
function makeSounds() {
  const last = {};
  const ok = (k, gap = 45) => { const n = performance.now(); if (sfx.muted || n - (last[k] || 0) < gap) return false; last[k] = n; return true; };
  const tone = (f, dur, type, vol, slide = 1, delay = 0) => {
    const c = audioCtx(); if (!c) return; const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(40, f * slide), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02);
  };
  const noise = (dur, vol, from, to, q = 1, delay = 0) => {
    const c = audioCtx(); if (!c) return; const t = c.currentTime + delay, n = Math.ceil(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f).connect(g).connect(c.destination); s.start(t);
  };
  const EL_F = { Tide: 520, Ember: 330, Leaf: 440, Spark: 880, Stone: 220 };
  return {
    shoot(el, k = 1) { if (!ok('sh', 60)) return; tone((EL_F[el] || 700) * 1.6, .08, 'triangle', .07 * k, .5); noise(.06, .05 * k, 3000, 1200, 1.5); },
    tower() { if (!ok('tw', 90)) return; tone(300, .12, 'sine', .08, .6); noise(.09, .06, 1600, 500); },
    swing() { if (!ok('sw', 60)) return; noise(.09, .1, 900, 3200, .9); },
    hit(k = 1) { if (!ok('hit', 40)) return; noise(.05, .2 * k, 1100, 300, 2); tone(170, .07, 'sine', .18 * k, .55); },
    crit() { if (!ok('crit', 60)) return; noise(.07, .25, 2500, 600, 1.2); tone(660, .09, 'square', .07, 1.6); tone(990, .12, 'triangle', .1, 1, .04); },
    hurt() { if (!ok('hurt', 90)) return; tone(150, .14, 'sawtooth', .07, .6); noise(.08, .14, 700, 200, 2); },
    cast(el) { if (!ok('cast', 60)) return; const f = EL_F[el] || 440; noise(.18, .12, 700, 3400, .8); tone(f, .14, 'triangle', .16, 1.5); tone(f * 1.5, .16, 'sine', .1, 1.2, .05); },
    boom(k = 1) { if (!ok('boom', 70)) return; noise(.32, .32 * k, 600, 90, 1.1); tone(95, .3, 'sine', .3 * k, .45); },
    acorn() { if (!ok('ac', 50)) return; tone(1500, .05, 'sine', .12); tone(2250, .09, 'triangle', .1, 1, .045); },
    bop() { tone(523, .1, 'triangle', .2); tone(784, .12, 'triangle', .2, 1, .07); tone(1047, .2, 'triangle', .18, 1, .14); noise(.25, .1, 5000, 1800, .6, .1); },
    pop() { if (!ok('pop', 50)) return; tone(420 + Math.random() * 160, .09, 'sine', .14, 2.4); },
    heal() { if (!ok('heal', 120)) return; tone(660, .14, 'sine', .1, 1.3); tone(990, .18, 'sine', .08, 1.2, .07); },
    dash() { if (!ok('dash', 80)) return; noise(.22, .16, 600, 3800, .7); },
    click() { sfx.click(); },
  };
}

export function mount(app, ctx) {
  loadCss();
  document.body.classList.add('in-game');
  const touch = matchMedia('(pointer: coarse)').matches;
  app.innerHTML = `<div class="bc${touch ? ' touch' : ''}">
    <canvas class="g3d" aria-label="${L('Beacon Brawl. Click the ground to walk, click a foe to attack, Q E R for powers, B for the shop.', 'Bitwa o Latarnię. Kliknij ziemię, by iść, kliknij wroga, by atakować, Q E R to moce, B to sklep.')}"></canvas>
    <div class="tags" aria-hidden="true"></div>
    <div class="bc-pops" aria-hidden="true"></div>
    <div class="bc-gptr" id="bc-gptr" aria-hidden="true" hidden><svg viewBox="0 0 40 40"><path d="M6 8h28L20 34z" fill="#ffd34d" stroke="#3a2418" stroke-width="4" stroke-linejoin="round"/></svg></div>
    <div class="bc-hurt" aria-hidden="true"></div>
    <div class="hud">
      <div class="tl"><span class="chip bc-score" id="bc-score"></span><span class="chip" id="bc-clock"></span><span class="chip bc-wx" id="bc-wx"></span><span class="chip bc-whale" id="bc-whale"></span></div><div class="bc-snuff" id="bc-snuff" hidden></div>
      <div class="tr"><span class="tcode" id="bc-code"></span>
        <button type="button" class="round" data-a="mute" aria-label="${L('Toggle sound', 'Włącz lub wyłącz dźwięk')}">${sfx.muted ? I.mute : I.sound}</button>
        <button type="button" class="round" data-a="rules" aria-label="${L('How to play', 'Jak grać')}">?</button>
        <button type="button" class="round" data-a="leave" aria-label="${L('Leave table', 'Odejdź od stołu')}">${I.door}</button></div>
      <div class="shout" id="bc-big" aria-live="assertive"></div>
      <div class="banner" id="bc-banner" aria-live="polite"></div>
      <ol class="bc-mates" id="bc-mates" aria-label="${L('Your team', 'Twoja drużyna')}"></ol>
      <ol class="bc-feed" id="bc-feed" aria-live="polite"></ol>
      <div class="bc-coach" id="bc-coach" hidden></div>
      <div class="bc-down" id="bc-down" hidden></div>
      <div class="bc-gg" id="bc-gg" hidden></div>
      <div class="bc-fly" id="bc-fly" hidden></div>
      <div class="bc-lamp" id="bc-lamp" hidden></div>
      <div class="bc-pings" id="bc-pings" hidden>${[['go', L('Go!', 'Naprzód!')], ['care', L('Careful', 'Uwaga')], ['help', L('Help', 'Pomocy')]].map(([k, n], i) => `<button type="button" class="bc-pg ${k}" data-a="ping" data-k="${k}" title="${L('Signal your team on the map', 'Sygnał dla drużyny na mapie')} (${i + 1})">${n}</button>`).join('')}</div>
      <canvas class="bc-mini" id="bc-mini" width="232" height="232" aria-label="${L('Map. Click to walk there.', 'Mapa. Kliknij, by tam iść.')}"></canvas>
      <div class="bc-dock" id="bc-dock" hidden>
        <div class="bc-fxrow" id="bc-fx"></div>
        <div class="bc-me"><div class="bc-face" id="bc-face"></div><div class="bc-bars"><div class="bc-hp"><i id="bc-hpf"></i><span id="bc-hpt"></span></div><div class="bc-xrow"><b class="bc-lv" id="bc-lv"></b><div class="bc-xp" title="${L('Experience to the next level', 'Doświadczenie do następnego poziomu')}"><i id="bc-xpf"></i></div></div></div></div>
        <div class="bc-abs" id="bc-abs"></div>
        <div class="bc-bag"><div class="bc-items" id="bc-items"></div>
          <button type="button" class="bc-shopb" data-a="shop" id="bc-shopb">${I.acorn}<b id="bc-ac">0</b><span>${L('Shop', 'Sklep')}</span>${touch ? '' : '<kbd>B</kbd>'}</button></div>
      </div>
      <div class="bc-shop" id="bc-shop" hidden></div>
    </div>
    <div class="bc-pre" id="bc-pre" hidden></div>
    <div class="results" hidden></div>
  </div>`;
  const root = app.querySelector('.bc'), $ = id => root.querySelector('#' + id);
  const canvas = root.querySelector('.g3d'), tagsEl = root.querySelector('.tags'), popsEl = root.querySelector('.bc-pops'), placer = tagPlacer(tagsEl);
  const snd = makeSounds();
  let S = null, info = null, petsOf = [], Rm = ctx.room(), scene = null, destroyed = false, gid = null, lastEv = 0, recvAt = 0, built = 0, M = null;
  let turnShout = false, rows = [], byId = new Map(), my = null, myId = 0, myTeam = '', resultsTimer = 0, bigTimer = 0, snapN = -1, sentAt = 0, sent = '', tagEls = new Map(), tagKey = '';
  let castStyle = LS.get('bc_cast') === 'quick' ? 'quick' : 'click', armed = null, pointer = { x: 0, y: 0, in: false }, hoverId = 0;
  const me = { x: 0, z: 0, f: 0, moving: false, on: false, path: null, tgt: 0, dash: null, chaseAt: 0, goal: null };
  let firstMatch = (+LS.get('bc_games') || 0) < 2, guideCan = (+LS.get('bc_games') || 0) < 6, guideOn = firstMatch && LS.get('bc_guide') !== 'off', gDone = {}, gLast = 0, gStart = null;
  let spNames = null; import('../farm/data.js').then(m => { spNames = m.SPECIES; render(); }).catch(() => {});
  const petN = k => spNames?.[k]?.name || (k ? k[0].toUpperCase() + k.slice(1) : '');

  import('./scene3d.js').then(m => {
    if (destroyed) return;
    scene = m.createScene(canvas, { frame: onFrame }); scene.setPets(petsOf);
    sync();
  }).catch(err => { console.warn('3D unavailable', err); root.classList.add('flat'); });

  // patched, not rebuilt: a screen redrawn every server update (pick, teams, loading, HUD) keeps its nodes, so nothing blinks or restarts its animation
  const setHtml = (el, html) => { if (el._h !== html) { el._h = html; morph(el, html); } };
  const nameOf = i => esc(info?.[i]?.name);
  const sinceRecv = () => performance.now() - recvAt;
  const playing = () => S && S.me >= 0 && S.ph === 'play' && info?.[S.me] && !info[S.me].bot;
  const inPlay = () => S && S.stage === 'play' && S.ph === 'play';
  const myRow = () => byId.get(myId);
  const alive = () => my && my.down <= 0 && myRow() && !(myRow()[8] & 1);
  const canAct = () => playing() && inPlay() && alive();
  const myHero = () => S?.me >= 0 ? HERO_KEYS[myRow()?.[9]] || (S.pk?.[S.me]?.[0]) : null;
  const teamOf = r => r[2];
  const isFoe = r => !!r && r[2] !== myTeam && KINDS[r[1]] !== 'd';
  const seatOf = r => KINDS[r[1]] === 'h' ? (r[10] / 100) | 0 : -1;
  const heroKeyOf = r => HERO_KEYS[r[9]];

  function sync() {
    if (!scene || !S || !info) return;
    if (built !== S.size) { built = S.size; M = mapOf(S.size); scene.build(S.size); }
    scene.setSeats(info, S.tm);
    scene.setMeId(myId, myTeam || 'b');
    if (S.e) scene.setEnts(S.e);
    if (S.gl) scene.setGlades(S.gl, S.sn);
  }

  // ---------- your own walking, every frame ----------
  // ---------- free camera (Kuba, 2026-11-30): Y or the top-bar button lets the view leave your pet; arrows, the screen
  // edges, a middle-button drag (a finger drag on phones) move it; a tap on Space looks at your pet and holding it follows the pet
  // (the free camera stays on); Y or the button turns it off ----------
  const cam = { free: false, x: 0, z: 0, keys: new Set(), drag: null };
  function camFree(on) {
    cam.free = on; if (on) { cam.x = me.x; cam.z = me.z; } cam.keys.clear(); cam.drag = null;
    scene?.lookAt(on ? cam.x : null, cam.z); root.classList.toggle('camfree', on);
    renderAbs();
    if (on) ctx.toast(touch ? L('Free camera: drag to look around. Tap the button again to follow your pet.', 'Wolna kamera: przeciągnij, żeby się rozejrzeć. Stuknij przycisk ponownie, żeby śledzić zwierzaka.') : L('Free camera: arrows, screen edges or a middle-button drag. Space looks at your pet (hold it to follow). Y turns it off.', 'Wolna kamera: strzałki, krawędzie ekranu albo przeciąganie środkowym przyciskiem. Spacja pokazuje zwierzaka (przytrzymaj, żeby za nim podążać). Y ją wyłącza.'));
  }
  function camMove(dx, dz) { if (!M) return; const lim = M.S - 2; cam.x = Math.max(-lim, Math.min(lim, cam.x + dx)); cam.z = Math.max(-lim, Math.min(lim, cam.z + dz)); scene?.lookAt(cam.x, cam.z); }
  function camStep(dt) {
    if (cam.free && !inPlay()) { camFree(false); return; } if (!cam.free) return; let dx = 0, dz = 0;
    if (cam.keys.has(' ')) { camMove(me.x - cam.x, me.z - cam.z); return; } // Space held: the view follows your pet
    if (cam.keys.has('arrowleft')) dx--; if (cam.keys.has('arrowright')) dx++; if (cam.keys.has('arrowup')) dz--; if (cam.keys.has('arrowdown')) dz++;
    if (!touch && pointer.in && !cam.drag && document.hasFocus()) { const r = canvas.getBoundingClientRect(), E = 14; if (pointer.x < E) dx--; else if (pointer.x > r.width - E) dx++; if (pointer.y < E) dz--; else if (pointer.y > r.height - E) dz++; }
    if (dx || dz) { const k = 34 * dt / Math.hypot(dx, dz); camMove(dx * k, dz * k); }
  }
  let lastStep = 0;
  function step() {
    const now = performance.now(), dt = Math.min(.1, lastStep ? (now - lastStep) / 1000 : 1 / 60); lastStep = now;
    camStep(dt);
    if (!S || !M || !me.on || !inPlay()) { scene?.setMine(null); return; }
    if (!alive()) { me.path = null; me.moving = false; scene?.setMine(null); return; }
    // a power that moves you: play it out exactly as the server does
    if (me.dash) {
      const u = me.dash.dur ? Math.min(1, (now - me.dash.t0) / me.dash.dur) : 1;
      me.x = me.dash.fx + (me.dash.tx - me.dash.fx) * u; me.z = me.dash.fz + (me.dash.tz - me.dash.fz) * u;
      if (u >= 1) { me.dash = null; sent = ''; }
      scene?.setMine({ x: me.x, z: me.z, f: me.f, moving: true }); return;
    }
    me.moving = false;
    if (playing()) {
      // chasing a foe you clicked: walk until it is in reach, then stand and let the server swing
      const tg = me.tgt ? byId.get(me.tgt) : null;
      if (me.tgt && !tg) { me.tgt = 0; scene?.target(0); }
      if (tg) {
        const tx = tg[3] / Q, tz = tg[4] / Q, rr = (KINDS[tg[1]] === 't' ? 1.4 : KINDS[tg[1]] === 'B' ? 3.3 : KINDS[tg[1]] === 'c' ? [.55, .85, 1.2][tg[10] / 10 | 0] || 1.2 : KINDS[tg[1]] === 'w' ? 3 : .5);
        const d = Math.hypot(tx - me.x, tz - me.z) - rr, reach = (my?.reach || 2.5);
        if (d <= reach - .15 && los(M, me.x, me.z, me.x + (tx - me.x) * Math.max(0, d - .9) / (d + rr), me.z + (tz - me.z) * Math.max(0, d - .9) / (d + rr))) { me.path = null; me.f = Math.atan2(tx - me.x, tz - me.z); }
        else if (now - me.chaseAt > 220 || !me.path) { me.chaseAt = now; me.path = findPath(M, me.x, me.z, tx, tz); }
      }
      if (me.path && !(my?.rooted)) {
        let left = (my?.spd || 5.2) * dt;
        while (left > 0 && me.path && me.path.length) {
          const [px, pz] = me.path[0], dx = px - me.x, dz = pz - me.z, d = Math.hypot(dx, dz);
          if (d < .05) { me.path.shift(); if (!me.path.length) me.path = null; continue; }
          const st = Math.min(d, left); if (!stepTo(M, me, dx / d, dz / d, st)) { me.path = null; break; }
          me.f = Math.atan2(dx, dz); left -= st; me.moving = true;
          if (st >= d - 1e-6) { me.path.shift(); if (!me.path.length) me.path = null; }
        }
      }
      const msg = Math.round(me.x * Q) + ',' + Math.round(me.z * Q) + ',' + Math.round(me.f * 100) + (me.moving ? 1 : 0);
      if (msg !== sent && now - sentAt > 95) { sentAt = now; sent = msg; ctx.act({ t: 'p', x: Math.round(me.x * Q), z: Math.round(me.z * Q), f: Math.round(me.f * 100), m: me.moving ? 1 : 0 }); }
      guideTick();
    } else adopt(); // away: a bot walks your pet, follow it
    scene?.setMine({ x: me.x, z: me.z, f: me.f, moving: me.moving });
  }
  function adopt() { const r = myRow(); if (!r) { me.on = false; return; } me.x = r[3] / Q; me.z = r[4] / Q; me.f = r[7] / 100; me.on = true; me.path = null; me.dash = null; sent = ''; }

  // ---------- orders: walk, attack, powers ----------
  function walkTo(x, z, quiet) {
    if (!canAct() || !M) return;
    if (me.tgt) { me.tgt = 0; ctx.act({ t: 'tg', id: 0 }); scene?.target(0); }
    for (let k = 0; k < 60 && !inIsle(M, x, z); k++) { x *= .97; z *= .97; } // a click out at sea walks to the shore on that side
    me.path = findPath(M, me.x, me.z, x, z); me.goal = { x, z };
    if (!quiet) { scene?.mark(x, z); guideMark('walk'); }
  }
  function attack(id) {
    if (!canAct()) return; const r = byId.get(id); if (!r) return;
    me.tgt = id; me.path = null; me.chaseAt = 0; ctx.act({ t: 'tg', id }); scene?.target(id); scene?.mark(r[3] / Q, r[4] / Q, true);
  }
  function stop() { me.path = null; if (me.tgt) { me.tgt = 0; ctx.act({ t: 'tg', id: 0 }); scene?.target(0); } }
  const cdLeft = i => Math.max(0, (my?.cd?.[i] || 0) - sinceRecv() / 1000 - (localCd[i] || 0));
  const localCd = [0, 0, 0, 0]; // a power you just used counts as spent until the server says so
  const KI = { q: 0, e: 1, r: 2 };
  function arm(k) {
    if (!canAct()) return; const hero = myHero(); if (!hero) return;
    if (shut(k)) { notReady(k); ctx.toast(L(`Opens at level ${AB_LV[k]}`, `Otwiera się na poziomie ${AB_LV[k]}`)); return; }
    if (cdLeft(KI[k]) > 0) { notReady(k); return; }
    const kind = abOf(hero, k), sp = AB[kind];
    if (sp.t === 'self' || castStyle === 'quick') { const p = aimPoint(); cast(k, p.x, p.z); return; }
    if (armed === k) { const p = aimPoint(); cast(k, p.x, p.z); return; }
    armed = k; root.classList.add('aiming'); scene?.aim({ k, hero, ...aimPoint() }); renderAbs();
  }
  function disarm() { armed = null; root.classList.remove('aiming'); scene?.aim(null); renderAbs(); }
  function aimPoint() {
    if (touch && joyAim) return joyAim;
    const g = pointer.in && scene ? scene.ground(pointer.x, pointer.y) : null;
    return g || { x: me.x + Math.sin(me.f) * 4, z: me.z + Math.cos(me.f) * 4 };
  }
  const shut = k => !!my && (my.lv || 1) < (AB_LV[k] || 1); // a power not opened yet this match
  function notReady(k) { const b = root.querySelector(`.bc-ab[data-k="${k}"]`); if (b) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); } sfx.bad(); }
  function cast(k, x, z) {
    disarm(); if (!canAct()) return; const hero = myHero(); if (!hero) return;
    if (shut(k)) { notReady(k); return; }
    if (cdLeft(KI[k]) > 0) { notReady(k); return; }
    const kind = abOf(hero, k);
    if (MOVES.has(kind) && my?.rooted) { ctx.toast(L('You are held in place', 'Coś cię trzyma')); sfx.bad(); return; }
    ctx.act({ t: 'c', k, x: Math.round(x * Q), z: Math.round(z * Q) });
    localCd[KI[k]] = -1; localSpent[KI[k]] = performance.now();
    me.f = Math.atan2(x - me.x, z - me.z);
    if (MOVES.has(kind)) { // walk it out locally the same way the server will
      const end = moveEnd(M, kind, me.x, me.z, x, z), len = Math.hypot(end.x - me.x, end.z - me.z), dur = kind === 'blink' ? 0 : len / DASH_SPD[kind] * 1000;
      me.dash = { fx: me.x, fz: me.z, tx: end.x, tz: end.z, t0: performance.now(), dur }; me.path = null; if (kind !== 'hopback') { me.tgt = 0; scene?.target(0); }
      if (kind === 'blink') { me.x = end.x; me.z = end.z; me.dash = null; }
      snd.dash();
    }
    snd.cast(HEROES[hero].el);
    guideMark('power'); if (k === 'q') { guideMark('bQ'); guideMark('hQ'); } if (k === 'e') { guideMark('gE'); guideMark('cE'); }
  }
  const localSpent = [0, 0, 0, 0];
  function bell() { if (!canAct()) return; if (!my?.items?.includes('basket')) { ctx.toast(L("Buy Forager's Basket for the Snack Bell", 'Kup Koszyk zbieracza, żeby mieć Dzwonek')); sfx.bad(); return; } if (cdLeft(3) > 0) { notReady('d'); return; } ctx.act({ t: 'bell' }); guideMark('bell'); }
  // fly home: stand still and your pet floats back to the home pad (walking, a hit or a power stops it)
  function flyHome() {
    if (!canAct()) return; if (my?.home) { ctx.toast(L("You're already home", 'Już jesteś w domu')); return; }
    if (my?.fly > 0) return; stop(); ctx.act({ t: 'home' }); sfx.set();
  }
  function seed() { if (!canAct()) return; if (!(my?.seeds > 0)) { ctx.toast(L('No Lantern Seeds. Buy them in the shop.', 'Brak nasion latarenek. Kup je w sklepie.')); sfx.bad(); return; } const p = aimPoint(); ctx.act({ t: 'ward', x: Math.round(p.x * Q), z: Math.round(p.z * Q) }); sfx.place(); }
  function ping(k, here = false) { if (!playing() || !inPlay()) return; const r = here && byId.get(myId), p = r ? { x: r[3] / Q, z: r[4] / Q } : aimPoint(); ctx.act({ t: 'ping', k, x: Math.round(p.x), z: Math.round(p.z) }); }

  // ---------- each frame: tags, damage numbers, clock, cooldowns ----------
  function onFrame(cw, ch) {
    step();
    if (!S || !info || !scene) return;
    // name tags over every hero pet you can see (yours too, so you find yourself)
    const hs = scene.heroes();
    for (const [s, el] of tagEls) el._on = false;
    for (const h of hs) { const el = tagEls.get(h.seat); if (!el) continue; const p = scene.toScreen(h.x, h.top + .2, h.z); if (!p.on) continue; el._on = true; if (el.hidden) el.hidden = false; el.style.transform = `translate3d(${p.x.toFixed(1)}px,${(p.y - 4).toFixed(1)}px,0) translate(-50%,-100%) scale(.86)`; // pinned right above the health bar
      // the pet's match level: the number on the square welded to the bar's left end (the square itself is drawn in 3D)
      const lv = el._lv; if (lv) { const q = scene.toScreen(h.lx, h.ly, h.lz), t = scene.toScreen(h.lx + h.ux * h.ls / 2, h.ly + h.uy * h.ls / 2, h.lz + h.uz * h.ls / 2), fs = Math.max(8, Math.round(Math.abs(q.y - t.y) * 2 * (h.lv > 9 ? .74 : .92)));
        if (lv._v !== h.lv) { lv._v = h.lv; lv.textContent = h.lv; } if (lv._fs !== fs) { lv._fs = fs; lv.style.fontSize = fs + 'px'; } if (lv.hidden) lv.hidden = false; lv.style.transform = `translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,0) translate(-50%,-50%)`; } }
    for (const [, el] of tagEls) if (!el._on && !el.hidden) { el.hidden = true; if (el._lv) el._lv.hidden = true; }
    // floating numbers
    for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i], u = (performance.now() - p.t0) / p.life; if (u >= 1) { p.el.remove(); pops.splice(i, 1); continue; }
      const s = scene.toScreen(p.x, p.y + u * p.rise, p.z); p.el.style.transform = `translate3d(${(s.x + p.dx * u).toFixed(1)}px,${s.y.toFixed(1)}px,0) translate(-50%,-50%) scale(${(u < .12 ? .6 + u / .12 * .7 : 1.3 - Math.min(.3, (u - .12) * 1.5)).toFixed(2)})`; p.el.style.opacity = u > .7 ? (1 - u) / .3 : 1; }
    // hover: what is under the pointer
    if (!touch && pointer.in) { const id = scene.pick(pointer.x, pointer.y, 6, e => e.team !== myTeam || e.k === 'h'); if (id !== hoverId) { hoverId = id; scene.hover(id, my?.reach); const r = byId.get(id); root.classList.toggle('foe', !!(r && r[2] !== myTeam)); } }
    if (armed && scene) scene.aim({ k: armed, hero: myHero(), ...aimPoint() });
    drawPtr();
    renderClock(); renderCds(); drawMini(); renderDown(); renderFly(); renderLamp();
  }
  const pops = [];
  function pop(x, z, y, html, cls, life = 900, rise = 1.4, dx = null) {
    if (pops.length > 50) { const o = pops.shift(); o.el.remove(); }
    const el = document.createElement('div'); el.className = 'bc-pop ' + cls; el.innerHTML = html; popsEl.append(el);
    pops.push({ el, x, z, y, t0: performance.now(), life, rise, dx: dx ?? 6 + Math.random() * 22 }); // damage drifts right, acorns left: a last hit shows both apart
  }
  function buildTags() {
    const key = info.map(p => p.name + p.color).join('|') + S.tm.join('') + S.me;
    if (key === tagKey) return; tagKey = key;
    tagsEl.innerHTML = ''; tagEls = new Map(); placer.reset();
    info.forEach((p, i) => { const el = document.createElement('div'); el.className = `bc-tag bc-t${S.tm[i]}${i === S.me ? ' bc-mine' : ''}${tagCls(p)}`; el.hidden = true; el.innerHTML = tagFace(p) + tagBg(p); tagsEl.append(el); tagEls.set(i, el);
      const lv = document.createElement('div'); lv.className = `bc-hlv bc-t${S.tm[i]}`; lv.hidden = true; tagsEl.append(lv); el._lv = lv; });
  }

  // ---------- HUD ----------
  function renderTop() {
    const ko = S.ko || { b: 0, r: 0 }, mine = myTeam || 'b', other = mine === 'b' ? 'r' : 'b';
    const lit = S.lit || { b: 0, r: 0 }, tot = Math.max(1, (M?.glades?.length || 2) - 2);
    setHtml($('bc-score'), inPlay() || S.stage === 'end' ? `<span class="bc-slamp" aria-hidden="true">🏮</span><b class="bc-sb">${Math.max(0, lit[mine] - 1)}</b><span class="bc-terr" title="${L('Glades lit by each team', 'Polany rozświetlone przez drużyny')}"><i style="width:${(Math.max(0, lit[mine] - 1) / tot * 100).toFixed(1)}%;background:var(--us)"></i><i style="width:${(Math.max(0, lit[other] - 1) / tot * 100).toFixed(1)}%;background:var(--them)"></i></span><b class="bc-sr">${Math.max(0, lit[other] - 1)}</b>` : '');
    // snuffing: a bar while either Beacon is being put out
    const sn = S.sn || { b: 0, r: 0 }, us = sn[mine], them = sn[other], snEl = $('bc-snuff');
    const eb = M?.base?.[other], early = inPlay() && me.on && eb && S.t < MATCH.snuffFrom * 1000 && Math.hypot(me.x - eb.x, me.z - eb.z) < 9;
    if (early) { setHtml(snEl, `<b>${L(`Their Beacon burns too bright to snuff until ${clock(MATCH.snuffFrom * 1000)}`, `Ich Latarnia świeci zbyt jasno, by ją zgasić przed ${clock(MATCH.snuffFrom * 1000)}`)}</b>`); snEl.classList.remove('bad'); if (snEl.hidden) snEl.hidden = false; }
    else if (inPlay() && (us > 0 || them > 0)) { const ours = them >= us, v = ours ? them : us;
      setHtml(snEl, `<b>${ours ? L('They are snuffing our Beacon!', 'Gaszą naszą Latarnię!') : L('Snuffing their Beacon…', 'Gasimy ich Latarnię…')}</b><span><i style="width:${v}%;background:${TEAM_COL[ours ? other : mine]}"></i></span>`);
      snEl.classList.toggle('bad', ours); if (snEl.hidden) snEl.hidden = false; } else if (!snEl.hidden) snEl.hidden = true;
    $('bc-score').style.setProperty('--us', TEAM_COL[mine]); $('bc-score').style.setProperty('--them', TEAM_COL[other]);
    $('bc-code').textContent = Rm?.code || '';
  }
  function renderClock() {
    const el = $('bc-clock'); if (!S) return;
    if (inPlay()) { const t = S.t + sinceRecv(), storm = t >= MATCH.storm * 1000; setHtml(el, `${storm ? `<i>${L('Storm tide', 'Sztorm')} </i>` : ''}<b>${clock(t)}</b>`); el.classList.toggle('hurry', storm); }
    else if (S.stage === 'teams' || S.stage === 'pick') setHtml(el, `<i>${S.stage === 'teams' ? L('Teams', 'Drużyny') : L('Pick a pet', 'Wybierz zwierzaka')} </i><b>${Math.ceil(Math.max(0, S.left - sinceRecv()) / 1000)}</b>`);
    else setHtml(el, '');
    // the Pet Farm weather over the bay (and what it does here), and when the Nimbowhale next comes to the Heart
    const wx = inPlay() && S.wx && WEATHER[S.wx] ? S.wx : '', perk = wx === 'rain' || wx === 'storm' ? L('Tide powers +10%', 'Moce Fali +10%') : wx === 'rainbow' ? L('+1 acorn per last hit', '+1 żołądź za dobicie') : '';
    setHtml($('bc-wx'), wx ? `${wxIcon(wx, 20)}${perk ? `<b>${perk}</b>` : `<i>${WEATHER[wx].name}</i>`}` : ''); if (wx) $('bc-wx').title = WEATHER[wx].name + (perk ? ': ' + perk : '');
    const wh = inPlay() && S.wh >= 0 ? Math.max(0, S.wh - sinceRecv() / 1000) : -1;
    setHtml($('bc-whale'), wh < 0 ? '' : `<span aria-hidden="true">🐋</span>${wh > 0 ? `<b>${clock(wh * 1000)}</b>` : `<b>${L('At the Heart!', 'Jest przy Sercu!')}</b>`}`); $('bc-whale').classList.toggle('here', wh === 0); $('bc-whale').title = L('Nimbowhale: calm it at the Heart for a firefly jar for the whole team', 'Chmurowal: uspokój go przy Sercu, a cała drużyna dostanie słoik świetlików');
    if (S.stage === 'pick') { const t = $('bc-pickt'); if (t) { const ms = Math.max(0, S.left - sinceRecv()), s = Math.ceil(ms / 1000); if (t.firstChild.textContent !== String(s)) t.firstChild.textContent = s; t.style.setProperty('--f', Math.min(1, ms / PICK_TURN).toFixed(3)); t.classList.toggle('low', s <= 10); } }
    if (S.stage === 'teams') { const t = $('bc-teamt'); if (t) t.textContent = clock(Math.max(0, S.left - sinceRecv())); }
  }
  function renderMates() {
    if (!inPlay() && S.stage !== 'end' || !myTeam) { setHtml($('bc-mates'), ''); return; }
    const list = info.map((p, i) => i).filter(i => S.tm[i] === myTeam);
    const heroRow = s => rows.find(r => KINDS[r[1]] === 'h' && seatOf(r) === s);
    setHtml($('bc-mates'), list.map(i => { const p = info[i], r = heroRow(i), hp = r ? Math.round(r[5] / Math.max(1, r[6]) * 100) : 0, down = r && (r[8] & 1), hk = r ? heroKeyOf(r) : S.pk?.[i]?.[0];
      return `<li class="${pbRowCls(p.fl)}${i === S.me ? ' bc-meh' : ''}${down ? ' bc-out' : ''}">${avatarHtml(p.color, p.av, 26, frameCls(p.fl))}<b>${nameHtml(p.name, p.fl)}${p.bot && p.human ? L(' (away)', ' (poza grą)') : ''}</b>${hk ? `<span class="bc-pet">${petImg({ sp: hk, lv: 20 }, 26, 'bc-pi')}<em>${r ? r[10] % 100 : 1}</em></span>` : ''}<span class="bc-mhp"><i style="width:${hp}%"></i></span>${rowBg(p.fl)}</li>`; }).join(''));
    pbRows($('bc-mates')); petPics($('bc-mates'));
  }
  // buffs and debuffs on your pet, over the dock: an icon, seconds left, and what it does (hover, or tap on a phone)
  const FX = {
    cozy: { ic: '💗', good: 1, n: ['Cozy', 'Przytulność'], d: ['From the pink wild camp: +10 hearts a second and 20% shorter cooldowns.', 'Z różowego dzikiego obozu: +10 serc na sekundę i o 20% krótsze odnowienie mocy.'] },
    buzz: { ic: '⚡', good: 1, n: ['Buzz', 'Bzyk'], d: ['From the yellow wild camp: walk 15% faster and attack 25% faster.', 'Z żółtego dzikiego obozu: chodzisz o 15% i atakujesz o 25% szybciej.'] },
    jar: { ic: '🫙', good: 1, n: ['Firefly jar', 'Słoik ze świetlikami'], d: ['Step into a lamp you can light and it lights at once, or into your own lamp under attack to shield it for 30 s.', 'Wejdź do latarni, którą możesz zapalić, a od razu się zapali, albo do waszej atakowanej latarni, żeby chronić ją przez 30 s.'] },
    nimbus: { ic: '☁️', good: 1, n: ['Nimbus', 'Obłoczek'], d: ['Your team calmed the Nimbowhale: +15% damage.', 'Twoja drużyna uspokoiła Chmurowala: +15% obrażeń.'] },
    zoom: { ic: '⚡', good: 1, n: ['Zoomies', 'Głupawka'], d: ['Your own power: you run much faster for a moment.', 'Twoja moc: przez chwilę biegasz dużo szybciej.'] },
    rally: { ic: '📣', good: 1, n: ['Rally', 'Zryw'], d: ['A teammate rallied you: walk faster for a moment.', 'Ktoś z drużyny cię poderwał: przez chwilę chodzisz szybciej.'] },
    shield: { ic: '🛡️', good: 1, n: ['Shield', 'Tarcza'], d: ['A shield soaks up the next hits before your hearts.', 'Tarcza przyjmuje kolejne trafienia, zanim stracisz serca.'] },
    root: { ic: '🌿', good: 0, n: ['Rooted', 'Unieruchomiony'], d: ["Vines hold you: you can't walk, but you can still attack and use powers.", 'Pnącza cię trzymają: nie możesz chodzić, ale możesz atakować i używać mocy.'] },
    slow: { ic: '🐌', good: 0, n: ['Slowed', 'Spowolniony'], d: ['You walk slower for a moment.', 'Przez chwilę chodzisz wolniej.'] },
    burn: { ic: '🔥', good: 0, n: ['Burning', 'Płoniesz'], d: ['Embers burn you: you lose hearts every second.', 'Żar cię pali: co sekundę tracisz serca.'] },
    cut: { ic: '🌾', good: 0, n: ['Thistled', 'Osty'], d: ['Healing on you is 40% weaker.', 'Leczenie działa na ciebie o 40% słabiej.'] },
  };
  function renderFx() {
    const list = [...Object.entries(my.buffs || {}), ...Object.entries(my.fx || {})].filter(([k, v]) => FX[k] && v > 0);
    setHtml($('bc-fx'), list.map(([k, v]) => { const f = FX[k]; return `<button type="button" class="bc-fx ${f.good ? 'good' : 'bad'}" data-a="fxi" data-k="${k}" aria-label="${esc(ln(f.n))}">${icon('fx_' + k)}<em>${v}</em><span class="bc-tip"><b>${esc(ln(f.n))}</b><small>${esc(ln(f.d))}</small></span></button>`; }).join(''));
  }
  function renderDock() {
    const dock = $('bc-dock'), show = inPlay() && playing() && !!my;
    if (dock.hidden === show) dock.hidden = !show; if (!show) return;
    const hero = myHero(), r = myRow(); if (!hero) return;
    setHtml($('bc-face'), petImg({ sp: hero, lv: 20 }, 54, 'bc-fpi')); petPics($('bc-face'));
    $('bc-face').style.setProperty('--el', EL_COL[HEROES[hero].el]);
    if (r) { const fr = r[5] / Math.max(1, r[6]); $('bc-hpf').style.width = (fr * 100).toFixed(1) + '%'; $('bc-hpt').textContent = `${r[5]} / ${r[6]}`; $('bc-hpf').classList.toggle('low', fr < .3); }
    $('bc-xpf').style.width = (my.lv >= MAX_LV ? 100 : Math.min(100, my.xp / XP_NEED(my.lv) * 100)) + '%'; $('bc-lv').textContent = `${L('Lv', 'Poz.')} ${my.lv}`;
    $('bc-ac').textContent = my.ac;
    renderAbs(); renderItems();
    renderFx();
    $('bc-shopb').classList.toggle('home', !!(my.home || my.down > 0));
  }
  function renderAbs() {
    const hero = myHero(); if (!hero || !my) return;
    const ab = ['q', 'e', 'r'].map(k => `<button type="button" class="bc-ab${armed === k ? ' armed' : ''}${shut(k) ? ' shut' : ''}" data-k="${k}" style="--el:${EL_COL[HEROES[hero].el]}" aria-label="${esc(pName(hero, k))}: ${esc(powerText(hero, k))}">
        <span class="bc-abi">${k === 'r' ? icon(rIcon(HEROES[hero].el)) : icon(abOf(hero, k))}</span><b>${esc(pName(hero, k))}</b>${touch ? '' : `<kbd>${k.toUpperCase()}</kbd>`}<i class="bc-cd"></i><em class="bc-cdn"></em>${shut(k) ? `<em class="bc-lvl">${L('Lv', 'Poz.')} ${AB_LV[k]}</em>` : ''}
        <span class="bc-tip"><b>${esc(pName(hero, k))}</b>${esc(powerText(hero, k))}<small>${L(`Ready again after ${cdOf(hero, k)} s. Grows 5% stronger with each level.`, `Gotowe znów po ${cdOf(hero, k)} s. Z każdym poziomem o 5% mocniejsze.`)}</small></span></button>`).join('');
    const bellB = my.items.includes('basket') ? `<button type="button" class="bc-ab bc-sm" data-k="d" aria-label="${L('Snack Bell', 'Dzwonek')}"><span class="bc-abi">${icon('bell')}</span>${touch ? '' : '<kbd>D</kbd>'}<i class="bc-cd"></i><em class="bc-cdn"></em><span class="bc-tip"><b>${L('Snack Bell', 'Dzwonek')}</b>${L(`${BELL.dmg} damage to a wild or parade pet within ${BELL.r} m.`, `${BELL.dmg} obrażeń dzikiemu lub paradnemu zwierzakowi w promieniu ${BELL.r} m.`)}</span></button>` : '';
    const seedB = my.seeds > 0 ? `<button type="button" class="bc-ab bc-sm" data-k="f" aria-label="${L('Plant a Lantern Seed', 'Posadź nasiono latarenki')}"><span class="bc-abi">${icon('seed')}</span><em class="bc-n">${my.seeds}</em>${touch ? '' : '<kbd>F</kbd>'}<span class="bc-tip"><b>${L('Lantern Seed', 'Nasiono latarenki')}</b>${L('Plants where you point: lights 9 m of fog for 90 s.', 'Sadzi tam, gdzie wskazujesz: rozjaśnia 9 m mgły na 90 s.')}</span></button>` : '';
    const homeB = `<button type="button" class="bc-ab bc-sm bc-home${my.fly > 0 ? ' armed' : ''}" data-k="h" aria-label="${L('Fly home', 'Leć do domu')}"><span class="bc-abi">${icon('home')}</span>${touch ? '' : '<kbd>H</kbd>'}<span class="bc-tip"><b>${L('Fly home', 'Leć do domu')}</b>${L(`Stand still for ${RECALL} s and your pet floats home. Walking, a hit or a power stops it.`, `Stój w miejscu ${RECALL} s, a zwierzak poleci do domu. Ruch, cios albo moc to przerywa.`)}</span></button>`;
    const camB = `<button type="button" class="bc-ab bc-sm bc-camb${cam.free ? ' on' : ''}" data-k="y" aria-pressed="${cam.free}" aria-label="${L('Free camera', 'Wolna kamera')}"><span class="bc-abi"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg></span>${touch ? '' : '<kbd>Y</kbd>'}<span class="bc-tip"><b>${L('Free camera', 'Wolna kamera')}</b>${touch ? L('Drag to look around the isle. Tap again to follow your pet.', 'Przeciągnij, żeby rozejrzeć się po wyspie. Stuknij ponownie, żeby śledzić zwierzaka.') : L('Look around the isle with the arrows, the screen edges or a middle-button drag. Space returns to your pet.', 'Rozejrzyj się po wyspie strzałkami, krawędziami ekranu albo przeciągając środkowym przyciskiem. Spacja wraca do zwierzaka.')}</span></button>`;
    setHtml($('bc-abs'), ab + bellB + seedB + homeB + camB);
  }
  function abIcon(kind) {
    return { dash: '💨', leap: '🦇', hopback: '↩️', heal: '💚', root: '👅', pull: '🪝', blink: '🫧', stomp: '💥', puddle: '💧', triple: '✨', burst: '🎯', ultTide: '🌊', ultEmber: '🔥', ultLeaf: '🌿', ultSpark: '⚡', ultS: '🛡️', bolt: '🏹', drain: '🦷', scorch: '🔥', chill: '❄️', spin: '🌀', gust: '💨', tuck: '🛡️', cheer: '📣', zoom: '⚡', flare: '☄️', snare: '🪤', mend: '🩹' }[kind] || '✨';
  }
  function renderCds() {
    if (!my || $('bc-dock').hidden) return;
    root.querySelectorAll('.bc-ab').forEach(b => {
      const k = b.dataset.k, i = k === 'd' ? 3 : KI[k]; if (i == null) return;
      const left = cdLeft(i), max = k === 'd' ? BELL.cd : my.cdm?.[i] || cdOf(myHero(), k), cdEl = b.querySelector('.bc-cd'), n = b.querySelector('.bc-cdn');
      // a power you just pressed shows as used straight away; the server's next word takes over
      const spentNow = localSpent[i] && performance.now() - localSpent[i] < 400 && left <= 0;
      const frac = spentNow ? 1 : Math.min(1, left / max);
      if (cdEl) cdEl.style.setProperty('--f', frac.toFixed(3));
      if (n) n.textContent = left > 0 ? (left < 1 ? left.toFixed(1) : Math.ceil(left)) : '';
      const ready = left <= 0 && !spentNow; if (b._r !== ready) { if (ready && b._r === false) { b.classList.remove('ping'); void b.offsetWidth; b.classList.add('ping'); } b._r = ready; b.classList.toggle('cool', !ready); }
    });
  }
  function renderItems() {
    const it = my.items; let h = '';
    for (let i = 0; i < BAG; i++) { const k = it[i], I2 = ITEMS[k];
      h += k ? `<button type="button" class="bc-it" data-a="item" data-i="${i}" aria-label="${esc(ln(I2.n))}"><span>${icon(k)}</span>${k === 'charm' && my.charm ? `<i style="background:${EL_COL[my.charm]}"></i>` : ''}<span class="bc-tip"><b>${esc(ln(I2.n))}</b>${statLine(I2)}${I2.tr ? `<small>${esc(ln(I2.tr))}</small>` : I2.d ? `<small>${esc(ln(I2.d))}</small>` : ''}<small class="bc-sell">${L(`At home: click to sell for ${Math.round(I2.cost * .7)}`, `W domu: kliknij, by sprzedać za ${Math.round(I2.cost * .7)}`)}</small></span></button>` : '<span class="bc-it bc-empty"></span>'; }
    setHtml($('bc-items'), h);
  }
  const statLine = I2 => Object.entries(I2.st).filter(([s]) => STN[s]).map(([s, v]) => `<span class="bc-st">+${PCT.has(s) ? Math.round(v * 100) + '%' : v} ${esc(ln(STN[s]))}</span>`).join(' ');
  // the lamp you stand in (Kuba): what it is, whose light it holds, and what it needs
  const LAMP_KIND = { lh: ['Gate lamp', 'Latarnia bramy'], near: ['Home lamp', 'Latarnia przy domu'], wing: ['Wing lamp', 'Latarnia skrzydła'], mid: ['Middle lamp', 'Latarnia środka'], heart: ['The Heart', 'Serce'], bay: ['Bay lamp', 'Latarnia zatoki'] };
  function renderLamp() {
    const el = $('bc-lamp'); let gi = -1;
    if (inPlay() && playing() && S?.gl && M?.glades && my && !(my.down > 0) && !(my.fly > 0)) gi = M.glades.findIndex(q => q.k !== 'home' && Math.hypot(q.x - me.x, q.z - me.z) < q.r);
    if (gi < 0) { if (!el.hidden) el.hidden = true; return; }
    const q = M.glades[gi], [p, own, conn, who, can, hold, guard] = S.gl[gi], us = myTeam === 'b' ? 1 : 2, them = 3 - us, k = LAMP_KIND[q.k] || ['Lamp', 'Latarnia'];
    const sp = us === 1 ? p : -p, ourP = Math.min(100, Math.max(0, sp) * 2), theirP = Math.min(100, Math.max(0, -sp) * 2), lit = Math.abs(p) >= 49, oc = TEAM_COL[myTeam], tc = TEAM_COL[myTeam === 'b' ? 'r' : 'b'];
    const tag = own === us ? `<em style="background:${oc};color:#fff">${L('Ours', 'Nasza')}</em>` : own === them ? `<em style="background:${tc};color:#fff">${L('Theirs', 'Ich')}</em>` : `<em>${L('Unlit', 'Zgaszona')}</em>`;
    const tw = q.k === 'lh' && rows.find(r => r[1] === 2 && r[5] > 0 && Math.hypot(r[3] / Q - q.x, r[4] / Q - q.z) < 4);
    // one short line: the most pressing thing about this lamp (the panel is a slim strip, so it never covers the fight)
    let line = '', warn = false;
    if (tw) line = tw[2] === myTeam ? L('Held by our Lookout', 'Trzyma ją nasza wieża') : L('Knock down their Lookout first', 'Najpierw przewróć ich wieżę');
    else if (own === us) {
      if (who === 3 || who === them) { line = L('They are taking it! Stay here', 'Przejmują ją! Zostań tu'); warn = true; }
      else if (!conn) { line = L('Cut off from home: it dims', 'Odcięta od domu: gaśnie'); warn = true; }
      else if (hold > 0) line = L(`Safe for ${hold} s`, `Bezpieczna przez ${hold} s`);
      else line = L('Pays acorns and heals you', 'Daje żołędzie i leczy');
    } else if (guard) line = L('A wild pet guards it', 'Pilnuje jej dziki zwierzak');
    else if (own === them && hold > 0) line = L(`You can take it in ${hold} s`, `Przejmiesz ją za ${hold} s`);
    else if (can & us) line = my.buffs?.jar > 0 ? L('Your jar lights it at once', 'Twój słoik zapali ją od razu') : who === 3 ? L('More pets here wins it', 'Wygrywa liczniejsza drużyna') : L('Stand by the post to light it', 'Stań przy latarni, żeby ją zapalić');
    else line = L('Light a lamp next to it first', 'Najpierw zapal sąsiednią');
    if (q.k === 'heart' && !warn && own !== them && !(S.t > 0 && S.t / 1000 > 240)) line = L('The Nimbowhale comes after 4:00', 'Chmurowal przyleci po 4:00');
    const bk = buildOn(q.k), B = bk && BUILDS[bk];
    const bline = B ? `<span class="bc-lbld ${own === us ? 'on' : own === them ? 'foe' : ''}" title="${esc(L(...B.d))}"><i></i>${esc(L(...B.n))}</span>` : '';
    const pct = lit && own ? '' : `<small>${theirP > 0 ? theirP : ourP}%</small>`;
    const bar = `<i class="bc-lbar" style="background:linear-gradient(90deg, ${oc} ${ourP}%, #f4efe2 ${ourP}%, #f4efe2 ${100 - theirP}%, ${tc} ${100 - theirP}%)"></i>`;
    setHtml(el, `<span class="bc-lhead"><span class="bc-abi">${icon('lamp')}</span><b>${esc(L(...k))}</b>${tag}</span><span class="bc-lmeter">${bar}${pct}</span><span class="bc-lst${warn ? ' warn' : ''}">${esc(line)}</span>${bline}`);
    if (el.hidden) el.hidden = false;
  }
  function renderFly() {
    const el = $('bc-fly'), left = inPlay() && my?.fly > 0 ? Math.max(0, my.fly - sinceRecv()) : 0;
    if (!left) { if (!el.hidden) el.hidden = true; return; }
    setHtml(el, `<span class="bc-abi">${icon('home')}</span><b>${L('Flying home', 'Lecisz do domu')}</b><i style="--f:${(1 - left / (RECALL * 1000)).toFixed(3)}"></i><em>${Math.ceil(left / 1000)}</em>`);
    if (el.hidden) el.hidden = false;
  }
  function renderDown() {
    const el = $('bc-down'), r = myRow(), down = inPlay() && playing() && r && (r[8] & 1) && my;
    if (!down) { if (!el.hidden) el.hidden = true; return; }
    const left = Math.max(0, my.down - sinceRecv() / 1000);
    // what knocked you out, biggest first
    const who = k => k[0] === 'h' ? nameOf(+k.slice(1)) : ln({ t: ['Lookout', 'Wieża'], B: ['Beacon', 'Latarnia'], m: ['Parade pets', 'Parada'], c: ['Wild pets', 'Dzikie zwierzaki'], w: ['Nimbowhale', 'Chmurowal'], x: ['Fire', 'Ogień'] }[k] || ['Other', 'Inne']);
    const rec = recap?.length ? `<p class="bc-recap"><em>${L('Knocked out by', 'Znokautowali cię')}</em>${recap.map(([k, v]) => `<span><b>${who(k)}</b> ${v}</span>`).join('')}</p>` : '';
    const gg = S.t >= MATCH.ggFrom * 1000 && !S.gg?.[0]?.length ? `<button type="button" class="btn small bc-ggb" data-a="gg">${L('Give up the match?', 'Poddać mecz?')}</button>` : '';
    setHtml(el, `<b>${L('Dizzy!', 'Zakręciło ci się w głowie!')}</b><span>${L(`Back home in ${Math.ceil(left)}`, `Powrót do domu za ${Math.ceil(left)}`)}</span>${rec}<small>${L('You can shop while you wait (B).', 'Możesz w tym czasie zrobić zakupy (B).')}</small>${gg}`);
    if (el.hidden) el.hidden = false;
  }
  // a give-up vote: everyone on the team who is here has to agree
  let recap = null;
  function renderGg() {
    const el = $('bc-gg'), V = inPlay() && playing() ? S.gg : null;
    if (!V?.[0]?.length) { if (!el.hidden) el.hidden = true; return; }
    const mine = V[0].includes(S.me), names = V[0].map(nameOf).join(', ');
    setHtml(el, `<span>${names} ${V[0].length > 1 ? L('want to give up', 'chcą się poddać') : L('wants to give up', 'chce się poddać')} <b>${V[0].length}/${V[1]}</b></span><button type="button" class="btn small" data-a="${mine ? 'ggno' : 'gg'}">${mine ? L('Take it back', 'Cofnij') : L('Agree', 'Zgoda')}</button>`);
    if (el.hidden) el.hidden = false;
  }
  function render() {
    if (!S || !info) return;
    renderTop(); buildTags(); renderMates(); renderDock(); renderPre(); renderBanner(); renderGg();
    if (!$('bc-shop').hidden) renderShop();
    const mini = $('bc-mini'); mini.hidden = !inPlay(); $('bc-pings').hidden = !inPlay() || S.me < 0;
    root.classList.toggle('watching', S.me < 0);
    drawCoach();
  }
  function renderBanner() {
    const el = $('bc-banner'); let msg = '';
    if (S.ph === 'play' && S.stage === 'play' && S.me < 0) msg = L('You’re watching', 'Oglądasz');
    if (el.textContent !== msg) el.textContent = msg;
  }
  // a ribbon across the whole pick screen the moment your pick starts (Kuba): big enough that nobody misses their turn
  function turnSplash() {
    root.querySelector('.bc-splash')?.remove();
    const d = document.createElement('div'); d.className = 'bc-splash'; d.setAttribute('role', 'status');
    d.innerHTML = `<b>${L('Your turn!', 'Twoja kolej!')}</b><span>${L('Pick your pet', 'Wybierz swojego zwierzaka')}</span>`;
    root.appendChild(d); setTimeout(() => d.remove(), 2100);
  }
  // the first picker's turn starts behind the start curtain: wait for it to open before the ribbon plays
  function splashSoon(wait = 0) {
    const mine = () => S && S.stage === 'pick' && S.me >= 0 && S.turn === S.me && !S.pk?.[S.me]?.[1];
    if (document.querySelector('.shut .pc-l')) { setTimeout(() => mine() && splashSoon(450), 250); return; }
    if (wait) setTimeout(() => mine() && turnSplash(), wait); else turnSplash();
  }
  // Event shouts wait their turn (Kuba: they came too fast to read): each stays long enough for its words, the next one
  // follows it instead of wiping it, and when too many pile up the oldest waiting ones are dropped.
  let bigQ = [], bigBusy = false;
  function big(text, sub = '', ms = 1600, color = '') {
    const plain = (text + ' ' + sub).replace(/<[^>]+>/g, ''); bigQ.push({ text, sub, color, ms: Math.max(ms + 500, 1500 + plain.length * 38) });
    while (bigQ.length > 3) bigQ.shift();
    if (!bigBusy) bigNext();
  }
  function bigNext() {
    const it = bigQ.shift(), el = $('bc-big'); if (!it || destroyed) { bigBusy = false; return; }
    bigBusy = true; const ms = bigQ.length ? Math.max(1500, it.ms * .75) : it.ms; // a little quicker while others wait
    el.innerHTML = `<b${it.color ? ` style="color:${it.color}"` : ''}>${it.text}</b>${it.sub ? `<span>${it.sub}</span>` : ''}`;
    el.style.animationDuration = ms + 'ms'; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(bigTimer); bigTimer = setTimeout(() => { el.classList.remove('show'); bigNext(); }, ms);
  }
  function feed(html, cls = '') {
    const el = $('bc-feed'), li = document.createElement('li'); li.className = cls; li.innerHTML = html; el.prepend(li);
    while (el.children.length > 5) el.lastChild.remove();
    setTimeout(() => li.classList.add('old'), 6000); setTimeout(() => li.remove(), 7000);
  }
  const heroLabel = r => { if (!r) return ''; const s = seatOf(r); return `<span class="bc-fn bc-t${r[2]}">${petImg({ sp: heroKeyOf(r), lv: 20 }, 22, 'bc-fpi2')}${nameOf(s)}</span>`; };

  // ---------- the minimap ----------
  const mini = $('bc-mini'), mc = mini.getContext('2d'); let pings = [];
  function drawMini() {
    if (!M || mini.hidden) return;
    const W = mini.width, k = W / (M.S * 2), X = x => (x + M.S) * k, Z = z => (z + M.S) * k;
    mc.clearRect(0, 0, W, W);
    // isle
    mc.fillStyle = '#7cc35a'; mc.beginPath(); const r = M.S * .35 * k; mc.roundRect(0, 0, W, W, r); mc.fill();
    mc.strokeStyle = '#f3e2b0'; mc.lineWidth = 11 * k; mc.beginPath(); mc.moveTo(X(-M.S * .8), Z(-M.S * .8)); mc.lineTo(X(M.S * .8), Z(M.S * .8)); mc.stroke();
    mc.strokeStyle = '#5cc6f0'; mc.lineWidth = 8 * k; mc.stroke();
    mc.strokeStyle = '#ead39b'; mc.lineWidth = 3 * k; for (const g of M.roads) { mc.beginPath(); mc.moveTo(X(g.a.x), Z(g.a.z)); mc.lineTo(X(g.b.x), Z(g.b.z)); mc.stroke(); }
    if (M.wood) { mc.fillStyle = '#3f7f3a'; for (const [x, z] of M.wood) mc.fillRect(X(x - .5), Z(z - .5), k + .4, k + .4); }
    mc.fillStyle = '#3f7f3a'; for (const [x, z] of M.wallPts) mc.fillRect(X(x) - 1.2, Z(z) - 1.2, 2.4, 2.4);
    for (const tm of ['b', 'r']) { mc.fillStyle = TEAM_COL[tm] + '55'; mc.beginPath(); mc.arc(X(M.base[tm].x), Z(M.base[tm].z), HOME_R * k, 0, 7); mc.fill(); }
    // the same fog as the match: dark where your team can't see (its canvas is the map grid, one pixel a metre)
    const fogC = scene?.fogCanvas?.(); if (fogC) { mc.save(); mc.beginPath(); mc.roundRect(0, 0, W, W, r); mc.clip(); mc.imageSmoothingEnabled = true; mc.drawImage(fogC, 0, 0, W, W); mc.restore(); }
    // the light: links and glades, seen by everyone
    if (S?.gl && M.glades) {
      for (const [i, j] of M.links) { const a = M.glades[i], b = M.glades[j], oa = a.k === 'home' ? (a.t === 'b' ? 1 : 2) : S.gl[i][1], ob = b.k === 'home' ? (b.t === 'b' ? 1 : 2) : S.gl[j][1];
        const on = oa && oa === ob && (a.k === 'home' || S.gl[i][2]) && (b.k === 'home' || S.gl[j][2]); mc.strokeStyle = on ? TEAM_COL[oa === 1 ? 'b' : 'r'] : 'rgba(255,255,255,.35)'; mc.lineWidth = on ? 2 : 1; mc.setLineDash(on ? [] : [2, 3]);
        mc.beginPath(); mc.moveTo(X(a.x), Z(a.z)); mc.lineTo(X(b.x), Z(b.z)); mc.stroke(); }
      mc.setLineDash([]);
      M.glades.forEach((q, i) => { if (q.k === 'home' || !buildOn(q.k)) return; const own = S.gl[i][1]; mc.fillStyle = own ? TEAM_COL[own === 1 ? 'b' : 'r'] : '#f4efe2'; mc.strokeStyle = '#1d2433'; mc.lineWidth = 1; mc.fillRect(X(q.x) + 2.5, Z(q.z) - 7.5, 5, 5); mc.strokeRect(X(q.x) + 2.5, Z(q.z) - 7.5, 5, 5); });
      M.glades.forEach((q, i) => { if (q.k === 'home') return; const [p, own, conn] = S.gl[i], col = own ? TEAM_COL[own === 1 ? 'b' : 'r'] : '#f4efe2';
        mc.globalAlpha = own ? (conn ? .9 : .5) : 1; mc.fillStyle = col; mc.strokeStyle = '#1d2433'; mc.lineWidth = 1; mc.beginPath(); mc.arc(X(q.x), Z(q.z), 4.2, 0, 7); mc.fill(); mc.stroke(); mc.globalAlpha = 1;
        if (!own && p) { mc.strokeStyle = TEAM_COL[p > 0 ? 'b' : 'r']; mc.lineWidth = 2; mc.beginPath(); mc.arc(X(q.x), Z(q.z), 6, -Math.PI / 2, -Math.PI / 2 + Math.abs(p) / 50 * Math.PI * 2); mc.stroke(); } });
    }
    // what your team can see
    for (const r2 of rows) {
      const kd = KINDS[r2[1]], x = X(r2[3] / Q), z = Z(r2[4] / Q), col = r2[2] === 'n' ? '#ffb547' : TEAM_COL[r2[2]], gone = r2[5] <= 0;
      if (kd === 't' || kd === 'B') { const s = kd === 'B' ? 7 : 5; mc.fillStyle = gone ? '#8a8794' : col; mc.strokeStyle = '#fff'; mc.lineWidth = 1.2; mc.fillRect(x - s / 2, z - s / 2, s, s); mc.strokeRect(x - s / 2, z - s / 2, s, s); }
      else if (kd === 'm') { mc.fillStyle = col; mc.fillRect(x - 1.3, z - 1.3, 2.6, 2.6); }
      else if (kd === 'c' && !(r2[8] & 1)) { mc.fillStyle = '#ffb547'; mc.beginPath(); mc.arc(x, z, r2[10] % 10 ? 3.2 : [1.5, 2.1, 2.6][r2[10] / 10 | 0] || 2.6, 0, 7); mc.fill(); }
      else if (kd === 'w' && !(r2[8] & 1)) { mc.fillStyle = '#ffffff'; mc.beginPath(); mc.arc(x, z, 4, 0, 7); mc.fill(); }
      else if (kd === 'd') { mc.fillStyle = '#ffd77a'; mc.beginPath(); mc.arc(x, z, 2, 0, 7); mc.fill(); }
    }
    for (const r2 of rows) { if (KINDS[r2[1]] !== 'h' || (r2[8] & 1)) continue; const x = X(r2[3] / Q), z = Z(r2[4] / Q), mine = r2[0] === myId;
      mc.fillStyle = TEAM_COL[r2[2]]; mc.strokeStyle = mine ? '#ffffff' : '#1d2433'; mc.lineWidth = mine ? 2.4 : 1.2; mc.beginPath(); mc.arc(x, z, mine ? 5 : 4, 0, 7); mc.fill(); mc.stroke(); }
    if (me.on && inPlay()) { mc.strokeStyle = 'rgba(255,255,255,.75)'; mc.lineWidth = 1; mc.strokeRect(X(cam.free ? cam.x : me.x) - 14, Z(cam.free ? cam.z : me.z) - 10, 28, 20); }
    const now = performance.now(); pings = pings.filter(p => now - p.t < 2200);
    for (const p of pings) { const u = ((now - p.t) % 700) / 700; mc.strokeStyle = p.c; mc.lineWidth = 2; mc.globalAlpha = 1 - u; mc.beginPath(); mc.arc(X(p.x), Z(p.z), 4 + u * 10, 0, 7); mc.stroke(); mc.globalAlpha = 1; }
  }
  function miniPoint(e) { const r = mini.getBoundingClientRect(), k = M.S * 2; return { x: (e.clientX - r.left) / r.width * k - M.S, z: (e.clientY - r.top) / r.height * k - M.S }; }
  mini.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!M) return; const p = miniPoint(e); if (e.altKey || e.ctrlKey) { ctx.act({ t: 'ping', k: 'go', x: Math.round(p.x), z: Math.round(p.z) }); return; } if (cam.free) { camMove(p.x - cam.x, p.z - cam.z); if (e.button === 0) { miniDrag = e.pointerId; try { mini.setPointerCapture(e.pointerId); } catch {} } return; } walkTo(p.x, p.z); });
  let miniDrag = -1; // free camera: hold and slide on the minimap to keep looking around
  mini.addEventListener('pointermove', e => { if (miniDrag !== e.pointerId || !cam.free || !M) return; const p = miniPoint(e); camMove(p.x - cam.x, p.z - cam.z); });
  for (const ev of ['pointerup', 'pointercancel']) mini.addEventListener(ev, e => { if (miniDrag === e.pointerId) miniDrag = -1; });

  // ---------- the shop ----------
  let shopEl = null;
  function suggested() {
    const hero = myHero(); if (!hero || !my) return null; const b = STARTER[HEROES[hero].role] || [];
    const big = [...b].reverse().find(k => ITEMS[k].t === 'big'); if (big && my.items.includes(big)) return null;
    for (const k of b) { if (my.items.includes(k)) continue; if (ITEMS[k].from && big === k) { const need = ITEMS[k].from.filter(f => !my.items.includes(f)); if (need.length && b.some(x => need.includes(x))) continue; } if (big && ITEMS[big].from?.includes(k) && my.items.includes(big)) continue; return k; }
    return null;
  }
  function openShop(on = $('bc-shop').hidden) { const el = $('bc-shop'); el.hidden = !on; if (!on) pickElOpen = false; if (on) { renderShop(); guideMark('shop'); sfx.click(); } }
  // The shop: tabs on top (For you, Basics, Big items by role, Woods), a grid of icon tiles with prices, and a card
  // on the right for the tile you picked: what it gives, its trick, what it is built from (owned parts are cheaper)
  // and what it builds into. One click picks, the Buy button (or a second click) buys.
  let shopTab = 'you', shopSel = '', pickElOpen = false;
  const intoOf = k => ITEM_KEYS.filter(x => ITEMS[x].from?.includes(k));
  function shopList(tab, role) {
    const by = t => ITEM_KEYS.filter(k => ITEMS[k].t === t);
    if (tab === 'basic') return [[null, by('basic')]];
    if (tab === 'big') return ROLES.map(r => [r, by('big').filter(k => ITEMS[k].a === r)]).concat([['Any', by('big').filter(k => !ITEMS[k].a || !ROLES.includes(ITEMS[k].a))]]).filter(([, l]) => l.length);
    if (tab === 'woods') return [[null, [...by('jungle'), ...by('seed')]]];
    const start = STARTER[role] || [], mine = by('big').filter(k => ITEMS[k].a === role && !start.includes(k));
    const pol = (my?.items || []).filter(k => ITEMS[k].t === 'big' && ITEMS[k + '2']).map(k => k + '2');
    return [[L('Your starter path', 'Twoja ścieżka na start'), start], [L('Polish what you own ★', 'Wypoleruj to, co masz ★'), pol], [L(`More for a ${ln(ROLE_N[role] || ROLE_N.Any)}`, `Więcej dla roli: ${ln(ROLE_N[role] || ROLE_N.Any)}`), mine]].filter(([, l]) => l.length);
  }
  function renderShop() {
    if (!my) return; const el = $('bc-shop'), home = !!(my.home || my.down > 0), sug = suggested(), hero = myHero(), role = hero ? HEROES[hero].role : '';
    if (!shopSel || !ITEMS[shopSel]) shopSel = sug || (STARTER[role] || [])[0] || 'snack';
    const state = k => { const I2 = ITEMS[k], c = costFor(my.items, k), bag = bagAfter(my.items, k), owned = (my.items.includes(k) || my.items.includes(k + '2')) && I2.t !== 'basic';
      const why = owned ? L('You have it', 'Masz to') : I2.base && !my.items.includes(I2.base) ? L(`Buy ${ln(ITEMS[I2.base].n)} first`, `Najpierw kup: ${ln(ITEMS[I2.base].n)}`) : !home ? L('Walk home to buy', 'Wróć do domu, żeby kupić') : my.ac < c ? L(`${c - my.ac} more acorns`, `Brakuje ${c - my.ac} żołędzi`) : (I2.t === 'seed' ? my.seeds >= SEEDS_MAX : !bag) ? (I2.t === 'seed' ? L('Seed pouch full', 'Pełny woreczek nasion') : L('Bag full: sell something', 'Pełna torba: coś sprzedaj')) : '';
      return { c, owned, can: !why, why, rich: my.ac >= c }; };
    const tile = k => { const I2 = ITEMS[k], st = state(k);
      return `<button type="button" class="bc-tile${k === shopSel ? ' sel' : ''}${st.owned ? ' own' : ''}${st.rich ? '' : ' poor'}${k === sug ? ' sug' : ''}" data-a="ssel" data-k="${k}" aria-label="${esc(ln(I2.n))}" title="${esc(ln(I2.n))}">
        ${k === sug ? `<em class="bc-sugb">${I.star}</em>` : ''}${st.owned ? '<em class="bc-ownb">✓</em>' : ''}${icon(k)}<span class="bc-tc">${I.acorn}${st.c}</span></button>`; };
    const tabs = [['you', L('For you', 'Dla ciebie')], ['basic', L('Basics', 'Podstawy')], ['big', L('Big items', 'Duże przedmioty')], ['woods', L('Woods & vision', 'Las i widoczność')]];
    const groups = `<div class="bc-grps">${shopList(shopTab, role).map(([h, list]) => `<div class="bc-grp">${h ? `<h4>${esc(h === 'Any' ? L('For everyone', 'Dla każdego') : ROLE_N[h] ? ln(ROLE_N[h]) : h)}</h4>` : ''}<div class="bc-tiles">${list.map(tile).join('')}</div></div>`).join('')}</div>`;
    const S2 = ITEMS[shopSel], st = state(shopSel), into = intoOf(shopSel);
    const part = k => `<button type="button" class="bc-part${my.items.includes(k) ? ' have' : ''}" data-a="ssel" data-k="${k}">${icon(k)}<span>${esc(ln(ITEMS[k].n))}</span>${my.items.includes(k) ? '<i>✓</i>' : `<small>${I.acorn}${ITEMS[k].cost}</small>`}</button>`;
    const det = `<div class="bc-sdet"><div class="bc-dhead">${icon(shopSel, 'bc-svg bc-dbig')}<div><b>${esc(ln(S2.n))}</b><small>${S2.t === 'star' ? L('Polished: its numbers grow by half, the trick stays', 'Wypolerowany: liczby rosną o połowę, sztuczka zostaje') : S2.t === 'big' ? (S2.a && ROLE_N[S2.a] ? L(`Big item · best for a ${ln(ROLE_N[S2.a])}`, `Duży przedmiot · najlepszy dla roli: ${ln(ROLE_N[S2.a])}`) : L('Big item', 'Duży przedmiot')) : S2.t === 'basic' ? L('Basic item', 'Podstawowy przedmiot') : L('Woods and vision', 'Las i widoczność')}</small></div></div>
      ${Object.keys(S2.st).length ? `<div class="bc-dstats">${statLine(S2)}</div>` : ''}
      ${S2.tr || S2.d ? `<p class="bc-dtrick">${S2.tr ? `<b>${L('Trick', 'Sztuczka')}:</b> ` : ''}${esc(ln(S2.tr || S2.d))}</p>` : ''}
      ${S2.from ? `<div class="bc-dtree"><small>${L('Built from (parts you own lower the price)', 'Składa się z (posiadane części obniżają cenę)')}</small><div>${S2.from.map(part).join('<span class="bc-plus">+</span>')}</div></div>` : ''}
      ${into.length ? `<div class="bc-dtree"><small>${L('Builds into', 'Wchodzi w skład')}</small><div class="bc-into">${into.map(k => `<button type="button" class="bc-tile mini${k === sug ? ' sug' : ''}" data-a="ssel" data-k="${k}" title="${esc(ln(ITEMS[k].n))}" aria-label="${esc(ln(ITEMS[k].n))}">${icon(k)}</button>`).join('')}</div></div>` : ''}
      <button type="button" class="btn bc-buy${st.can ? '' : ' off'}" data-a="buy" data-k="${shopSel}"${st.can ? '' : ' aria-disabled="true"'}>${st.can ? `${L('Buy', 'Kup')} · ${I.acorn}${st.c}` : esc(st.why)}</button>
      ${st.c < S2.cost && !st.owned ? `<small class="bc-save">${L(`Saves ${S2.cost - st.c} with the parts you own`, `Taniej o ${S2.cost - st.c} dzięki posiadanym częściom`)}</small>` : ''}</div>`;
    setHtml(el, `<div class="bc-shead"><b>${L('Acorn stall', 'Kram z żołędziami')}</b><span class="bc-sac">${I.acorn}${my.ac}</span><span class="bc-shome${home ? ' ok' : ''}">${home ? L('You are home: buy away!', 'Jesteś w domu: kupuj!') : L('Walk home to buy (the round pad by your Beacon).', 'Wróć do domu, żeby kupić (okrągły plac przy twojej Latarni).')}</span>
      <button type="button" class="round bc-x" data-a="shop" aria-label="${L('Close shop', 'Zamknij sklep')}">×</button></div>
      <div class="bc-stabs" role="tablist">${tabs.map(([k, n]) => `<button type="button" role="tab" class="bc-stab${k === shopTab ? ' on' : ''}" data-a="stab" data-k="${k}" aria-selected="${k === shopTab}">${esc(n)}</button>`).join('')}</div>
      <div class="bc-slay"><div class="bc-sbody">${groups}
        <p class="bc-bagn${(my?.items?.length || 0) >= BAG ? ' full' : ''}">🎒 ${L(`Bag ${my?.items?.length || 0}/${BAG}`, `Torba ${my?.items?.length || 0}/${BAG}`)} · ${(my?.items?.length || 0) >= BAG ? L('Full: sell something to buy more.', 'Pełna: sprzedaj coś, żeby kupić kolejne.') : L('Any pet can use any item. The role names only say who it suits best.', 'Każdy zwierzak może użyć każdego przedmiotu. Nazwy ról mówią tylko, komu pasuje najlepiej.')}</p>
        <p class="bc-glos">${L('<b>Bite</b> basic hits · <b>Glow</b> powers · <b>Shell</b> less damage taken · <b>Zip</b> walking · <b>Pep</b> attack speed · <b>Haste</b> shorter cooldowns · <b>Sap</b> heal from your hits. Each big item has one trick; the same trick never stacks. Sell from your bag for 70%.',
        '<b>Gryz</b> zwykłe ciosy · <b>Blask</b> moce · <b>Pancerz</b> mniej obrażeń · <b>Zwinność</b> chodzenie · <b>Werwa</b> szybkość ataku · <b>Pośpiech</b> krótsze odnowienie · <b>Sok</b> leczenie z ciosów. Każdy duży przedmiot ma jedną sztuczkę; ta sama się nie sumuje. Z torby sprzedasz za 70%.')}</p></div>${det}</div>
      <div class="bc-pickel" id="bc-pickel"${pickElOpen ? '' : ' hidden'}><b>${L('Pick the element to resist', 'Wybierz żywioł, na który chcesz odporność')}</b>${ELS.map(e => `<button type="button" class="btn small" data-a="charm" data-el="${e}" style="--el:${EL_COL[e]}">${esc(ln(ELN[e]))}</button>`).join('')}</div>`);
  }
  function buy(k) {
    if (!my) return; const I2 = ITEMS[k], home = my.home || my.down > 0, c = costFor(my.items, k);
    if (!home) { ctx.toast(L('Walk home to shop', 'Wróć do domu, żeby kupić')); sfx.bad(); return; }
    if (my.ac < c) { ctx.toast(L(`Not enough acorns (${c} needed)`, `Za mało żołędzi (potrzeba ${c})`)); sfx.bad(); return; }
    if (I2.t !== 'seed' && !bagAfter(my.items, k)) { ctx.toast(L('Bag full (5 items). Sell something first.', 'Pełna torba (5 przedmiotów). Najpierw coś sprzedaj.')); sfx.bad(); return; }
    if (I2.pick) { pickElOpen = true; renderShop(); return; } // stays open through redraws until an element is picked or the shop closes
    ctx.act({ t: 'buy', k }); snd.acorn(); sfx.set(); if (k === 'basket') guideMark('basket');
  }

  // ---------- first-match guide: goals that depend on your pet's role ----------
  function goalsFor(hero) {
    const T = HEROES[hero], q = pName(hero, 'q'), e = pName(hero, 'e');
    const G = {
      walk: touch ? L('Tap the ground to walk', 'Dotknij ziemi, żeby iść') : L('Click the ground to walk', 'Kliknij ziemię, żeby iść'),
      woods: L('Walk into the woods', 'Wejdź do lasu'), lane: L('Walk out on a road with your baby-pet parade', 'Wyjdź na drogę z paradą'), near: L('Walk next to a friend out on the isle', 'Idź obok przyjaciela po wyspie'),
      last: L('Hit a baby pet just as it faints: +4 acorns', 'Dobij małego zwierzaka: +4 żołędzie'),
      last3: L(`Last-hit 3 baby pets: items cost acorns (${Math.min(3, gLast)}/3)`, `Dobij 3 maluchy: przedmioty kosztują żołędzie (${Math.min(3, gLast)}/3)`),
      power: touch ? L('Drag a power button to aim and let go', 'Przeciągnij przycisk mocy, wyceluj i puść') : L('Use a power: Q, E or R', 'Użyj mocy: Q, E lub R'),
      gE: L(`Stop a foe with ${touch ? '' : 'E: '}${e}`, `Zatrzymaj wroga: ${e}`), bQ: L(`Jump in with ${touch ? '' : 'Q: '}${q}`, `Wskocz: ${q}`), cE: L(`Hit foes from far with ${touch ? '' : 'E: '}${e}`, `Traf z daleka: ${e}`), hQ: L(`Heal a hurt friend with ${touch ? '' : 'Q: '}${q}`, `Ulecz przyjaciela: ${q}`),
      basket: touch ? L("At home, tap Shop and buy Forager's Basket", 'W domu dotknij Sklep i kup Koszyk zbieracza') : L("At home, press B and buy Forager's Basket", 'W domu naciśnij B i kup Koszyk zbieracza'),
      camp: L('Clear a wild camp for acorns and buffs', 'Wyczyść dziki obóz: żołędzie i wzmocnienia'), bell: L('Ring the Snack Bell on a camp', 'Użyj Dzwonka przy obozie'),
      shop: touch ? L('Walk home and tap Shop', 'Wróć do domu i dotknij Sklep') : L('Walk home and press B to shop', 'Wróć do domu i naciśnij B, żeby kupić'),
      light: L('Stand by a lantern post until its glade lights up', 'Stań przy latarni, aż polana się rozświetli'),
    };
    const ROLE = { Guardian: ['walk', 'lane', 'light', 'gE', 'shop'], Bruiser: ['walk', 'lane', 'light', 'bQ', 'shop'], Sharpshooter: ['walk', 'lane', 'light', 'last3', 'shop'],
      Caster: ['walk', 'lane', 'light', 'cE', 'shop'], Helper: ['walk', 'near', 'light', 'hQ', 'shop'], Prowler: ['basket', 'woods', 'light', 'camp', 'bell'] };
    return ROLE[T.role].map(k => [k, G[k]]);
  }
  // the guide points at where its next step happens: an arrow beside your pet, and a bouncing marker once you are close
  let gT = null, gTat = 0;
  function guideTarget() {
    const hero = myHero(); if (!guideOn || !hero || !M || !me.on || !inPlay() || !playing() || !my || my.down > 0 || my.fly > 0) return null;
    const cur = goalsFor(hero).find(([k]) => !gDone[k]); if (!cur) return null;
    const k = cur[0], us = myTeam === 'b' ? 1 : 2, b = M.base[myTeam], d = p => Math.hypot(p.x - me.x, p.z - me.z), nearest = l => l.sort((p, q) => d(p) - d(q))[0] || null;
    if (k === 'shop' || k === 'basket') return { x: b.x, z: b.z };
    if (k === 'light' || k === 'lane') { const i = nearest(M.glades.map((q, i) => i).filter(i => { const g = S.gl?.[i]; return g && M.glades[i].k !== 'home' && g[1] !== us && ((g[4] & us) || (g[6] && M.adj[i].some(j => S.gl[j]?.[1] === us))); }).map(i => ({ x: M.glades[i].x, z: M.glades[i].z, guard: S.gl[i][6] ? 1 : 0 }))); return i; }
    if (k === 'woods' || k === 'camp' || k === 'bell') return nearest(M.camps.filter(c => c.side === myTeam).map(c => ({ x: c.x, z: c.z })));
    if (k === 'near') return nearest(rows.filter(r => KINDS[r[1]] === 'h' && r[2] === myTeam && r[0] !== myId && !(r[8] & 1)).map(r => ({ x: r[3] / Q, z: r[4] / Q })));
    return null;
  }
  function drawPtr() {
    const el = $('bc-gptr'), now = performance.now();
    if (now > gTat) { gTat = now + 400; const was = gT?.guard; gT = guideTarget(); if (guideOn && (gT?.guard || 0) !== (was || 0)) drawCoach(); }
    if (!gT || !scene || cam.free) { if (!el.hidden) el.hidden = true; return; }
    const dx = gT.x - me.x, dz = gT.z - me.z, far = Math.hypot(dx, dz); let p, rot = 0;
    if (far < 8) p = scene.toScreen(gT.x, 4.4, gT.z);
    else { const a = scene.toScreen(me.x, 1, me.z), c = scene.toScreen(me.x + dx / far * 3, 1, me.z + dz / far * 3), ang = Math.atan2(c.y - a.y, c.x - a.x); p = { x: a.x + Math.cos(ang) * 104, y: a.y + Math.sin(ang) * 104, on: a.on }; rot = ang * 180 / Math.PI - 90; }
    if (!p.on) { if (!el.hidden) el.hidden = true; return; }
    el.classList.toggle('at', far < 8); el.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg)`; if (el.hidden) el.hidden = false;
  }
  function guideMark(k) { if (!guideOn) return; if (k === 'last') { gLast++; if (gLast >= 3) guideMark('last3'); } if (gDone[k]) { drawCoach(); return; } gDone[k] = 1; drawCoach(); }
  let gTickAt = 0;
  function guideTick() {
    if (!guideOn || !M) return; const now = performance.now(); if (now - gTickAt < 300) return; gTickAt = now;
    const base = M.base[myTeam || 'b'], out = Math.hypot(me.x - base.x, me.z - base.z) > 20;
    if (gStart && Math.hypot(me.x - gStart.x, me.z - gStart.z) > 2) guideMark('walk');
    if (out && M.nearLane(me.x, me.z) < 3) guideMark('lane');
    if (out && M.nearLane(me.x, me.z) > 5 && Math.hypot(me.x - M.base.r.x, me.z - M.base.r.z) > 16) guideMark('woods');
    if (out && rows.some(r => KINDS[r[1]] === 'h' && r[2] === myTeam && r[0] !== myId && !(r[8] & 1) && Math.hypot(r[3] / Q - me.x, r[4] / Q - me.z) < 5)) guideMark('near');
    if (my?.items?.includes('basket')) guideMark('basket');
  }
  function drawCoach() {
    const el = $('bc-coach'), hero = myHero();
    const on = guideOn && inPlay() && playing() && hero;
    if (!on) { // closed: a small pill brings it back (for the first few matches)
      if (guideCan && !guideOn && inPlay() && playing() && hero) { el.classList.add('shut'); setHtml(el, `<button type="button" class="bc-copen" data-a="guide">${L('Guide', 'Przewodnik')}</button>`); if (el.hidden) el.hidden = false; } else if (!el.hidden) el.hidden = true;
      return; }
    el.classList.remove('shut');
    const cur = goalsFor(hero).find(([k]) => !gDone[k])?.[0];
    const G = goalsFor(hero), done = G.filter(([k]) => gDone[k]).length;
    setHtml(el, `<div class="bc-chead"><b>${L('First match', 'Pierwszy mecz')}</b><span>${done}/${G.length}</span><button type="button" class="bc-cx" data-a="guide" aria-label="${L('Hide the guide', 'Ukryj przewodnik')}">×</button></div>
      <p class="bc-cgoal">${L('How to win: spread your light lamp by lamp to their home, then snuff their Beacon.', 'Jak wygrać: lampa po lampie zanieś światło pod ich dom i zgaś ich Latarnię.')}</p>
      <ol>${G.map(([k, txt]) => `<li class="${gDone[k] ? 'done' : k === cur ? 'cur' : ''}">${esc(txt)}${k === cur && gT ? `<small>${gT.guard && k === 'light' ? L('A wild pet guards this lamp: beat it first. Follow the arrow.', 'Tej latarni pilnuje dziki zwierzak: najpierw go pokonaj. Idź za strzałką.') : L('Follow the yellow arrow.', 'Idź za żółtą strzałką.')}</small>` : ''}</li>`).join('')}</ol>
      ${done === G.length ? `<p class="bc-cdone">${L('All done! Now spread your light to their home and snuff their Beacon.', 'Gotowe! Teraz zanieś światło pod ich dom i zgaś ich Latarnię.')}</p>` : ''}`);
    if (el.hidden) el.hidden = false;
  }

  // ---------- teams, pet pick and loading ----------
  let pickHover = '', roleFilter = '', loadT0 = 0, preKey = '';
  function renderPre() {
    const el = $('bc-pre'), st = S.stage, on = S.ph === 'play' && (st === 'teams' || st === 'pick' || st === 'load');
    root.classList.toggle('pre', on);
    if (!on) { if (!el.hidden) { el.hidden = true; scene?.setPreview(null); } return; }
    el.hidden = false;
    if (st === 'teams') setHtml(el, teamsHtml());
    else if (st === 'pick') { setHtml(el, pickHtml()); petPics(el); { const mine = S.me >= 0 && S.turn === S.me && !S.pk?.[S.me]?.[1]; if (mine && !turnShout) splashSoon(); turnShout = mine; } const mp = S.me >= 0 ? S.pk?.[S.me] : null, k = mp?.[1] ? mp[0] : pickHover || mp?.[0]; scene?.setPreview(k || null, myTeam || 'b'); }
    else { if (!loadT0) loadT0 = performance.now(); setHtml(el, loadHtml()); petPics(el); scene?.setPreview(null); }
    pbRows(el);
  }
  const seatChip = (i, extra = '') => { const p = info[i]; return `<li class="${pbRowCls(p.fl)}${i === S.me ? ' bc-meh' : ''}">${avatarHtml(p.color, p.av, 34, frameCls(p.fl))}<b>${nameHtml(p.name, p.fl)}</b>${i === S.me ? `<em class="bc-badge you">${L('You', 'Ty')}</em>` : ''}${!p.human ? `<em class="bc-badge bot">${L('Bot', 'Bot')}</em>` : ''}${extra}${rowBg(p.fl)}</li>`; };
  function teamsHtml() {
    const col = tm => { const list = info.map((p, i) => i).filter(i => S.tm[i] === tm); const mine = S.tm[S.me] === tm;
      return `<section class="bc-tcol bc-t${tm}"><h3>${tm === 'b' ? L('Blue team', 'Niebiescy') : L('Red team', 'Czerwoni')}</h3><ol>${list.map(i => seatChip(i, S.ready?.[i] && info[i].human ? `<em class="bc-badge ok">${L('Ready', 'Gotowy')}</em>` : '')).join('')}</ol>
        ${S.me >= 0 && !mine ? `<button type="button" class="btn small" data-a="team" data-v="${tm}"${list.some(i => !info[i].human) ? '' : ' disabled'}>${L('Switch here', 'Przejdź tutaj')}</button>` : ''}</section>`; };
    const ready = S.me >= 0 && S.ready?.[S.me];
    return `<div class="bc-pin bc-teams"><h2>${L('Pick your side', 'Wybierz drużynę')}</h2><p class="bc-sub">${L(`${S.size} against ${S.size}. Friends on the same team can talk tactics; bots fill the empty spots.`, `${S.size} na ${S.size}. Przyjaciele w jednej drużynie mogą się naradzać; boty zajmą wolne miejsca.`)}</p>
      <div class="bc-tcols">${col('b')}<div class="bc-vs">VS</div>${col('r')}</div>
      <ol class="bc-steps"><li>🐾 <b>${L('Pick a pet', 'Wybierz zwierzaka')}</b><span>${L('Each one plays differently', 'Każdy gra inaczej')}</span></li><li>🏮 <b>${L('Light the isle', 'Rozświetl wyspę')}</b><span>${L('Stand by lantern posts, push the mist back', 'Stań przy latarniach, odpędź mgłę')}</span></li><li>💡 <b>${L('Snuff their Beacon', 'Zgaś ich Latarnię')}</b><span>${L('Once your light reaches their home', 'Gdy wasze światło dojdzie pod ich dom')}</span></li></ol>
      ${S.me >= 0 ? `<button type="button" class="btn big bc-go${ready ? ' on' : ''}" data-a="ready">${ready ? L('Ready! Waiting for the others…', 'Gotowe! Czekamy na resztę…') : L('Ready', 'Gotowe')}</button>` : ''}
      <p class="bc-fine">${L('Pet pick starts when everyone is ready, or in', 'Wybór zwierzaków zaczyna się, gdy wszyscy są gotowi, albo za')} <b id="bc-teamt"></b></p></div>`;
  }
  const STAT_MAX = { hp: Math.max(...HERO_KEYS.map(k => HEROES[k].hp)), range: Math.max(...HERO_KEYS.map(k => HEROES[k].range)), dmg: Math.max(...HERO_KEYS.map(k => HEROES[k].dmg)) };
  function pickHtml() {
    const canUse = k => !S.may || S.may.includes(k);
    const freeN = (S.free || []).map(k => petN(k)).join(', ');
    const unlockLine = k => !canUse(k) ? `<p class="bc-unlock lockd">🔒 ${esc(L(`To play ${petN(k)}, raise one on Pet Farm. Free today: ${freeN}.`, `Wyhoduj na Farmie zwierzaka ${petN(k)}, żeby nim tu grać. Dziś za darmo: ${freeN}.`))}</p>`
      : S.mine?.[k] ? `<p class="bc-unlock mine">🐾 ${esc(L(`You play your own ${S.mine[k]} from Pet Farm.`, `Grasz swoim zwierzakiem z Farmy: ${S.mine[k]}.`))}</p>`
      : S.free?.includes(k) ? `<p class="bc-unlock free">☀️ ${esc(L('Free to play today. Raise one on Pet Farm to keep it.', 'Dziś za darmo. Wyhoduj go na Farmie, żeby grać nim zawsze.'))}</p>` : '';
    const myPick = S.me >= 0 ? S.pk?.[S.me] : null, locked = !!myPick?.[1], cur = (locked ? myPick[0] : pickHover || myPick?.[0]) || ''; // my own click wins until the server echoes it: no flicking back
    const mates = info.map((p, i) => i).filter(i => S.tm[i] === myTeam);
    const takenBy = k => mates.find(i => i !== S.me && S.pk?.[i]?.[1] && S.pk[i][0] === k);
    // snake turns: whose pick it is, and each seat's place in the order
    const turn = S.turn ?? -1, myTurn = turn === S.me && S.me >= 0, ordN = i => (S.order || []).indexOf(i) + 1;
    const theirTeam = myTeam === 'b' ? 'r' : 'b', foes = info.map((p, i) => i).filter(i => S.tm[i] === theirTeam);
    // the two teams stand on either side of the picker: ours on the left, theirs on the right, each seat with its place in the pick order
    const seatLi = i => { const [k, lk] = S.pk?.[i] || ['', 0]; const p = info[i], now = i === turn, H2 = k && HEROES[k];
      const sub = lk ? `<span class="bc-nw"><i class="bc-eld" style="--el:${EL_COL[H2.el]}"></i>${esc(petN(k))}</span> <span class="bc-nw">${esc(ln(ROLE_N[H2.role]))}</span>` : now ? (i === S.me ? L('you pick now', 'wybierasz teraz') : L('picking now…', 'wybiera teraz…')) : k ? esc(petN(k)) + '?' : L('waiting', 'czeka');
      return `<li class="${pbRowCls(p.fl)} bc-t${S.tm[i]}${i === S.me ? ' bc-meh' : ''}${lk ? ' lk' : ''}${now ? ' now' : ''}"><i class="bc-on">${ordN(i) || '?'}</i>${k ? petImg({ sp: k, lv: 20 }, 56, 'bc-spi') : `<span class="bc-q">${avatarHtml(p.color, p.av, 40, frameCls(p.fl))}</span>`}<b>${nameHtml(p.name, p.fl)}${i === S.me ? ` <u>${L('you', 'ty')}</u>` : ''}</b><small>${sub}</small>${lk ? `<em class="bc-badge ok">✓</em>` : ''}${rowBg(p.fl)}</li>`; };
    const teamCol = (tm, seats, mine) => `<section class="bc-side bc-s${tm}${mine ? ' ours' : ''}"><h3>${mine ? L('Our team', 'Nasza drużyna') : S.me < 0 ? (tm === 'b' ? L('Blue team', 'Niebiescy') : L('Red team', 'Czerwoni')) : L('Their team', 'Ich drużyna')}</h3><ol class="bc-seats">${seats.map(seatLi).join('')}</ol>${mine && S.me >= 0 ? `<p class="bc-hint">💡 ${esc(hint)}</p>` : !mine ? `<p class="bc-hint bc-ctrn">⚔️ ${L('marks a pet that beats one they locked.', 'oznacza zwierzaka, który bije ich wybranego.')}</p>` : ''}</section>`;
    // counter picks: pets whose element beats a pet the other team locked
    const foeLocked = foes.filter(i => S.pk?.[i]?.[1]).map(i => S.pk[i][0]);
    const counters = k => foeLocked.some(f => matchup(elsOf(k), elsOf(f)) > 1.01);
    const roles = mates.map(i => S.pk?.[i]?.[0]).filter(Boolean).map(k => HEROES[k].role);
    const hint = !roles.some(r => r === 'Guardian' || r === 'Bruiser') ? L('No one up front yet: a Guardian or Bruiser would help.', 'Nikt jeszcze nie stoi z przodu: przyda się Strażnik albo Zawadiaka.')
      : !roles.some(r => r === 'Sharpshooter' || r === 'Caster') ? L('No one hits from far yet: try a Sharpshooter or Caster.', 'Nikt jeszcze nie bije z daleka: spróbuj Strzelca albo Czarodzieja.')
      : !roles.some(r => r === 'Helper' || r === 'Prowler') ? L('A Helper or a Prowler would round the team off.', 'Pomocnik albo Tropiciel dopełni drużynę.') : L('Nice mix!', 'Świetny skład!');
    const all = HERO_KEYS.filter(k => !roleFilter || HEROES[k].role === roleFilter);

    // Pet Farm unlocks: a tag on each pet that isn't a plain starter (free today, your own, or locked)
    const tag = k => !canUse(k) ? `<em class="bc-tag lockd">🔒 ${L('Farm', 'Farma')}</em>` : S.mine?.[k] ? `<em class="bc-tag mine">🐾 ${L('Yours', 'Twój')}</em>` : S.free?.includes(k) ? `<em class="bc-tag free">☀️ ${L('Free', 'Dziś')}</em>` : '';
    // someone new gets one suggested pet: an easy starter of the kind the team still lacks
    const want = !roles.some(r => r === 'Guardian' || r === 'Bruiser') ? ['Guardian', 'Bruiser'] : !roles.some(r => r === 'Sharpshooter' || r === 'Caster') ? ['Sharpshooter', 'Caster'] : ['Helper', 'Prowler'];
    const starters = STARTERS.filter(k => canUse(k) && takenBy(k) == null).sort((a, b) => HEROES[a].diff - HEROES[b].diff);
    const rec = firstMatch && S.me >= 0 && !S.pk?.[S.me]?.[1] ? starters.find(k => want.includes(HEROES[k].role)) || starters[0] || '' : '';
    const tile = k => { const H2 = HEROES[k], t = takenBy(k) != null;
      return `<button type="button" class="bc-pc${k === cur ? ' sel' : ''}${t ? ' taken' : ''}${canUse(k) ? '' : ' lockd'}" data-a="hov" data-k="${k}"${t || locked ? ' disabled' : ''} style="--el:${EL_COL[H2.el]}">${petImg({ sp: k, lv: 20 }, 64, 'bc-ppi')}<b>${esc(petN(k))}</b><small><span class="bc-nw"><i class="bc-eld"></i>${esc(ln(ELN[H2.el]))} ·</span> <span class="bc-nw">${esc(ln(ROLE_N[H2.role]))}</span></small>${k === rec ? `<em class="bc-badge rec">${L('Try me', 'Polecany')}</em>` : H2.diff === 1 && !t && !tag(k) ? `<em class="bc-badge easy">${L('Easy', 'Łatwy')}</em>` : ''}${t ? `<em class="bc-badge bot">${L('Taken', 'Zajęty')}</em>` : ''}${tag(k)}${!t && counters(k) ? `<em class="bc-badge ctr" title="${L('Beats a pet they locked', 'Bije zwierzaka, którego wybrali')}">⚔️</em>` : ''}</button>`; };
    const can = all.filter(canUse), cant = all.filter(k => !canUse(k));
    const grid = (can.length ? `<h4 class="bc-gh">${L('Ready to play', 'Gotowe do gry')} <small>${can.length}</small></h4>` + can.map(tile).join('') : '')
      + (cant.length ? `<h4 class="bc-gh lockd">🔒 ${L('Raise one on Pet Farm to play it here', 'Wyhoduj na Farmie, żeby tu nim grać')} <small>${cant.length}</small></h4>` + cant.map(tile).join('') : '');
    // the pet's card, read top to bottom: who it is, how it plays, how tough / far / hard it hits, its three powers, what it beats
    const card = cur ? (() => { const H2 = HEROES[cur], mine2 = elsOf(cur), ELS5 = Object.keys(BEATS), good = ELS5.filter(t => matchup(mine2, [t]) > 1.01), weak = ELS5.filter(e => matchup([e], mine2) > 1.01);
      const meter = (name, v, max, txt) => `<li><span>${name}</span><i style="--v:${Math.min(1, v / max).toFixed(2)}"></i><b>${txt}</b></li>`;
      const elChip = e => `<span class="bc-chip" style="--el:${EL_COL[e]}"><i class="bc-eld"></i>${esc(ln(ELN[e]))}</span>`;
      return `<div class="bc-pcard" style="--el:${EL_COL[H2.el]}"><div class="bc-chead">${petImg({ sp: cur, lv: 20 }, 96, 'bc-pbig')}<div><h3>${esc(petN(cur))}</h3>
          <div class="bc-chips">${elChip(H2.el)}${H2.el2 ? elChip(H2.el2) : ''}<span class="bc-chip role">${esc(ln(ROLE_N[H2.role]))}</span>${H2.diff === 1 ? `<span class="bc-chip easy">${L('Easy to play', 'Łatwy w grze')}</span>` : ''}</div>
          <p class="bc-how">${esc(ln(ROLE_TIP[H2.role]))}</p>${unlockLine(cur)}</div></div>
        <div class="bc-cbody"><div class="bc-cleft"><ul class="bc-meters">${meter(L('Hearts', 'Serca'), H2.hp, STAT_MAX.hp, H2.hp)}${meter(L('Reach', 'Zasięg'), H2.range, STAT_MAX.range, H2.range + ' m')}${meter(L('Bite', 'Gryz'), H2.dmg, STAT_MAX.dmg, H2.dmg)}</ul>
          <p class="bc-vsl"><span>${L('Strong against', 'Silny na')} ${good.map(elChip).join(' ')}</span>${weak.length ? `<span>${L('Weak to', 'Słaby na')} ${weak.map(elChip).join(' ')}</span>` : ''}</p>${H2.el2 ? `<p class="bc-hyb">${L(`Bred pet with two elements: basic hits and Q are ${ln(ELN[H2.el])}, E is ${ln(ELN[H2.el2])}, the ultimate is both.`, `Zwierzak z hodowli o dwóch żywiołach: zwykłe ciosy i Q to ${ln(ELN[H2.el])}, E to ${ln(ELN[H2.el2])}, a superumiejętność to oba.`)}</p>` : ''}
          <p class="bc-stat bc-lite">🏮 ${esc(ln(LIGHT_ROLE[H2.role].t))}</p></div>
        <ul class="bc-pw">${['q', 'e', 'r'].map(k => `<li><kbd>${k.toUpperCase()}</kbd><b>${esc(pName(cur, k))}${AB_LV[k] > 1 ? ` <em>${L(`from level ${AB_LV[k]}`, `od poziomu ${AB_LV[k]}`)}</em>` : ''}</b><span>${esc(powerText(cur, k))}</span></li>`).join('')}</ul></div>
        <p class="bc-build">${L('Good first buys', 'Dobre pierwsze zakupy')}: ${(STARTER[H2.role] || []).map(k => `<span>${icon(k, 'bc-svg bc-in')} ${esc(ln(ITEMS[k].n))}</span>`).join(' ')}</p></div>`; })() : `<div class="bc-pcard empty"><p>👆 ${L('Tap a pet to see how it plays.', 'Kliknij zwierzaka, żeby zobaczyć, jak się nim gra.')}</p></div>`;
    const who = turn >= 0 && info[turn] ? info[turn] : null, wt = S.tm[turn];
    // the turn banner: a big clock, whose turn it is, the one thing to do now, and the Lock in button right beside it
    const whoHtml = who ? `<span style="color:${TEAM_COL[wt]}">${nameHtml(who.name, who.fl)}</span> ${L('is picking', 'wybiera')}` : L('Pick your pet', 'Wybierz zwierzaka');
    const away = S.me >= 0 && !locked && !myTurn ? ordN(S.me) - 1 - (S.order || []).indexOf(turn) : 0, ready = cur && canUse(cur) && takenBy(cur) == null;
    const head = locked ? L('Locked in!', 'Wybrane!') : myTurn ? L('Your turn!', 'Twoja kolej!') : whoHtml;
    const sub = locked ? (who && !myTurn ? `${whoHtml}. ` : '') + L(`You play ${petN(myPick[0])}.`, `Grasz: ${petN(myPick[0])}.`)
      : myTurn ? (ready ? L(`Press Lock in to play ${petN(cur)}.`, `Naciśnij „Wybieram”, żeby grać: ${petN(cur)}.`) : L('Tap a pet below, then press Lock in.', 'Kliknij zwierzaka poniżej, potem „Wybieram”.')) + ` <small>${L('If the clock runs out, a pet is picked for you.', 'Gdy czas minie, zwierzak zostanie wybrany za ciebie.')}</small>`
      : S.me < 0 ? L('You are watching the pick.', 'Oglądasz wybór.')
      : away <= 1 ? L('You are next! Choose your pet now.', 'Jesteś następny! Wybierz już zwierzaka.') : L(`Your turn comes in ${away} picks. Look around and choose ahead.`, `Twoja kolej za ${away} ${away < 5 ? 'wybory' : 'wyborów'}. Rozejrzyj się i wybierz zawczasu.`);
    const ms = Math.max(0, S.left - sinceRecv()), sec = Math.ceil(ms / 1000);
    // pick progress: one dot per pick in order, in the picking team's colour; done picks are filled, the current one pulses
    const ord = S.order || [], track = ord.length ? `<ol class="bc-track" aria-label="${L(`Pick ${Math.min(ord.length, ord.indexOf(turn) + 1) || ord.length} of ${ord.length}`, `Wybór ${Math.min(ord.length, ord.indexOf(turn) + 1) || ord.length} z ${ord.length}`)}">${ord.map((i, n) => `<li class="${S.pk?.[i]?.[1] ? 'dn' : i === turn ? 'now' : ''}${i === S.me ? ' mine' : ''}" style="--dc:${TEAM_COL[S.tm[i]]}"><i>${S.pk?.[i]?.[1] ? '✓' : n + 1}</i></li>`).join('')}</ol>` : '';
    const lockBtn = S.me >= 0 && !locked ? `<button type="button" class="btn big bc-go" data-a="lock"${!ready || !myTurn ? ' disabled' : ''}>${myTurn ? L('Lock in', 'Wybieram') : L('Wait for your turn', 'Poczekaj na swoją kolej')}</button>` : '';
    return `<div class="bc-pin bc-pick${myTurn ? ' myturn' : ''}"><div class="bc-turn ${locked ? 'done' : myTurn ? 'me' : 'wait'}" style="--tc:${who ? TEAM_COL[wt] : 'var(--ink)'}"><span class="bc-pt${sec <= 10 ? ' low' : ''}" id="bc-pickt" style="--f:${Math.min(1, ms / PICK_TURN).toFixed(3)}" aria-label="${L('Seconds left for this pick', 'Sekundy na ten wybór')}"><b>${sec}</b></span><div class="bc-tmsg"><h2>${head}</h2><p>${sub}</p></div>${lockBtn}${track}</div>
      <div class="bc-p3">${teamCol(myTeam, mates, S.me >= 0)}
        <div class="bc-pmid">${card}<div class="pills bc-roles">${['', ...ROLES].map(r => `<button type="button" class="pill${roleFilter === r ? ' on' : ''}" data-a="role" data-v="${r}">${r ? esc(ln(ROLE_N[r])) : L('All', 'Wszystkie')}</button>`).join('')}</div>${roleFilter ? `<p class="bc-rguide one"><b>${esc(ln(ROLE_N[roleFilter]))}</b> ${esc(ln(ROLE_TIP[roleFilter]))} ${esc(ln(ROLE_JOB[roleFilter]))}</p>` : `<div class="bc-rguide"><ul>${ROLES.map(r => `<li><b>${esc(ln(ROLE_N[r]))}</b> ${esc(ln(ROLE_TIP[r]))}</li>`).join('')}</ul></div>`}
          <div class="bc-pgrid">${grid}</div></div>${teamCol(theirTeam, foes, false)}</div></div>`;
  }
  function loadHtml() {
    const u = Math.min(1, (performance.now() - loadT0) / 2000);
    const row = tm => info.map((p, i) => i).filter(i => S.tm[i] === tm).map((i, j) => { const k = S.pk?.[i]?.[0] || ''; const p = info[i], f = Math.min(100, Math.round((u * 1.15 - j * .04) * 100));
      return `<li class="${pbRowCls(p.fl)} bc-t${tm}${i === S.me ? ' bc-meh' : ''}">${k ? petImg({ sp: k, lv: 20 }, 72, 'bc-lpi') : ''}${avatarHtml(p.color, p.av, 24, frameCls(p.fl))}<b>${nameHtml(p.name, p.fl)}</b><small>${k ? `<i class="bc-eld" style="background:${EL_COL[HEROES[k].el]}"></i>${esc(petN(k))}` : ''}</small><span class="bc-lb"><i style="width:${Math.max(4, f)}%"></i></span>${rowBg(p.fl)}</li>`; }).join('');
    const tip = TIPS[Math.floor(Date.now() / 4000) % TIPS.length];
    return `<div class="bc-pin bc-load"><ol class="bc-lrow">${row('b')}</ol><div class="bc-vs">VS</div><ol class="bc-lrow">${row('r')}</ol><p class="bc-tipl">💡 ${esc(ln(tip))}</p></div>`;
  }

  // ---------- events ----------
  function playEv(e) {
    scene?.onEv(e);
    const t = e.t, mineA = e.a && e.a === myId, mineB = e.b && e.b === myId;
    const R = id => byId.get(id), at = id => { const r = R(id); return r ? { x: r[3] / Q, z: r[4] / Q } : null; }, top = id => scene?.entInfo(id)?.top || 1.6;
    if (t === 'hit') {
      const p = at(e.b) || { x: e.x, z: e.z }, big2 = e.c === 2;
      // element matchup on the number (Kuba): a strong hit is bigger with an up arrow and "Strong!", a resisted one is small and grey with "Weak"
      const efTag = e.ef === 1 ? `<i class="bc-ef up">▲</i><small>${L('Strong!', 'Mocne!')}</small>` : e.ef === 2 ? `<i class="bc-ef dn">▼</i><small>${L('Weak', 'Słabe')}</small>` : '', efCls = e.ef === 1 ? ' eff' : e.ef === 2 ? ' res' : '';
      if (mineA) { pop(p.x, p.z, top(e.b), e.d + efTag, (big2 ? 'crit' : e.c === 1 ? 'pw' : 'mine') + efCls, e.ef ? 1150 : 900); big2 ? snd.crit() : snd.hit(1); }
      else if (mineB) { pop(p.x, p.z, top(e.b), '-' + e.d + efTag, 'ouch' + efCls, e.ef ? 1150 : 900); snd.hurt(); hurtFlash(); }
      else if (R(e.a) && R(e.a)[2] === myTeam && R(e.b) && KINDS[R(e.b)[1]] === 'h') { pop(p.x, p.z, top(e.b), String(e.d), 'ally'); }
      else if (R(e.b) && KINDS[R(e.b)[1]] === 't' || near(p, 12)) { if (near(p, 14)) snd.hit(.35); }
      return; }
    if (t === 'sh') { const a = R(e.a); if (!a) return; const k = KINDS[a[1]]; if (mineA) snd.shoot(HEROES[heroKeyOf(a)]?.el, 1); else if (near({ x: e.x, z: e.z }, 13)) { if (k === 't' || k === 'B') snd.tower(); else if (k === 'h') snd.shoot(HEROES[heroKeyOf(a)]?.el, .5); } return; }
    if (t === 'atk') { if (mineA && !e.r) snd.swing(); return; }
    if (t === 'cast') { const a = R(e.a); if (!a || mineA) return; if (near({ x: e.x, z: e.z }, 16)) snd.cast(e.el); if (e.kind === 'stomp' || e.kind === 'spin' || e.kind === 'gust' || AB[e.kind]?.ult) { if (near({ x: e.x2, z: e.z2 }, 16)) snd.boom(.5); } return; }
    if (t === 'heal') { const p = at(e.b); const r = R(e.b); if (p && r && r[2] === myTeam) { pop(p.x, p.z, top(e.b), '+' + e.v, 'heal'); if (mineB) snd.heal(); } return; }
    if (t === 'ac') { if (e.to !== S.me) return; pop(e.x, e.z, 1.4, `${I.acorn}+${e.v}`, 'acorn', 1100, 1.8, -48); snd.acorn(); if (e.lh) guideMark('last'); return; }
    if (t === 'lv') { if (mineB) { big(L(`Level ${e.lv}!`, `Poziom ${e.lv}!`), L('+60 hearts, +2 bite', '+60 serc, +2 gryzu'), 1400, '#ffd34d'); sfx.set(); } return; }
    if (t === 'recap') { recap = e.r; return; }
    if (t === 'ggEnd') { feed(`<span class="bc-fn">${e.tm === myTeam ? L('Your team gave up', 'Twoja drużyna się poddała') : L('The other team gave up', 'Rywale się poddali')}</span>`, e.tm === myTeam ? 'bad' : 'good'); return; }
    if (t === 'gg') { if (e.s !== S.me) sfx.warn(); return; }
    if (t === 'ko') {
      const b = R(e.b), a = R(e.a);
      feed(`${a ? heroLabel(a) : `<span class="bc-fn">${L('A Lookout', 'Wieża')}</span>`}<i>${I.star}</i>${heroLabel(b)}`, b && b[2] === myTeam ? 'bad' : 'good');
      if (mineB) { big(L('You got bopped!', 'Bęc!'), L('Floating home in a balloon…', 'Lecisz do domu w balonie…'), 2000, '#ff7a6a'); sfx.lose(); hurtFlash(true); me.path = null; me.tgt = 0; scene?.target(0); }
      else if (mineA) { big(L('Bop!', 'Bęc!'), b ? L(`${nameOf(seatOf(b))} floats home`, `${nameOf(seatOf(b))} leci do domu`) : '', 1400, '#ffd34d'); snd.bop(); }
      else if (b) snd.pop();
      return; }
    if (t === 'tw') { const ours = e.tm === myTeam; big(ours ? L('We lost a Lookout', 'Straciliśmy wieżę') : L('Lookout down!', 'Wieża przewrócona!'), '', 1500, ours ? '#ff7a6a' : '#7fd1ff'); snd.boom(1); feed(`<span class="bc-fn bc-t${e.tm}">🗼</span>${ours ? L('Our Lookout fell', 'Nasza wieża padła') : L('Their Lookout fell', 'Ich wieża padła')}`, ours ? 'bad' : 'good'); return; }
    if (t === 'jar') { if (e.to === S.me) ctx.toast(L('Firefly jar! Step into a lamp you can light and it lights at once (45 s)', 'Słoik ze świetlikami! Wejdź do latarni, którą możesz zapalić, a od razu się zapali (45 s)')); return; }
    if (t === 'jarU') { if (e.b === myId) sfx.win(); return; }
    if (t === 'camp') { if (R(e.by) && e.by === myId) guideMark('camp'); return; }
    if (t === 'buff') { if (e.to === S.me) { ctx.toast(e.k === 'cozy' ? L('Cozy buff: +10 hearts a second, 20% shorter cooldowns', 'Przytulność: +10 serc na sekundę, o 20% krótsze odnowienie') : L('Buzz buff: walk 15% faster, attack 25% faster', 'Bzyk: chodzisz o 15% i atakujesz o 25% szybciej')); sfx.set(); } return; }
    if (t === 'whale') { const ours = e.tm === myTeam; big(ours ? L('The Nimbowhale is with us!', 'Chmurowal jest z nami!') : L('They calmed the Nimbowhale', 'Uspokoili Chmurowala'), ours ? L('+15% damage for 90 s and a firefly jar each', '+15% obrażeń na 90 s i słoik ze świetlikami dla każdego') : '', 2000, ours ? '#7fd1ff' : '#ff7a6a'); sfx.win(); return; }
    if (t === 'back') { if (mineB) { adopt(); sfx.join(); } return; }
    if (t === 'homed') { if (mineB) { adopt(); sfx.join(); } return; }
    if (t === 'homeX') { if (mineB) { ctx.toast(L('Flying home stopped', 'Lot do domu przerwany')); sfx.bad(); } return; }
    if (t === 'bell') { if (mineA) snd.crit(); return; }
    if (t === 'ping') { const col = e.k === 'go' ? '#7be36a' : e.k === 'care' ? '#ffd34d' : '#ff5a4a'; pings.push({ x: e.x, z: e.z, c: col, t: performance.now() }); sfx.tick(); if (e.s !== S.me) ctx.toast(`${nameOf(e.s)}: ${e.k === 'go' ? L('Go!', 'Naprzód!') : e.k === 'care' ? L('Careful!', 'Uwaga!') : L('Help!', 'Pomocy!')}`); return; }
    if (t === 'wave') { if (e.v === 1) { big(L('The parades set off!', 'Parady ruszają!'), L('Walk out with yours', 'Wyjdź ze swoją'), 1800); sfx.turn(); } return; }
    if (t === 'open') { big(L('Beacons can be snuffed!', 'Latarnie można już gasić!'), L('Light the lamp next to their home, then stand by their Beacon', 'Zapal latarnię obok ich domu, potem stań przy ich Latarni'), 2400, '#ffd34d'); sfx.warn(); return; }
    if (t === 'storm') { big(L('Storm tide!', 'Sztorm!'), L('Lookouts take double damage, Beacons go out faster', 'Wieże dostają podwójne obrażenia, Latarnie gasną szybciej'), 2400, '#ffb547'); sfx.warn(); return; }
    if (t === 'go') { big(L('Light the isle!', 'Rozświetl wyspę!'), L('Stand by lantern posts to push the mist back', 'Stań przy latarniach, żeby odpędzić mgłę'), 1800); sfx.turn(); return; }
    if (t === 'gl') { const ours = e.tm === myTeam, q = M?.glades?.[e.g]; if (ours && q && me.on && Math.hypot(me.x - q.x, me.z - q.z) <= q.r + .5) { guideMark('light'); snd.heal(); } else if (ours) sfx.tick();
      feed(`<span class="bc-fn bc-t${e.tm}">🏮</span>${ours ? L('We lit a glade', 'Rozświetliliśmy polanę') : L('They lit a glade', 'Oni rozświetlili polanę')}`, ours ? 'good' : 'bad'); return; }
    if (t === 'gd') { if (e.tm === myTeam) feed(`<span class="bc-fn bc-t${e.tm}">🌫️</span>${L('One of our glades went dark', 'Jedna z naszych polan zgasła')}`, 'bad'); return; }
    if (t === 'sn') { const ours = e.tm !== myTeam; big(ours ? L('They are at our Beacon!', 'Są przy naszej Latarni!') : L('Snuff the Beacon!', 'Gaście Latarnię!'), ours ? L('Get home and stand by it to stop them', 'Wracaj i stań przy niej, żeby ich zatrzymać') : L('Stay close to it. A defender nearby stops you', 'Stójcie blisko. Obrońca obok was zatrzymuje'), 2000, ours ? '#ff7a6a' : '#ffd34d'); sfx.warn(); return; }
    if (t === 'pick') { sfx.turn(); return; }
    if (t === 'lk') { if (e.tm === myTeam) sfx.place(); else sfx.tick(); if (S.order?.[(S.order.indexOf(e.s) + 1)] === S.me) { sfx.turn(); } return; }
    if (t === 'load') { loadT0 = performance.now(); sfx.draw(); return; }
    if (t === 'end') { const won = e.w === myTeam; big(S.me < 0 ? (e.w === 'b' ? L('Blue wins!', 'Wygrywają Niebiescy!') : L('Red wins!', 'Wygrywają Czerwoni!')) : won ? L('Victory!', 'Zwycięstwo!') : L('Our Beacon went out', 'Nasza Latarnia zgasła'), '', 2600, won ? '#ffd34d' : '#ff7a6a'); won ? sfx.win() : sfx.lose(); snd.boom(1.2); clearTimeout(resultsTimer); resultsTimer = setTimeout(showResults, 2600); return; }
  }
  const near = (p, r) => p && me.on && Math.hypot(p.x - me.x, p.z - me.z) < r;
  let hurtT = 0;
  function hurtFlash(big2) { const el = root.querySelector('.bc-hurt'); el.classList.remove('on', 'big'); void el.offsetWidth; el.classList.add('on'); if (big2) el.classList.add('big'); clearTimeout(hurtT); hurtT = setTimeout(() => el.classList.remove('on', 'big'), 500); }

  function update(s) {
    if (destroyed) return;
    const fresh = s.gid !== gid;
    S = s; recvAt = performance.now();
    if (s.seats) info = s.seats;
    if (s.pets) { petsOf = s.pets; scene?.setPets(petsOf); } // each person's own farm pet (name, look) for the hero they picked
    if (!info) return;
    myTeam = s.me >= 0 ? s.tm[s.me] : '';
    rows = s.e || []; byId = new Map(rows.map(r => [r[0], r]));
    my = s.my || null; if (my) { myId = my.id; localCd.fill(0); }
    if (fresh) { gid = s.gid; hideResults(); clearTimeout(resultsTimer); snapN = -1; me.on = false; loadT0 = 0; lastEv = s.ev?.length ? s.ev[s.ev.length - 1].n : 0; gDone = {}; gLast = 0; gStart = null; if (s.ph === 'end') showResults(); }
    // the match starts, the server moved you (a pull, coming back home), or a bot walks you while you are away
    if (inPlay() && s.me >= 0) {
      if (!me.on) { adopt(); gStart = { x: me.x, z: me.z }; if (guideOn) drawCoach(); }
      if (my && my.snap !== snapN) { if (snapN >= 0) adopt(); snapN = my.snap; }
      const r = myRow(); if (r && !me.dash && Math.hypot(r[3] / Q - me.x, r[4] / Q - me.z) > 6) adopt();
    }
    render(); sync();
    if (!fresh) { for (const e of s.ev || []) if (e.n > lastEv) { lastEv = e.n; playEv(e); } }
  }

  // ---------- results ----------
  function showResults() {
    if (!S || S.ph !== 'end' || !S.res || !info) return;
    const el = root.querySelector('.results'), R = S.res, won = myTeam && R.win === myTeam;
    if (S.me >= 0) { LS.set('bc_games', String((+LS.get('bc_games') || 0) + 1)); }
    const team = tm => R.order.filter(i => S.tm[i] === tm).map((i, j) => { const p = info[i], st = R.stats[i], k = R.heroes[i];
      return `<li class="${pbRowCls(p.fl)} ${i === S.me ? 'bc-meh' : ''}${R.place[i] === 1 ? ' won' : ''}" style="animation-delay:${j * 80}ms">${avatarHtml(p.color, p.av, 34, frameCls(p.fl))}<b>${nameHtml(p.name, p.fl)}${i === S.me ? L(' (you)', ' (ty)') : ''}</b>
        <span class="bc-rpet">${k ? petImg({ sp: k, lv: 20 }, 34, 'bc-rpi') : ''}<small>${esc(petN(k))} · ${L('Lv', 'Poz.')} ${R.lv[i]}</small></span>
        <span class="bc-rst"><em title="${L('Bops', 'Bęcki')}">⭐ ${st.bops}</em><em title="${L('Helps', 'Asysty')}">🤝 ${st.helps}</em><em title="${L('Times bopped', 'Razy oberwane')}">💫 ${st.outs}</em><em title="${L('Last hits', 'Dobicia')}">🌰 ${st.last}</em><em title="${L('Glades lit', 'Rozświetlone polany')}">🏮 ${st.lit || 0}</em></span>${paidHtml(Rm, i)}${rowBg(p.fl)}</li>`; }).join('');
    el.innerHTML = `<div class="sheet bc-res">
      <h2>${I.star}${S.me < 0 ? (R.win === 'b' ? L('Blue team wins!', 'Wygrywają Niebiescy!') : L('Red team wins!', 'Wygrywają Czerwoni!')) : won ? L('Your team wins Beacon Brawl!', 'Twoja drużyna wygrywa Bitwę o Latarnię!') : L('The other team wins this time', 'Tym razem wygrywa druga drużyna')}</h2>
      <p>${L(`Match time ${clock(R.t)}`, `Czas meczu ${clock(R.t)}`)} · ${L('glades lit', 'polany')} ${Math.max(0, (S.lit?.b || 1) - 1)} : ${Math.max(0, (S.lit?.r || 1) - 1)} · ${L('bops', 'bęcki')} ${S.ko.b} : ${S.ko.r}</p>
      <div class="bc-rcols"><section class="bc-t${R.win}"><h3>${R.win === 'b' ? L('Blue', 'Niebiescy') : L('Red', 'Czerwoni')} · ${L('1st', '1.')}</h3><ol>${team(R.win)}</ol></section>
        <section class="bc-t${R.win === 'b' ? 'r' : 'b'}"><h3>${R.win === 'b' ? L('Red', 'Czerwoni') : L('Blue', 'Niebiescy')} · ${L('2nd', '2.')}</h3><ol>${team(R.win === 'b' ? 'r' : 'b')}</ol></section></div>
      <div class="againbox">${againHtml(ctx, Rm, L('Play again', 'Zagraj jeszcze raz'))}</div></div>`;
    pbRows(el); petPics(el); el.hidden = false; votes = (Rm?.again || []).length;
    openShop(false); disarm();
  }
  let votes = 0;
  function paintAgain() {
    const box = root.querySelector('.results:not([hidden]) .againbox'); if (!box) return;
    paintPaid(root.querySelector('.results'), Rm);
    const n = (Rm?.again || []).length; if (n > votes) sfx.pop();
    votes = n; box.innerHTML = againHtml(ctx, Rm, L('Play again', 'Zagraj jeszcze raz'));
  }
  function hideResults() { root.querySelector('.results').hidden = true; }

  function react(m) {
    if (!S || !info) return;
    const i = info.findIndex(p => p.id === m.id), t = tagEls.get(i);
    const f = document.createElement('div'); f.className = 'floaty'; f.innerHTML = reactHtml(m.k);
    const r = t && !t.hidden ? t.getBoundingClientRect() : null;
    const x = r ? r.left + r.width / 2 : innerWidth / 2 + (Math.random() * 120 - 60), y = r ? r.top - 10 : innerHeight * .6;
    f.style.left = `${x - 32}px`; f.style.top = `${y - 64}px`; root.append(f); setTimeout(() => f.remove(), 1600);
  }

  // ---------- input ----------
  const local = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  let held = 0, heldAt = 0;
  function orderAt(x, y, fromHold = false) {
    if (!scene || !canAct()) return;
    const id = scene.pick(x, y, touch ? 18 : 6, e => e.team !== myTeam && e.k !== 'd');
    const r = id ? byId.get(id) : null;
    if (r && isFoe(r) && (KINDS[r[1]] !== 't' && KINDS[r[1]] !== 'B' || r[8] & 128)) { if (me.tgt !== id) attack(id); return; }
    if (r && (KINDS[r[1]] === 't' || KINDS[r[1]] === 'B') && !(r[8] & 128) && !fromHold) { ctx.toast(KINDS[r[1]] === 'B' ? L('Snuff a Beacon: light a glade next to its home, then stand by it', 'Latarnię się gasi: rozświetl polanę obok jej domu i stań przy niej') : L('This Lookout can\'t be hit right now', 'Tej wieży nie da się teraz trafić')); }
    const g = scene.ground(x, y); if (g) walkTo(g.x, g.z, fromHold);
  }
  canvas.addEventListener('pointerdown', e => {
    if (!scene || !S) return; const p = local(e); pointer = { ...p, in: true };
    if (e.button === 2 && armed) { disarm(); return; }
    if (armed && e.button === 0) { const g = scene.ground(p.x, p.y); if (g) cast(armed, g.x, g.z); return; }
    if (cam.free && (e.button === 1 || e.pointerType === 'touch')) { e.preventDefault(); cam.drag = { id: e.pointerId, g: scene.ground(p.x, p.y), sx: p.x, sy: p.y, moved: false, tap: e.pointerType === 'touch' }; canvas.setPointerCapture?.(e.pointerId); return; }
    if (e.button !== 0 && e.button !== 2) return;
    orderAt(p.x, p.y); held = e.pointerId + 1; heldAt = performance.now(); canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => { const p = local(e); pointer = { ...p, in: true };
    if (cam.drag && e.pointerId === cam.drag.id) { if (Math.hypot(p.x - cam.drag.sx, p.y - cam.drag.sy) > 10) cam.drag.moved = true;
      if (cam.drag.moved && cam.drag.g) { const g = scene.ground(p.x, p.y); if (g) camMove(cam.drag.g.x - g.x, cam.drag.g.z - g.z); } return; }
    if (held && !touch && performance.now() - heldAt > 160 && !me.tgt) { heldAt = performance.now(); const g = scene?.ground(p.x, p.y); if (g) walkTo(g.x, g.z, true); } });
  const unhold = e => { held = 0; const d = cam.drag; if (d && (!e || e.pointerId === d.id)) { cam.drag = null; if (d.tap && !d.moved && e?.type === 'pointerup') orderAt(d.sx, d.sy); } }; // a finger tap in free camera still walks
  canvas.addEventListener('pointerup', unhold); canvas.addEventListener('pointercancel', unhold);
  canvas.addEventListener('pointerleave', () => { pointer.in = false; hoverId = 0; scene?.hover(0); root.classList.remove('foe'); });
  canvas.draggable = false; for (const ev of ['dragstart', 'selectstart', 'contextmenu']) canvas.addEventListener(ev, e => e.preventDefault());
  canvas.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); }); mini.addEventListener('contextmenu', e => e.preventDefault());

  const onKey = e => {
    if (e.target.closest?.('input, textarea, select') || e.type !== 'keydown' || e.repeat || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    if (S?.stage === 'pick' && k === 'enter') { const b = root.querySelector('[data-a="lock"]:not([disabled])'); if (b) { b.click(); e.preventDefault(); } return; }
    if (!inPlay() || S.me < 0) return;
    if (k === 'y') { camFree(!cam.free); e.preventDefault(); return; }
    if (k === ' ' && cam.free) { cam.keys.add(' '); camMove(me.x - cam.x, me.z - cam.z); e.preventDefault(); return; } // tap: back to your pet; hold: stay on it; the free camera stays on (Kuba)
    if (cam.free && k.startsWith('arrow')) { cam.keys.add(k); e.preventDefault(); return; }
    if (k === 'b') { openShop(); e.preventDefault(); return; }
    if (k === 'escape') { if (armed) disarm(); else if (!$('bc-shop').hidden) openShop(false); return; }
    if (k === 'q' || k === 'e' || k === 'r') { arm(k); e.preventDefault(); return; }
    if (k === 'd') { bell(); e.preventDefault(); return; }
    if (k === 'f') { seed(); e.preventDefault(); return; }
    if (k === 's') { stop(); return; }
    if (k === 'h') { flyHome(); e.preventDefault(); return; }
    if (k === '1' || k === '2' || k === '3') { ping(['go', 'care', 'help'][+k - 1]); return; }
  };
  const onKeyUp = e => { cam.keys.delete(e.key.toLowerCase()); if (castStyle !== 'release' || !armed || e.key.toLowerCase() !== armed) return; const p = aimPoint(); cast(armed, p.x, p.z); };
  addEventListener('keydown', onKey); addEventListener('keyup', onKeyUp);
  const onBlur = () => { held = 0; cam.keys.clear(); cam.drag = null; };
  addEventListener('blur', onBlur);

  // phones: drag from a power button to aim, let go to cast; a quick tap aims at the nearest foe
  let joyAim = null, abDrag = null;
  root.addEventListener('pointerdown', e => {
    const b = e.target.closest('.bc-ab'); if (!b) return; e.preventDefault(); e.stopPropagation();
    const k = b.dataset.k;
    if (k === 'd') { bell(); return; } if (k === 'f') { seed(); return; } if (k === 'h') { flyHome(); return; } if (k === 'y') { sfx.click(); camFree(!cam.free); return; }
    if (!touch) { arm(k); return; }
    if (!canAct()) return; if (cdLeft(KI[k]) > 0) { notReady(k); return; }
    const hero = myHero(), sp = AB[abOf(hero, k)];
    if (sp.t === 'self') { cast(k, me.x, me.z); return; }
    const r = b.getBoundingClientRect(); abDrag = { k, id: e.pointerId, cx: r.left + r.width / 2, cy: r.top + r.height / 2, moved: false, sp };
    b.setPointerCapture(e.pointerId); armed = k; root.classList.add('aiming'); joyAim = autoAim(sp); scene?.aim({ k, hero, ...joyAim });
  }, true);
  function autoAim(sp) {
    let best = null, bd = 1e9; const rr = sp.r + (sp.a || 0);
    for (const r of rows) { if (r[2] === myTeam || r[2] === 'n' && KINDS[r[1]] !== 'c' || (r[8] & 1) || !['h', 'm', 'c'].includes(KINDS[r[1]])) continue; const d = Math.hypot(r[3] / Q - me.x, r[4] / Q - me.z) + (KINDS[r[1]] === 'h' ? -4 : 0); if (d < bd && d < rr + 4) { bd = d; best = r; } }
    return best ? { x: best[3] / Q, z: best[4] / Q } : { x: me.x + Math.sin(me.f) * Math.min(4, sp.r), z: me.z + Math.cos(me.f) * Math.min(4, sp.r) };
  }
  root.addEventListener('pointermove', e => {
    if (!abDrag || e.pointerId !== abDrag.id) return; const dx = e.clientX - abDrag.cx, dy = e.clientY - abDrag.cy, d = Math.hypot(dx, dy);
    if (d > 14) abDrag.moved = true; if (!abDrag.moved) return;
    // screen drag to world direction: the camera looks north, so screen up is -z... the isle's z grows towards the camera
    const k = Math.min(1, d / 90), len = abDrag.sp.r * Math.max(.2, k);
    joyAim = { x: me.x + dx / (d || 1) * len, z: me.z + dy / (d || 1) * len };
    scene?.aim({ k: abDrag.k, hero: myHero(), ...joyAim });
  });
  const abUp = e => { if (!abDrag || e.pointerId !== abDrag.id) return; const k = abDrag.k, p = joyAim; abDrag = null; joyAim = null; if (p) cast(k, p.x, p.z); else disarm(); };
  root.addEventListener('pointerup', abUp); root.addEventListener('pointercancel', e => { if (abDrag && e.pointerId === abDrag.id) { abDrag = null; joyAim = null; disarm(); } });

  root.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const a = b.dataset.a;
    if (a === 'mute') { const m = sfx.toggle(); b.innerHTML = m ? I.mute : I.sound; }
    else if (a === 'rules') { sfx.click(); ctx.rules(); }
    else if (a === 'leave') { sfx.click(); ctx.leave(); }
    else if (a === 'again') { sfx.click(); ctx.again(); }
    else if (a === 'requeue') { sfx.click(); ctx.requeue?.(); }
    else if (a === 'playagain') { sfx.click(); ctx.vote(b.getAttribute('aria-pressed') !== 'true'); }
    else if (a === 'sit') { sfx.click(); ctx.sit(b.getAttribute('aria-pressed') !== 'true'); }
    else if (a === 'lobby') { sfx.click(); ctx.toLobby(); }
    else if (a === 'shop') openShop();
    else if (a === 'buy') buy(b.dataset.k);
    else if (a === 'ssel') { const k = b.dataset.k; pickElOpen = false; if (k === shopSel && b.classList.contains('bc-tile') && !b.classList.contains('mini')) buy(k); else { shopSel = k; sfx.click(); renderShop(); if (touch) root.querySelector('.bc-sdet')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
    else if (a === 'stab') { shopTab = b.dataset.k; sfx.click(); renderShop(); }
    else if (a === 'charm') { ctx.act({ t: 'buy', k: 'charm', el: b.dataset.el }); pickElOpen = false; renderShop(); snd.acorn(); sfx.set(); }
    else if (a === 'item') { if (!(my?.home || my?.down > 0)) { ctx.toast(L('Walk home to sell', 'Wróć do domu, żeby sprzedać')); return; } const i = +b.dataset.i, k = my.items[i]; if (!k) return; if (b.classList.contains('sure')) { ctx.act({ t: 'sell', i }); sfx.pop(); } else { root.querySelectorAll('.bc-it.sure').forEach(x => x.classList.remove('sure')); b.classList.add('sure'); ctx.toast(L(`Click again to sell ${ln(ITEMS[k].n)} for ${Math.round(ITEMS[k].cost * .7)}`, `Kliknij jeszcze raz, by sprzedać: ${ln(ITEMS[k].n)} za ${Math.round(ITEMS[k].cost * .7)}`)); } }
    else if (a === 'gg' || a === 'ggno') { ctx.act({ t: 'gg', v: a === 'gg' }); sfx.click(); }
    else if (a === 'guide') { guideOn = !guideOn; LS.set('bc_guide', guideOn ? 'on' : 'off'); gTat = 0; drawCoach(); }
    else if (a === 'team') { sfx.click(); ctx.act({ t: 'team', v: b.dataset.v }); }
    else if (a === 'ready') { sfx.click(); ctx.act({ t: 'ready', v: !S.ready?.[S.me] }); }
    else if (a === 'role') { sfx.click(); roleFilter = b.dataset.v; renderPre(); }
    else if (a === 'fxi') { const f = FX[b.dataset.k]; if (f) ctx.toast(`${ln(f.n)}: ${ln(f.d)}`); }
    else if (a === 'hov') { sfx.pop(); pickHover = b.dataset.k; if (!S.may || S.may.includes(pickHover)) ctx.act({ t: 'hov', v: pickHover }); renderPre(); } // a locked pet only shows its card
    else if (a === 'ping') ping(b.dataset.k, true);
    else if (a === 'lock') { const k = pickHover || S.pk?.[S.me]?.[0]; if (k && (!S.may || S.may.includes(k))) { ctx.act({ t: 'lock', v: k }); sfx.set(); } }
  });
  root.addEventListener('pointerover', e => { const b = e.target.closest('.btn, .round, .bc-pc, .bc-card'); if (b && !b.disabled && !b.contains(e.relatedTarget)) sfx.hover(); });

  return {
    update,
    room(r) { Rm = r; if (S) { render(); sync(); } paintAgain(); },
    react,
    destroy() {
      destroyed = true; document.body.classList.remove('in-game');
      removeEventListener('keydown', onKey); removeEventListener('keyup', onKeyUp); removeEventListener('blur', onBlur);
      clearTimeout(resultsTimer); clearTimeout(bigTimer); scene?.dispose();
    },
  };
}
