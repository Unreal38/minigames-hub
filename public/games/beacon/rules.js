// Beacon Brawl rules shared by the server and the browser: the isle map (lanes, walls, tall grass, camps), walking
// (grid A* with corner cutting, line of sight, wall sliding), the hero pets, powers, items and their stats.
// Plain numbers only (no three.js), so the server can load it. Positions are metres on the isle, x and z, 0 in the middle.
// Blue's home is the top-left corner (-x, +z), Red's the bottom-right one; the red half is the blue half turned round.

export const Q = 10;                    // positions travel as whole tenths of a metre
export const TICK = 50;                 // fast() runs every 50 ms
export const SIZES = [3, 5];            // 3v3 on two lanes, 5v5 on three
export const BIG = false;               // 5v5 switched off for now (Kuba, 2026-12-01): hosts can only make 3v3. The 5v5 map and code stay; set true to offer 10 seats again
export const PICK_MS = 30000, TEAM_MS = 45000, LOAD_MS = 2200;
// Snake pick (Kuba, 2026-11-29, like LoL): teams take turns, Blue 1, Red 2, Blue 2, ... Red 1; locked heroes show to
// everyone at once (hovers stay hidden from the other team). PICK_TURN ms a pick.
export const PICK_TURN = 60000;
export const pickTeams = n => Array.from({ length: n }, (_, i) => ((i + 1) >> 1) % 2 ? 'r' : 'b'); // b r r b b r r b b r
export const MATCH = { storm: 15 * 60, cap: 25 * 60, snuffFrom: 10 * 60, ggFrom: 6 * 60 }; // snuffFrom: a Beacon burns too bright to snuff before 10:00 (matches ended at 7 to 10 min); ggFrom: a team may give up from 6:00   // storm tide at 15:00 (structures take double), hard end at 25:00
export const ECON = { start: 60, glade: 4, last: 3, rainbow: 1, buffCamp: 5, camp: 3, tower: 30, bop: 20, whale: 30, assist: 6 };
export const WAVE = { first: 3, every: 22 };
// Fly home (Kuba, 2026-11-29): stand still this many seconds and your pet floats home; walking, a hit, a power or an
// attack stops it
export const RECALL = 6;
// Lamp structures (Kuba, 2026-11-29: team benefits worth fighting over, away from the middle). Each one works for the team
// that holds its lamp. mill (bay lamps): every pet of the team gets ac acorns every 'every' s; tower (wing lamps): lifts the
// fog r m round the lamp, through the woods; drum (middle lamps): parade pets that pass within r m march spd x faster and
// hit dmg x harder for 'for' s
export const BUILDS = {
  mill: { on: 'bay', ac: 1, every: 4, n: ['Acorn mill', 'Żołędziowy młyn'], d: ['+1 acorn every 4 s for every pet on the team that holds it', '+1 żołądź co 4 s dla każdego zwierzaka drużyny, która go trzyma'] },
  tower: { on: 'wing', r: 17, n: ['Watchtower', 'Wieża strażnicza'], d: ['Lifts the fog 17 m round this lamp, woods and groves too', 'Rozwiewa mgłę na 17 m wokół latarni, także w lesie i na polankach'] },
  drum: { on: 'mid', r: 7, spd: 1.2, dmg: 1.2, for: 10, n: ['Parade drum', 'Bęben parady'], d: ['Your parades that pass it march and hit 20% harder for 10 s', 'Wasze parady, które go mijają, przez 10 s idą szybciej i biją o 20% mocniej'] },
};
export const buildOn = k => Object.keys(BUILDS).find(b => BUILDS[b].on === k) || '';
export const RESPAWN = lv => 5 + lv;    // seconds a knocked-out pet floats home in its balloon
export const MAX_LV = 12;   // was 8: pets were maxed by minute 12 and stopped growing
export const AB_LV = { q: 1, e: 2, r: 4 };   // the match level each power opens at (Kuba, 2026-11-29)
// Light the isle
export const GLADE_R = 5;
export const LIGHT = { hold: 20, sup: .3, supLo: .5, supHi: 1.9, rate: .125, dim: 1 / 25, pay: .02, heal: 10, snuff: 15, snuffR: 6.5, guardR: 9, vis: 7 };
// each role's trick in the light: rate = lights faster, dim = takes the other team's glades faster, anchor = your glades
// this close to you never dim, snuff = snuffs faster, reach = lights posts from further away, camp/campHit = damage to and
// from camps
// Pet Farm unlocks (Kuba, 2026-11-29): one free starter per role; every other hero is played by owning that species on
// Pet Farm (any variant). FREE_N other heroes are free for everyone each day, the same for everyone (Warsaw days).
export const STARTERS = ['sproutle', 'mossbun', 'cindercub', 'rocktopus', 'tricerock', 'zapkit'];
export const FREE_N = 2;
export function freeOn(day) {
  const rest = Object.keys(HEROES).filter(k => !STARTERS.includes(k)); let h = 7;
  for (const ch of String(day)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const out = []; while (out.length < Math.min(FREE_N, rest.length)) { h = (h * 1103515245 + 12345) >>> 0; const k = rest[h % rest.length]; if (!out.includes(k)) out.push(k); }
  return out;
}
export const LIGHT_ROLE = {
  Helper: { rate: 1.6, t: ['Lantern friend: lights glades 60% faster.', 'Przyjaciel latarni: rozświetla polany o 60% szybciej.'] },
  Prowler: { dim: 2, camp: 1.4, campHit: .5, t: ['Mist walker: takes the other team\'s glades twice as fast, deals 40% more to camps and takes half their damage.', 'Mglisty: przejmuje polany rywali dwa razy szybciej, zadaje obozom o 40% więcej i dostaje od nich połowę obrażeń.'] },
  Guardian: { anchor: 7, t: ['Anchor: your glades within 7 m of you never go dark.', 'Kotwica: wasze polany do 7 m od ciebie nigdy nie gasną.'] },
  Bruiser: { snuff: 1.6, rate: 1.2, t: ['Snuffer: puts out a Beacon 60% faster and lights a bit faster.', 'Gasiciel: gasi Latarnię o 60% szybciej i trochę szybciej rozświetla.'] },
  Sharpshooter: { reach: 2.5, t: ['Long glow: lights posts from 2.5 m further away.', 'Daleki blask: rozświetla latarnie z 2,5 m dalej.'] },
  Caster: { reach: 2.5, t: ['Long glow: lights posts from 2.5 m further away.', 'Daleki blask: rozświetla latarnie z 2,5 m dalej.'] },
};
// hold: seconds a freshly lit glade can't be taken by the other team (Kuba); sup: support, x(1 + sup * (our lit neighbours - theirs)) within supLo..supHi; rate: share of a glade lit per second by one pet (more pets light faster); dim: share lost per second by a glade cut off
// from home; pay: acorns per lit glade per second to every pet of the team; heal: hearts per second in your own light when
// not hit for 3 s; snuff: seconds to snuff a Beacon (one pet); snuffR: how close to stand; guardR: a defender this close stops it
export const XP_NEED = lv => 100 + 35 * (lv - 1);   // xp from level lv to the next
export const VR = { hero: 11, minion: 7, tower: 9, beacon: 13, ward: 9 };   // how far each thing lights the fog
export const HOME_R = 9;                // home pad radius: heals and lets you shop
export const ELS = ['Leaf', 'Ember', 'Tide', 'Spark', 'Stone'];
export const BEATS = { Tide: 'Ember', Ember: 'Leaf', Leaf: 'Stone', Stone: 'Spark', Spark: 'Tide' };
export const EL_COL = { Tide: '#2f86cc', Ember: '#e0592f', Leaf: '#3f9a52', Stone: '#8a7f76', Spark: '#d9a400' };
export const TEAM_COL = { b: '#3d8fd6', r: '#e0533f' };

// ---------- hero pets ----------
// Species gives the basic attack and Q/E; the element gives R (one power per element).
export const HEROES = {
  sproutle: { el: 'Leaf', role: 'Guardian', range: 2.6, dmg: 35, cd: .9, hp: 960, col: '#9fe08a', q: 'dash', e: 'stomp', diff: 1,
    qn: ['Shell roll', 'Toczenie'], en: ['Sprout snare', 'Sidła'] },
  mossbun: { el: 'Leaf', role: 'Helper', range: 6, dmg: 18, cd: .8, hp: 670, col: '#9fe08a', q: 'heal', e: 'puddle', diff: 1,
    qn: ['Moss patch', 'Mech'], en: ['Burr toss', 'Rzep'] },
  cindercub: { el: 'Ember', role: 'Sharpshooter', range: 7.5, dmg: 27, cd: .75, hp: 640, col: '#ffb060', q: 'hopback', e: 'triple', diff: 1,
    qn: ['Tail flick', 'Machnięcie'], en: ['Ember spit', 'Iskry'] },
  toastoad: { el: 'Ember', role: 'Guardian', range: 3.5, dmg: 24, cd: .8, hp: 830, col: '#ffd27a', q: 'root', e: 'pull', diff: 2,
    qn: ['Sticky tongue', 'Język'], en: ['Belly flop', 'Plask'] },
  puddlepup: { el: 'Tide', role: 'Helper', range: 6, dmg: 18, cd: .8, hp: 670, col: '#8fd8ff', q: 'heal', e: 'puddle', diff: 1,
    qn: ['Splash', 'Chlust'], en: ['Puddle', 'Kałuża'] },
  axolily: { el: 'Tide', role: 'Helper', range: 6, dmg: 18, cd: .8, hp: 670, col: '#ff9fd0', q: 'mend', e: 'burst', diff: 2,
    qn: ['Soothing bubble', 'Kojąca bańka'], en: ['Bubble pop', 'Bańki'] },
  tricerock: { el: 'Stone', role: 'Bruiser', range: 2.6, dmg: 40, cd: .9, hp: 990, col: '#d9c9b0', q: 'dash', e: 'stomp', diff: 2,
    qn: ['Horn charge', 'Szarża'], en: ['Stomp', 'Tupnięcie'] },
  rocktopus: { el: 'Stone', role: 'Caster', range: 6.5, dmg: 24, cd: .85, hp: 700, col: '#c9bfb3', q: 'blink', e: 'burst', diff: 2,
    qn: ['Ink puff', 'Atrament'], en: ['Pebble rain', 'Grad'] },
  zapkit: { el: 'Spark', role: 'Prowler', range: 2.4, dmg: 37, cd: .7, hp: 770, col: '#fff07a', q: 'dash', e: 'stomp', diff: 3,
    qn: ['Zip', 'Zygzak'], en: ['Static pounce', 'Skok'] },
  wattbat: { el: 'Spark', role: 'Prowler', range: 7.5, dmg: 27, cd: .75, hp: 610, col: '#fff07a', q: 'leap', e: 'triple', diff: 3,
    qn: ['Wall swoop', 'Przelot'], en: ['Echo zap', 'Echo'] },
};
// ---------- the power library: every Pet Farm pet is a hero ----------
// Kuba (2026-11-30): a pet's role here follows its Pet Battles style (battle.js KIT role, also the Mystery Pet clue):
// tank = Guardian, bruiser = Bruiser, glass cannon = Sharpshooter or Caster, fast = Prowler or Sharpshooter,
// trickster = Prowler or Caster, support = Helper or Caster, healer = Helper, balanced = anything. test/beacon.js checks it.
// Kuba (2026-11-29): all pets play, and every new Pet Farm pet gets a row here (test/beacon.js fails when one has none).
// A row is species: [role, Q, E, ranged?]. The first ten above keep their own stats and power names; the rest take their
// role's stats (a ranged Prowler takes the scout's) and the library names of their powers (PN). The element comes from
// Pet Farm (the first one for a hybrid) and gives R as before.
const ROLE_ST = {
  Guardian: { range: 2.8, dmg: 30, cd: .9, hp: 900 }, Bruiser: { range: 2.6, dmg: 40, cd: .9, hp: 960 }, Sharpshooter: { range: 7.5, dmg: 27, cd: .75, hp: 640 },
  Caster: { range: 6.5, dmg: 24, cd: .85, hp: 660 }, Helper: { range: 6, dmg: 18, cd: .8, hp: 670 }, Prowler: { range: 2.4, dmg: 37, cd: .7, hp: 770 }, scout: { range: 7.5, dmg: 27, cd: .75, hp: 610 },
};
const PASTEL = { Leaf: '#9fe08a', Ember: '#ffb060', Tide: '#8fd8ff', Spark: '#fff07a', Stone: '#d9c9b0' };
const HARD = new Set(['blink', 'leap', 'root', 'pull', 'bolt', 'snare', 'mend']);
export const LIBRARY = {
  // Leaf
  petalpuff: ['Helper', 'cheer', 'snare'], acornip: ['Sharpshooter', 'hopback', 'bolt'], bambear: ['Guardian', 'tuck', 'spin'], patchkit: ['Helper', 'mend', 'drain'],
  yuzubara: ['Guardian', 'tuck', 'snare'], snoozloth: ['Helper', 'mend', 'puddle'], strawbun: ['Prowler', 'leap', 'spin'], pinepine: ['Bruiser', 'dash', 'spin'],
  cupcowl: ['Caster', 'blink', 'snare'], mallowlamb: ['Helper', 'cheer', 'puddle'], peapillar: ['Caster', 'chill', 'triple'], bloomicorn: ['Helper', 'heal', 'snare'],
  truffowl: ['Caster', 'gust', 'puddle'], maplander: ['Sharpshooter', 'root', 'flare'],
  // Ember
  flickit: ['Caster', 'blink', 'flare'], lanternail: ['Helper', 'mend', 'scorch'], sizzlet: ['Bruiser', 'zoom', 'scorch'], gingersnap: ['Bruiser', 'leap', 'drain'],
  munchmew: ['Prowler', 'zoom', 'spin'], cinnapanda: ['Bruiser', 'leap', 'scorch'], chilipup: ['Sharpshooter', 'hopback', 'scorch'], croissab: ['Bruiser', 'gust', 'pull'],
  carrofox: ['Sharpshooter', 'hopback', 'bolt'], pumpkit: ['Guardian', 'tuck', 'spin'], sunlion: ['Bruiser', 'leap', 'stomp'], griffling: ['Prowler', 'leap', 'spin'],
  magmutt: ['Bruiser', 'tuck', 'scorch'], bangaroo: ['Caster', 'hopback', 'burst'],
  // Tide
  bubblefin: ['Caster', 'gust', 'burst'], ripplet: ['Prowler', 'dash', 'stomp'], waddlet: ['Prowler', 'dash', 'spin'], shrimplet: ['Sharpshooter', 'blink', 'triple'],
  coralcolt: ['Helper', 'heal', 'bolt'], skipfin: ['Prowler', 'leap', 'stomp'], fluffcoon: ['Guardian', 'root', 'spin'], driftle: ['Guardian', 'tuck', 'pull'],
  ottershell: ['Bruiser', 'zoom', 'spin'], melonwhale: ['Guardian', 'gust', 'stomp'], donuseal: ['Helper', 'cheer', 'pull'], jellifrog: ['Caster', 'leap', 'puddle'],
  snowfox: ['Prowler', 'blink', 'spin'], dripfrog: ['Helper', 'mend', 'snare'], starjelly: ['Caster', 'root', 'burst'], yetiny: ['Bruiser', 'leap', 'spin'],
  nessling: ['Guardian', 'root', 'stomp'], tusklet: ['Guardian', 'dash', 'pull'], nimbowhale: ['Guardian', 'tuck', 'burst'], kettlephant: ['Bruiser', 'gust', 'scorch'],
  // Spark
  buzzlet: ['Caster', 'zoom', 'triple'], voltvole: ['Sharpshooter', 'hopback', 'triple'], oinkwatt: ['Guardian', 'dash', 'drain'], tuxpurr: ['Caster', 'blink', 'bolt'],
  zapuff: ['Bruiser', 'gust', 'spin'], glidenut: ['Sharpshooter', 'leap', 'bolt'], glazemew: ['Helper', 'mend', 'pull'], lemonzest: ['Caster', 'hopback', 'scorch'],
  candraffe: ['Caster', 'root', 'bolt'], twistret: ['Sharpshooter', 'zoom', 'bolt'], moonbun: ['Helper', 'heal', 'burst'], cometail: ['Sharpshooter', 'blink', 'triple'],
  dreampir: ['Caster', 'gust', 'snare'], glimmoth: ['Caster', 'blink', 'flare'], magnebug: ['Prowler', 'dash', 'pull'],
  // Stone
  pebblet: ['Guardian', 'tuck', 'spin'], cragcrab: ['Bruiser', 'tuck', 'pull'], dustmole: ['Prowler', 'blink', 'stomp'], rubblet: ['Guardian', 'root', 'stomp'],
  siamew: ['Prowler', 'leap', 'drain'], coconutkin: ['Guardian', 'dash', 'spin'], pretzelisk: ['Caster', 'root', 'snare'], shroomouse: ['Caster', 'blink', 'puddle'],
  ringbear: ['Guardian', 'zoom', 'stomp'], gargoylet: ['Guardian', 'leap', 'stomp'], geodeer: ['Sharpshooter', 'chill', 'bolt'], koalith: ['Guardian', 'tuck', 'snare'],
};
// The elements of the library's pets, as Pet Farm has them (test/beacon.js checks every one against data.js).
const LIB_EL = { Leaf: 'petalpuff acornip bambear patchkit yuzubara snoozloth strawbun pinepine cupcowl mallowlamb peapillar bloomicorn truffowl maplander',
  Ember: 'flickit lanternail sizzlet gingersnap munchmew cinnapanda chilipup croissab carrofox pumpkit sunlion griffling magmutt bangaroo',
  Tide: 'bubblefin ripplet waddlet shrimplet coralcolt skipfin fluffcoon driftle ottershell melonwhale donuseal jellifrog snowfox dripfrog starjelly yetiny nessling tusklet nimbowhale kettlephant',
  Spark: 'buzzlet voltvole oinkwatt tuxpurr zapuff glidenut glazemew lemonzest candraffe twistret moonbun cometail dreampir glimmoth magnebug',
  Stone: 'pebblet cragcrab dustmole rubblet siamew coconutkin pretzelisk shroomouse ringbear gargoylet geodeer koalith' };
for (const [el, list] of Object.entries(LIB_EL)) for (const k of list.split(' ')) {
  const [role, q, e, far] = LIBRARY[k], st = ROLE_ST[far ? 'scout' : role];
  HEROES[k] = { el, role, ...st, col: PASTEL[el], q, e, diff: role === 'Prowler' ? 3 : HARD.has(q) || HARD.has(e) ? 2 : 1 };
}
const ROLE_TUNE = { Sharpshooter: { dmg: .87 }, Guardian: { hp: 1.08 }, Helper: { hp: 1.1 } };
for (const k of Object.keys(HEROES)) { const T = ROLE_TUNE[HEROES[k].role]; if (T) for (const s of Object.keys(T)) HEROES[k][s] = Math.round(HEROES[k][s] * T[s]); }
// Library names of the powers; a hero's own qn/en win.
export const PN = {
  dash: ['Charge', 'Szarża'], leap: ['Leap', 'Skok'], hopback: ['Hop back', 'Odskok'], blink: ['Blink', 'Mgnienie'], heal: ['Soothe', 'Ukojenie'], root: ['Snag', 'Zaczep'],
  stomp: ['Stomp', 'Tupnięcie'], puddle: ['Puddle', 'Kałuża'], triple: ['Triple shot', 'Trzy strzały'], burst: ['Burst', 'Wybuch'], pull: ['Tug', 'Szarpnięcie'],
  bolt: ['Long shot', 'Daleki strzał'], drain: ['Nibble', 'Podgryzanie'], scorch: ['Scorch', 'Przypiekanie'], chill: ['Chill', 'Chłód'], spin: ['Spin', 'Wirowanie'],
  gust: ['Gust', 'Podmuch'], tuck: ['Tuck in', 'Zwinięcie'], cheer: ['Cheer', 'Doping'], zoom: ['Zoomies', 'Głupawka'], flare: ['Flare', 'Rozbłysk'], snare: ['Snare', 'Sidła'], mend: ['Mend', 'Opatrunek'],
};
export const powerName = (hero, k) => k === 'r' ? ultName(hero) : HEROES[hero][k + 'n'] || PN[HEROES[hero][k]];
export const HERO_KEYS = Object.keys(HEROES);
export const ROLES = ['Guardian', 'Bruiser', 'Sharpshooter', 'Caster', 'Helper', 'Prowler'];
export const RN = { Tide: ['Wave', 'Fala'], Ember: ['Ember ring', 'Krąg żaru'], Leaf: ['Vines', 'Pnącza'], Stone: ['Shield wall', 'Mur'], Spark: ['Thunderstorm', 'Burza'] };
export const STARTER = { Guardian: ['snack', 'cap', 'shell'], Bruiser: ['snack', 'pebble', 'collar'], Sharpshooter: ['pebble', 'honey', 'sling'],
  Caster: ['berry', 'feather', 'moon'], Helper: ['berry', 'snack', 'pot'], Prowler: ['basket', 'pebble', 'thistle', 'cloak'] };

// Targeting per power: line (skillshot from you), point (circle you place), self (circle round you).
export const AB = {
  dash: { t: 'line', r: 7, w: 1.4, dmg: 29 }, leap: { t: 'point', r: 7.5, a: .9 }, hopback: { t: 'line', r: 6, w: 1 }, heal: { t: 'self', r: 6, heal: 120 },
  root: { t: 'line', r: 8, w: 1.2, dmg: 27 }, blink: { t: 'point', r: 7, a: .9 }, stomp: { t: 'self', r: 3.4, dmg: 44 }, puddle: { t: 'point', r: 8, a: 3, dmg: 38 },
  triple: { t: 'line', r: 8.5, w: 1.1, dmg: 24 }, burst: { t: 'point', r: 8, a: 3.2, dmg: 38 }, pull: { t: 'line', r: 7.5, w: 1.2, dmg: 32 },

  // the library's powers. Flags: root/slow seconds, burn seconds, knock metres, leech share of the hit healed, shield
  // hearts for friends in the circle (own: only yourself), zoom seconds of quick feet, heal for friends in the circle.
  bolt: { t: 'line', r: 10.5, w: 1, dmg: 66 }, drain: { t: 'line', r: 7, w: 1.3, dmg: 34, leech: .8 }, scorch: { t: 'line', r: 8, w: 1.2, dmg: 26, burn: 3 },
  chill: { t: 'line', r: 8.5, w: 1.2, dmg: 22, slow: 2.5 }, spin: { t: 'self', r: 3.8, dmg: 34, slow: 1.5 }, gust: { t: 'self', r: 4.2, dmg: 18, knock: 3.5 },
  tuck: { t: 'self', r: 2.2, shield: 170, own: 1 }, cheer: { t: 'self', r: 6, shield: 80 }, zoom: { t: 'self', r: 2.2, zoom: 3 },
  flare: { t: 'point', r: 8, a: 2.6, dmg: 22, burn: 3 }, snare: { t: 'point', r: 8, a: 2.6, dmg: 16, root: 1.2 }, mend: { t: 'point', r: 8, a: 3, heal: 95 },
};
AB.stomp.root = 1; AB.puddle.slow = 2.5; AB.root.root = 1.5;
export const CDS = { q: 6, e: 8, r: 18 };
// a power's own wait (every pet used to share 6 / 8 / 18 s): quick pokes come back sooner, holds, pulls and big heals later
const CD = { dash: 6, hopback: 6, drain: 6, chill: 6.5, scorch: 7, spin: 7, burst: 7, flare: 7, triple: 7.5, leap: 8, blink: 8, puddle: 8, gust: 8, mend: 8, tuck: 8.5, root: 9, stomp: 9, heal: 9, bolt: 9.5, zoom: 10, pull: 10, snare: 10, cheer: 10 };
for (const k of Object.keys(CD)) AB[k].cd = CD[k];
export const cdOf = (hero, k) => AB[abOf(hero, k)].cd || CDS[k];
// ---------- ultimates: element x role (Kuba, 2026-11-30) ----------
// The role gives the shape (how the pet uses it), the element gives the effect (what it does to those it touches). A bred
// pet with two elements adds a smaller effect of its second element; its strengths and weaknesses stay with the first.
export const ULT_DMG = 80;
export const ULT_SHAPE = {
  Guardian: { t: 'self', r: 6, dm: .55, shield: 110, cd: 20 },   // a wall round you: shields friends, hits lightly
  Bruiser: { t: 'self', r: 4.6, dm: 1.15, cd: 18 },              // a slam round you: hits hard
  Sharpshooter: { t: 'line', r: 12, w: 2.2, pierce: 1, dm: 1, cd: 18 }, // a lance down a line through every foe
  Caster: { t: 'point', r: 9, a: 5, dm: .95, cd: 18 },           // a big ring thrown far
  Helper: { t: 'point', r: 8, a: 5, dm: .45, heal: 110, cd: 20 }, // a blessing: heals friends in it, hits lightly
  Prowler: { t: 'self', r: 4, dm: 1, zoom: 3, cd: 16 },          // an ambush: hit and run
};
export const ULT_FX = { Tide: { knock: 4 }, Ember: { burn: 4 }, Leaf: { root: 1.8 }, Spark: { slow: 2.5 }, Stone: { shield: 120 } };
const ULT_FX2 = { Tide: { knock: 2 }, Ember: { burn: 2 }, Leaf: { root: .8 }, Spark: { slow: 1.2 }, Stone: { shield: 60 } };
export const EL2 = { truffowl: 'Tide', magmutt: 'Stone', nimbowhale: 'Spark', glimmoth: 'Leaf', geodeer: 'Tide', maplander: 'Ember', koalith: 'Leaf', kettlephant: 'Ember', bangaroo: 'Spark', magnebug: 'Stone' };
for (const k of Object.keys(EL2)) if (HEROES[k]) HEROES[k].el2 = EL2[k];
// Elements work as in Pet Battles (Kuba, 2026-11-30; public/games/farm/battle.js effect / hitOn): a hit is strong against
// the element after its own in the ring and weak against the one before it, and against a pet with two elements the two
// results multiply (strong x weak evens out). Smaller steps than Pet Battles' 1.5 / .75, or the pick would decide a
// real-time match. A bred pet's powers are a mix, like moves in Pet Battles (Kuba: "a mix of ability types for more field
// usage"): basic hits and Q carry its first element, E its second, and the ultimate both (the better one counts).
export const MATCHUP = { strong: 1.15, weak: .9 };
export const elsOf = hero => { const H = HEROES[hero]; return H ? (H.el2 ? [H.el, H.el2] : [H.el]) : []; };
const effect = (e, t) => BEATS[e] === t ? MATCHUP.strong : BEATS[t] === e ? MATCHUP.weak : 1;
export const hitEls = (hero, slot) => { const H = HEROES[hero]; return !H ? [] : !H.el2 ? [H.el] : slot === 'e' ? [H.el2] : slot === 'r' ? [H.el, H.el2] : [H.el]; };
export const matchup = (srcEls, dstEls) => srcEls.length && dstEls.length ? Math.max(...srcEls.map(e => dstEls.reduce((m, t) => m * effect(e, t), 1))) : 1;
export const ultKey = hero => 'u' + HEROES[hero].role + HEROES[hero].el + (EL2[hero] || '');
for (const k of Object.keys(HEROES)) { const H = HEROES[k], key = ultKey(k); if (AB[key]) continue;
  const S = ULT_SHAPE[H.role], spec = { ...S, dmg: Math.round(ULT_DMG * S.dm), ult: { role: H.role, el: H.el, el2: EL2[k] || '' } };
  for (const fx of [ULT_FX[H.el], EL2[k] ? ULT_FX2[EL2[k]] : null]) if (fx) for (const f of Object.keys(fx)) spec[f] = (spec[f] || 0) + fx[f];
  AB[key] = spec; }
const ULT_EL_N = { Tide: ['Wave', 'fal'], Ember: ['Fire', 'ognia'], Leaf: ['Vine', 'pnączy'], Spark: ['Storm', 'burzy'], Stone: ['Stone', 'kamienia'] };
const ULT_SHAPE_N = { Guardian: ['wall', 'Mur'], Bruiser: ['slam', 'Uderzenie'], Sharpshooter: ['lance', 'Lanca'], Caster: ['ring', 'Krąg'], Helper: ['blessing', 'Dar'], Prowler: ['ambush', 'Zasadzka'] };
export const ultName = hero => { const H = HEROES[hero]; return [ULT_EL_N[H.el][0] + ' ' + ULT_SHAPE_N[H.role][0], ULT_SHAPE_N[H.role][1] + ' ' + ULT_EL_N[H.el][1]]; };
export const MOVES = new Set(['dash', 'leap', 'hopback', 'blink']); // powers that move you
export const abOf = (hero, k) => k === 'q' ? HEROES[hero].q : k === 'e' ? HEROES[hero].e : ultKey(hero);

// ---------- items ----------
export const ITEMS = {
  snack: { n: ['Snack Pack', 'Paczka przekąsek'], ic: '🥪', cost: 35, st: { hp: 90 }, t: 'basic' },
  pebble: { n: ['Sharp Pebble', 'Ostry kamyk'], ic: '🪨', cost: 35, st: { bite: 8 }, t: 'basic' },
  berry: { n: ['Glow Berry', 'Świecąca jagoda'], ic: '🫐', cost: 40, st: { glow: .15 }, t: 'basic' },
  cap: { n: ['Acorn Cap', 'Czapeczka żołędzia'], ic: '🌰', cost: 35, st: { shell: .08 }, t: 'basic' },
  clover: { n: ['Clover Charm', 'Koniczynka'], ic: '🍀', cost: 30, st: { zip: .08 }, t: 'basic' },
  honey: { n: ['Honeycomb', 'Plaster miodu'], ic: '🍯', cost: 35, st: { pep: .15 }, t: 'basic' },
  thistle: { n: ['Thistle', 'Oset'], ic: '🌾', cost: 35, st: { bite: 5, cut: 1 }, t: 'basic', tr: ['Your hits cut the target\'s healing by 40% for 3 s.', 'Twoje trafienia osłabiają leczenie celu o 40% na 3 s.'] },
  feather: { n: ['Feather', 'Piórko'], ic: '🪶', cost: 35, st: { haste: .08 }, t: 'basic' },
  shell: { n: ['Turtle Shell', 'Skorupa żółwia'], ic: '🐢', cost: 115, from: ['snack', 'cap'], st: { hp: 220, shell: .12, tuck: 1 }, t: 'big', a: 'Guardian', tr: ['Tuck in: dropping below 30% hearts gives a 150 shield for 3 s (every 40 s).', 'Schowaj się: poniżej 30% serc dostajesz tarczę 150 na 3 s (co 40 s).'] },
  bramble: { n: ['Bramble Coat', 'Jeżynowy płaszcz'], ic: '🫛', cost: 105, from: ['cap', 'thistle'], st: { shell: .12, hp: 60, prickly: 1, cut: 1 }, t: 'big', a: 'Guardian', tr: ['Prickly: pets that hit you take 15% back and heal 40% less for 3 s.', 'Kolce: kto cię trafi, dostaje 15% z powrotem i leczy się o 40% słabiej przez 3 s.'] },
  collar: { n: ['Thorn Collar', 'Kolczasta obroża'], ic: '🌵', cost: 110, from: ['snack', 'pebble'], st: { hp: 130, bite: 14, sap: .08, wind: 1 }, t: 'big', a: 'Bruiser', tr: ['Second wind: Sap is doubled while you are under half hearts.', 'Drugi oddech: Sok podwojony, gdy masz mniej niż pół serc.'] },
  boots: { n: ['Stomping Boots', 'Tupiące buty'], ic: '🥾', cost: 100, from: ['snack', 'clover'], st: { hp: 80, zip: .12, momentum: 1 }, t: 'big', a: 'Bruiser', tr: ['Momentum: after 2 s of walking, your next hit deals +50 and slows.', 'Rozpęd: po 2 s marszu kolejne trafienie zadaje +50 i spowalnia.'] },
  sling: { n: ['Ember Slingshot', 'Ognista proca'], ic: '🔥', cost: 110, from: ['pebble', 'honey'], st: { bite: 16, pep: .2, streak: 1 }, t: 'big', a: 'Sharpshooter', tr: ['Hot streak: every 3rd basic hit adds 35 fire damage.', 'Gorąca seria: co 3. zwykłe trafienie dodaje 35 obrażeń od ognia.'] },
  bow: { n: ['Pinecone Bow', 'Szyszkowy łuk'], ic: '🏹', cost: 100, from: ['pebble', 'clover'], st: { bite: 12, zip: .06, reach: 1.5 }, t: 'big', a: 'Sharpshooter', tr: ['Long shot: basic attacks reach 1.5 m further.', 'Daleki strzał: zwykłe ataki sięgają 1,5 m dalej.'] },
  darts: { n: ['Thistle Darts', 'Ostowe strzałki'], ic: '🎯', cost: 95, from: ['thistle', 'honey'], st: { bite: 8, pep: .2, cut: 1, slowhit: 1 }, t: 'big', a: 'Sharpshooter', tr: ['Needles: hits cut healing 40% and slow for 1 s. Counter to Helpers.', 'Igiełki: trafienia osłabiają leczenie o 40% i spowalniają na 1 s. Kontra na Pomocników.'] },
  moon: { n: ['Moon Lantern', 'Księżycowa latarnia'], ic: '🌙', cost: 120, from: ['berry', 'feather'], st: { glow: .35, haste: .12, moonlit: 1 }, t: 'big', a: 'Caster', tr: ['Moonlit: after a power, your next basic hit deals +45.', 'Księżycowy blask: po mocy kolejne zwykłe trafienie zadaje +45.'] },
  jar: { n: ['Storm Jar', 'Burzowy słoik'], ic: '⚡', cost: 110, from: ['berry', 'honey'], st: { glow: .25, pep: .15, static: 1 }, t: 'big', a: 'Caster', tr: ['Static: for 4 s after a power, basic hits also zap a 2nd foe for half.', 'Ładunek: przez 4 s po mocy zwykłe trafienia razią też drugiego wroga za połowę.'] },
  pot: { n: ['Honey Pot', 'Garnek miodu'], ic: '🍵', cost: 105, from: ['berry', 'snack'], st: { glow: .2, hp: 100, heal: .3, sticky: 1 }, t: 'big', a: 'Helper', tr: ['Sticky: your heals also give a 50 shield.', 'Lepkie: twoje leczenie daje też tarczę 50.'] },
  chime: { n: ['Wind Chime', 'Dzwonki wietrzne'], ic: '🎐', cost: 95, from: ['feather', 'clover'], st: { haste: .15, zip: .08, rally: 1 }, t: 'big', a: 'Helper', tr: ['Rally: your R makes teammates within 7 m 25% faster for 3 s.', 'Zryw: twoje R przyspiesza drużynę w promieniu 7 m o 25% na 3 s.'] },
  cloak: { n: ['Night Cloak', 'Nocny płaszcz'], ic: '🦇', cost: 110, from: ['pebble', 'thistle'], st: { bite: 14, zip: .06, ambush: .6 }, t: 'big', a: 'Prowler', tr: ['Ambush: after 1.5 s in tall grass, your next hit deals +60%.', 'Zasadzka: po 1,5 s w wysokiej trawie kolejne trafienie +60%.'] },
  charm: { n: ['Element Charm', 'Amulet żywiołu'], ic: '🔮', cost: 95, from: ['cap', 'feather'], st: { glow: .1, shell: .05 }, t: 'big', a: 'Any', pick: 1, tr: ['Pick an element when you buy it: take 30% less damage from that element. One per bag.', 'Wybierz żywioł przy zakupie: o 30% mniej obrażeń od niego. Jeden w torbie.'] },
  basket: { n: ["Forager's Basket", 'Koszyk zbieracza'], ic: '🧺', cost: 35, st: { jung: 1 }, t: 'jungle', d: ['+30% vs wild pets, +50 hearts per camp cleared, Snack Bell (D)', '+30% na dzikie zwierzaki, +50 serc za obóz, Dzwonek (D)'] },
  seed: { n: ['Lantern Seeds', 'Nasiona latarenek'], ic: '🏮', cost: 15, st: {}, t: 'seed', d: ['+2 seeds (max 3). F plants one: lights 9 m of fog for 90 s', '+2 nasiona (max 3). F sadzi: rozjaśnia 9 m mgły na 90 s'] },
};
// Polished items (2026-11-30: bags were full by minute 8 to 12 and acorns piled up unused): each role's big item can be
// polished once for POLISH acorns. Its numbers grow by half; the trick stays as it is. Key = the item's key + '2'.
export const POLISH = 90;
const GROWS = new Set(['hp', 'bite', 'glow', 'shell', 'zip', 'pep', 'haste', 'sap', 'heal']);
for (const k of Object.keys(ITEMS)) { const I = ITEMS[k]; if (I.t !== 'big' || I.pick) continue;
  ITEMS[k + '2'] = { n: [I.n[0] + ' ★', I.n[1] + ' ★'], ic: I.ic, cost: I.cost + POLISH, from: [k], base: k, t: 'star', a: I.a, tr: I.tr,
    st: Object.fromEntries(Object.entries(I.st).map(([s, v]) => [s, GROWS.has(s) ? Math.round(v * 150) / 100 : v])) }; }
// what a bot builds after its starter item, by role
export const BUILD = { Guardian: ['shell', 'bramble', 'boots', 'charm', 'pot'], Bruiser: ['collar', 'boots', 'bramble', 'charm', 'sling'], Sharpshooter: ['sling', 'bow', 'darts', 'charm', 'collar'],
  Caster: ['moon', 'jar', 'charm', 'chime', 'pot'], Helper: ['pot', 'chime', 'moon', 'charm', 'shell'], Prowler: ['cloak', 'collar', 'boots', 'charm', 'sling'] };
export const ITEM_KEYS = Object.keys(ITEMS);
export const TRICK_KEYS = ['cut', 'tuck', 'prickly', 'wind', 'momentum', 'streak', 'reach', 'slowhit', 'moonlit', 'static', 'sticky', 'rally', 'jung'];
export const BAG = 5, SEEDS_MAX = 3, WARDS_MAX = 2, SELL = .7, BELL = { dmg: 160, r: 5, cd: 20 };
// camps: hearts (buff camps get buffHp), bite, and how much stronger they come back per minute of the match (Kuba: camps were too easy for everyone)
// firefly jars from wild camps (and from the Nimbowhale, one for every pet of the team): life = seconds you can carry one,
// shield = seconds it keeps your own glade from being taken
export const JAR = { life: 45, shield: 30 };
// the lamp web: tower = Lookout hearts, decay = hearts a Lookout loses each second in the storm, whaleAt = seconds before the Nimbowhale first comes to the Heart, whaleBack = after it is calmed,
// groups = parade groups per team per wave (3v3, 5v5), life = seconds a parade pet walks before it goes home
// Kuba (2026-11-30): a wild pet guards every lamp nobody holds (not the Heart, not a Lookout's lamp); it must be bopped before the lamp can be lit, and comes back after `back` seconds of the lamp standing dark
// tier: lamps further from home have tougher guards. back: a lamp that goes dark gets its guard back after 3 s, so every
// lamp that changes hands means beating a wild pet first (the isle was fully lit 90 s in and the guards never came back)
// own: a team's own guard has this share of a wild guard's hearts. back / clear: the wild pet returns after `back` seconds dark with no pet within `clear` metres
export const GUARD = { hp: .5, dmg: .4, back: 20, clear: 13, own: .7, ac: .5, xp: 25, tier: { near: .7, wing: 1.5, mid: 2.5, bay: 3 } };
// Role tuning from bot matches (2026-11-30): Sharpshooters got 8 knockouts a match against 3, Guardians and Casters won 38%.
export const ROLE_PW = { Caster: .12, Helper: .15 }; // extra power damage and healing
export const PW_LV = .05;                        // powers (damage, heals, shields) grow this much per match level
// a team 3 or more lamps behind lights 35% faster, earns 30% more xp and floats home 30% sooner (the lamp leader at
// minute 5 won 26 of 32 bot matches)
export const UNDER = { gap: 3, rate: 1.35, xp: 1.3, back: .7 };
export const WEB = { tower: 1300, decay: 8, whaleAt: 240, whaleBack: 150, groups: { 3: 2, 5: 3 }, life: 80 };
export const CAMP = { hp: 600, buffHp: 1000, dmg: 48, rate: 1.4, grow: .05 };
// who lives in a plain camp is rolled every time it comes back (Kuba): one big pet, a swarm of little ones, or a herd (a
// middle one with two little ones). A member is [share of the camp's hearts, share of its bite, size 0 little / 1 middle / 2 big].
// The whole pack wakes together and the jar drops with the last one. Buff camps are never rolled: always the one big keeper (size 3).
export const PACKS = { big: [[1, 1, 2]], swarm: [[.2, .24, 0], [.2, .24, 0], [.2, .24, 0], [.2, .24, 0], [.2, .24, 0]], herd: [[.5, .55, 1], [.25, .27, 0], [.25, .27, 0]] };
export const PACK_KEYS = Object.keys(PACKS);
export const CAMP_R = [.55, .85, 1.2, 1.2]; // body radius by size
export const BUFF_S = { cozy: 60, buzz: 60, nimbus: 90 };

// A stat from items (tricks never stack) and buffs. b: { rally, cozy, buzz } seconds left.
export function stat(items, buffs, k, low = false) {
  let v = 0; for (const i of items) v += ITEMS[i]?.st[k] || 0;
  if (TRICK_KEYS.includes(k)) v = Math.min(v, k === 'reach' ? 1.5 : 1);
  const b = buffs || {};
  if (k === 'zip') { if (b.rally > 0) v += .25; if (b.buzz > 0) v += .15; if (b.zoom > 0) v += .45; }
  if (k === 'pep' && b.buzz > 0) v += .25;
  if (k === 'haste' && b.cozy > 0) v += .2;
  if (k === 'sap' && v && items.includes('collar') && low) v *= 2;
  return v;
}
// what an item costs you now: a big item counts the basics you already carry
export function costFor(items, k) {
  const I = ITEMS[k]; if (!I) return Infinity; if (!I.from) return I.cost;
  let c = I.cost; const have = items.slice();
  for (const f of I.from) { const i = have.indexOf(f); if (i >= 0) { have.splice(i, 1); c -= ITEMS[f].cost; } }
  return c;
}
// the bag after buying k (basics it is built from are used up), or null when it does not fit
export function bagAfter(items, k) {
  const I = ITEMS[k]; if (!I || I.t === 'seed') return items.slice();
  if (I.t === 'jungle' && items.includes(k)) return null;
  if (k === 'charm' && items.includes('charm')) return null;
  const out = items.slice(); if (I.from) for (const f of I.from) { const i = out.indexOf(f); if (i >= 0) out.splice(i, 1); }
  out.push(k); return out.length <= BAG ? out : null;
}

// ---------- the isle ----------
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export { mulberry };
// The lamp web (Kuba, 2026-11-29: the map is built for the lamps, not a lane map with lamps on it). Clearings with a lantern
// post each, joined by roads. Laid out for the blue half in 3v3 units; the red half is the same turned round (x, z) -> (-x, -z),
// and the middle (the Heart and the two bay corners) belongs to nobody. Scaled with the isle.
//   lh = a Lighthouse lamp next to home (a Lighthouse keeps it lit until it falls), near = the home ring, wing/mid = the woods
const WEB_HALF = [['L1', -28, 13, 'lh'], ['L2', -13, 28, 'lh'], ['N', -17, 17, 'near'], ['W1', -28, -3, 'wing'], ['W2', 3, 28, 'wing'], ['Q1', -14, 3, 'mid'], ['Q2', -3, 14, 'mid']];
const MID = [['HEART', 0, 0, 'heart'], ['C1', -22, -22, 'bay'], ['C2', 22, 22, 'bay']];
// roads: blue half (mirrored for red, ' marks the red copy), plus the ones across the bay
const ROADS = [['H', 'L1'], ['H', 'L2'], ['L1', 'N'], ['L2', 'N'], ['L1', 'W1'], ['L2', 'W2'], ['N', 'Q1'], ['N', 'Q2'], ['W1', 'Q1'], ['W2', 'Q2'], ['Q1', 'Q2'],
  ['Q1', 'HEART'], ['Q2', 'HEART'], ['W1', 'C1'], ['W2', 'C2']];
const CROSS = [["W1'", 'C2'], ["W2'", 'C1']];
// hedges and rocks: cover in the woods between the roads (blue half); bits that land on a road or a clearing are left out
const WALLW = [[-23, 21, -20, 24], [-34, 5, -31, 5], [-20, 10, -20, 13], [-10, 20, -13, 20], [-9, 7, -6, 9], [-23, 0, -20, -3], [-1, 23, 2, 20],
  [-31, -12, -27, -14], [-12, -9, -9, -11], [9, 33, 13, 31], [-20, -30, -16, -28], [-8, -3, -6, -6], [6, 9, 3, 6]];
const GRASSW = [[-24, 8.5, 3, 3], [-9, 23.5, 3.4, 3], [-11, 9.5, 3, 3], [-24, -12, 3.4, 3.4], [7, 17, 3.4, 3], [-31, 1, 2.4, 4], [-1, 31, 4, 2.4], [-7, -4, 2.6, 2.6]];
// wild camps sit in the woods off the roads (they no longer stand on lamps): their jars light lamps
const CAMP_LIST = [['acornip', -22.5, 6.5, ''], ['acornip', -6.5, 22.5, ''], ['fluffcoon', -17, -12, 'cozy'], ['buzzlet', 12, 17, 'buzz']];
// The 3v3 isle, redrawn (Kuba, 2026-11-29: the map was flat, open and small, camps showed from the roads). Real metres, not
// scaled: 104 m across, homes 40 m out. Everything between the roads is thick woods (blocks walking and sight), so roads
// are corridors; wild camps sit in groves hidden in the woods, each reached by two trails off the roads, with tall grass at
// the grove mouths; rock pillars ring the Heart. Mockup: https://claude.ai/artifact/V4N4TJ4XvcSTgSPbx5RFus
const ISLE3 = {
  S: 52, home: 40,
  half: [['L1', -42, 18, 'lh'], ['L2', -18, 42, 'lh'], ['N', -26, 26, 'near'], ['W1', -44, -10, 'wing'], ['W2', 10, 44, 'wing'], ['Q1', -18, 1, 'mid'], ['Q2', -1, 18, 'mid']],
  mid: [['HEART', 0, 0, 'heart'], ['C1', -33, -33, 'bay'], ['C2', 33, 33, 'bay']],
  roads: [['H', 'L1'], ['H', 'L2'], ['L1', 'N'], ['L2', 'N'], ['L1', 'W1'], ['L2', 'W2'], ['N', 'Q1'], ['N', 'Q2'], ['W1', 'Q1'], ['W2', 'Q2'],
    ['Q1', 'HEART'], ['Q2', 'HEART'], ['W1', 'C1'], ['W2', 'C2']],
  // groves (blue half): camp, spot, buff, and the two roads its trails run out to (each trail meets its road at the nearest point)
  groves: [['acornip', -32, 7, '', [['W1', 'Q1'], ['L1', 'N']]], ['acornip', -7, 32, '', [['W2', 'Q2'], ['L2', 'N']]],
    ['fluffcoon', -31, -14.5, 'cozy', [['W1', 'C1'], ['Q1', 'HEART']]], ['buzzlet', 14.5, 31, 'buzz', [['W2', 'C2'], ['Q2', 'HEART']]]],
};
// woods knobs (3v3): how far the woods keep from road and trail middles (road 3.4 = a 6.8 m corridor), glades, groves and homes
export const WOODS = { road: 3.4, trail: 1.6, glade: 2.5, heart: 10.5, grove: 5, groveBuff: 5.5, home: 12, river: 8.5, shut: { near: 20, r: 4, ring: 2.4, river: 8, road: 2.6, door: 1.3, grass: 4.6 }, yard: 3.4, lane: 1.7, grass: 7.5, pillarR: 8.5 };
const MAPS = {};

export function mapOf(size) {
  size = size === 5 ? 5 : 3;
  if (MAPS[size]) return MAPS[size];
  if (size === 3) return (MAPS[3] = isle3());
  const S = 50, f = S / 36, k = 28 * f;
  const base = { b: { x: -k, z: k }, r: { x: k, z: -k } };
  const camps = [];
  CAMP_LIST.forEach(([sp, x, z, buff]) => { camps.push({ sp, x: x * f, z: z * f, buff, side: 'b' }); camps.push({ sp, x: -x * f, z: -z * f, buff, side: 'r' }); });
  const M = { size, S, f, NG: S * 2, off: S, base, lanes: [], camps, whale: { x: 0, z: 0, y: 3.4 }, towers: [], wallPts: [], grass: [], paths: [], roads: [], bridges: [] };
  M.nearLane = (x, z) => nearLane(M, x, z);
  // Light the isle: homes are always lit; a team lights a glade that touches its light.
  const GL = []; M.glades = GL; const id = {};
  ['b', 'r'].forEach(t => { id[t === 'b' ? 'H' : "H'"] = GL.length; GL.push({ x: base[t].x, z: base[t].z, k: 'home', t, r: HOME_R }); });
  for (const [n, x, z, kk] of WEB_HALF) for (const t of ['b', 'r']) { const s = t === 'b' ? 1 : -1; id[t === 'b' ? n : n + "'"] = GL.length; GL.push({ x: x * f * s, z: z * f * s, k: kk, t, n, r: GLADE_R }); }
  for (const [n, x, z, kk] of MID) { id[n] = GL.length; GL.push({ x: x * f, z: z * f, k: kk, t: '', n, r: kk === 'heart' ? GLADE_R + 1 : GLADE_R }); }
  const adj = GL.map(() => new Set()), link = (a, b) => { const i = id[a], j = id[b]; adj[i].add(j); adj[j].add(i); };
  const red = n => n === 'HEART' ? n : n === 'C1' ? 'C2' : n === 'C2' ? 'C1' : n + "'";
  for (const [a, b] of ROADS) { link(a, b); link(red(a), red(b)); }
  for (const [a, b] of CROSS) link(a, b);
  M.adj = adj.map(a => [...a].sort((x, y) => x - y)); M.links = []; M.adj.forEach((a, i) => a.forEach(j => { if (j > i) M.links.push([i, j]); }));
  // roads run from clearing edge to clearing edge (homes from the pad's rim)
  for (const [i, j] of M.links) { const A = GL[i], B = GL[j], d = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / d, uz = (B.z - A.z) / d;
    M.roads.push({ a: { x: A.x, z: A.z }, b: { x: B.x, z: B.z }, i, j }); M.paths.push([[A.x + ux * A.r * .5, A.z + uz * A.r * .5], [B.x - ux * B.r * .5, B.z - uz * B.r * .5]]); }
  // one Lighthouse per Lighthouse lamp, beside the post on the home side
  GL.forEach((q, gi) => { if (q.k !== 'lh') return; const b = base[q.t], d = Math.hypot(b.x - q.x, b.z - q.z);
    M.towers.push({ team: q.t, lane: q.n === 'L1' ? 0 : 1, tier: 0, s: 0, g: gi, x: q.x, z: q.z }); }); // the Lookout stands in the middle of its lamp circle (Kuba) and carries the lamp
  const segs = WALLW.flatMap(w => [w, [-w[0], -w[1], -w[2], -w[3]]]);
  for (const [x1, z1, x2, z2] of segs) {
    const len = Math.hypot(x2 - x1, z2 - z1) * f, n = Math.max(1, Math.round(len / 1.5));
    for (let i = 0; i <= n; i++) {
      const x = (x1 + (x2 - x1) * i / n) * f, z = (z1 + (z2 - z1) * i / n) * f;
      if (nearLane(M, x, z) < 3.2 || Math.abs(x - z) < 5 || GL.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1.6) || camps.some(c => Math.hypot(c.x - x, c.z - z) < 3.5) || !inIsle(M, x, z)) continue;
      M.wallPts.push([+x.toFixed(2), +z.toFixed(2)]);
    }
  }
  for (const [x, z, w, d] of GRASSW) [[x, z], [-x, -z]].forEach(([gx, gz]) => M.grass.push({ x: gx * f, z: gz * f, w: w * f, d: d * f }));
  placeBuilds(M);
  return (MAPS[5] = finish(M));
}
// glades, their links and roads, and a Lighthouse by each Lighthouse lamp, from a layout in metres
function web(M, half, mid, roads, cross) {
  const GL = []; M.glades = GL; const id = {}, base = M.base;
  ['b', 'r'].forEach(t => { id[t === 'b' ? 'H' : "H'"] = GL.length; GL.push({ x: base[t].x, z: base[t].z, k: 'home', t, r: HOME_R }); });
  for (const [n, x, z, kk] of half) for (const t of ['b', 'r']) { const s = t === 'b' ? 1 : -1; id[t === 'b' ? n : n + "'"] = GL.length; GL.push({ x: x * s, z: z * s, k: kk, t, n, r: GLADE_R }); }
  for (const [n, x, z, kk] of mid) { id[n] = GL.length; GL.push({ x, z, k: kk, t: '', n, r: kk === 'heart' ? GLADE_R + 1 : GLADE_R }); }
  const adj = GL.map(() => new Set()), link = (a, b) => { const i = id[a], j = id[b]; adj[i].add(j); adj[j].add(i); };
  const red = n => n === 'HEART' ? n : n === 'C1' ? 'C2' : n === 'C2' ? 'C1' : n + "'";
  for (const [a, b] of roads) { link(a, b); link(red(a), red(b)); }
  for (const [a, b] of cross) link(a, b);
  M.adj = adj.map(a => [...a].sort((x, y) => x - y)); M.links = []; M.adj.forEach((a, i) => a.forEach(j => { if (j > i) M.links.push([i, j]); }));
  for (const [i, j] of M.links) { const A = GL[i], B = GL[j], d = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / d, uz = (B.z - A.z) / d;
    M.roads.push({ a: { x: A.x, z: A.z }, b: { x: B.x, z: B.z }, i, j }); M.paths.push([[A.x + ux * A.r * .5, A.z + uz * A.r * .5], [B.x - ux * B.r * .5, B.z - uz * B.r * .5]]); }
  GL.forEach((q, gi) => { if (q.k !== 'lh') return; const b = base[q.t], d = Math.hypot(b.x - q.x, b.z - q.z);
    M.towers.push({ team: q.t, lane: q.n === 'L1' ? 0 : 1, tier: 0, s: 0, g: gi, x: q.x, z: q.z }); }); // the Lookout stands in the middle of its lamp circle (Kuba) and carries the lamp
  return { id, red };
}
const segDist = (x, z, a, b) => { const ax = b.x - a.x, az = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * ax + (z - a.z) * az) / (ax * ax + az * az))); return Math.hypot(x - a.x - ax * t, z - a.z - az * t); };
function isle3() {
  const L = ISLE3, S = L.S, k = L.home, W = WOODS;
  const base = { b: { x: -k, z: k }, r: { x: k, z: -k } };
  const M = { size: 3, S, f: 1, NG: S * 2, off: S, base, lanes: [], camps: [], whale: { x: 0, z: 0, y: 3.4 }, towers: [], wallPts: [], grass: [], paths: [], roads: [], bridges: [], wood: [], groves: [] };
  M.nearLane = (x, z) => nearLane(M, x, z);
  const { id, red } = web(M, L.half, L.mid, L.roads, CROSS);
  // groves: a camp each, two trails out to the roads, tall grass where the trails leave the grove
  const at = (a, b, x, z) => { const A = M.glades[id[a]], B = M.glades[id[b]], ax = B.x - A.x, az = B.z - A.z, t = Math.max(.2, Math.min(.8, ((x - A.x) * ax + (z - A.z) * az) / (ax * ax + az * az)));
    return { x: +(A.x + ax * t).toFixed(2), z: +(A.z + az * t).toFixed(2) }; };
  for (const [sp, x, z, buff, doors] of L.groves) for (const side of ['b', 'r']) {
    const s = side === 'b' ? 1 : -1, g = { x: x * s, z: z * s, side, r: buff ? W.groveBuff : W.grove };
    if (Math.abs(x - z) < W.shut.near) { g.shut = 1; g.r = W.shut.r; } // a grove by the river: smaller, and closed all the way round (below)
    g.trails = doors.map(([a, b]) => side === 'b' ? at(a, b, g.x, g.z) : at(red(a), red(b), g.x, g.z));
    M.groves.push(g); M.camps.push({ sp, x: g.x, z: g.z, buff, side });
    for (const t of g.trails) { const dx = t.x - g.x, dz = t.z - g.z, d = Math.hypot(dx, dz); const gd = g.shut ? g.r + W.shut.ring / 2 : W.grass, gw = g.shut ? W.shut.grass : 3.4; M.grass.push({ x: +(g.x + dx / d * gd).toFixed(2), z: +(g.z + dz / d * gd).toFixed(2), w: gw, d: gw }); }
  }
  const trailD = (x, z) => { let b = 1e9; for (const g of M.groves) for (const t of g.trails) b = Math.min(b, segDist(x, z, g, t)); return b; };
  // rock pillars round the Heart, in the gaps between its roads
  for (const deg of [17, 73, 135, 197, 253, 315]) { const a = deg * Math.PI / 180, x = +(Math.cos(a) * W.pillarR).toFixed(2), z = +(Math.sin(a) * W.pillarR).toFixed(2);
    if (Math.abs(x - z) < 2 || nearLane(M, x, z) < 2.6) continue; M.wallPts.push([x, z]); }
  placeBuilds(M);
  // the woods: every tree spot that is on the isle and off the bay, roads, trails, glades, groves and homes
  for (let x = -S + .5; x < S; x++) for (let z = -S + .5; z < S; z++) {   // 1 m cells
    if (!inIsle(M, x, z) || Math.abs(x - z) < W.river) continue;
    if (nearLane(M, x, z) < W.road || trailD(x, z) < W.trail) continue;
    if (M.glades.some(q => Math.hypot(q.x - x, q.z - z) < (q.k === 'heart' ? W.heart : q.k === 'home' ? W.home : q.r + W.glade))) continue;
    if (M.groves.some(g => Math.hypot(g.x - x, g.z - z) < g.r)) continue;
    // a structure stands in a clearing of its own, joined to its glade by an open lane (you can always walk up to it)
    if (M.builds.some(b => Math.hypot(b.x - x, b.z - z) < W.yard || segDist(x, z, b, M.glades[b.g]) < W.lane)) continue;
    M.wood.push([x, z]);
  }
  // the groves by the river are closed all the way round (Kuba: those camps are reached only through the tall grass, not from the
  // river): a ring of trees, open only where the two trails leave. The river bank and a road pass close by, so the ring may
  // stand a little nearer to both than other trees do.
  const ring = new Set();
  { const has = new Set(M.wood.map(([x, z]) => x + ',' + z));
    for (const g of M.groves) { if (!g.shut) continue; const R = g.r + W.shut.ring;
      for (let x = Math.floor(g.x - R) - .5; x < g.x + R + 1; x++) for (let z = Math.floor(g.z - R) - .5; z < g.z + R + 1; z++) {
        const d = Math.hypot(g.x - x, g.z - z), k = x + ',' + z;
        if (has.has(k) || d < g.r || d >= R || !inIsle(M, x, z) || Math.abs(x - z) < W.shut.river || nearLane(M, x, z) < W.shut.road) continue;
        if (g.trails.some(t => segDist(x, z, g, t) < W.shut.door) || M.glades.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1)) continue;
        has.add(k); ring.add(k); M.wood.push([x, z]); } } }
  // no slivers: a tree spot with fewer than three wooded neighbours is dropped, so the woods have clean edges and what
  // looks like a gap is a gap
  for (let pass = 0; pass < 2; pass++) { const has = new Set(M.wood.map(([x, z]) => x + ',' + z));
    M.wood = M.wood.filter(([x, z]) => { let n = 0; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if ((dx || dz) && has.has((x + dx) + ',' + (z + dz))) n++; return n >= 3 || ring.has(x + ',' + z); }); }
  return finish(M);
}
// where each lamp structure stands: just outside its glade, in the direction furthest from every road (and on dry land),
// in a small clearing of its own (Kuba: buildings never on the roads)
function placeBuilds(M) {
  M.builds = [];
  M.glades.forEach((q, g) => { const k = buildOn(q.k); if (!k) return; let best = null;
    for (const d of [q.r + 1.6, q.r + 2.4, q.r + 3.2]) for (let a = 0; a < 48; a++) { const an = a / 48 * Math.PI * 2, x = q.x + Math.cos(an) * d, z = q.z + Math.sin(an) * d;
      if (!inIsle(M, x - 1.5, z - 1.5) || !inIsle(M, x + 1.5, z + 1.5) || Math.abs(x - z) / Math.SQRT2 < 6) continue;
      const v = nearLane(M, x, z) - d * .15; if (!best || v > best.v) best = { v, x: +x.toFixed(2), z: +z.toFixed(2) }; }
    if (best) M.builds.push({ g, k, x: best.x, z: best.z, face: Math.atan2(q.x - best.x, q.z - best.z) }); });
}
function finish(M) {
  const S = M.S, base = M.base;
  // walking grid (1 m cells): off the isle, walls, Lighthouses and Beacons are blocked; sight grid: walls only
  const N = M.NG, G = new Uint8Array(N * N), V = new Uint8Array(N * N);
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) if (!inIsle(M, ix - S + .5, iz - S + .5)) G[iz * N + ix] = 1;
  const stamp = (arr, x, z, r) => { for (let iz = Math.floor(z - r + S); iz <= Math.ceil(z + r + S); iz++) for (let ix = Math.floor(x - r + S); ix <= Math.ceil(x + r + S); ix++) {
    if (ix < 0 || iz < 0 || ix >= N || iz >= N) continue; if (Math.hypot(ix - S + .5 - x, iz - S + .5 - z) < r) arr[iz * N + ix] = 1; } };
  M.wallPts.forEach(([x, z]) => { stamp(G, x, z, 1.45); stamp(V, x, z, 1.1); });
  (M.wood || []).forEach(([x, z]) => { stamp(G, x, z, .6); stamp(V, x, z, .6); });
  M.towers.forEach(t => stamp(G, t.x, t.z, 1.9));
  (M.builds || []).forEach(b => stamp(G, b.x, b.z, 1.3)); // you walk round a structure, not through it
  ['b', 'r'].forEach(tm => stamp(G, base[tm].x, base[tm].z, 3.8));
  // Kuba (2026-11-30): nothing built is walked through: lamp posts, the Heart shrine and the acorn stalls are solid too
  (M.glades || []).forEach(q => { if (q.k !== 'home') stamp(G, q.x, q.z, q.k === 'heart' ? 2.4 : 1); });
  ['b', 'r'].forEach(tm => { const sg = tm === 'b' ? 1 : -1; stamp(G, base[tm].x + 6 * sg, base[tm].z - 6.5 * sg, 1.5); }); // the stalls (M.stall below)
  M.grid = G; M.wallg = V;
  // cells off the main roads (trails, groves, camp clearings): parades are told to keep to the roads (Kuba), so their paths pay dearly for these
  const OFF = new Uint8Array(N * N); if (M.roads.length) for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) { const x = ix - S + .5, z = iz - S + .5;
    if (nearLane(M, x, z) > 3.5 && !(M.glades || []).some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1.5) && Math.hypot(x - base.b.x, z - base.b.z) > 9 && Math.hypot(x - base.r.x, z - base.r.z) > 9) OFF[iz * N + ix] = 1; }
  M.offroad = OFF;
  // where each team's home stall and spawn spots are
  M.spawn = tm => { const b = base[tm], sg = tm === 'b' ? 1 : -1; return { x: b.x + 5.5 * sg, z: b.z - 1.5 * sg }; };
  M.stall = tm => { const b = base[tm], sg = tm === 'b' ? 1 : -1; return { x: b.x + 6 * sg, z: b.z - 6.5 * sg }; };
  return M;
}

export function nearLane(M, x, z) { // distance to the nearest road
  let best = 1e9;
  for (const g of M.roads) { const ax = g.b.x - g.a.x, az = g.b.z - g.a.z, t = Math.max(0, Math.min(1, ((x - g.a.x) * ax + (z - g.a.z) * az) / (ax * ax + az * az))); best = Math.min(best, Math.hypot(x - g.a.x - ax * t, z - g.a.z - az * t)); }
  return best;
}
export function inIsle(M, x, z) {
  const S = M.S, lim = S - 1.2; if (Math.abs(x) > lim || Math.abs(z) > lim) return false;
  const c = S - S * .35, r = S * .35 - 1.2, ex = Math.abs(x) - c, ez = Math.abs(z) - c;
  return !(ex > 0 && ez > 0 && Math.hypot(ex, ez) > r);
}
// a tall-grass patch hides what stands in its rounded blob: an ellipse over the patch's w x d with the same area as the old square
export const GRASS_K = 1.27;
export const inGrass = (g, x, z, k = GRASS_K) => ((x - g.x) / (g.w / 2)) ** 2 + ((z - g.z) / (g.d / 2)) ** 2 < k;
export function grassAt(M, x, z) { for (let i = 0; i < M.grass.length; i++) if (inGrass(M.grass[i], x, z)) return i; return -1; }
export function blocked(M, x, z) { const ix = Math.floor(x + M.off), iz = Math.floor(z + M.off); if (ix < 0 || iz < 0 || ix >= M.NG || iz >= M.NG) return true; return M.grid[iz * M.NG + ix] === 1; }
export function los(M, ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .4); for (let i = 1; i <= n; i++) if (blocked(M, ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; }
// can a hero at (ax, az) see (bx, bz)? walls block sight (not Lookouts)
export function sight(M, ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .7), N = M.NG, o = M.off;
  for (let i = 1; i < n; i++) { const ix = Math.floor(ax + (bx - ax) * i / n + o), iz = Math.floor(az + (bz - az) * i / n + o); if (M.wallg[iz * N + ix]) return false; }
  return true;
}
export function nearestFree(M, x, z) {
  if (!blocked(M, x, z)) return [x, z];
  for (let r = .5; r < 16; r += .5) for (let a = 0; a < 16; a++) { const nx = x + Math.cos(a / 16 * 6.283) * r, nz = z + Math.sin(a / 16 * 6.283) * r; if (!blocked(M, nx, nz)) return [nx, nz]; }
  return [x, z];
}
// A walk from (ax, az) to (bx, bz): grid A* (8 ways, no corner cutting), then pulled tight with line of sight.
export function findPath(M, ax, az, bx, bz, roads = false) { // roads: keep to the main roads (parades)
  [bx, bz] = nearestFree(M, bx, bz);
  const OFF = roads && M.offroad, sl = OFF ? (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0)); for (let k = 1; k < n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; if (OFF[Math.floor(z + M.off) * M.NG + Math.floor(x + M.off)]) return false; } return true; } : () => true;
  if (los(M, ax, az, bx, bz) && sl(ax, az, bx, bz)) return [[bx, bz]];
  const N = M.NG, o = M.off, GR = M.grid;
  let [sx, sz] = blocked(M, ax, az) ? nearestFree(M, ax, az) : [ax, az];
  const sI = Math.floor(sz + o) * N + Math.floor(sx + o), gI = Math.floor(bz + o) * N + Math.floor(bx + o);
  const g = new Float32Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), closed = new Uint8Array(N * N), heap = [];
  const gx = gI % N, gz = (gI / N) | 0;
  const hf = i => { const dx = Math.abs(i % N - gx), dz = Math.abs(((i / N) | 0) - gz); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
  const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  g[sI] = 0; push(hf(sI), sI); let found = false, steps = 0;
  while (heap.length && steps++ < 9000) {
    const [, i] = pop(); if (closed[i]) continue; closed[i] = 1; if (i === gI) { found = true; break; }
    const x = i % N, z = (i / N) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue; const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue; const j = nz * N + nx;
      if (GR[j] || closed[j]) continue; if (dx && dz && (GR[z * N + nx] || GR[nz * N + x])) continue;
      const ng = g[i] + (dx && dz ? 1.414 : 1) * (OFF && OFF[j] ? 9 : 1); if (ng < g[j]) { g[j] = ng; from[j] = i; push(ng + hf(j), j); }
    }
  }
  // no way there (walled in, or too far): walk to the reachable spot nearest to it, never straight into the walls
  let eI = gI; if (!found) { let bh = 1e9; eI = sI; for (let i = 0; i < N * N; i++) if (closed[i]) { const h = hf(i); if (h < bh) { bh = h; eI = i; } } bx = eI % N - o + .5; bz = ((eI / N) | 0) - o + .5; if (eI === sI) return [[ax, az]]; }
  const cells = []; for (let i = eI; i !== -1 && i !== sI; i = from[i]) cells.push(i); cells.reverse();
  const pts = cells.map(i => [i % N - o + .5, ((i / N) | 0) - o + .5]); if (pts.length) pts[pts.length - 1] = [bx, bz]; else pts.push([bx, bz]);
  const out = []; let cx = ax, cz = az, k = 0;
  while (k < pts.length) { let far = k; for (let m = pts.length - 1; m > k; m--) if (los(M, cx, cz, pts[m][0], pts[m][1]) && sl(cx, cz, pts[m][0], pts[m][1])) { far = m; break; } out.push(pts[far]); cx = pts[far][0]; cz = pts[far][1]; k = far + 1; }
  return out;
}
// one step with wall sliding; returns false when stuck
export function stepTo(M, p, dx, dz, dist) {
  const nx = p.x + dx * dist, nz = p.z + dz * dist;
  if (!blocked(M, nx, nz)) { p.x = nx; p.z = nz; return true; }
  if (!blocked(M, nx, p.z)) { p.x = nx; return true; }
  if (!blocked(M, p.x, nz)) { p.z = nz; return true; }
  return false;
}
// where a moving power ends: dashes stop at walls, leaps fly over them and land on the nearest free spot short of the aim
export function moveEnd(M, kind, x, z, tx, tz) {
  const spec = AB[kind]; let dx = tx - x, dz = tz - z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  const len = kind === 'dash' || kind === 'hopback' ? spec.r : Math.min(spec.r, d);
  if (kind === 'hopback') { dx = -dx; dz = -dz; }
  if (kind === 'leap' || kind === 'blink') {
    let ex = x + dx * len, ez = z + dz * len;
    for (let i = 0; i < 30 && blocked(M, ex, ez); i++) { ex -= dx * .35; ez -= dz * .35; }
    return { x: ex, z: ez, dx, dz };
  }
  const p = { x, z }; let left = len;
  while (left > 0) { const st = Math.min(.25, left); if (!stepTo(M, p, dx, dz, st)) break; left -= st; }
  return { x: p.x, z: p.z, dx, dz };
}
export const BLINK_TIME = .12, DASH_SPD = { dash: 22, hopback: 18, leap: 20 };
