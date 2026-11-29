// The pictures on the hub's game cards and the icons on the Today tiles (SVG strings).
// Sky, clouds and sea are tagged (artsky, artcloud, artsea, artstars) so style.css can repaint them at night through the --art-* variables.
import { cardHtml } from './games/hotpot/cards.js';
import { pieceShape } from './games/chess/glyphs.js';

const ink = '#3b2219';

// Hot Pot card: three ingredient cards fanned on the red table.
export const hotpotArt = () => cardHtml(0, { w: 48 }) + cardHtml(40, { w: 54 }) + cardHtml(64, { w: 48 });

// Three marbles tumbling down a ramp, for the Marble Rush card.
export function marbleArt() {
  const ball = (x, y, r, c, d) => `<g class="roll" style="--d:${d}s;transform-origin:${x}px ${y}px">
    <circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${ink}" stroke-width="3"/>
    <path d="M${x - r * .7} ${y + r * .3}q${r * .5} ${-r * .9} ${r * 1.3} ${-r * .8}" fill="none" stroke="#fff" stroke-width="${r * .22}" stroke-linecap="round" opacity=".7"/>
    <circle cx="${x - r * .34}" cy="${y - r * .38}" r="${r * .14}" fill="#fff" opacity=".85"/></g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Three coloured marbles rolling down a ramp">
  <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="62" r="1.5"/><circle cx="18" cy="70" r="1.2"/><circle cx="150" cy="40" r="1.1"/><circle cx="84" cy="10" r="1.2"/></g><path d="M196 30l14-8 16 4 8 10-10 8h-24z" class="artcloud" fill="#fff"/><path d="M14 112l10-6 12 3 6 7-7 5H18z" class="artcloud" fill="#fff"/>
  <circle cx="116" cy="22" r="7" fill="#ffb547"/><circle cx="278" cy="36" r="6" fill="#ff8fab"/><circle cx="168" cy="16" r="5" fill="#7ed3b2"/>
  <path d="M-10 66L330 132v30H-10z" fill="#f6e3c5" stroke="${ink}" stroke-width="3"/>
  <path d="M-10 54L330 120" stroke="#e5543b" stroke-width="12" stroke-linecap="round"/><path d="M-10 54L330 120" stroke="${ink}" stroke-width="3" fill="none" transform="translate(0 -7)"/><path d="M-10 54L330 120" stroke="${ink}" stroke-width="3" fill="none" transform="translate(0 7)"/>
  <circle cx="198" cy="92" r="8" fill="#7ed3b2" stroke="${ink}" stroke-width="3"/>
  ${ball(70, 46, 24, '#ff8fab', 0)}${ball(150, 66, 20, '#ffb547', .25)}${ball(248, 78, 26, '#9aa8ff', .5)}</svg>`;
}

// A tiny tilted board with a ladder and a smiling snake, for the Snakes & Ladders card.
export function laddersArt() {
  const cols = ['#fff4e2', '#ffd9c2', '#d8f0e2', '#ffe9a8', '#e6defc'];
  let tiles = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
    tiles += `<rect x="${c * 34}" y="${r * 30}" width="34" height="30" fill="${(r + c) % 2 ? cols[0] : cols[1 + (r + (c >> 1)) % 4]}" stroke="#3b221933" stroke-width="1.5"/>`;
  }
  const rungs = [0, 1, 2, 3, 4, 5].map(i => { const t = (i + .5) / 6, x = 46 + t * 70, y = 108 - t * 84; return `<path d="M${x - 9} ${y - 5}L${x + 9} ${y + 5}" stroke="#f0c27a" stroke-width="4" stroke-linecap="round"/>`; }).join('');
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A little board with a wooden ladder and a smiling green snake">
  <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="62" r="1.5"/><circle cx="18" cy="70" r="1.2"/><circle cx="150" cy="40" r="1.1"/><circle cx="84" cy="10" r="1.2"/></g><path d="M196 30l14-8 16 4 8 10-10 8h-24z" class="artcloud" fill="#fff"/><path d="M14 112l10-6 12 3 6 7-7 5H18z" class="artcloud" fill="#fff"/>
  
  <g transform="translate(42 16) skewX(-8) scale(.88)">
    <rect x="-6" y="-6" width="284" height="132" rx="10" fill="#c4885a" stroke="${ink}" stroke-width="3.4"/>
    ${tiles}
    <path d="M40 112L106 18M58 120L124 26" stroke="#c98b4f" stroke-width="6" stroke-linecap="round"/>${rungs}
    <path d="M232 22c-40 6-10 30-46 38s-8 34-44 44" fill="none" stroke="#3f8f4a" stroke-width="15" stroke-linecap="round"/>
    <path d="M232 22c-40 6-10 30-46 38s-8 34-44 44" fill="none" stroke="#7ed37a" stroke-width="10" stroke-linecap="round" stroke-dasharray="10 9"/>
    <ellipse cx="238" cy="21" rx="15" ry="12" fill="#7ed37a" stroke="${ink}" stroke-width="3"/>
    <circle cx="234" cy="17" r="3" fill="${ink}"/><circle cx="244" cy="17" r="3" fill="${ink}"/>
    <path d="M235 25q4 3 8 0" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
    <path d="M252 23l9 1m-9-1l8 4" stroke="#e5543b" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="200" cy="98" r="11" fill="#ffb547" stroke="${ink}" stroke-width="3"/><circle cx="196" cy="96" r="1.8" fill="${ink}"/><circle cx="204" cy="96" r="1.8" fill="${ink}"/>
  </g></svg>`;
}

// Three fanned cards and a few chips on green felt, for the Texas Hold'em card.
export function pokerArt() {
  const suit = {
    h: ['#d8402a', 'M12 21.5S3 15.8 3 9.6A4.9 4.9 0 0 1 12 6.8a4.9 4.9 0 0 1 9 2.8c0 6.2-9 11.9-9 11.9z'],
    s: ['#3b2219', 'M12 1.8s8.6 6.4 8.6 11.5a4.3 4.3 0 0 1-7.4 3l1.3 5.2h-5l1.3-5.2a4.3 4.3 0 0 1-7.4-3C3.4 8.2 12 1.8 12 1.8z'],
    d: ['#d8402a', 'M12 1.8l7.6 10.2L12 22.2 4.4 12z'],
  };
  const card = (x, y, rot, r, s, d) => `<g class="fan" style="--d:${d}s;transform-origin:${x + 30}px ${y + 84}px"><g transform="rotate(${rot} ${x + 30} ${y + 84})">
    <rect x="${x}" y="${y}" width="60" height="84" rx="9" fill="#fff8ec" stroke="${ink}" stroke-width="3"/>
    <text x="${x + 8}" y="${y + 24}" font-family="Rubik, Nunito, sans-serif" font-weight="700" font-size="22" fill="${suit[s][0]}">${r}</text>
    <path d="${suit[s][1]}" fill="${suit[s][0]}" transform="translate(${x + 22} ${y + 36}) scale(1.45)"/></g></g>`;
  const chip = (x, y, c, e) => `<ellipse cx="${x}" cy="${y + 5}" rx="17" ry="7" fill="#00000044"/><ellipse cx="${x}" cy="${y}" rx="17" ry="7" fill="${c}" stroke="${ink}" stroke-width="2.5"/><ellipse cx="${x}" cy="${y}" rx="8" ry="3.2" fill="none" stroke="${e}" stroke-width="2" stroke-dasharray="3 2"/>`;
  const stack = (x, y, n, c, e) => Array.from({ length: n }, (_, i) => chip(x, y - i * 6, c, e)).join('');
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Three playing cards fanned out next to stacks of chips on a green table">
  <rect width="320" height="150" fill="#2b7a5e"/>
  <ellipse cx="160" cy="160" rx="210" ry="96" fill="#3f9c7a"/>
  <ellipse cx="160" cy="160" rx="176" ry="74" fill="none" stroke="#fff4e255" stroke-width="3" stroke-dasharray="10 8"/>
  ${card(92, 34, -16, 'A', 'h', 0)}${card(130, 26, 0, 'K', 's', .2)}${card(168, 34, 16, 'Q', 'd', .4)}
  ${stack(54, 118, 4, '#ff8fab', '#fff4e2')}${stack(86, 128, 2, '#7ed3b2', '#fff4e2')}${stack(262, 120, 5, '#3b2219', '#ffb547')}${stack(234, 132, 2, '#9b6fd6', '#fff4e2')}</svg>`;
}

// Blackjack card: an ace and a jack (21) on blue felt, a gold "21" badge and the bet in front.
export function bjArt() {
  const suit = {
    h: ['#d8402a', 'M12 21.5S3 15.8 3 9.6A4.9 4.9 0 0 1 12 6.8a4.9 4.9 0 0 1 9 2.8c0 6.2-9 11.9-9 11.9z'],
    s: ['#3b2219', 'M12 1.8s8.6 6.4 8.6 11.5a4.3 4.3 0 0 1-7.4 3l1.3 5.2h-5l1.3-5.2a4.3 4.3 0 0 1-7.4-3C3.4 8.2 12 1.8 12 1.8z'],
  };
  const card = (x, y, rot, r, s, d) => `<g class="fan" style="--d:${d}s;transform-origin:${x + 30}px ${y + 84}px"><g transform="rotate(${rot} ${x + 30} ${y + 84})">
    <rect x="${x}" y="${y}" width="60" height="84" rx="9" fill="#fff8ec" stroke="${ink}" stroke-width="3"/>
    <text x="${x + 8}" y="${y + 24}" font-family="Rubik, Nunito, sans-serif" font-weight="700" font-size="22" fill="${suit[s][0]}">${r}</text>
    <path d="${suit[s][1]}" fill="${suit[s][0]}" transform="translate(${x + 22} ${y + 36}) scale(1.45)"/></g></g>`;
  const chip = (x, y, c, e) => `<ellipse cx="${x}" cy="${y + 5}" rx="17" ry="7" fill="#00000044"/><ellipse cx="${x}" cy="${y}" rx="17" ry="7" fill="${c}" stroke="${ink}" stroke-width="2.5"/><ellipse cx="${x}" cy="${y}" rx="8" ry="3.2" fill="none" stroke="${e}" stroke-width="2" stroke-dasharray="3 2"/>`;
  const stack = (x, y, n, c, e) => Array.from({ length: n }, (_, i) => chip(x, y - i * 6, c, e)).join('');
  const burst = Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2, r = i % 2 ? 23 : 30; return `${(222 + Math.cos(a) * r).toFixed(1)},${(52 + Math.sin(a) * r).toFixed(1)}`; }).join(' ');
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="An ace and a jack making 21 on a blue table, with a gold 21 badge and stacks of chips">
  <rect width="320" height="150" fill="#2a5f93"/>
  <ellipse cx="160" cy="164" rx="214" ry="100" fill="#3f86b8"/>
  <ellipse cx="160" cy="164" rx="180" ry="78" fill="none" stroke="#fff4e255" stroke-width="3" stroke-dasharray="10 8"/>
  ${card(98, 30, -9, 'A', 's', 0)}${card(140, 30, 9, 'J', 'h', .25)}
  <polygon points="${burst}" fill="#ffb547" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
  <text x="222" y="61" text-anchor="middle" font-family="Rubik, Nunito, sans-serif" font-weight="700" font-size="25" fill="${ink}">21</text>
  ${stack(62, 122, 4, '#7ed3b2', '#fff4e2')}${stack(94, 132, 2, '#ff8fab', '#fff4e2')}${stack(252, 126, 3, '#3b2219', '#ffb547')}</svg>`;
}

// Ludo card: the cross-shaped board from above with a few chunky pawns and a die.
export function ludoArt() {
  const cols = ['#ff6b6b', '#4db5ff', '#ffc93c', '#5fd08a'], u = 9, o = `stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"`;
  let cells = '';
  for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) {
    const arm = (c > 5 && c < 9) || (r > 5 && r < 9); if (!arm || (c > 5 && c < 9 && r > 5 && r < 9)) continue;
    const lane = r === 7 ? (c < 6 && c > 0 ? 0 : c > 8 && c < 14 ? 2 : -1) : c === 7 ? (r < 6 && r > 0 ? 1 : r > 8 && r < 14 ? 3 : -1) : -1;
    const start = c === 1 && r === 6 ? 0 : c === 8 && r === 1 ? 1 : c === 13 && r === 8 ? 2 : c === 6 && r === 13 ? 3 : -1;
    cells += `<rect x="${c * u}" y="${r * u}" width="${u}" height="${u}" fill="${lane >= 0 ? cols[lane] : start >= 0 ? cols[start] : (r + c) % 2 ? '#f3e0c6' : '#e8cfae'}" stroke="#3b221944" stroke-width="1"/>`;
  }
  const yard = (x, y, c) => `<rect x="${x + 3}" y="${y + 3}" width="48" height="48" rx="5" fill="${c}" ${o}/><rect x="${x + 13}" y="${y + 13}" width="28" height="28" rx="3" fill="#fff4e2"/>`;
  const pawn = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" ${o}><path d="M-11 0h22v6h-22zM-7 0l4-16h6l4 16zM0-31l8 6-3 9h-10l-3-9z" fill="${c}"/></g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A Ludo board with coloured corners, chunky pawns and a die">
  <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="62" r="1.5"/><circle cx="18" cy="70" r="1.2"/><circle cx="150" cy="40" r="1.1"/><circle cx="84" cy="10" r="1.2"/></g><path d="M196 30l14-8 16 4 8 10-10 8h-24z" class="artcloud" fill="#fff"/>
  <circle cx="48" cy="26" r="6" fill="#ffc93c"/><circle cx="270" cy="126" r="6" fill="#5fd08a"/><circle cx="268" cy="22" r="5" fill="#ff6b6b"/>
  <g transform="translate(92 6) rotate(-6 68 68)">
    <rect x="-5" y="-5" width="145" height="145" rx="9" fill="#7a4a2b" ${o}/>
    ${yard(0, 0, cols[0])}${yard(81, 0, cols[1])}${yard(81, 81, cols[2])}${yard(0, 81, cols[3])}${cells}
    <path d="M54 54l13.5 13.5L54 81z" fill="${cols[0]}"/><path d="M54 54h27L67.5 67.5z" fill="${cols[1]}"/><path d="M81 54v27L67.5 67.5z" fill="${cols[2]}"/><path d="M54 81h27L67.5 67.5z" fill="${cols[3]}"/>
    <rect x="54" y="54" width="27" height="27" fill="none" stroke="${ink}" stroke-width="2"/>
  </g>
  ${pawn(58, 112, cols[0], 1.25)}${pawn(196, 66, cols[2], .8)}${pawn(126, 46, cols[1], .7)}${pawn(152, 118, cols[3], .85)}
  <g transform="translate(262 84) rotate(12)" ${o}><rect x="-17" y="-17" width="34" height="34" rx="5" fill="#fff8ec"/><g fill="${ink}" stroke="none"><rect x="-11" y="-11" width="6" height="6"/><rect x="5" y="-11" width="6" height="6"/><rect x="-3" y="-3" width="6" height="6"/><rect x="-11" y="5" width="6" height="6"/><rect x="5" y="5" width="6" height="6"/></g></g></svg>`;
}

// Pet Farm card: a low-poly island with a farmhouse and a Mossbun.
export function farmArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="62" r="1.5"/><circle cx="18" cy="70" r="1.2"/><circle cx="150" cy="40" r="1.1"/><circle cx="84" cy="10" r="1.2"/></g>
    <path d="M36 40l14-8 16 4 8 10-10 8H44z" class="artcloud" fill="#fff"/><path d="M236 28l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <path d="M0 122h320v28H0z" class="artsea" fill="#7fcdf0"/>
    <path d="M30 104l40-22h190l34 22-40 26H74z" fill="#8fd16a" ${o}/>
    <path d="M30 104l44 26h180l40-26v10l-40 26H74l-44-26z" fill="#b98a5e" ${o}/>
    <g ${o}><path d="M196 92V62h54v30z" fill="#f4e3c1"/><path d="M188 64l35-24 35 24z" fill="#d9584e"/><path d="M216 92V74h14v18z" fill="#8a5a3c"/><path d="M236 70h9v9h-9z" fill="#bfe6fb"/></g>
    <g ${o}><path d="M278 96V84" fill="none"/><path d="M266 86l12-22 12 22z" fill="#4a9a45"/></g>
    <g ${o}><path d="M70 58l4-26 9 2 1 24zM96 58l1-24 9-2 4 26z" fill="#f7ecd0"/>
      <path d="M52 86l8-20 18-10h24l18 10 8 20-8 20-18 10H78l-18-10z" fill="#f7ecd0"/>
      <path d="M58 72l6-8 14-8h24l14 8 6 8-10 2-8-6-10 6-8-6-10 6-8-6z" fill="#5fb04a"/></g>
    <path d="M74 86l5-4 5 4-5 4zM96 86l5-4 5 4-5 4z" fill="#2b2230"/><path d="M85 96l5 4 5-4" fill="none" stroke="#2b2230" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M62 96h8v5h-8zM110 96h8v5h-8z" fill="#ff8a9a" opacity=".7"/>
  </svg>`;
}

// Tower Stack card: a leaning tower of toy blocks on a sky island, with one more block coming down on a balloon.
export function stackArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const cols = ['#ff8fab', '#ffb547', '#7ed3b2', '#9aa8ff', '#ff7a59', '#c8e66b'], off = [0, 5, -3, 7, 12];
  // an isometric-ish block: front face plus a lighter top
  const blk = (x, y, c) => `<path d="M${x} ${y}h52v15h-52z" fill="${c}" ${o}/><path d="M${x} ${y}l9-7h52l-9 7z" fill="#fff" fill-opacity=".45" ${o}/><path d="M${x + 52} ${y}l9-7v15l-9 7z" fill="#3b2219" fill-opacity=".22" ${o}/>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A wobbly tower of coloured blocks with another block floating down on a balloon">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="62" r="1.5"/><circle cx="18" cy="70" r="1.2"/><circle cx="150" cy="40" r="1.1"/><circle cx="84" cy="10" r="1.2"/></g>
    <path d="M30 44l14-8 16 4 8 10-10 8H38z" class="artcloud" fill="#fff"/><path d="M246 34l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/><path d="M262 104l10-5 12 3 5 7-7 5h-15z" class="artcloud" fill="#fff"/>
    <path d="M0 128h320v22H0z" class="artsea" fill="#7fcdf0"/>
    <path d="M70 124l30-12h110l30 12-34 16h-102z" fill="#8fd16a" ${o}/>
    <path d="M118 112h74v12h-74z" fill="#a9a6b0" ${o}/>
    ${off.map((d, i) => blk(129 + d, 97 - i * 15, cols[i])).join('')}
    <g transform="translate(52 -8) rotate(8 190 20)"><path d="M190 14c11 0 17 8 17 16s-9 15-17 18c-8-3-17-10-17-18s6-16 17-16z" fill="#ff7a59" ${o}/>
      <path d="M190 48v10" fill="none" stroke="#3b2219" stroke-width="2.5"/>${blk(164, 65, '#7fd1e8')}</g>
    <path class="arttick" d="M208 68l-7 3M206 56l-8-1M210 80l-6 4" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

// Mini Golf Party card: a blocky green with a flag, a windmill and a ball rolling for the cup.
export function golfArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  let tiles = '';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) tiles += `<path d="M${62 + c * 24 - r * 12} ${78 + r * 16}h24l-12 16h-24z" fill="${(r + c) % 2 ? '#7fd457' : '#8cdc62'}"/>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A blocky mini golf green with a flag, a windmill and a ball rolling to the cup">
    <rect class="artsky" width="320" height="150" fill="#8fd6f7"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="62" r="1.5"/><circle cx="18" cy="70" r="1.2"/><circle cx="150" cy="40" r="1.1"/><circle cx="84" cy="10" r="1.2"/></g>
    <path d="M30 34h34v10H30zM46 26h26v10H46z" class="artcloud" fill="#fff"/><path d="M244 22h30v9h-30zM232 30h28v9h-28z" class="artcloud" fill="#fff"/>
    <g transform="translate(8 0)"><path d="M26 126l36-48h216l-36 48z" fill="#5fbf58" ${o}/><path d="M26 126h216v12H26z" fill="#a86a42" ${o}/><path d="M242 126l36-48v12l-36 48z" fill="#8a5433" ${o}/>
    ${tiles}
    <path d="M26 126l36-48h216l-36 48z" fill="none" stroke="#f7e3c0" stroke-width="7" stroke-linejoin="round"/><path d="M26 126l36-48h216l-36 48z" fill="none" ${o}/>
    <g ${o}><path d="M176 96l8-44h20l8 44z" fill="#fff4e2"/><path d="M180 52l14-16 14 16z" fill="#e5543b"/>
      <g class="gfmill" style="transform-origin:194px 56px"><path d="M191 56h6v-30h-6zM191 56h6v30h-6zM194 53v6h30v-6zM194 53v6h-30v-6z" fill="#ffb547"/></g><circle cx="194" cy="56" r="4" fill="#3b2219"/></g>
    <ellipse cx="96" cy="94" rx="11" ry="6" fill="#2a1422"/><path d="M96 94V40" stroke="#3b2219" stroke-width="3.5" stroke-linecap="round"/><path d="M98 42l26 9-26 10z" fill="#e5543b" ${o}/>
    <path d="M236 112c-30 4-60 0-92-8" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>
    <circle cx="140" cy="103" r="8" fill="#ff8fab" ${o}/><circle cx="137" cy="100" r="2.4" fill="#fff"/></g></svg>`;
}

// Liar's Dice card: a tilted dice cup with dice tumbling out on a round table, under a sky.
export function diceArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const pip = (x, y, r = 3.2, c = '#3b2219') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const die = (x, y, rot, pips, cls = '') => `<g class="${cls}" transform="rotate(${rot} ${x + 17} ${y + 17})"><rect x="${x}" y="${y}" width="34" height="34" rx="8" fill="#fff8ec" ${o}/>${pips.map(([px, py, r, c]) => pip(x + px, y + py, r, c)).join('')}</g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A dice cup tipped over a round table with three dice tumbling out">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="62" r="1.5"/><circle cx="18" cy="70" r="1.2"/><circle cx="150" cy="40" r="1.1"/><circle cx="84" cy="10" r="1.2"/></g>
    <path d="M26 40l14-8 16 4 8 10-10 8H34z" class="artcloud" fill="#fff"/><path d="M250 30l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <ellipse cx="160" cy="132" rx="150" ry="34" fill="#b9794a" ${o}/><ellipse cx="160" cy="126" rx="138" ry="28" fill="#3f9f96" ${o}/>
    <g class="dcup" style="transform-origin:96px 96px"><path d="M58 104l22-62 54 20-30 58z" fill="#ff8fab" ${o}/><path d="M64 88l50 18-6 11-48-17z" fill="#3b2219" fill-opacity=".22"/><ellipse cx="81" cy="112" rx="26" ry="11" transform="rotate(20 81 112)" fill="#c95f7c" ${o}/></g>
    ${die(140, 92, -12, [[10, 10], [24, 24], [17, 17]])}${die(188, 80, 14, [[17, 17, 5, '#e5543b']], 'ddie')}${die(232, 98, -6, [[10, 10], [24, 10], [10, 24], [24, 24], [17, 17]])}
    <path class="arttick" d="M150 66l-6-9M172 58l1-11M204 60l7-8" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

// Pawperty card: a strip of the board with a pet waiting in its box, a little palace, a bone and two dice.
export function pawArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const tile = (x, c) => `<g><path d="M${x} 128l14-40h58l8 40z" fill="#fff6e4" ${o}/><path d="M${x + 14} 88h58l2.6 13H${x + 9.4}z" fill="${c}" ${o}/></g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A board of pet shops with a bunny in a box, a little palace, a bone and two dice">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="282" cy="30" r="1.5"/><circle cx="44" cy="60" r="1.2"/><circle cx="160" cy="34" r="1.1"/><circle cx="84" cy="10" r="1.2"/></g>
    <path d="M40 34l14-8 16 4 8 10-10 8H48z" class="artcloud" fill="#fff"/><path d="M236 26l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <path d="M0 150l26-66h268l26 66z" fill="#a5dc86" ${o}/>
    ${tile(22, '#ff7a8a')}${tile(98, '#ffa24a')}${tile(174, '#c98bff')}${tile(250, '#4db5ff')}
    <g transform="translate(8 0)"><g class="pwbun" style="transform-origin:60px 100px"><path d="M50 70c-6-18 0-26 4-26s8 10 6 26M66 70c0-18 6-26 10-24s4 12-4 26" fill="#ffd0dc" ${o}/><ellipse cx="60" cy="84" rx="19" ry="17" fill="#fff" ${o}/><circle cx="53" cy="82" r="2.6" fill="#3b2219"/><circle cx="67" cy="82" r="2.6" fill="#3b2219"/><path d="M57 89q3 3 6 0" fill="none" stroke="#3b2219" stroke-width="2.4" stroke-linecap="round"/><circle cx="48" cy="88" r="3" fill="#ff8fab"/><circle cx="72" cy="88" r="3" fill="#ff8fab"/></g>
    <path d="M36 92h48l-4 28H40z" fill="#d2a56e" ${o}/><path d="M36 92l-8 10h14zM84 92l8 10H78z" fill="#b98a55" ${o}/><rect x="50" y="101" width="20" height="10" rx="2" fill="#fff6e4" stroke="#3b2219" stroke-width="2"/></g>
    <g ${o}><rect x="196" y="62" width="34" height="40" fill="#fff6e4"/><path d="M190 64l23-22 23 22z" fill="#c98bff"/><rect x="186" y="56" width="10" height="46" fill="#fff6e4"/><path d="M184 58l7-14 7 14z" fill="#c98bff"/><rect x="230" y="56" width="10" height="46" fill="#fff6e4"/><path d="M228 58l7-14 7 14z" fill="#c98bff"/><rect x="207" y="82" width="12" height="20" fill="#8a5a3c"/></g>
    <g class="pwbone" style="transform-origin:140px 60px"><path d="M122 50a7 7 0 0 1 12 4l14 10a7 7 0 1 1 4 12 7 7 0 1 1-12-4l-14-10a7 7 0 1 1-4-12z" fill="#e2a868" ${o}/></g>
    <g transform="translate(-10 -6) rotate(-10 276 66)"><rect x="262" y="52" width="28" height="28" rx="7" fill="#fff8ec" ${o}/><circle cx="270" cy="60" r="2.8" fill="#3b2219"/><circle cx="282" cy="72" r="2.8" fill="#3b2219"/><circle cx="276" cy="66" r="2.8" fill="#3b2219"/></g>
    <g transform="translate(-32 10) rotate(12 300 84)"><rect x="288" y="72" width="24" height="24" rx="6" fill="#fff8ec" ${o}/><circle cx="300" cy="84" r="4" fill="#e5543b"/></g>
  </svg>`;
}

// Kart Island Race card: a little kart zooming along a road over a floating island, past an item box.
export function kartArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A kart racing along a road on a floating island past a gift-wrapped item box">
    <rect class="artsky" width="320" height="150" fill="#8fd6f7"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="62" r="1.5"/><circle cx="18" cy="70" r="1.2"/><circle cx="150" cy="40" r="1.1"/><circle cx="84" cy="10" r="1.2"/></g>
    <path d="M34 30h34v10H34zM50 22h26v10H50z" class="artcloud" fill="#fff"/><path d="M240 20h30v9h-30zM228 28h28v9h-28z" class="artcloud" fill="#fff"/>
    <path d="M8 112c40-26 260-26 304 0l-16 14c-30 14-240 14-272 0z" fill="#8bca60" ${o}/>
    <path d="M24 126c34 16 238 16 272 0l-30 20H52z" fill="#c98a5a" ${o}/>
    <path d="M18 116c46-18 238-18 284 0l-10 6c-44-14-220-14-264 0z" fill="#8b8192" ${o}/>
    <path d="M40 114l12-3M84 106l14-2M136 102h16M188 102l16 1M240 106l14 2M280 112l10 3" stroke="#fff4e2" stroke-width="3" stroke-linecap="round"/>
    <g class="krbox"><rect x="236" y="62" width="30" height="30" rx="5" fill="#9aa8ff" ${o}/><path d="M251 62v30M236 77h30" stroke="#ffd23f" stroke-width="6"/><path d="M236 77h30M251 62v30" stroke="#3b2219" stroke-width="1.2" opacity=".4"/><path d="M244 58c2-6 6-6 7 4 1-10 5-10 7-4" fill="#ffd23f" ${o}/></g>
    <g class="krkart">
      <path d="M58 92h10M50 100h14M54 84h8" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>
      <path d="M86 98l6-18h56l14 10 4 10z" fill="#ff8fab" ${o}/><path d="M80 100h92v8H80z" fill="#fff4e2" ${o}/>
      <circle cx="96" cy="108" r="10" fill="#3b2219"/><circle cx="96" cy="108" r="4" fill="#fff4e2"/><circle cx="156" cy="108" r="10" fill="#3b2219"/><circle cx="156" cy="108" r="4" fill="#fff4e2"/>
      <path d="M104 80c0-10 6-16 14-16" fill="none" stroke="#3b2219" stroke-width="3"/>
      <path d="M108 86c0-12 4-18 14-18s14 6 14 18z" fill="#7ed3b2" ${o}/><path d="M132 76l12 6" stroke="#3b2219" stroke-width="7" stroke-linecap="round"/><path d="M132 76l12 6" stroke="#7ed3b2" stroke-width="3" stroke-linecap="round"/>
      <circle cx="122" cy="56" r="15" fill="#f7cba6" ${o}/><path d="M107 54c2-12 26-14 30-2-8-4-20-4-30 2z" fill="#5b3a2a" ${o}/>
      <circle cx="118" cy="58" r="2" fill="#3b2219"/><circle cx="127" cy="58" r="2" fill="#3b2219"/><path d="M119 64c2 2 5 2 7 0" stroke="#3b2219" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M72 94c-6-2-12-2-16 2 6 2 10 4 16 2z" fill="#ffb547" ${o}/>
    </g></svg>`;
}

// Cozy Kitchen Rush card: a counter on a sky island with a steaming soup pot, a burger and a chopping board.
export function kitchenArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A little kitchen counter with a steaming soup pot, a burger and a tomato on a chopping board">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="62" r="1.5"/><circle cx="18" cy="70" r="1.2"/><circle cx="150" cy="40" r="1.1"/><circle cx="84" cy="10" r="1.2"/></g>
    <path d="M24 40l14-8 16 4 8 10-10 8H32z" class="artcloud" fill="#fff"/><path d="M252 26l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <path d="M0 150l20-36h280l20 36z" fill="#a5dc86" ${o}/>
    <g ${o}><path d="M30 34h260v14H30z" fill="#fff4e2"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => `<path d="M${30 + i * 20} 48h20l-3 12h-14z" fill="${i % 2 ? '#fff' : '#ff7a59'}"/>`).join('')}</g>
    <path d="M40 92h240v32H40z" fill="#e9d3b0" ${o}/><path d="M34 84h252v10H34z" fill="#fff8ec" ${o}/>
    <path d="M58 100h22v18H58zM100 100h22v18h-22zM198 100h22v18h-22zM240 100h22v18h-22z" fill="#d7b98f" stroke="#3b2219" stroke-width="2"/>
    <g class="krsteam" style="transform-origin:88px 40px"><path d="M80 52c-6-8 6-10 0-18M94 50c-6-8 6-10 0-18" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>
    <g ${o}><path d="M64 58h48v24a6 6 0 0 1-6 6H70a6 6 0 0 1-6-6z" fill="#9aa4b0"/><path d="M58 58h60" /><ellipse cx="88" cy="60" rx="22" ry="4" fill="#e8603f"/><path d="M58 66h-6M118 66h6"/></g>
    <g class="krbun" style="transform-origin:160px 84px" ${o}><path d="M138 66a22 16 0 0 1 44 0z" fill="#e8a95b"/><path d="M135 66h50l-3 5h-44z" fill="#7ccc5c"/><rect x="136" y="71" width="48" height="8" rx="4" fill="#8a4b2a"/><path d="M138 79h44v6h-44z" fill="#e8a95b"/></g>
    <path d="M150 58h.5M160 55h.5M170 58h.5" stroke="#fff4e2" stroke-width="3" stroke-linecap="round"/>
    <g ${o}><path d="M204 76h60v8h-60z" fill="#e8c48f"/><circle cx="226" cy="68" r="10" fill="#e5543b"/><path d="M222 58l4 3 4-3" fill="none" stroke="#4a9a45" stroke-width="3"/><path d="M246 80l18-22 4 3-16 20z" fill="#d9dde3"/></g>
  </svg>`;
}

// Treasure Dig card: a grass field with dug tiles, numbers, a gem popping out and a shovel stuck in the dirt.
export function digArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const tile = (x, y, dug, n, c) => `<g><path d="M${x} ${y}h34l-5 -18h-24z" fill="${dug ? '#d6a46c' : '#7cc45a'}" ${o}/>${dug ? '' : `<path d="M${x} ${y}h34v6h-34z" fill="#5a9a3c" ${o}/>`}${n ? `<text x="${x + 17}" y="${y - 4}" text-anchor="middle" font-family="Rubik, system-ui, sans-serif" font-weight="700" font-size="14" fill="${c}" stroke="#fff4e2" stroke-width="3" paint-order="stroke">${n}</text>` : ''}</g>`;
  const rows = [[118, 0], [100, 1], [82, 2]], tiles = [];
  rows.forEach(([y, r]) => { for (let k = 0; k < 7; k++) { const x = 46 + k * 34 + r * 5; const dug = (r === 0 && k > 1 && k < 5) || (r === 1 && k > 2 && k < 5) || (r === 2 && k === 3); const n = dug && (r === 0 && k === 2 ? 1 : r === 1 && k === 4 ? 2 : r === 0 && k === 4 ? 1 : 0); tiles.push(tile(x, y, dug, n, n === 2 ? '#2f9a4a' : '#2f7fd8')); } });
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A grass field with dug tiles showing numbers, a gem popping out and a shovel">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="40" r="1.5"/><circle cx="18" cy="50" r="1.2"/></g>
    <path d="M26 36l14-8 16 4 8 10-10 8H34z" class="artcloud" fill="#fff"/><path d="M246 22l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <path d="M18 150l26-74h252l26 74z" fill="#8a5a3c" ${o}/>
    ${tiles.reverse().join('')}
    <g class="dgem" style="transform-origin:168px 52px"><path d="M152 50l6-9h20l6 9-16 20z" fill="#ff5c8a" ${o}/><path d="M158 50l4-6" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>
    <path d="M168 28l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#ffd84a" stroke="#3b2219" stroke-width="2" stroke-linejoin="round"/>
    <g transform="rotate(18 262 70)"><rect x="258" y="22" width="8" height="54" rx="3" fill="#a86a42" ${o}/><rect x="252" y="18" width="20" height="8" rx="3" fill="#a86a42" ${o}/><path d="M250 74h24v14q-12 10-24 0z" fill="#c9ccd6" ${o}/></g>
    <g transform="translate(60 52)"><circle r="11" fill="#2b2430" ${o}/><path d="M7 -8l5 -7" stroke="#8a5a3c" stroke-width="3" stroke-linecap="round"/><circle cx="13" cy="-16" r="3" fill="#ffd84a"/></g>
  </svg>`;
}

// Bubble Lagoon card: a pool of pet bubbles under a coral reef, a shell launcher on a raft, one bubble on its way up
// Mahjong Race card: a little pyramid of chunky tiles (leaves, berries, stars) on a wooden tray.
const mjSym = (k, x, y, r = 9) => k === 'l' ? `<path d="M${x} ${y - r}c${r * .95} ${r * .4} ${r * .95} ${r * 1.6} 0 ${r * 2}c${-r * .95}${-r * .4} ${-r * .95}${-r * 1.6} 0${-r * 2}z" fill="#52b455" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round" transform="rotate(28 ${x} ${y})"/>`
  : k === 'b' ? `<circle cx="${x}" cy="${y}" r="${r * .86}" fill="#ee5d74" stroke="${ink}" stroke-width="2.2"/><circle cx="${x - r * .28}" cy="${y - r * .3}" r="${r * .22}" fill="#fff" opacity=".75"/>`
  : `<path d="${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .5 : r * 1.08; return `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join('')}z" fill="#ffc23a" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>`;
const mjTile = (x, y, k, w = 30, h = 38) => `<rect x="${x}" y="${y + 7}" width="${w}" height="${h}" rx="5" fill="#3fa58f" stroke="${ink}" stroke-width="3"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#fff6e2" stroke="${ink}" stroke-width="3"/>${mjSym(k, x + w / 2, y + h / 2, w * .3)}`;
export function mahjArt() {
  const row = (ks, x, y) => [...ks].map((k, i) => mjTile(x + i * 30, y, k, 30, 31)).join('');
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A pyramid of tiles with leaves, berries and stars on a wooden tray">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="52" cy="22" r="1.6"/><circle cx="270" cy="18" r="1.3"/><circle cx="284" cy="74" r="1.5"/><circle cx="44" cy="86" r="1.2"/><circle cx="238" cy="40" r="1.1"/></g>
    <path d="M44 50l14-8 16 4 8 10-10 8H52z" class="artcloud" fill="#fff"/><path d="M240 62l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <path d="M56 128h208v16H56z" fill="#a86a42" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M62 124h196v8H62z" fill="#2f7f78" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
    ${row('lbsbls', 70, 90)}${row('slbs', 100, 57)}<g class="mjtop">${row('bl', 130, 24)}</g></svg>`;
}
// and an egg flying off to a rival.
export function lagoonArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const C = { c: ['#ff9b54', '#e0642a'], z: ['#ffe46b', '#e3b81e'], s: ['#9be07a', '#4fa83a'], w: ['#8fd0ff', '#3b8fd6'], b: ['#b49bff', '#7652d8'], a: ['#ffb3d1', '#e0679b'] };
  // a bubble: a glossy ball with two little eyes, so it reads as "a pet inside"
  const bub = (x, y, k, r = 8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C[k][0]}" stroke="#3b2219" stroke-width="2"/><path d="M${x - r * .1} ${y + r * .72}a${r * .8} ${r * .8} 0 0 0 ${r * .78}-${r * .55}" fill="none" stroke="${C[k][1]}" stroke-width="2" stroke-linecap="round"/><circle cx="${x - r * .3}" cy="${y + r * .05}" r="${r * .17}" fill="#3b2219"/><circle cx="${x + r * .3}" cy="${y + r * .05}" r="${r * .17}" fill="#3b2219"/><ellipse cx="${x - r * .38}" cy="${y - r * .5}" rx="${r * .3}" ry="${r * .15}" fill="#fff" opacity=".85" transform="rotate(-28 ${x - r * .38} ${y - r * .5})"/>`;
  const rows = ['czzswwba', 'cssw.ba', 'c.sw..aa', '..ww...'];
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Bubbles with pets inside hanging under a coral reef, and a shell launcher on a raft shooting one more up">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="50" cy="20" r="1.6"/><circle cx="272" cy="16" r="1.3"/><circle cx="288" cy="70" r="1.5"/><circle cx="42" cy="84" r="1.2"/><circle cx="262" cy="110" r="1.1"/></g>
    <path d="M40 52l14-8 16 4 8 10-10 8H48z" class="artcloud" fill="#fff"/><path d="M246 40l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <rect x="94" y="22" width="132" height="112" fill="#1f8fb8" ${o}/><path d="M96 80h128v52H96z" fill="#14709a"/><path d="M118 24l14 0-26 108h-10zM170 24h16l-22 108h-12z" fill="#fff" opacity=".1"/>
    <rect x="84" y="20" width="12" height="116" fill="#a3b4c4" ${o}/><rect x="224" y="20" width="12" height="116" fill="#a3b4c4" ${o}/>
    <path d="M80 10h160v16H80z" fill="#d9707a" ${o}/><path d="M86 4h18v10H86zM112 1h16v12h-16zM140 5h20v9h-20zM172 0h16v13h-16zM200 4h22v10h-22z" fill="#ffb26b" ${o}/><path d="M100 24h14v8h-14zM150 24h18v6h-18zM196 24h14v9h-14z" fill="#e2679a" stroke="#3b2219" stroke-width="2.5" stroke-linejoin="round"/>
    ${rows.map((r, y) => [...r].map((k, x) => (k === '.' ? '' : bub(104 + x * 16 + (y % 2) * 8, 40 + y * 14, k))).join('')).join('')}
    <path d="M160 112l-14-34" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 8"/>
    <g class="blshot">${bub(141, 68, 's')}</g>
    <path d="M90 128h140v10H90z" fill="#c98a52" ${o}/><path d="M118 128v10M146 128v10M174 128v10M202 128v10" stroke="#3b2219" stroke-width="2"/>
    <path d="M146 128l14-20 14 20z" fill="#ffd6c2" ${o}/><path d="M160 112v14M153 120l-3 7M167 120l3 7" stroke="#e8a58a" stroke-width="2" stroke-linecap="round"/>
    ${bub(160, 107, 'a', 7)}
    <g class="blegg"><ellipse cx="258" cy="84" rx="9" ry="11.5" fill="#fff6e6" ${o} transform="rotate(20 258 84)"/><circle cx="255" cy="80" r="1.6" fill="#c9a27c"/><circle cx="261" cy="87" r="1.6" fill="#c9a27c"/><circle cx="257" cy="91" r="1.3" fill="#c9a27c"/><path d="M240 98l8-5M244 106l7-3" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>
    <path d="M62 104l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffd84a" stroke="#3b2219" stroke-width="2" stroke-linejoin="round"/>
  </svg>`;
}
// Sky Bricks card: a well of pastel bricks on a floating island, one brick falling in and a stone flying off.
export function bricksArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const C = { p: '#ff8fab', l: '#c8e66b', b: '#9aa8ff', a: '#ffb547', t: '#59d6c2', c: '#ff7a59', v: '#c59bff', s: '#a7a2b3' };
  const rows = ['sss.sssss', 'pvvaa.ttb', 'ppv.accbb', '.pl..ac..', '..l......'];
  const cell = (x, y, k) => `<rect x="${106 + x * 12}" y="${110 - y * 12}" width="12" height="12" fill="${C[k]}" stroke="#3b2219" stroke-width="2"/>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A well of colourful bricks on a floating island with one brick falling in">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="42" cy="18" r="1.6"/><circle cx="270" cy="14" r="1.3"/><circle cx="292" cy="62" r="1.5"/><circle cx="18" cy="70" r="1.2"/><circle cx="246" cy="44" r="1.1"/><circle cx="74" cy="50" r="1.2"/></g>
    <path d="M22 44l14-8 16 4 8 10-10 8H30z" class="artcloud" fill="#fff"/><path d="M250 30l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <path d="M56 126c30-12 178-12 208 0l-14 10c-30 8-150 8-180 0z" fill="#8bca60" ${o}/><path d="M70 136c30 8 150 8 180 0l-34 16h-112z" fill="#c98a5a" ${o}/>
    <rect x="104" y="26" width="112" height="98" fill="#465396" ${o}/>
    <rect x="94" y="22" width="12" height="104" fill="#b9794a" ${o}/><rect x="214" y="22" width="12" height="104" fill="#b9794a" ${o}/><rect x="88" y="122" width="144" height="10" rx="3" fill="#a86a42" ${o}/>
    ${rows.map((r, y) => [...r].map((k, x) => (k === '.' ? '' : cell(x, y, k))).join('')).join('')}
    <g class="sbfall">${[[0, 0], [1, 0], [2, 0], [1, 1]].map(([x, y]) => `<rect x="${154 + x * 12}" y="${48 - y * 12}" width="12" height="12" fill="#ffd84a" stroke="#3b2219" stroke-width="2"/>`).join('')}</g>
    <g class="sbstone"><rect x="252" y="76" width="16" height="16" rx="2" fill="#a7a2b3" ${o} transform="rotate(18 260 84)"/><path d="M236 96l8-5M240 104l7-3" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>
    <path d="M60 84l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffd84a" stroke="#3b2219" stroke-width="2" stroke-linejoin="round"/>
  </svg>`;
}

// Beanstalk Bounce card: a climber leaping between leaf ledges on a beanstalk, a storm cloud rumbling below.
export function beanArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const ledge = (x, y, w, c) => `<path d="M${x} ${y}h${w}a7 7 0 0 1 0 14h-${w}a7 7 0 0 1 0-14z" fill="${c}" ${o}/>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A little climber jumping between leaf ledges on a giant beanstalk above a storm cloud">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="262" cy="62" r="1.5"/><circle cx="68" cy="70" r="1.2"/><circle cx="150" cy="40" r="1.1"/><circle cx="84" cy="10" r="1.2"/></g>
    <path d="M74 14h34v10H74zM90 6h26v10H90z" class="artcloud" fill="#fff"/><path d="M226 44h30v9h-30zM214 52h28v9h-28z" class="artcloud" fill="#fff"/>
    <g transform="translate(14 0)"><path d="M14 -4c10 30-8 50 2 80s-6 50 0 80h26c-8-30 8-52 0-80s8-50-2-80z" fill="#5aad4c" ${o}/><path d="M40 40c14-10 28-8 36 2-12 8-26 8-36-2z" fill="#7ed067" ${o}/></g>
    <g transform="translate(-10 0)"><path d="M280 -4c-10 30 8 50-2 80s6 50 0 80h26c-8-30 8-52 0-80s8-50-2-80z" fill="#5aad4c" ${o}/><path d="M280 50c-12-10-24-8-32 2 10 8 22 8 32-2z" fill="#7ed067" ${o}/></g>
    ${ledge(70, 104, 70, '#9be06a')}${ledge(170, 76, 62, '#ffc4dc')}${ledge(96, 40, 56, '#ffdca8')}
    <g class="bbshroom"><rect x="202" y="64" width="8" height="12" fill="#fff4e2" ${o}/><path d="M192 66c0-14 28-14 28 0z" fill="#ef5a4c" ${o}/><circle cx="201" cy="60" r="2.4" fill="#fff"/><circle cx="211" cy="61" r="2" fill="#fff"/></g>
    <g class="bbstorm"><path d="M-10 150v-18c10-10 26-8 34 0 8-12 30-12 38 0 10-10 30-10 38 0 8-10 28-10 36 0 8-12 30-12 38 0 10-10 30-10 38 0 8-10 28-10 36 0 8-10 26-10 34 0 10-8 28-8 38 0v18z" fill="#5a4b8c" ${o}/><path d="M150 126l-8 12h7l-4 12 12-16h-7z" fill="#ffe36b" stroke="#3b2219" stroke-width="2" stroke-linejoin="round"/></g>
    <g class="bbhop">
      <path d="M138 96l-6 8M150 96l8 6" stroke="#3b2219" stroke-width="7" stroke-linecap="round"/><path d="M138 96l-6 8M150 96l8 6" stroke="#5b6fd6" stroke-width="3" stroke-linecap="round"/>
      <path d="M134 78c0-8 20-8 20 0v16h-20z" fill="#ff8fab" ${o}/><path d="M134 80l-10-8M154 80l10-10" stroke="#3b2219" stroke-width="7" stroke-linecap="round"/><path d="M134 80l-10-8M154 80l10-10" stroke="#ff8fab" stroke-width="3" stroke-linecap="round"/>
      <circle cx="144" cy="62" r="14" fill="#f7cba6" ${o}/><path d="M130 60c2-12 26-14 28-2-8-4-18-4-28 2z" fill="#5b3a2a" ${o}/>
      <circle cx="140" cy="64" r="2" fill="#3b2219"/><circle cx="149" cy="64" r="2" fill="#3b2219"/><path d="M141 69c2 2 5 2 7 0" stroke="#3b2219" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M126 104l4 6M144 108v7M160 104l-4 6" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>
    </g></svg>`;
}

// Sky Darts card: a dartboard on a wooden stand on a sky island, two darts in it and a third on its way.
export function dartsArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"', cx = 172, cy = 70;
  let segs = '';
  for (let i = 0; i < 20; i++) {
    const a0 = (i * 18 - 9 - 90) * Math.PI / 180, a1 = (i * 18 + 9 - 90) * Math.PI / 180, even = i % 2 === 0;
    const wedge = (r0, r1, c) => `<path d="M${(cx + Math.cos(a0) * r0).toFixed(1)} ${(cy + Math.sin(a0) * r0).toFixed(1)}L${(cx + Math.cos(a0) * r1).toFixed(1)} ${(cy + Math.sin(a0) * r1).toFixed(1)}A${r1} ${r1} 0 0 1 ${(cx + Math.cos(a1) * r1).toFixed(1)} ${(cy + Math.sin(a1) * r1).toFixed(1)}L${(cx + Math.cos(a1) * r0).toFixed(1)} ${(cy + Math.sin(a1) * r0).toFixed(1)}A${r0} ${r0} 0 0 0 ${(cx + Math.cos(a0) * r0).toFixed(1)} ${(cy + Math.sin(a0) * r0).toFixed(1)}z" fill="${c}"/>`;
    segs += wedge(6, 44, even ? '#2b2228' : '#f6e7c8') + wedge(24, 29, even ? '#e5543b' : '#3fae5d') + wedge(39, 44, even ? '#e5543b' : '#3fae5d');
  }
  const dart = (x, y, rot, c, cls = '') => `<g transform="translate(${x} ${y}) rotate(${rot})"><g class="${cls}"><path d="M0 0l-14 0" stroke="#5b5f66" stroke-width="2.5" stroke-linecap="round"/><path d="M-12 -3h-18v6h18z" fill="#d9dde3" ${o}/><path d="M-30 0h-12" stroke="#3b2219" stroke-width="3"/><path d="M-40 0l-12-9h10l8 9-8 9h-10z" fill="${c}" ${o}/></g></g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A dartboard on a wooden stand on a floating island with darts in it and one flying in">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="42" cy="18" r="1.6"/><circle cx="264" cy="14" r="1.3"/><circle cx="292" cy="72" r="1.5"/><circle cx="18" cy="80" r="1.2"/><circle cx="84" cy="44" r="1.1"/></g>
    <path d="M24 40l14-8 16 4 8 10-10 8H32z" class="artcloud" fill="#fff"/><path d="M256 36l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <path d="M0 132h320v18H0z" class="artsea" fill="#7fcdf0"/>
    <path d="M66 128l30-10h152l30 10-36 16H102z" fill="#8fd16a" ${o}/>
    <path d="M112 12h14v112h-14zM218 12h14v112h-14z" fill="#b57c4e" ${o}/><path d="M104 20l68-18 68 18v10H104z" fill="#e5543b" ${o}/>
    <rect x="122" y="22" width="100" height="98" rx="6" fill="#6b4a3c" ${o}/>
    <circle cx="${cx}" cy="${cy}" r="47" fill="#2b2228" ${o}/>${segs}<circle cx="${cx}" cy="${cy}" r="6" fill="#3fae5d"/><circle cx="${cx}" cy="${cy}" r="2.8" fill="#e5543b"/>
    <circle cx="${cx}" cy="${cy}" r="44" fill="none" stroke="#d9dde3" stroke-width="1.2"/>
    ${dart(cx + 2, cy - 26, 196, '#ff8fab')}${dart(cx - 14, cy + 6, 170, '#9aa8ff')}${dart(cx + 1, cy, 158, '#ffb547', 'dtfly')}
  </svg>`;
}

// Tysiąc card: a king and queen of hearts (a marriage) with an ace behind them, and "1000" chalked on a slate.
export function tysArt() {
  const red = '#d8402a', heart = 'M12 21.5S3 15.8 3 9.6A4.9 4.9 0 0 1 12 6.8a4.9 4.9 0 0 1 9 2.8c0 6.2-9 11.9-9 11.9z',
    spade = 'M12 1.8s8.6 6.4 8.6 11.5a4.3 4.3 0 0 1-7.4 3l1.3 5.2h-5l1.3-5.2a4.3 4.3 0 0 1-7.4-3C3.4 8.2 12 1.8 12 1.8z';
  const card = (x, y, rot, r, col, path, d) => `<g class="fan" style="--d:${d}s;transform-origin:${x + 30}px ${y + 84}px"><g transform="rotate(${rot} ${x + 30} ${y + 84})">
    <rect x="${x}" y="${y}" width="60" height="84" rx="9" fill="#fff8ec" stroke="${ink}" stroke-width="3"/>
    <text x="${x + 8}" y="${y + 24}" font-family="Rubik, Nunito, sans-serif" font-weight="700" font-size="22" fill="${col}">${r}</text>
    <path d="${path}" fill="${col}" transform="translate(${x + 22} ${y + 36}) scale(1.45)"/></g></g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A king and queen of hearts with an ace of spades, next to a slate that says 1000">
  <rect width="320" height="150" fill="#b8433f"/>
  <path d="M0 0h320v150H0z" fill="url(#tysp)"/><defs><pattern id="tysp" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M14 4l5 5-5 5-5-5z" fill="#fff4e222"/><circle cx="0" cy="21" r="2.4" fill="#fff4e222"/><circle cx="28" cy="21" r="2.4" fill="#fff4e222"/></pattern></defs>
  <ellipse cx="160" cy="166" rx="210" ry="92" fill="#3f9c7a" stroke="${ink}" stroke-width="3"/>
  ${card(60, 40, -16, 'A', ink, spade, .4)}${card(92, 30, -3, 'K', red, heart, 0)}${card(126, 34, 10, 'Q', red, heart, .2)}
  <g transform="rotate(5 243 78)"><rect x="203" y="48" width="80" height="60" rx="8" fill="#8a5a3c" stroke="${ink}" stroke-width="3"/><rect x="209" y="54" width="68" height="48" rx="4" fill="#3b2f3a"/>
    <text x="243" y="87" text-anchor="middle" font-family="Rubik, Nunito, sans-serif" font-weight="700" font-size="26" fill="#fff4e2">1000</text>
    <path d="M221 94h44" stroke="#fff4e288" stroke-width="3" stroke-linecap="round"/></g></svg>`;
}

// Pan card: the nine of hearts on a blue table with a climbing fan of cards on top of it.
export function panArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const heart = (x, y, k, c = '#d8402a') => `<path transform="translate(${x} ${y}) scale(${k})" d="M12 21.5S3 15.8 3 9.6A4.9 4.9 0 0 1 12 6.8a4.9 4.9 0 0 1 9 2.8c0 6.2-9 11.9-9 11.9z" fill="${c}"/>`;
  const spade = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M12 1.8s8.6 6.4 8.6 11.5a4.3 4.3 0 0 1-7.4 3l1.3 5.2h-5l1.3-5.2a4.3 4.3 0 0 1-7.4-3C3.4 8.2 12 1.8 12 1.8z" fill="#3b2219"/>`;
  const card = (x, y, rot, label, pip, cls = '') => `<g class="${cls}" style="animation-delay:${-x * 9}ms"><g transform="rotate(${rot} ${x + 24} ${y + 34})"><rect x="${x}" y="${y}" width="48" height="68" rx="8" fill="#fff8ec" ${o}/><text x="${x + 7}" y="${y + 23}" font-family="Rubik, system-ui, sans-serif" font-weight="700" font-size="21" fill="${pip === 's' ? '#3b2219' : '#d8402a'}">${label}</text>${pip === 's' ? spade(x + 16, y + 30, 1.25) : heart(x + 16, y + 30, 1.25)}</g></g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="The nine of hearts on a blue table with a ten, a king and an ace fanned on top">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="50" r="1.5"/><circle cx="18" cy="60" r="1.2"/><circle cx="64" cy="14" r="1.2"/></g>
    <path d="M22 34l14-8 16 4 8 10-10 8H30z" class="artcloud" fill="#fff"/><path d="M254 26l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <ellipse cx="160" cy="134" rx="152" ry="36" fill="#b9794a" ${o}/><ellipse cx="160" cy="128" rx="140" ry="30" fill="#4f6fc4" ${o}/>
    ${card(74, 52, -14, '9', 'h')}${card(118, 44, -5, '10', 's', 'pfan')}${card(162, 42, 5, 'K', 'h', 'pfan')}${card(206, 46, 14, 'A', 's', 'pfan')}
    <path class="arttick" d="M262 62l10-8M268 80h13M96 34l-5-10" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

// Wojna card: two kings leaning in towards each other over a green table, with a clash burst between them
// and a face-down pile waiting behind each.
export function wojnaArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const heart = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M12 21.5S3 15.8 3 9.6A4.9 4.9 0 0 1 12 6.8a4.9 4.9 0 0 1 9 2.8c0 6.2-9 11.9-9 11.9z" fill="#d8402a"/>`;
  const spade = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M12 1.8s8.6 6.4 8.6 11.5a4.3 4.3 0 0 1-7.4 3l1.3 5.2h-5l1.3-5.2a4.3 4.3 0 0 1-7.4-3C3.4 8.2 12 1.8 12 1.8z" fill="#3b2219"/>`;
  const card = (x, y, rot, pip, cls) => `<g class="${cls}"><g transform="rotate(${rot} ${x + 26} ${y + 37})"><rect x="${x}" y="${y}" width="52" height="74" rx="8" fill="#fff8ec" ${o}/><text x="${x + 7}" y="${y + 24}" font-family="Rubik, system-ui, sans-serif" font-weight="700" font-size="22" fill="${pip === 's' ? '#3b2219' : '#d8402a'}">K</text>${pip === 's' ? spade(x + 17, y + 33, 1.4) : heart(x + 17, y + 33, 1.4)}</g></g>`;
  const pile = (x, y, c) => `<rect x="${x}" y="${y + 6}" width="40" height="27" rx="6" fill="#d9c3a4" ${o}/><rect x="${x}" y="${y}" width="40" height="27" rx="6" fill="${c}" ${o}/><rect x="${x + 7}" y="${y + 6}" width="26" height="15" rx="3.5" fill="none" stroke="#fff8ec" stroke-width="2.5"/>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Two kings facing each other over a green table with a clash between them">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="50" r="1.5"/><circle cx="18" cy="60" r="1.2"/><circle cx="64" cy="14" r="1.2"/></g>
    <path d="M22 34l14-8 16 4 8 10-10 8H30z" class="artcloud" fill="#fff"/><path d="M254 26l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <ellipse cx="160" cy="134" rx="152" ry="38" fill="#b9794a" ${o}/><ellipse cx="160" cy="128" rx="140" ry="32" fill="#3f9a6a" ${o}/>
    ${pile(48, 104, '#e5543b')}${pile(232, 104, '#4f6fc4')}
    ${card(84, 34, -12, 'h', 'wjl')}${card(184, 34, 12, 's', 'wjr')}
    <path class="wjspark" d="M160 40l6 15 15-6-8 14 14 8-16 3 3 16-14-9-14 9 3-16-16-3 14-8-8-14 15 6z" fill="#ffd84a" ${o}/>
    <path class="arttick" d="M160 22v-10M136 28l-6-8M184 28l6-8" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

// Makao card: a jack of clubs on a green table with a fighting king of hearts, a two and an ace fanned on top, and a "Makao!" shout.
export function makaoArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const PIP = {
    h: (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M12 21.5S3 15.8 3 9.6A4.9 4.9 0 0 1 12 6.8a4.9 4.9 0 0 1 9 2.8c0 6.2-9 11.9-9 11.9z" fill="#d8402a"/>`,
    s: (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M12 1.8s8.6 6.4 8.6 11.5a4.3 4.3 0 0 1-7.4 3l1.3 5.2h-5l1.3-5.2a4.3 4.3 0 0 1-7.4-3C3.4 8.2 12 1.8 12 1.8z" fill="#3b2219"/>`,
    d: (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M12 1.8l7.6 10.2L12 22.2 4.4 12z" fill="#d8402a"/>`,
    c: (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="#3b2219"><circle cx="12" cy="7.4" r="4.3"/><circle cx="7" cy="13.4" r="4.3"/><circle cx="17" cy="13.4" r="4.3"/><path d="M10.6 13.2h2.8l1.6 8.3H9z"/></g>`,
  };
  const card = (x, y, rot, label, pip, cls = '') => `<g class="${cls}" style="animation-delay:${-x * 9}ms"><g transform="rotate(${rot} ${x + 24} ${y + 34})"><rect x="${x}" y="${y}" width="48" height="68" rx="8" fill="#fff8ec" ${o}/><text x="${x + 7}" y="${y + 23}" font-family="Rubik, system-ui, sans-serif" font-weight="700" font-size="21" fill="${pip === 's' || pip === 'c' ? '#3b2219' : '#d8402a'}">${label}</text>${PIP[pip](x + 16, y + 30, 1.25)}</g></g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A jack of clubs on a green table with a king of hearts, a two and an ace fanned on top, and a Makao shout">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="130" cy="12" r="1.6"/><circle cx="24" cy="50" r="1.3"/><circle cx="300" cy="74" r="1.5"/><circle cx="70" cy="16" r="1.2"/></g>
    <path d="M18 30l14-8 16 4 8 10-10 8H26z" class="artcloud" fill="#fff"/>
    <ellipse cx="160" cy="134" rx="152" ry="36" fill="#b9794a" ${o}/><ellipse cx="160" cy="128" rx="140" ry="30" fill="#3f9a6a" ${o}/>
    ${card(50, 54, -16, 'J', 'c')}${card(96, 46, -6, 'K', 'h', 'mfan')}${card(140, 44, 4, '2', 's', 'mfan')}${card(184, 48, 13, 'A', 'd', 'mfan')}
    <g transform="rotate(6 224 22)"><rect x="176" y="5" width="96" height="34" rx="17" fill="#ffd84a" ${o}/><text x="224" y="29" text-anchor="middle" font-family="Rubik, system-ui, sans-serif" font-weight="700" font-size="19" fill="#3b2219">Makao!</text></g>
    <path class="arttick" d="M168 14l-8-6M166 30h-10" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

// Dominoes card: a short line of chunky tiles on a teal table, a double lying crosswise, and one more tile on its way down.
export function dominoArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const PIP = ['', '#e5543b', '#3f8fe0', '#3fae5d', '#e08a00', '#9a5fd0', '#16999b'];
  const SP = [[], [[1, 1]], [[0, 0], [2, 2]], [[0, 0], [1, 1], [2, 2]], [[0, 0], [2, 0], [0, 2], [2, 2]], [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]]];
  const half = (v, x, y, s) => SP[v].map(([c, r]) => `<rect x="${(x + s * (.2 + c * .3) - s * .1).toFixed(1)}" y="${(y + s * (.2 + r * .3) - s * .1).toFixed(1)}" width="${(s * .2).toFixed(1)}" height="${(s * .2).toFixed(1)}" rx="1.6" fill="${PIP[v]}"/>`).join('');
  // a tile s wide and 2s long; up = standing upright, otherwise lying along x
  const tile = (x, y, s, a, b, up) => `<rect x="${x}" y="${y + 5}" width="${up ? s : 2 * s}" height="${up ? 2 * s : s}" rx="7" fill="#d9c3a4" ${o}/><rect x="${x}" y="${y}" width="${up ? s : 2 * s}" height="${up ? 2 * s : s}" rx="7" fill="#fff8ec" ${o}/>
    <path d="${up ? `M${x + 7} ${y + s}h${s - 14}` : `M${x + s} ${y + 7}v${s - 14}`}" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>${half(a, x, y, s)}${up ? half(b, x, y + s, s) : half(b, x + s, y, s)}`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A line of dominoes on a teal table with one more tile about to be added">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="50" r="1.5"/><circle cx="18" cy="60" r="1.2"/><circle cx="64" cy="14" r="1.2"/></g>
    <path d="M22 34l14-8 16 4 8 10-10 8H30z" class="artcloud" fill="#fff"/><path d="M254 26l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <ellipse cx="160" cy="134" rx="152" ry="40" fill="#b9794a" ${o}/><ellipse cx="160" cy="128" rx="140" ry="34" fill="#2f8f86" ${o}/>
    ${tile(52, 92, 30, 3, 5)}${tile(114, 77, 30, 5, 5, true)}${tile(146, 92, 30, 5, 2)}
    <g class="dbob"><g transform="rotate(12 244 62)">${tile(214, 46, 30, 2, 6)}</g></g>
    <path class="arttick" d="M212 96l-4 8M224 100l-2 9M278 88l8-6" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

// Chess card: a corner of a green and cream board seen at an angle, a cream king and a dark knight standing on it, and a pawn on its way down.
export function chessArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const piece = (type, side, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${side ? '#4d362e' : '#fffaf0'}" stroke="${side ? '#20120d' : '#3b2219'}" stroke-width="${(3 / k).toFixed(2)}" stroke-linejoin="round">${pieceShape(type)}</g>`;
  let sq = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) sq += `<rect x="${c * 34 - 68}" y="${r * 34 - 68}" width="34" height="34" fill="${(r + c) % 2 ? '#86b56b' : '#f8eed2'}"/>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A chessboard with a cream king, a dark knight and a pawn about to be put down">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="70" cy="16" r="1.5"/><circle cx="246" cy="14" r="1.3"/><circle cx="296" cy="56" r="1.5"/><circle cx="22" cy="64" r="1.2"/><circle cx="160" cy="10" r="1.2"/></g>
    <path d="M26 38l14-8 16 4 8 10-10 8H34z" class="artcloud" fill="#fff"/><path d="M252 34l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <g transform="translate(160 118) scale(1 .44) rotate(45)"><rect x="-74" y="-74" width="148" height="148" rx="6" fill="#8a5a3c" ${o} transform="translate(8 8)"/><rect x="-74" y="-74" width="148" height="148" rx="6" fill="#b9794a" ${o}/>${sq}<rect x="-68" y="-68" width="136" height="136" fill="none" stroke="#3b2219" stroke-width="3"/></g>
    <ellipse cx="126" cy="100" rx="21" ry="6" fill="#3b221933"/><ellipse cx="196" cy="112" rx="20" ry="6" fill="#3b221933"/>
    ${piece(6, 0, 91, 38, 2.9)}${piece(2, 1, 164, 54, 2.7)}
    <g class="cbob">${piece(1, 0, 222, 22, 2.1)}<path class="arttick" d="M236 76v8M246 74l3 8M226 74l-3 8" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/></g>
  </svg>`;
}

// Warcaby card: a draughts board on a slant, a crowned cream king, dark men, and a cream man hopping over one to take it.
export function warcabyArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const disc = (x, y, side, h = 7) => { const f = side ? '#4d362e' : '#fffaf0', e = side ? '#20120d' : '#3b2219', r = side ? '#7a5a4a' : '#d8c298';
    return `<path d="M${x - 20} ${y}v${h}a20 8.5 0 0 0 40 0v-${h}" fill="${f}" stroke="${e}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="${x}" cy="${y}" rx="20" ry="8.5" fill="${f}" stroke="${e}" stroke-width="3"/><ellipse cx="${x}" cy="${y}" rx="12" ry="4.6" fill="none" stroke="${r}" stroke-width="2.4"/>`; };
  const king = (x, y) => `${disc(x, y + 9, 0)}${disc(x, y, 0)}<path d="M${x - 10} ${y - 2}l2-11 5 6 3-9 3 9 5-6 2 11z" fill="#ffc93c" ${o}/>`;
  let sq = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) sq += `<rect x="${c * 34 - 68}" y="${r * 34 - 68}" width="34" height="34" fill="${(r + c) % 2 ? '#86b56b' : '#f8eed2'}"/>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A draughts board with a crowned cream king, and a cream piece hopping over a dark one to take it">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="70" cy="16" r="1.5"/><circle cx="246" cy="14" r="1.3"/><circle cx="296" cy="56" r="1.5"/><circle cx="22" cy="64" r="1.2"/><circle cx="160" cy="10" r="1.2"/></g>
    <path d="M26 38l14-8 16 4 8 10-10 8H34z" class="artcloud" fill="#fff"/><path d="M252 34l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <g transform="translate(160 118) scale(1 .44) rotate(45)"><rect x="-74" y="-74" width="148" height="148" rx="6" fill="#8a5a3c" ${o} transform="translate(8 8)"/><rect x="-74" y="-74" width="148" height="148" rx="6" fill="#b9794a" ${o}/>${sq}<rect x="-68" y="-68" width="136" height="136" fill="none" stroke="#3b2219" stroke-width="3"/></g>
    ${disc(146, 126, 1)}${disc(98, 116, 1)}${king(108, 84)}${disc(206, 114, 1)}
    <path class="arttick" d="M246 104q-38-52-82 0" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 8"/>
    <g class="wjump">${disc(206, 62, 0)}</g>
  </svg>`;
}

// Piotruś card: a fan of pet cards on a green table, with the night-sky Piotruś card peeking out of the middle.
export function piotrArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const pet = (x, y, c, ears) => `<g transform="translate(${x} ${y})">${ears === 'bun' ? `<ellipse cx="-5" cy="-11" rx="3.5" ry="7" fill="${c}" ${o}/><ellipse cx="5" cy="-11" rx="3.5" ry="7" fill="${c}" ${o}/>` : `<path d="M-10 -4l1-10 7 5zM10 -4l-1-10-7 5z" fill="${c}" ${o}/>`}<rect x="-11" y="-8" width="22" height="19" rx="6" fill="${c}" ${o}/><circle cx="-4" cy="1" r="1.8" fill="#3b2219"/><circle cx="4" cy="1" r="1.8" fill="#3b2219"/></g>`;
  const card = (x, y, rot, bg, band, inner, cls = '') => `<g class="${cls}" style="animation-delay:${-x * 9}ms"><g transform="rotate(${rot} ${x + 24} ${y + 34})"><rect x="${x}" y="${y}" width="48" height="68" rx="8" fill="${bg}" ${o}/><path d="M${x + 1.5} ${y + 52}h45v8a6.5 6.5 0 0 1-6.5 6.5h-32a6.5 6.5 0 0 1-6.5-6.5z" fill="${band}"/>${inner(x + 24, y + 30)}</g></g>`;
  const star = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd84a"/>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A fan of pet cards on a green table with the dark Piotruś card standing out in the middle">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="50" r="1.5"/><circle cx="18" cy="60" r="1.2"/><circle cx="64" cy="14" r="1.2"/></g>
    <path d="M22 34l14-8 16 4 8 10-10 8H30z" class="artcloud" fill="#fff"/><path d="M254 26l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <ellipse cx="160" cy="134" rx="152" ry="36" fill="#b9794a" ${o}/><ellipse cx="160" cy="128" rx="140" ry="30" fill="#3f9a7a" ${o}/>
    ${card(62, 52, -20, '#dcefd9', '#3f9a52', (x, y) => pet(x, y, '#8fd18a', 'bun'))}${card(100, 42, -9, '#fbe0d4', '#e0592f', (x, y) => pet(x, y, '#ffab6b'))}
    ${card(174, 42, 9, '#d8e9f7', '#2f86cc', (x, y) => pet(x, y, '#8cc6f0', 'bun'))}${card(212, 52, 20, '#f7ecc4', '#d9a400', (x, y) => pet(x, y, '#ffd96b'))}
    ${card(136, 26, 0, '#2b2d6e', '#ffd84a', (x, y) => `${star(x - 15, y - 20, 1.8)}${star(x + 14, y - 22, 1.4)}${star(x + 17, y - 4, 1.6)}${star(x - 17, y, 1.3)}${pet(x, y, '#3b3a46')}<path d="M${x - 5} ${y + 3}h10v8h-10z" fill="#fff8ec"/><circle cx="${x - 4}" cy="${y + 1}" r="1.8" fill="#ffd84a"/><circle cx="${x + 4}" cy="${y + 1}" r="1.8" fill="#ffd84a"/>`, 'ptup')}
    <path class="arttick" d="M264 62l10-8M270 80h13M54 62l-10-8M48 80H35" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

// Hay Hunch card: rows of hay bales on a floating meadow, one tossed up showing carrots, a sign and a napping pet.
export function hayArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const bale = (x, y, cls = '') => `<g class="${cls}"><rect x="${x}" y="${y}" width="40" height="26" rx="4" fill="#e8c25a" ${o}/><rect x="${x + 9}" y="${y}" width="5" height="26" fill="#a8742f"/><rect x="${x + 26}" y="${y}" width="5" height="26" fill="#a8742f"/><path d="M${x + 4} ${y + 8}h8M${x + 18} ${y + 15}h6M${x + 32} ${y + 9}h5" stroke="#f5dc85" stroke-width="2.5" stroke-linecap="round"/></g>`;
  const carrot = (x, y, r) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 2} ${y - 13}l-4-7M${x + 2} ${y - 13}l4-7M${x} ${y - 13}v-8" stroke="#3f9a52" stroke-width="3" stroke-linecap="round"/><path d="M${x - 6} ${y - 12}q6-4 12 0l-5 20q-1 2-2 0z" fill="#ff8a3c" stroke="#3b2219" stroke-width="2.4" stroke-linejoin="round"/></g>`;
  const bales = [];
  for (const [y, xs] of [[66, [78, 124, 216]], [94, [64, 110, 156, 202]]]) for (const x of xs) bales.push(bale(x, y));
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Hay bales on a floating meadow, one tossed up over two carrots, a wooden sign and a napping pet">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="40" cy="16" r="1.6"/><circle cx="270" cy="12" r="1.3"/><circle cx="300" cy="52" r="1.5"/><circle cx="16" cy="60" r="1.2"/><circle cx="150" cy="10" r="1.1"/></g>
    <path d="M22 36l14-8 16 4 8 10-10 8H30z" class="artcloud" fill="#fff"/><path d="M248 24l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <g transform="translate(17 15) scale(.9)" stroke-width="3.3"><path d="M30 118c40-16 220-16 260 0l-16 12c-40 10-188 10-228 0z" fill="#8bca60" ${o}/><path d="M46 130c40 10 188 10 228 0l-40 20h-148z" fill="#c98a5a" ${o}/>
    <path d="M58 92h200l8 30H50z" fill="#d2a56c" ${o}/>
    ${bales.join('')}
    ${carrot(178, 82, -18)}${carrot(190, 84, 16)}
    ${bale(162, 30, 'hbale')}
    <g transform="translate(272 70)"><rect x="-3" y="10" width="6" height="40" fill="#8a5a3c" ${o}/><rect x="-20" y="-14" width="40" height="32" rx="6" fill="#fff4e2" ${o}/><rect x="-20" y="-14" width="40" height="8" rx="4" fill="#ffb547"/><text x="0" y="12" text-anchor="middle" font-family="Rubik, system-ui, sans-serif" font-weight="700" font-size="17" fill="#3b2219">7</text></g>
    <g transform="translate(36 98)"><ellipse cx="-7" cy="-12" rx="5" ry="8" fill="#c9b5f0" ${o}/><ellipse cx="7" cy="-12" rx="5" ry="8" fill="#c9b5f0" ${o}/><ellipse cx="0" cy="0" rx="17" ry="13" fill="#c9b5f0" ${o}/><path d="M-8 -1q3 3 6 0M2 -1q3 3 6 0" stroke="#3b2219" stroke-width="2.4" fill="none" stroke-linecap="round"/><text x="16" y="-18" font-family="Rubik, system-ui, sans-serif" font-weight="700" font-size="15" fill="#7a4fc9" stroke="#fff4e2" stroke-width="3" paint-order="stroke">z z</text></g></g>
  </svg>`;
}

// Pip Party card: five dice in a row on a pink felt tray, two of them hopping, with a little score sheet behind.
export function pipsArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const P = [[], [[17, 17]], [[10, 10], [24, 24]], [[10, 10], [17, 17], [24, 24]], [[10, 10], [24, 10], [10, 24], [24, 24]], [[10, 10], [24, 10], [17, 17], [10, 24], [24, 24]], [[10, 9], [24, 9], [10, 17], [24, 17], [10, 25], [24, 25]]];
  const die = (x, y, rot, v, d, fill = '#fff8ec') => `<g class="pdie" style="--d:${d}ms"><g transform="rotate(${rot} ${x + 17} ${y + 17})"><rect x="${x}" y="${y}" width="34" height="34" rx="8" fill="${fill}" ${o}/>${P[v].map(([px, py]) => `<circle cx="${x + px}" cy="${y + py}" r="${v === 1 ? 5 : 3.2}" fill="${v === 1 ? '#e5543b' : '#3b2219'}"/>`).join('')}</g></g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Five dice showing fives on a pink felt tray next to a score sheet">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="112" cy="14" r="1.6"/><circle cx="204" cy="10" r="1.3"/><circle cx="296" cy="56" r="1.5"/><circle cx="14" cy="66" r="1.2"/><circle cx="160" cy="30" r="1.1"/></g>
    <path d="M20 36l14-8 16 4 8 10-10 8H28z" class="artcloud" fill="#fff"/><path d="M150 24l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <ellipse cx="160" cy="136" rx="154" ry="36" fill="#b9794a" ${o}/>
    <g transform="rotate(8 250 70)"><rect x="224" y="28" width="52" height="84" rx="7" fill="#fff8ec" ${o}/><path d="M233 44h20M233 57h20M233 70h20" fill="none" stroke="#c9a99a" stroke-width="3" stroke-linecap="round"/><path d="M258 43l3 4 6-8M258 56l3 4 6-8" fill="none" stroke="#3fae5d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>
    <rect x="34" y="84" width="204" height="56" rx="12" fill="#8a5a3c" ${o}/><rect x="44" y="92" width="184" height="44" rx="7" fill="#c94f6d" ${o}/>
    ${die(52, 96, -8, 5, 0)}${die(89, 90, 5, 5, -500, '#ffd84a')}${die(126, 98, -3, 5, -1000)}${die(163, 88, 9, 5, -1500, '#ffd84a')}${die(198, 97, -6, 2, -2000)}
    <path class="arttick" d="M100 76l-4-10M140 80v-11M180 74l5-9" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

// Tic-Tac-Toe card: a chunky wooden board on a floating island with crosses and noughts, and one cross dropping in.
export function tttArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const X = (x, y, c, cls = '') => `<g class="${cls}"><path d="M${x - 9} ${y - 9}l18 18M${x + 9} ${y - 9}l-18 18" stroke="#3b2219" stroke-width="11" stroke-linecap="square"/><path d="M${x - 9} ${y - 9}l18 18M${x + 9} ${y - 9}l-18 18" stroke="${c}" stroke-width="5.5" stroke-linecap="square"/></g>`;
  const O = (x, y, c) => `<path d="M${x - 5} ${y - 12}h10l7 7v10l-7 7h-10l-7-7v-10z" fill="${c}" ${o}/><path d="M${x - 2.5} ${y - 5}h5l2.5 2.5v5l-2.5 2.5h-5l-2.5-2.5v-5z" fill="#fff1d6" stroke="#3b2219" stroke-width="2.5" stroke-linejoin="round"/>`;
  const at = (q, r) => [118 + q * 42, 44 + r * 34];
  let tiles = '';
  for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) { const [x, y] = at(q, r); tiles += `<rect x="${x - 19}" y="${y - 15}" width="38" height="30" rx="4" fill="${(q + r) % 2 ? '#f6dfb6' : '#fff1d6'}"/>`; }
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A wooden noughts and crosses board on a floating island with a cross dropping onto it">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="40" cy="16" r="1.6"/><circle cx="270" cy="12" r="1.3"/><circle cx="300" cy="52" r="1.5"/><circle cx="16" cy="60" r="1.2"/><circle cx="64" cy="100" r="1.1"/></g>
    <path d="M22 36l14-8 16 4 8 10-10 8H30z" class="artcloud" fill="#fff"/><path d="M252 30l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <path d="M34 128c40-12 212-12 252 0l-16 10c-40 8-180 8-220 0z" fill="#8bca60" ${o}/><path d="M50 138c40 8 180 8 220 0l-36 12h-148z" fill="#c98a5a" ${o}/>
    <rect x="90" y="20" width="140" height="112" rx="10" fill="#8a5a3c" ${o}/>${tiles}
    ${O(...at(0, 0), '#7fd1e8')}${X(...at(1, 1), '#ff7a59')}${O(...at(2, 1), '#7fd1e8')}${X(...at(0, 2), '#ff7a59')}${O(...at(1, 2), '#7fd1e8')}
    ${X(at(2, 0)[0], at(2, 0)[1] - 6, '#ff7a59', 'tdrop')}
    <path class="arttick" d="M250 96l12-6M254 112h14M72 96l-12-6" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

// Sky Bingo card: a bingo card with a finished row of daubs on a floating island, and three numbered balls hopping past.
export function bingoArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const cols = ['#4aa3ff', '#ff6b8b', '#ffd23f', '#5fcf86', '#ff9440'];
  const daubed = new Set([1, 5, 10, 11, 12, 13, 14, 18, 22]);
  let cells = '';
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    const x = 80 + c * 20, y = 46 + r * 17, i = r * 5 + c;
    cells += `<rect x="${x}" y="${y}" width="17" height="14" rx="3" fill="#fff8ec" stroke="#3b2219" stroke-width="1.6"/>`;
    if (i === 12) cells += `<path d="M${x + 8.5} ${y + 2.4}l1.7 3.4 3.7.5-2.7 2.6.7 3.7-3.4-1.8-3.4 1.8.7-3.7-2.7-2.6 3.7-.5z" fill="#ffd84a" stroke="#3b2219" stroke-width="1.2" stroke-linejoin="round"/>`;
    else if (daubed.has(i)) cells += `<ellipse cx="${x + 8.5}" cy="${y + 7}" rx="6.2" ry="5.2" fill="${r === 2 ? '#ff7a59' : '#7ed3b2'}" opacity=".92"/>`;
    else cells += `<path d="M${x + 5} ${y + 7}h7" stroke="#c9a99a" stroke-width="2.4" stroke-linecap="round"/>`;
  }
  const ball = (x, y, r, c, n, d) => `<g class="bball" style="--d:${d}ms"><circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${o}/><circle cx="${x}" cy="${y}" r="${r * .62}" fill="#fff8ec" stroke="#3b2219" stroke-width="2"/><text x="${x}" y="${y + r * .25}" text-anchor="middle" font-family="Rubik, system-ui, sans-serif" font-weight="700" font-size="${r * .72}" fill="#3b2219">${n}</text></g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A bingo card with one finished row on a floating island, and three numbered balls hopping past">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="46" cy="18" r="1.6"/><circle cx="212" cy="12" r="1.3"/><circle cx="292" cy="20" r="1.5"/><circle cx="50" cy="84" r="1.2"/><circle cx="270" cy="126" r="1.1"/></g>
    <path d="M40 40l14-8 16 4 8 10-10 8H48z" class="artcloud" fill="#fff"/><path d="M196 22l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <path d="M40 130c40-12 200-12 240 0l-16 10c-40 8-168 8-208 0z" fill="#8bca60" ${o}/><path d="M56 140c40 8 168 8 208 0l-34 10h-140z" fill="#c98a5a" ${o}/>
    <g transform="rotate(-5 130 82)"><rect x="72" y="18" width="116" height="118" rx="9" fill="#ff7a59" ${o}/>
      ${cols.map((c, k) => `<rect x="${80 + k * 20}" y="26" width="17" height="15" rx="4" fill="${c}" stroke="#3b2219" stroke-width="1.6"/><text x="${88.5 + k * 20}" y="38" text-anchor="middle" font-family="Rubik, system-ui, sans-serif" font-weight="700" font-size="12" fill="#3b2219">${'BINGO'[k]}</text>`).join('')}
      ${cells}</g>
    ${ball(232, 58, 21, cols[0], 7, 0)}${ball(262, 98, 17, cols[2], 42, -700)}${ball(214, 106, 15, cols[3], 53, -1400)}
    <path class="arttick" d="M258 34l8-9M272 50l12-4M200 80l-9-7" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

// Państwa-miasta card: a sheet of paper with the category columns half filled in, a big letter block and a pencil.
export function pmArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const cols = ['#4aa3ff', '#ff6b8b', '#ffd23f', '#5fcf86'];
  const scr = (x, y, w) => `<path d="M${x} ${y}q${w / 6} -5 ${w / 3} 0t${w / 3} 0t${w / 3} 0" fill="none" stroke="#3b2219" stroke-width="2.2" stroke-linecap="round"/>`;
  let rows = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const x = 62 + c * 32, y = 52 + r * 20;
    rows += `<rect x="${x}" y="${y}" width="29" height="17" rx="3" fill="#fff8ec" stroke="#3b2219" stroke-width="1.6"/>`;
    if (r < 2 || (r === 2 && c < 2)) rows += scr(x + 5, y + 10, 14 + (r * 5 + c * 3) % 6);
  }
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A sheet of paper with columns of words, a big letter block and a pencil on a floating island">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="46" cy="18" r="1.6"/><circle cx="212" cy="12" r="1.3"/><circle cx="292" cy="20" r="1.5"/><circle cx="44" cy="92" r="1.2"/><circle cx="276" cy="124" r="1.1"/></g>
    <path d="M36 44l14-8 16 4 8 10-10 8H44z" class="artcloud" fill="#fff"/><path d="M236 20l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <path d="M40 130c40-12 200-12 240 0l-16 10c-40 8-168 8-208 0z" fill="#8bca60" ${o}/><path d="M56 140c40 8 168 8 208 0l-34 10h-140z" fill="#c98a5a" ${o}/>
    <g transform="rotate(-4 126 82)"><rect x="54" y="22" width="144" height="116" rx="8" fill="#fffaf0" ${o}/>
      ${cols.map((c, k) => `<rect x="${62 + k * 32}" y="30" width="29" height="17" rx="4" fill="${c}" stroke="#3b2219" stroke-width="1.6"/>`).join('')}
      ${rows}</g>
    <g transform="translate(-9 2) rotate(7 240 72)"><g class="pmblock"><path d="M208 50l12-12h54l-12 12z" fill="#ff9a7d" ${o}/><path d="M262 50l12-12v54l-12 12z" fill="#e5543b" ${o}/>
      <rect x="208" y="50" width="54" height="54" rx="6" fill="#ff7a59" ${o}/><rect x="216" y="58" width="38" height="38" rx="6" fill="#fffaf0" stroke="#3b2219" stroke-width="2"/>
      <text x="235" y="88" text-anchor="middle" font-family="Rubik, system-ui, sans-serif" font-weight="700" font-size="31" fill="#3b2219">P</text></g></g>
    <g transform="rotate(38 214 120)"><rect x="176" y="114" width="62" height="12" rx="2" fill="#ffd23f" ${o}/><path d="M238 114l16 6-16 6z" fill="#f3d2b0" ${o}/><path d="M249 118.2l5 1.8-5 1.8z" fill="#3b2219"/><rect x="170" y="114" width="10" height="12" rx="3" fill="#ff8fab" ${o}/></g>
    <path class="arttick" d="M280 40l8-9M286 58l12-3M204 30l-7-9" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

// Cove Clash card: a square bay with two toy boats, a splash and a red cross, and a coconut dropping in.
export function coveArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const at = (q, r) => [92 + q * 34, 34 + r * 26];
  let tiles = '';
  for (let r = 0; r < 4; r++) for (let q = 0; q < 5; q++) { const [x, y] = at(q, r); tiles += `<rect x="${x - 16}" y="${y - 12}" width="32" height="24" rx="4" fill="${(q + r) % 2 ? '#6acff2' : '#8fe0f8'}"/>`; }
  const boat = (x, y, w, c) => `<path d="M${x - w / 2} ${y - 7}h${w - 12}l12 9-12 9h${-(w - 12)}z" fill="${c}" ${o}/><rect x="${x - w / 2 + 6}" y="${y - 3}" width="13" height="10" rx="2" fill="#fff4e2" stroke="#3b2219" stroke-width="2.5"/>`;
  const X = (x, y) => `<path d="M${x - 8} ${y - 7}l16 14M${x + 8} ${y - 7}l-16 14" stroke="#3b2219" stroke-width="10" stroke-linecap="round"/><path d="M${x - 8} ${y - 7}l16 14M${x + 8} ${y - 7}l-16 14" stroke="#ff5a3c" stroke-width="5" stroke-linecap="round"/>`;
  const [bx, by] = at(1, 1), [cx, cy] = at(3, 3), [hx, hy] = at(2, 1), [mx, my] = at(0, 3), [nx, ny] = at(3, 0);
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A square bay with toy boats, a splash, a red cross on a hit boat and a coconut dropping in">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="46" cy="14" r="1.6"/><circle cx="270" cy="12" r="1.3"/><circle cx="296" cy="60" r="1.5"/><circle cx="20" cy="70" r="1.2"/></g>
    <path d="M24 34l14-8 16 4 8 10-10 8H32z" class="artcloud" fill="#fff"/><path d="M264 40l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <rect class="artsea" y="118" width="320" height="32" fill="#3fa9e0"/>
    <rect x="66" y="12" width="188" height="124" rx="10" fill="#d9ab74" ${o}/><rect x="74" y="20" width="172" height="108" rx="5" fill="#2f8fc9" stroke="#3b2219" stroke-width="2.5"/>${tiles}
    ${boat(bx + 17, by, 62, '#ff8fab')}${boat(cx - 17, cy, 62, '#ffc94d')}
    ${X(hx, hy)}
    <circle cx="${mx}" cy="${my}" r="8" fill="#fff" stroke="#3b2219" stroke-width="2.5"/><path d="M${mx - 13} ${my - 12}l3 5M${mx} ${my - 16}v6M${mx + 13} ${my - 12}l-3 5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <g class="cnut"><circle cx="${nx}" cy="${ny - 4}" r="11" fill="#8a5a3c" ${o}/><circle cx="${nx - 3}" cy="${ny - 7}" r="1.6" fill="#3b2219"/><circle cx="${nx + 3}" cy="${ny - 7}" r="1.6" fill="#3b2219"/><circle cx="${nx}" cy="${ny - 2}" r="1.6" fill="#3b2219"/></g>
    <path d="M${nx - 14} ${ny - 20}l-7-9M${nx} ${ny - 24}v-10M${nx + 14} ${ny - 20}l7-9" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round" opacity=".55"/>
  </svg>`;
}

// Bierki card: a heap of pick-up sticks on a round table on a floating island, and the Crown stick being drawn out
export function bierkiArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const stick = (x0, y0, x1, y1, c) => { const mx = t => x0 + (x1 - x0) * t, my = t => y0 + (y1 - y0) * t;
    return `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="#3b2219" stroke-width="10" stroke-linecap="round"/><path d="M${x0} ${y0}L${x1} ${y1}" stroke="#fff1d6" stroke-width="5" stroke-linecap="round"/><path d="M${mx(.13)} ${my(.13)}L${mx(.87)} ${my(.87)}" stroke="${c}" stroke-width="5"/>`; };
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A heap of coloured pick-up sticks on a round table on a floating island, with one stick being drawn out">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="50" cy="16" r="1.6"/><circle cx="272" cy="14" r="1.3"/><circle cx="296" cy="64" r="1.5"/><circle cx="24" cy="70" r="1.2"/><circle cx="170" cy="8" r="1.1"/></g>
    <path d="M44 30l14-8 16 4 8 10-10 8H52z" class="artcloud" fill="#fff"/><path d="M246 22l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <path d="M40 116c40-12 200-12 240 0l-10 14c-44 8-176 8-220 0z" fill="#8bca60" ${o}/><path d="M50 130c44 8 176 8 220 0l-34 19h-152z" fill="#c98a5a" ${o}/>
    <path d="M148 100h24v26h-24z" fill="#a8683c" ${o}/>
    <ellipse cx="160" cy="76" rx="100" ry="38" fill="#d9955b" ${o}/><ellipse cx="160" cy="71" rx="100" ry="38" fill="#e9ad74" ${o}/>
    <ellipse cx="160" cy="71" rx="85" ry="29" fill="#5d4468" stroke="#3b2219" stroke-width="2.5"/>
    ${stick(98, 82, 200, 56, '#3f9a52')}${stick(110, 54, 212, 86, '#2f86cc')}${stick(134, 92, 178, 48, '#d8ad72')}${stick(96, 68, 224, 72, '#e0592f')}${stick(150, 50, 198, 92, '#d9a400')}
    <g class="bkpull">${stick(182, 62, 262, 36, '#e8b22c')}<path d="M246 26l2 10 6-5 4 7 6-7 0 12-18 5z" fill="#ffd34d" ${o} stroke-width="2.5"/></g>
    <path class="arttick" d="M268 52l10-3M270 62l11 2" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

export function poolArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const ball = (x, y, c, stripe = false) => (stripe
    ? `<circle cx="${x}" cy="${y}" r="7" fill="#fff8ec" ${o}/><path d="M${x - 6.4} ${y - 2.6}h12.8v5.2h-12.8z" fill="${c}"/><circle cx="${x}" cy="${y}" r="7" fill="none" ${o}/>`
    : `<circle cx="${x}" cy="${y}" r="7" fill="${c}" ${o}/>`);
  const hole = (x, y) => `<circle cx="${x}" cy="${y}" r="7.5" fill="#2a1422" stroke="#3b2219" stroke-width="2.5"/>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A pool table on a floating island with a rack of plain and striped balls and a cue lined up on the white ball">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="44" cy="14" r="1.6"/><circle cx="278" cy="18" r="1.3"/><circle cx="300" cy="70" r="1.5"/><circle cx="20" cy="74" r="1.2"/><circle cx="160" cy="8" r="1.1"/></g>
    <path d="M18 30l14-8 16 4 8 10-10 8H26z" class="artcloud" fill="#fff"/><path d="M262 40l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <path d="M30 126c44-12 216-12 260 0l-16 10c-44 8-184 8-228 0z" fill="#8bca60" ${o}/><path d="M46 136c44 8 184 8 228 0l-38 13h-152z" fill="#c98a5a" ${o}/>
    <path d="M78 112v18h12v-18zM230 112v18h12v-18z" fill="#a8683c" ${o}/>
    <rect x="58" y="22" width="204" height="98" rx="14" fill="#d9955b" ${o}/>
    <rect x="72" y="35" width="176" height="72" rx="4" fill="#3fae7c" ${o}/>
    <path d="M116 37v68" stroke="#49b987" stroke-width="2"/>
    ${hole(72, 35)}${hole(160, 32)}${hole(248, 35)}${hole(72, 107)}${hole(160, 110)}${hole(248, 107)}
    ${ball(190, 71, '#ffc93c')}${ball(203, 63.5, '#e5543b', true)}${ball(203, 78.5, '#4a7dff')}${ball(216, 56, '#9a6bd6')}${ball(216, 71, '#2a1422')}${ball(216, 86, '#ff8a3c', true)}
    <g class="pcue"><path d="M52 96l56-20" stroke="#3b2219" stroke-width="9" stroke-linecap="round"/><path d="M52 96l56-20" stroke="#efc88f" stroke-width="4" stroke-linecap="round"/><path d="M52 96l14-5" stroke="#e5543b" stroke-width="4" stroke-linecap="round"/></g>
    ${ball(122, 71, '#fff8ec')}
    <path class="arttick" d="M270 62l12-5M272 78h14M270 94l12 5" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

// Small square icons for the Today tiles.
export const HAY_ICON = `<svg viewBox="0 0 120 120"><g stroke="#3b2219" stroke-width="5" stroke-linejoin="round">
  <path d="M79 22 84 4l7 9 10-7-7 18z" fill="#6fc266"/><path d="M68 20h36l-10 34H78z" fill="#ff9a3d"/>
  <path d="M14 56 30 40h62l16 16z" fill="#ffe08a"/><path d="M14 56h94v46H14z" fill="#f5bd42"/></g>
  <path d="M40 40 28 56v46M82 40l12 16v46" fill="none" stroke="#3b2219" stroke-width="5" stroke-linejoin="round"/>
  <path d="M40 70h14M62 84h18M44 92h10M70 68h10" stroke="#c98a1e" stroke-width="5" stroke-linecap="round"/></svg>`;
// Pet Mahjong tile: two chunky tiles, a star and a leaf.
export const MJ_ICON = `<svg viewBox="0 0 120 120"><g transform="rotate(-8 60 60)">${mjTile(18, 26, 's', 46, 60)}</g><g transform="rotate(7 60 60)">${mjTile(58, 34, 'l', 46, 60)}</g></svg>`;
// Lucky Wheel tile: a blocky eight-slice wheel with a red pointer and a gold hub.
export const WHEEL_ICON = `<svg viewBox="0 0 120 120"><g stroke="#3b2219" stroke-width="4" stroke-linejoin="round"><path d="M60 62 43.2 21.3 76.8 21.3z" fill="#ffb547"/><path d="M60 62 76.8 21.3 100.7 45.2z" fill="#7ed3b2"/><path d="M60 62 100.7 45.2 100.7 78.8z" fill="#ff8fab"/><path d="M60 62 100.7 78.8 76.8 102.7z" fill="#6fb8e6"/><path d="M60 62 76.8 102.7 43.2 102.7z" fill="#ffd84a"/><path d="M60 62 43.2 102.7 19.3 78.8z" fill="#e5543b"/><path d="M60 62 19.3 78.8 19.3 45.2z" fill="#a58be0"/><path d="M60 62 19.3 45.2 43.2 21.3z" fill="#7ed3b2"/>
  <rect x="50" y="52" width="20" height="20" rx="3" fill="#fff4e2"/><path d="M50 6h20v12l-10 14-10-14z" fill="#e5543b"/></g></svg>`;
export const POP_ICON = `<svg viewBox="0 0 120 120"><g stroke="#3b2219" stroke-width="5" stroke-linejoin="round">
  <rect x="10" y="42" width="32" height="36" rx="9" fill="#ff9a4d"/><rect x="44" y="42" width="32" height="36" rx="9" fill="#ff9a4d"/><rect x="78" y="42" width="32" height="36" rx="9" fill="#ff9a4d"/>
  <rect x="44" y="6" width="32" height="34" rx="9" fill="#6fa8ee"/><rect x="44" y="80" width="32" height="34" rx="9" fill="#8fd16a"/></g>
  <g fill="#3b2219"><circle cx="21" cy="58" r="3"/><circle cx="31" cy="58" r="3"/><circle cx="55" cy="58" r="3"/><circle cx="65" cy="58" r="3"/><circle cx="89" cy="58" r="3"/><circle cx="99" cy="58" r="3"/></g>
  <path d="M14 46l4-12 8 8M106 46l-4-12-8 8M48 46l4-12 8 8M72 46l-4-12-8 8M82 46l4-12 8 8M38 46l-4-12-8 8" fill="#ff9a4d" stroke="#3b2219" stroke-width="4" stroke-linejoin="round"/></svg>`;
// Pet Battles (the hub's Today tile): the Arena Flag on its pole, with a spark on the pennant.
export const BATTLE_ICON = `<svg viewBox="0 0 120 120"><g stroke="#3b2219" stroke-width="5" stroke-linejoin="round">
  <path d="M30 14v92" fill="none"/><path d="M30 16h66L82 36l14 20H30z" fill="#e5543b"/>
  <path d="M64 22 52 40h10l-6 14 16-20H62l6-12z" fill="#ffd84a" stroke-width="3.5"/>
  <ellipse cx="30" cy="104" rx="20" ry="8" fill="#7ed3b2"/></g><circle cx="30" cy="12" r="6" fill="#ffd84a" stroke="#3b2219" stroke-width="4"/></svg>`;
export const FARM_ICON = `<svg viewBox="0 0 120 120"><g stroke="#3b2219" stroke-width="5" stroke-linejoin="round">
  <path d="M22 58h76v46H22z" fill="#e5543b"/><path d="M12 60 34 28h52l22 32z" fill="#8a4a3a"/><path d="M34 28h52l-10-12H44z" fill="#a85f48"/>
  <path d="M46 72h28v32H46z" fill="#fff4e2"/></g>
  <path d="M46 72l28 32M74 72 46 104" stroke="#3b2219" stroke-width="4"/>
  <g fill="#fff4e2" stroke="#3b2219" stroke-width="3"><ellipse cx="60" cy="50" rx="6.5" ry="5.5"/><circle cx="50" cy="42" r="3.4"/><circle cx="60" cy="38" r="3.4"/><circle cx="70" cy="42" r="3.4"/></g></svg>`;
export const MYSTERY_ICON = '<svg viewBox="0 0 120 120"><path d="M34 34 26 8l22 14a36 36 0 0 1 24 0L94 8l-8 26a40 38 0 1 1-52 0z" fill="#6a5aa8" stroke="#3b2219" stroke-width="5" stroke-linejoin="round"/><text x="60" y="84" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="700" font-size="52" fill="#ffd95a">?</text></svg>';

// Pet Parade card: a fan of four element-colour cards with big numbers and little pets, a grey wild card with the
// colour wheel hopping in the middle, and the direction arrows round them.
export function paradeArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const pet = (x, y, c, ears) => `<g transform="translate(${x} ${y})">${ears === 'bun' ? `<ellipse cx="-5" cy="-10" rx="3.2" ry="6.5" fill="${c}" ${o}/><ellipse cx="5" cy="-10" rx="3.2" ry="6.5" fill="${c}" ${o}/>` : `<path d="M-9 -4l1-9 6 4.5zM9 -4l-1-9-6 4.5z" fill="${c}" ${o}/>`}<rect x="-10" y="-7" width="20" height="17" rx="6" fill="${c}" ${o}/><circle cx="-3.6" cy="1" r="1.7" fill="#3b2219"/><circle cx="3.6" cy="1" r="1.7" fill="#3b2219"/></g>`;
  const num = (x, y, t, s = 15) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Rubik, system-ui, sans-serif" font-weight="700" font-size="${s}" fill="#fff" stroke="#3b2219" stroke-width="4" paint-order="stroke">${t}</text>`;
  const card = (x, y, rot, col, petCol, ears, t) => `<g transform="rotate(${rot} ${x + 24} ${y + 34})"><rect x="${x}" y="${y}" width="48" height="68" rx="8" fill="${col}" ${o}/><rect x="${x + 9}" y="${y + 10}" width="30" height="42" rx="13" fill="#fff8ec" ${o}/>${pet(x + 24, y + 30, petCol, ears)}${num(x + 9, y + 16, t)}<circle cx="${x + 24}" cy="${y + 56}" r="8" fill="${col}" ${o}/>${num(x + 24, y + 61, t, 12)}</g>`;
  const wheel = (x, y, r) => ['#3f9a52', '#e0592f', '#2f86cc', '#d9a400'].map((c, i) => { const a0 = -Math.PI / 2 + i * Math.PI / 2, a1 = a0 + Math.PI / 2; return `<path d="M${x} ${y}L${(x + Math.cos(a0) * r).toFixed(1)} ${(y + Math.sin(a0) * r).toFixed(1)}A${r} ${r} 0 0 1 ${(x + Math.cos(a1) * r).toFixed(1)} ${(y + Math.sin(a1) * r).toFixed(1)}z" fill="${c}"/>`; }).join('') + `<circle cx="${x}" cy="${y}" r="${r}" fill="none" ${o}/>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A fan of green, orange, blue and yellow pet cards with numbers, and a grey wild card with a four-colour wheel in the middle">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="50" r="1.5"/><circle cx="18" cy="60" r="1.2"/><circle cx="64" cy="14" r="1.2"/></g>
    <path d="M22 34l14-8 16 4 8 10-10 8H30z" class="artcloud" fill="#fff"/><path d="M254 26l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <ellipse cx="160" cy="134" rx="152" ry="36" fill="#b9794a" ${o}/><ellipse cx="160" cy="128" rx="140" ry="30" fill="#fff1d6" ${o}/>
    <path d="M40 124a120 22 0 0 0 240 0" fill="none" stroke="#3f9a52" stroke-width="5" stroke-dasharray="2 14" stroke-linecap="round"/>
    ${card(60, 54, -20, '#3f9a52', '#8fd18a', 'bun', 7)}${card(98, 44, -9, '#e0592f', '#ffab6b', '', 3)}
    ${card(174, 44, 9, '#2f86cc', '#8cc6f0', 'bun', 7)}${card(212, 54, 20, '#d9a400', '#ffd96b', '', 5)}
    <g class="ppup"><rect x="136" y="26" width="48" height="68" rx="8" fill="#8a7f76" ${o}/>${wheel(160, 54, 16)}${num(160, 88, '+4', 14)}</g>
    <path class="arttick" d="M264 62l10-8M270 80h13M54 62l-10-8M48 80H35" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

// Copycat Isle card: a lawn island with a hay bale, a bench and pumpkins; one pumpkin has peeking eyes (a hider)
// and squeaks, while a seeker with a magnifying glass and their pet creeps up from the right.
export function copyArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const pumpkin = (x, y, s = 1, eyes = false) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="17" ry="13" fill="#ff8a2a" ${o}/><path d="M0 -13v26M-9 -11c-4 6-4 16 0 22M9 -11c4 6 4 16 0 22" fill="none" stroke="#c8641a" stroke-width="2"/><path d="M0 -13c0-6 3-8 6-9" fill="none" stroke="#5b8a3a" stroke-width="4" stroke-linecap="round"/>${eyes ? '<g class="ccpeek"><circle cx="-6" cy="-1" r="3.6" fill="#fff"/><circle cx="6" cy="-1" r="3.6" fill="#fff"/><circle cx="-5" cy="-1" r="1.8" fill="#3b2219"/><circle cx="7" cy="-1" r="1.8" fill="#3b2219"/></g>' : ''}</g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A little island with benches, a hay bale and pumpkins. One pumpkin peeks out with two eyes while a seeker with a magnifying glass and a pet creeps closer">
    <rect class="artsky" width="320" height="150" fill="#8fd6f7"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="40" r="1.5"/><circle cx="18" cy="50" r="1.2"/><circle cx="160" cy="30" r="1.1"/></g>
    <path d="M30 28h34v10H30zM46 20h26v10H46z" class="artcloud" fill="#fff"/><path d="M236 18h30v9h-30zM224 26h28v9h-28z" class="artcloud" fill="#fff"/>
    <path d="M6 108c40-24 268-24 308 0l-14 14c-34 14-246 14-280 0z" fill="#8bca60" ${o}/>
    <path d="M20 122c34 16 246 16 280 0l-30 22H50z" fill="#c98a5a" ${o}/>
    <g ${o}><rect x="30" y="78" width="40" height="26" rx="4" fill="#f2cc5b"/><path d="M42 78v26M58 78v26" stroke="#c99a33" stroke-width="2.5"/></g>
    <g ${o}><path d="M82 84h46v6H82z" fill="#b77b4a"/><path d="M84 72h42v7H84z" fill="#b77b4a"/><path d="M88 90v14M122 90v14M86 72v32M124 72v32" fill="none" stroke="#5b4636" stroke-width="3"/></g>
    ${pumpkin(150, 98)}${pumpkin(184, 101, .9, true)}${pumpkin(214, 99, .8)}
    <g class="ccsq"><path d="M172 70l4-8M184 66v-9M196 70l-4-8" stroke="#ffd34d" stroke-width="3.5" stroke-linecap="round"/></g>
    <g class="ccseek">
      <circle cx="266" cy="58" r="14" fill="#f7cba6" ${o}/><path d="M252 56c2-12 26-14 28-2-8-4-18-4-28 2z" fill="#5b3a2a" ${o}/>
      <circle cx="261" cy="60" r="2" fill="#3b2219"/><circle cx="270" cy="60" r="2" fill="#3b2219"/><path d="M262 66q4 2 7 0" fill="none" stroke="#3b2219" stroke-width="2" stroke-linecap="round"/>
      <path d="M252 104l4-30h22l4 30z" fill="#7ed3b2" ${o}/><path d="M256 80l-16 6" stroke="#3b2219" stroke-width="7" stroke-linecap="round"/><path d="M256 80l-16 6" stroke="#7ed3b2" stroke-width="3" stroke-linecap="round"/>
      <circle cx="232" cy="88" r="10" fill="#cdeeff" fill-opacity=".7" ${o}/><path d="M238 95l6 7" stroke="#3b2219" stroke-width="5" stroke-linecap="round"/>
      <g transform="translate(292 96)"><ellipse cx="0" cy="4" rx="13" ry="9" fill="#fff4e2" ${o}/><circle cx="-10" cy="-4" r="8" fill="#fff4e2" ${o}/><path d="M-16 -10l-2-8 6 4zM-6 -11l2-8 3 7z" fill="#ffd0dc" ${o}/><circle cx="-12" cy="-4" r="1.6" fill="#3b2219"/><circle cx="-18" cy="-2" r="1.8" fill="#3b2219"/></g>
    </g></svg>`;
}

// Burrow Bop card: three burrows on a floating lawn, a pet popping out of the middle one under a pillow mallet,
// a sleeper in a nightcap on the left, and three hearts.
export function bopArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const heart = (x, y) => `<path d="M${x} ${y + 9}c-7-5-9-8-9-11 0-3 2-5 4.6-5 1.8 0 3.4 1 4.4 2.5 1-1.5 2.6-2.5 4.4-2.5 2.6 0 4.6 2 4.6 5 0 3-2 6-9 11z" fill="#ff5a7a" stroke="#3b2219" stroke-width="2.5" stroke-linejoin="round"/>`;
  const mound = x => `<ellipse cx="${x}" cy="100" rx="27" ry="10" fill="#c28a55" ${o}/><ellipse cx="${x}" cy="99" rx="18" ry="6" fill="#3a2418"/>`;
  const lip = x => `<path d="M${x - 27} 100a27 10 0 0 0 54 0l-9 0a18 6 0 0 1-36 0z" fill="#c28a55" ${o}/>`;
  const star = (x, y, r) => `<path d="M${x} ${y - r}l${r * .3} ${r * .7} ${r * .7} ${r * .3}-${r * .7} ${r * .3}-${r * .3} ${r * .7}-${r * .3}-${r * .7}-${r * .7}-${r * .3} ${r * .7}-${r * .3}z" fill="#ffe46b" stroke="#3b2219" stroke-width="2" stroke-linejoin="round"/>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A pet popping out of a burrow under a pillow mallet, a sleeping pet in a nightcap in the next burrow, and three hearts">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="60" cy="52" r="1.5"/><circle cx="270" cy="20" r="1.3"/><circle cx="282" cy="78" r="1.5"/><circle cx="130" cy="14" r="1.2"/></g>
    <path d="M232 30l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/><path d="M46 62l10-5 12 3 5 7-7 5H52z" class="artcloud" fill="#fff"/>
    ${heart(58, 16)}${heart(84, 16)}${heart(110, 16)}
    <path d="M62 122h196l-22 24H84z" fill="#c98a5a" ${o}/><path d="M48 96h224l-12 26H60z" fill="#8bca60" ${o}/><path d="M60 122h200" stroke="#3b2219" stroke-width="3"/>
    ${mound(98)}${mound(160)}${mound(222)}
    <g class="bbzz"><ellipse cx="98" cy="86" rx="15" ry="16" fill="#9be07a" ${o}/><path d="M90 86q3 3 6 0M100 86q3 3 6 0" fill="none" stroke="#3b2219" stroke-width="2" stroke-linecap="round"/><path d="M82 78q16-12 32 0l-2 4q-14-7-28 0z" fill="#fff" ${o}/><path d="M86 76q8-24 30-14-14 2-8 14z" fill="#6f8cff" ${o}/><circle cx="117" cy="62" r="4.5" fill="#fff" stroke="#3b2219" stroke-width="2.5"/>
      <path d="M122 78h7l-7 8h7M134 64h9l-9 10h9" fill="none" stroke="#3b2219" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M122 78h7l-7 8h7M134 64h9l-9 10h9" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>
    ${lip(98)}
    <g class="bbpet"><path d="M148 62l-2-14 12 8zM172 62l2-14-12 8z" fill="#ff9b54" ${o}/><ellipse cx="160" cy="80" rx="18" ry="21" fill="#ff9b54" ${o}/><ellipse cx="160" cy="88" rx="10" ry="10" fill="#ffd9b0"/>
      <circle cx="153" cy="76" r="3.2" fill="#3b2219"/><circle cx="167" cy="76" r="3.2" fill="#3b2219"/><circle cx="152" cy="75" r="1" fill="#fff"/><circle cx="166" cy="75" r="1" fill="#fff"/><path d="M157 83q3 3 6 0" fill="none" stroke="#3b2219" stroke-width="2" stroke-linecap="round"/><circle cx="147" cy="83" r="2.5" fill="#ff8a9a"/><circle cx="173" cy="83" r="2.5" fill="#ff8a9a"/></g>
    ${lip(160)}${lip(222)}
    <g class="bbmal" transform="rotate(-38 214 52)"><rect x="210" y="52" width="8" height="46" rx="2" fill="#c98a52" ${o}/><rect x="188" y="26" width="52" height="30" rx="7" fill="#ff8fab" ${o}/><rect x="184" y="23" width="10" height="36" rx="3" fill="#fff6e6" ${o}/><rect x="234" y="23" width="10" height="36" rx="3" fill="#fff6e6" ${o}/></g>
    ${star(136, 52, 8)}${star(184, 70, 6)}${star(150, 36, 5)}
  </svg>`;
}

// Kalambury: an easel with a half-finished doodle of a cat, a big pencil drawing it, and two guess bubbles.
export function kalArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="An easel with a doodle of a cat, a pencil drawing it, and two speech bubbles with guesses">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="52" cy="20" r="1.6"/><circle cx="258" cy="14" r="1.3"/><circle cx="286" cy="70" r="1.5"/><circle cx="44" cy="96" r="1.2"/></g>
    <path d="M44 38l14-8 16 4 8 10-10 8H52z" class="artcloud" fill="#fff"/><path d="M236 104l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <path d="M48 134c40-10 184-10 224 0l-16 9c-40 7-152 7-192 0z" fill="#8bca60" ${o}/><path d="M64 143c40 7 152 7 192 0l-30 7H94z" fill="#c98a5a" ${o}/>
    <path d="M112 108l-10 30M208 108l10 30M160 108v28" fill="none" stroke="#8a5a3c" stroke-width="7" stroke-linecap="round"/><path d="M112 108l-10 30M208 108l10 30M160 108v28" fill="none" stroke="#3b2219" stroke-width="10" stroke-linecap="round" opacity=".001"/>
    <rect x="92" y="18" width="136" height="96" rx="7" fill="#b9794a" ${o}/><rect x="101" y="27" width="118" height="78" rx="3" fill="#fffdf6" stroke="#3b2219" stroke-width="2.4"/>
    <g fill="none" stroke="#3b2219" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M128 60l-2-18 14 9c7-3 15-3 22 0l14-9-2 18c5 8 4 20-4 27-10 8-28 8-38 0-8-7-9-19-4-27z" fill="#ffd9a8"/>
      <path d="M142 68v3M160 68v3"/><path d="M148 77c2 2 4 2 6 0" /><path d="M126 76l-12-2M126 81l-11 3M176 76l12-2M176 81l11 3" stroke-width="2.4"/>
    </g>
    <path d="M186 44c6-6 16-6 20 0" fill="none" stroke="#e5392f" stroke-width="3.4" stroke-linecap="round"/><path d="M190 96h18" fill="none" stroke="#37b8f2" stroke-width="3.4" stroke-linecap="round"/>
    <g class="kpen"><path d="M196 86l8-4 44-46 10 10-44 46z" fill="#ffd23f" ${o}/><path d="M248 36l8-8c3-3 7-3 10 0s3 7 0 10l-8 8z" fill="#ff8fab" ${o}/><path d="M196 86l8-4 6 6-4 8z" fill="#f6c9a0" ${o}/><path d="M196 86l4-2 3 3-2 4z" fill="#3b2219"/></g>
    <g><path d="M36 54h44c5 0 8 3 8 8v18c0 5-3 8-8 8H62l-10 10v-10H36c-5 0-8-3-8-8V62c0-5 3-8 8-8z" fill="#fffdf6" ${o}/><circle cx="44" cy="71" r="3.4" fill="#3b2219"/><circle cx="58" cy="71" r="3.4" fill="#3b2219"/><circle cx="72" cy="71" r="3.4" fill="#3b2219"/></g>
    <g><path d="M244 60h36c5 0 8 3 8 8v14c0 5-3 8-8 8h-8v9l-10-9h-18c-5 0-8-3-8-8V68c0-5 3-8 8-8z" fill="#7ed3b2" ${o}/><path d="M252 75l7 7 14-14" fill="none" stroke="#3b2219" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>
    <path class="arttick" d="M84 30l-8-8M70 44H58" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}
// Lantern Night: an island at dusk, a campfire, an islander holding up a lantern, a Sneak peeking out of a hollow log
// with glowing eyes, and the ferry waiting off the dock.
export function lanternArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="An islander with a lantern by a campfire at dusk, a Sneak peeking out of a hollow log and a ferry by the dock">
    <rect class="artsky" width="320" height="150" fill="#b9a6e6"/><rect class="artsky" y="70" width="320" height="80" fill="#ffc7a1"/>
    <g class="artstars" fill="#fff6d8"><circle cx="58" cy="18" r="1.6"/><circle cx="96" cy="34" r="1.2"/><circle cx="210" cy="12" r="1.4"/><circle cx="182" cy="40" r="1.1"/><circle cx="40" cy="52" r="1.2"/></g>
    <circle cx="226" cy="40" r="15" fill="#fff1c9" stroke="#3b2219" stroke-width="2.4"/>
    <path d="M30 34l12-6 14 4 6 8-8 6H38z" class="artcloud" fill="#fff"/>
    <path class="artsea" d="M0 104h320v46H0z" fill="#6f7fc8"/>
    <g ${o}><path d="M222 92l4 16h52l6-16z" fill="#e5543b"/><path d="M224 92h58" stroke-width="3"/><rect x="242" y="76" width="22" height="16" rx="2" fill="#fff4e2"/><rect x="238" y="72" width="30" height="5" rx="2" fill="#3f7fc4"/><rect x="250" y="60" width="7" height="12" fill="#3b2219"/></g>
    <path d="M198 108h30v5h-30z" fill="#9a6a44" ${o}/>
    <path d="M36 140c30-36 216-36 246 0z" fill="#8bca60" ${o}/><path d="M52 140c26 8 186 8 214 0l-26 10H78z" fill="#c98a5a" ${o}/>
    <g ${o}><ellipse cx="216" cy="118" rx="26" ry="12" fill="#7a5236"/><ellipse cx="192" cy="118" rx="8" ry="11" fill="#d8b07a"/><ellipse cx="192" cy="118" rx="4.5" ry="7" fill="#2a1a12" stroke-width="2"/></g>
    <circle cx="190.5" cy="116" r="1.6" fill="#ff5a4a"/><circle cx="194" cy="116" r="1.6" fill="#ff5a4a"/>
    <g ${o}><path d="M150 124l12-4 12 4-12 6z" fill="#7a5236"/><path d="M162 98c8 8 10 16 0 24-10-8-8-16 0-24z" fill="#ff8a3c"/><path d="M162 108c4 4 4 9 0 13-4-4-4-9 0-13z" fill="#ffd34d" stroke-width="2"/></g>
    <g ${o}><rect x="96" y="96" width="22" height="30" rx="6" fill="#4aa8f0"/><circle cx="107" cy="86" r="11" fill="#f6c9a0"/><path d="M96 82c2-10 20-12 22 0z" fill="#6b4a2c"/>
      <path d="M118 100l14-12" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M118 100l14-12" stroke="#4aa8f0" stroke-width="3" stroke-linecap="round" fill="none"/>
      <path d="M130 70h10M135 66v4" stroke-linecap="round" fill="none"/><path d="M129 74h12l-2 14h-8z" fill="#ffd34d"/></g>
    <circle cx="104" cy="86" r="1.6" fill="#3b2219"/><circle cx="111" cy="86" r="1.6" fill="#3b2219"/><path d="M104 91q3 2 6 0" fill="none" stroke="#3b2219" stroke-width="1.6" stroke-linecap="round"/>
    <g ${o}><path d="M70 128c-4-8 2-14 8-12 3-6 12-6 14 0 6-2 10 6 6 12z" fill="#ffffff"/><circle cx="76" cy="114" r="3.6" fill="#ffffff"/><circle cx="90" cy="114" r="3.6" fill="#ffffff"/></g>
    <circle cx="80" cy="121" r="1.4" fill="#3b2219"/><circle cx="87" cy="121" r="1.4" fill="#3b2219"/>
    <path class="arttick" d="M146 74l-4-6M178 74l4-6M162 70v-8" fill="none" stroke="#3b2219" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
}
// Word in a Bottle: a corked bottle afloat with a letter tile inside.
export const WORD_ICON = '<svg viewBox="0 0 120 120"><path d="M0 92q15-10 30 0t30 0 30 0 30 0v28H0z" fill="#3f8fd0"/><g transform="rotate(-24 60 62)"><g stroke="#3b2219" stroke-width="5" stroke-linejoin="round"><rect x="51" y="8" width="18" height="16" rx="3" fill="#c98a4b"/><path d="M48 22h24v14q16 8 16 26v34q0 10-10 10H42q-10 0-10-10V62q0-18 16-26z" fill="#c9f1ee"/><rect x="42" y="58" width="36" height="36" rx="7" fill="#ffb238"/></g><text x="60" y="87" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="700" font-size="30" fill="#3b2219">A</text></g><path d="M0 100q15-10 30 0t30 0 30 0 30 0v20H0z" fill="#6fb8e6" opacity=".85"/></svg>';

// Word Reef card: a corner of the island board with sand squares, a wave and a starfish square, the sea in the
// corner, and three chunky letter tiles spelling a word, one lifted as if being laid.
export function reefArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const S = 23, X = 58, Y = 36, kind = ['#..w', '.p..', '..*.', 'w..s'], col = { '.': '#f4e2b4', p: '#ffc4d6', s: '#ffb062', w: '#86d0f2', '*': '#ffd84a' };
  let sq = '';
  kind.forEach((row, r) => [...row].forEach((k, c) => {
    const x = X + c * S, y = Y + r * S;
    sq += k === '#' ? `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="#5cc3e8"/>` : `<rect x="${x + 1}" y="${y + 1}" width="${S - 2}" height="${S - 2}" rx="3" fill="${col[k]}" stroke="#3b2219" stroke-width="1.4"/>`;
  }));
  const tile = (x, y, l, v, k = 26, cls = '') => `<g${cls ? ` class="${cls}"` : ''}><rect x="${x}" y="${y + 3}" width="${k}" height="${k}" rx="5" fill="#5b3a22"/><rect x="${x}" y="${y}" width="${k}" height="${k}" rx="5" fill="#fff4dc" stroke="#3b2219" stroke-width="2.4"/>
    <text x="${x + k * .46}" y="${y + k * .72}" text-anchor="middle" font-family="Rubik, system-ui, sans-serif" font-weight="800" font-size="${k * .62}" fill="#3b2219">${l}</text><text x="${x + k * .82}" y="${y + k * .88}" text-anchor="middle" font-family="Rubik, system-ui, sans-serif" font-weight="700" font-size="${k * .26}" fill="#3b2219">${v}</text></g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Letter tiles spelling a word on an island board with sand squares and the sea in the corner">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="30" cy="20" r="1.6"/><circle cx="160" cy="14" r="1.3"/><circle cx="300" cy="64" r="1.5"/><circle cx="24" cy="104" r="1.2"/></g>
    <path d="M14 44l10-6 12 3 6 7-8 5H18z" class="artcloud" fill="#fff"/>
    <path d="M30 136c40-12 220-12 260 0l-16 10c-40 8-188 8-228 0z" fill="#8bca60" ${o}/>
    <g transform="rotate(-5 104 82)"><rect x="${X - 6}" y="${Y - 6}" width="${S * 4 + 12}" height="${S * 4 + 12}" rx="7" fill="#cfa56a" ${o}/>${sq}
      ${tile(X + S - 1, Y + S * 2 - 1, 'K', 2, 22)}${tile(X + S * 2 - 1, Y + S * 2 - 1, 'O', 1, 22)}</g>
    ${tile(176, 52, 'T', 2, 30, 'rfbob')}
    <path d="M172 92c-8 4-12 6-18 4" fill="none" stroke="#3b2219" stroke-width="2.4" stroke-dasharray="4 5" stroke-linecap="round"/>
    <g transform="translate(240 104)"><rect x="-30" y="0" width="72" height="20" rx="6" fill="#a86a42" ${o}/><rect x="-23" y="-12" width="18" height="18" rx="3" fill="#fff4dc" stroke="#3b2219" stroke-width="2"/><rect x="-1" y="-12" width="18" height="18" rx="3" fill="#fff4dc" stroke="#3b2219" stroke-width="2"/><rect x="21" y="-12" width="18" height="18" rx="3" fill="#e2fbf6" stroke="#3b2219" stroke-width="2"/></g>
    <path class="arttick" d="M212 50l8-6M214 66l10 0" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}
// Sky Runway: a pink runway running towards you on an island, a red curtain at the back, a model in a gown striking a
// pose with a bouquet, and star cards held up by the judges.
export function runwayArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A model in a gown posing on a pink runway while judges hold up star cards">
    <rect class="artsky" width="320" height="150" fill="#bfe6ff"/>
    <path d="M24 26l12-6 14 4 6 8-8 6H32z" class="artcloud" fill="#fff"/><path d="M262 18l10-5 12 3 5 7-7 5h-20z" class="artcloud" fill="#fff"/>
    <path d="M10 150c20-40 280-40 300 0z" fill="#8bca60" ${o}/>
    <g ${o}><rect x="104" y="14" width="112" height="72" rx="4" fill="#c8342b"/><path d="M118 14v72M132 14v72M146 14v72M174 14v72M188 14v72M202 14v72" stroke-width="2"/><rect x="98" y="8" width="124" height="12" rx="3" fill="#ffc94d"/></g>
    <path d="M124 86h72l34 64H90z" fill="#fbf7ff" ${o}/><path d="M134 90h52l26 60h-104z" fill="#ff8fab"/>
    <g fill="#fff0b0" stroke="#3b2219" stroke-width="1.6"><circle cx="122" cy="96" r="3"/><circle cx="113" cy="114" r="3.4"/><circle cx="103" cy="134" r="3.8"/><circle cx="198" cy="96" r="3"/><circle cx="207" cy="114" r="3.4"/><circle cx="217" cy="134" r="3.8"/></g>
    <g ${o}><path d="M146 112l14-34 14 34z" fill="#ffc94d"/><rect x="153" y="66" width="14" height="16" rx="4" fill="#ffc94d"/><circle cx="160" cy="56" r="11" fill="#f6c9a0"/><path d="M149 52c2-12 20-12 22 0l-4-2-7 3-7-3z" fill="#7a4a2b"/>
      <path d="M152 46l3-7 5 5 5-5 3 7z" fill="#ffe27a" stroke-width="2"/><path d="M167 72l14-14" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M181 58l-3-8 9 2z" fill="#ff8fab" stroke-width="2"/><path d="M153 72l-10 8" stroke-width="5" stroke-linecap="round" fill="none"/></g>
    <circle cx="156.5" cy="56" r="1.5" fill="#3b2219"/><circle cx="163.5" cy="56" r="1.5" fill="#3b2219"/><path d="M157 61q3 2 6 0" fill="none" stroke="#3b2219" stroke-width="1.6" stroke-linecap="round"/>
    <g ${o}><rect x="34" y="86" width="26" height="22" rx="4" fill="#fff4e2"/><path d="M47 90l2.4 5 5.4.6-4 3.6 1.2 5.3-5-2.8-5 2.8 1.2-5.3-4-3.6 5.4-.6z" fill="#ffc93c" stroke-width="1.5"/><path d="M47 108v14" stroke-width="3"/></g>
    <g ${o}><rect x="258" y="80" width="26" height="22" rx="4" fill="#fff4e2"/><path d="M271 84l2.4 5 5.4.6-4 3.6 1.2 5.3-5-2.8-5 2.8 1.2-5.3-4-3.6 5.4-.6z" fill="#ffc93c" stroke-width="1.5"/><path d="M271 102v16" stroke-width="3"/></g>
    <path class="arttick" d="M134 40l-8-4M188 40l8-4M160 30v-6" fill="none" stroke="#3b2219" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
}
// Spyglass Isle: a meadow crowded with little pets, and a brass spyglass whose lens shows the one being hunted,
// a fox cub with a flame tail, ringed in gold.
export function spyArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const pet = (x, y, c, e = '#3b2219', s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-12 -8l-3-11 9 6M12 -8l3-11-9 6" fill="${c}" ${o}/><ellipse cx="0" cy="0" rx="15" ry="13" fill="${c}" ${o}/><circle cx="-5" cy="-1" r="2" fill="${e}"/><circle cx="5" cy="-1" r="2" fill="${e}"/></g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A brass spyglass over a meadow crowded with little pets, its lens showing the hidden fox cub">
    <rect class="artsky" width="320" height="150" fill="#bfe6ff"/>
    <path d="M30 24l12-6 14 4 6 8-8 6H38z" class="artcloud" fill="#fff"/>
    <path d="M0 150V70c60-18 260-18 320 0v80z" fill="#8bca60" ${o}/>
    <g fill="#f7f3d0"><circle cx="40" cy="92" r="3"/><circle cx="290" cy="100" r="3"/><circle cx="150" cy="140" r="3"/></g><g fill="#f3a6c0"><circle cx="110" cy="84" r="3"/><circle cx="246" cy="138" r="3"/></g>
    ${pet(36, 118, '#f4d06f')}${pet(82, 96, '#9ad8ff', '#3b2219', .9)}${pet(118, 132, '#c8e66b')}${pet(196, 98, '#e8a0e0', '#3b2219', .85)}${pet(232, 126, '#ffb547')}${pet(282, 132, '#7ed3b2', '#3b2219', 1.05)}${pet(262, 90, '#d9c6b0', '#3b2219', .8)}
    <g ${o}><path d="M150 64l64-36 10 18-64 36z" fill="#e9b949"/><path d="M196 38l14-8 10 18-14 8z" fill="#c98f2a"/><path d="M214 28l8-4 10 18-8 4z" fill="#3b2219"/></g>
    <circle cx="144" cy="76" r="27" fill="#ffe9a8" ${o}/><circle cx="144" cy="76" r="20" fill="#d8f1ff" stroke="#3b2219" stroke-width="2.4"/>
    <g transform="translate(144 80)"><path d="M10 6c10 2 13-8 8-12-1 6-5 6-8 4z" fill="#ff8a3c" stroke="#3b2219" stroke-width="2"/><path d="M-9 -7l-3-9 8 5M9 -7l3-9-8 5" fill="#ff7a3c" stroke="#3b2219" stroke-width="2" stroke-linejoin="round"/><ellipse cx="0" cy="0" rx="12" ry="10" fill="#ff7a3c" stroke="#3b2219" stroke-width="2"/><ellipse cx="0" cy="4" rx="6" ry="4" fill="#fff3e0"/><circle cx="-4" cy="-1" r="1.7" fill="#3b2219"/><circle cx="4" cy="-1" r="1.7" fill="#3b2219"/></g>
    <circle cx="144" cy="76" r="20" fill="none" stroke="#ffd84a" stroke-width="3" stroke-dasharray="5 4"/>
    <path class="arttick" d="M104 58l-8-5M104 94l-8 5M144 40v-8" fill="none" stroke="#3b2219" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
}

// Pet Pairs card: a grid of face-down cards on a table, two turned up showing the same bunny (a found pair, with
// a golden star), and one card mid-flip.
export function pairsArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const back = (x, y) => `<g transform="translate(${x} ${y})"><rect width="34" height="44" rx="6" fill="#2f86cc" ${o}/><path d="M6 10l22 24M6 22l12 14M16 8l12 14" stroke="#4fa3e3" stroke-width="4"/><circle cx="17" cy="22" r="8" fill="#fff8ec" ${o}/><circle cx="17" cy="24" r="3" fill="#ffb547"/></g>`;
  const bun = (x, y, gold) => `<g transform="translate(${x} ${y})"><rect width="34" height="44" rx="6" fill="${gold ? '#ffc93c' : '#fff8ec'}" ${o}/><rect x="4" y="4" width="26" height="36" rx="4" fill="#fff8ec"/>
    <ellipse cx="12" cy="12" rx="3" ry="7" fill="#f3e9ff" ${o}/><ellipse cx="22" cy="12" rx="3" ry="7" fill="#f3e9ff" ${o}/><circle cx="17" cy="24" r="9" fill="#f3e9ff" ${o}/>
    <circle cx="14" cy="23" r="1.6" fill="#3b2219"/><circle cx="20" cy="23" r="1.6" fill="#3b2219"/><path d="M15 27q2 1.5 4 0" fill="none" stroke="#3b2219" stroke-width="1.6" stroke-linecap="round"/>
    ${gold ? '<circle cx="29" cy="5" r="7" fill="#ffd34d" stroke="#3b2219" stroke-width="2.5"/><path d="M29 1l1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.4-2.5 1.4.6-2.8-2.1-1.9 2.8-.3z" fill="#fff"/>' : ''}</g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Face-down cards on a table, two turned up showing the same bunny with a golden star, and one card flipping over">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="40" cy="20" r="1.5"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="40" r="1.5"/></g>
    <path d="M22 34l14-8 16 4 8 10-10 8H30z" class="artcloud" fill="#fff"/><path d="M254 22l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <ellipse cx="160" cy="132" rx="156" ry="40" fill="#b9794a" ${o}/><ellipse cx="160" cy="126" rx="144" ry="34" fill="#f3e9ff" ${o}/>
    <g transform="translate(0 -6)">${back(66, 56)}${bun(106, 52, true)}${back(186, 52)}${back(226, 56)}
    ${back(52, 104)}${back(92, 102)}${back(186, 102)}${bun(226, 104, true)}</g>
    <g class="prflip" transform="translate(146 78)"><rect x="-4" y="-10" width="36" height="46" rx="6" fill="#fff8ec" ${o}/><path d="M2 -2h24M2 26h24" stroke="#2f86cc" stroke-width="3" stroke-linecap="round"/></g>
    <path class="arttick" d="M138 66l-8-8M178 66l8-8M158 58v-10" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}
export function herdArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const COL = ['#d24a1f', '#a87800', '#2f8a43', '#1f74bb'], PET = ['#ff9b6b', '#ffd34d', '#8fd38a', '#8cc8f5'];
  // a cream tile with its number and a round pet face under it
  const tile = (x, y, n, e) => `<g transform="translate(${x} ${y})"><rect y="4" width="28" height="38" rx="5" fill="#d9c3a4" ${o}/><rect width="28" height="38" rx="5" fill="#fffaf0" ${o}/>
    ${e < 0 ? `<text x="14" y="13" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="700" font-size="8" fill="#8a4fb5">ANY</text><ellipse cx="14" cy="26" rx="7" ry="8.5" fill="#fff3dd" stroke="#3b2219" stroke-width="2"/><circle cx="12" cy="24" r="1.8" fill="#b07ad6"/><circle cx="16.5" cy="28.5" r="2" fill="#b07ad6"/>`
      : `<text x="14" y="18" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="700" font-size="16" fill="${COL[e]}">${n}</text><circle cx="14" cy="28" r="6.5" fill="${PET[e]}" stroke="#3b2219" stroke-width="2"/><circle cx="11.8" cy="27.5" r="1.1" fill="#3b2219"/><circle cx="16.2" cy="27.5" r="1.1" fill="#3b2219"/>`}</g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Number tiles with pets on a teal table: a line of four in a row, a herd of three sevens, and one more tile dropping into the line">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="122" cy="14" r="1.6"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="50" r="1.5"/><circle cx="18" cy="60" r="1.2"/></g>
    <path d="M22 34l14-8 16 4 8 10-10 8H30z" class="artcloud" fill="#fff"/><path d="M254 22l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <ellipse cx="160" cy="134" rx="152" ry="40" fill="#b9794a" ${o}/><ellipse cx="160" cy="128" rx="140" ry="34" fill="#2f8f86" ${o}/>
    <rect x="38" y="92" width="136" height="46" rx="9" fill="#1f6f68" opacity=".55"/><rect x="190" y="92" width="102" height="46" rx="9" fill="#1f6f68" opacity=".55"/>
    ${tile(44, 96, 3, 2)}${tile(76, 96, 4, 2)}${tile(108, 96, 5, 2)}${tile(140, 96, 6, 2)}
    ${tile(196, 96, 7, 0)}${tile(228, 96, 7, 1)}${tile(260, 96, 7, 3)}
    <g class="hbob"><g transform="rotate(-10 160 52)">${tile(146, 34, 7, 2)}</g></g>
    <g transform="rotate(8 84 60)">${tile(70, 40, 0, -1)}</g>
    <path class="arttick" d="M150 80l-4 6M172 80l3 6" fill="none" stroke="#3b2219" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

// Sugar Siege card: a blocky island in the sea, a bunny on the left with a slingshot band, a pie flying along a
// dotted arc, and a round pet on the right lying asleep with a Zzz after a sweet splat.
export function siegeArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const blk = (x, y, w, h, top) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#c98a55" ${o}/><rect x="${x}" y="${y}" width="${w}" height="8" fill="${top}" ${o}/>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A blocky island where a bunny flings a pie along a dotted arc at a round pet that has fallen asleep with a Zzz">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="40" cy="20" r="1.5"/><circle cx="214" cy="12" r="1.3"/><circle cx="292" cy="40" r="1.5"/></g>
    <path d="M22 34l14-8 16 4 8 10-10 8H30z" class="artcloud" fill="#fff"/><path d="M244 24l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <rect y="124" width="320" height="26" fill="#5fb7e8"/><path d="M0 126q20-6 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" fill="none" stroke="#e6f7ff" stroke-width="3"/>
    ${blk(20, 96, 64, 34, '#7ed957')}${blk(84, 108, 52, 22, '#7ed957')}${blk(136, 114, 44, 16, '#ff9ec4')}${blk(180, 104, 56, 26, '#7ed957')}${blk(236, 90, 66, 40, '#7ed957')}
    <path d="M156 114q4-10 12-4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <g transform="translate(52 96)"><ellipse cx="-6" cy="-34" rx="4" ry="10" fill="#f3e9ff" ${o}/><ellipse cx="6" cy="-34" rx="4" ry="10" fill="#f3e9ff" ${o}/><rect x="-14" y="-28" width="28" height="28" rx="9" fill="#f3e9ff" ${o}/>
      <circle cx="-5" cy="-16" r="2" fill="#3b2219"/><circle cx="6" cy="-16" r="2" fill="#3b2219"/><path d="M-1 -10q2 2 4 0" fill="none" stroke="#3b2219" stroke-width="2" stroke-linecap="round"/></g>
    <path d="M66 74l-18 8" stroke="#3b2219" stroke-width="5" stroke-linecap="round"/><path d="M66 74l-18 8" stroke="#ffc93c" stroke-width="2.5" stroke-linecap="round"/>
    <path class="sgarc" d="M74 70q70-70 160 2" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 11"/>
    <g class="sgpie" transform="translate(150 34)"><ellipse rx="15" ry="8" fill="#f2c27a" ${o}/><path d="M-12 -2q12-8 24 0" fill="#e0524f" stroke="#3b2219" stroke-width="2.5"/></g>
    <g transform="translate(268 90)"><ellipse cx="0" cy="-10" rx="22" ry="12" fill="#ffd0a6" ${o}/><path d="M-10 -12q3 2 6 0M4 -12q3 2 6 0" fill="none" stroke="#3b2219" stroke-width="2" stroke-linecap="round"/>
      <circle cx="10" cy="-18" r="6" fill="#ff8fab" stroke="#3b2219" stroke-width="2.5"/><circle cx="-6" cy="-20" r="4" fill="#fff3df" stroke="#3b2219" stroke-width="2"/></g>
    <g class="sgzz" font-family="Rubik, sans-serif" font-weight="700" fill="#6b7cff" stroke="#fff" stroke-width="3" paint-order="stroke"><text x="282" y="64" font-size="16">Z</text><text x="294" y="50" font-size="12">z</text><text x="302" y="40" font-size="9">z</text></g>
  </svg>`;
}

export function blastArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const wall = (x, y) => `<rect x="${x}" y="${y}" width="24" height="20" rx="4" fill="#3f9a52" ${o}/><rect x="${x + 4}" y="${y + 3}" width="16" height="5" rx="2.5" fill="#6cc27a"/>`;
  const crate = (x, y) => `<rect x="${x}" y="${y}" width="24" height="20" rx="3" fill="#d79a52" ${o}/><path d="M${x + 3} ${y + 3}l18 14M${x + 21} ${y + 3}l-18 14" stroke="#9a5f2c" stroke-width="2.5"/>`;
  const petal = (a) => `<ellipse cx="0" cy="-22" rx="9" ry="16" fill="#ff8fb8" ${o} transform="rotate(${a})"/>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A little maze island with hedges and crates, a pink pop seed about to burst and a flower-shaped petal blast">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="30" cy="18" r="1.5"/><circle cx="160" cy="10" r="1.3"/><circle cx="296" cy="30" r="1.5"/></g>
    <path d="M14 30l14-8 16 4 8 10-10 8H22z" class="artcloud" fill="#fff"/><path d="M258 18l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <path d="M30 116l130 30 130-30-20 22H50z" fill="#8a6a4a" ${o}/>
    <path d="M30 116L60 56h200l30 60z" fill="#9ccf6a" ${o}/>
    ${wall(74, 62)}${wall(146, 62)}${wall(218, 62)}${wall(60, 90)}${wall(232, 90)}
    ${crate(110, 62)}${crate(182, 62)}${crate(96, 90)}${crate(196, 90)}
    <g transform="translate(160 92)"><g class="bbburst">${[0, 90, 180, 270].map(petal).join('')}<circle r="10" fill="#ffd34d" ${o}/></g></g>
    <g transform="translate(96 104)"><g class="bbseed"><ellipse cx="0" cy="12" rx="12" ry="4" fill="#3b221933"/><path d="M0 10c-8 0-11-5-11-10 0-7 5-12 11-12s11 5 11 12c0 5-3 10-11 10z" fill="#f2679a" ${o}/><path d="M0-12c1-6 5-9 9-9-1 5-4 8-9 9z" fill="#3f9a52" stroke="#3b2219" stroke-width="2.5" stroke-linejoin="round"/><circle class="arttick" cx="0" cy="-14" r="3" fill="#ffd34d"/></g></g>
  </svg>`;
}

// Beacon Brawl card: a bay island with a striped lighthouse sweeping its beam, a little Lookout on the far side,
// and a pet on the left flinging a glowing ember shot along the lane.
export function beaconArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A bay island with a striped lighthouse sweeping its beam, a pet flinging a glowing shot along the lane at a small enemy lookout tower">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="28" cy="18" r="1.5"/><circle cx="118" cy="10" r="1.3"/><circle cx="300" cy="22" r="1.5"/></g>
    <path d="M16 34l14-8 16 4 8 10-10 8H24z" class="artcloud" fill="#fff"/><path d="M226 20l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <rect y="122" width="320" height="28" fill="#5fb7e8"/><path d="M0 124q20-6 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" fill="none" stroke="#e6f7ff" stroke-width="3"/>
    <path d="M18 126l14-30h256l14 30z" fill="#9ccf6a" ${o}/><path d="M18 126h284l-10 12H28z" fill="#8a6a4a" ${o}/>
    <path d="M60 112q100-14 200 0" fill="none" stroke="#e8cf98" stroke-width="10" stroke-linecap="round"/>
    <g class="bcbeam" style="transform-origin:160px 52px"><path d="M160 52L320 20v40z" fill="#fff6b0" opacity=".55"/><path d="M160 52L0 22v40z" fill="#fff6b0" opacity=".35"/></g>
    <path d="M148 108l4-50h16l4 50z" fill="#fff" ${o}/><path d="M150 92h20l-1 10h-18zM151 72h18l-.6 9h-16.8z" fill="#e0524f"/>
    <path d="M148 108l4-50h16l4 50z" fill="none" ${o}/><rect x="146" y="44" width="28" height="16" rx="3" fill="#ffd34d" ${o}/><path d="M142 46l18-12 18 12z" fill="#e0524f" ${o}/>
    <g transform="translate(262 108)"><rect x="-12" y="-34" width="24" height="34" fill="#c98a55" ${o}/><path d="M-16 -34h32l-4-8h-24z" fill="#6b7cff" ${o}/><rect x="-5" y="-26" width="10" height="9" rx="2" fill="#3b2219"/></g>
    <g transform="translate(62 108)"><path d="M-8 -26l3-9 5 7M8 -26l-3-9-5 7" fill="#ffa25a" ${o}/><ellipse cx="0" cy="-14" rx="15" ry="13" fill="#ffa25a" ${o}/><ellipse cx="0" cy="-9" rx="8" ry="5" fill="#ffe3c4"/>
      <circle cx="-5" cy="-17" r="2" fill="#3b2219"/><circle cx="5" cy="-17" r="2" fill="#3b2219"/><path d="M-2 -11q2 2 4 0" fill="none" stroke="#3b2219" stroke-width="2" stroke-linecap="round"/></g>
    <g class="bcshot"><path d="M84 84h-18" fill="none" stroke="#ffb347" stroke-width="5" stroke-linecap="round" opacity=".55" stroke-dasharray="2 7" transform="translate(20 -2)"/><circle cx="104" cy="82" r="8" fill="#ff7a3c" ${o}/><circle cx="102" cy="80" r="3" fill="#fff1b8"/></g>
  </svg>`;
}

// Friendship Trail card: an island with a winding path of stepping stones and a signpost at a fork, an avatar walking
// with a little parade of pets behind, and a wild pet with a heart waiting further along.
export function trailArt() {
  const o = 'stroke="#3b2219" stroke-width="3" stroke-linejoin="round"';
  const stone = (x, y, c) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="6" fill="${c}" ${o}/>`;
  const pet = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 -14l3-8 4 7M7 -14l-3-8-4 7" fill="${c}" ${o}/><ellipse cx="0" cy="-6" rx="11" ry="9" fill="${c}" ${o}/><circle cx="-4" cy="-7" r="1.6" fill="#3b2219"/><circle cx="4" cy="-7" r="1.6" fill="#3b2219"/></g>`;
  return `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="An island with a winding trail of stepping stones and a signpost at a fork; an avatar walks with a parade of pets behind and a wild pet with a heart waits ahead">
    <rect class="artsky" width="320" height="150" fill="#bfe8ff"/><g class="artstars" fill="#fff6d8"><circle cx="34" cy="16" r="1.5"/><circle cx="170" cy="10" r="1.3"/><circle cx="300" cy="26" r="1.5"/></g>
    <path d="M18 30l14-8 16 4 8 10-10 8H26z" class="artcloud" fill="#fff"/><path d="M250 16l12-6 14 4 6 8-8 6h-18z" class="artcloud" fill="#fff"/>
    <path d="M16 112q144 52 288 0l-24 26H40z" fill="#c98a5a" ${o}/>
    <path d="M16 112q20-50 144-58t144 58q-144 40-288 0z" fill="#8fd06a" ${o}/>
    <ellipse cx="226" cy="78" rx="26" ry="9" fill="#5cc4f0" ${o}/>
    ${stone(44, 112, '#ffd36b')}${stone(78, 104, '#ffd36b')}${stone(112, 96, '#ff9fc8')}${stone(146, 92, '#ffd36b')}${stone(180, 94, '#b994f0')}${stone(212, 100, '#ffd36b')}${stone(246, 104, '#ffffff')}${stone(278, 110, '#ffd36b')}${stone(166, 70, '#ffd36b')}${stone(198, 64, '#7cc6ff')}
    <g transform="translate(150 66)"><rect x="-2" y="0" width="4" height="26" fill="#8a5a32" ${o}/><path d="M-20 2h30l6 5-6 5h-30z" fill="#fff" ${o}/><path d="M18 12h-30l-6 5 6 5h30z" fill="#ffc93c" ${o}/></g>
    <g class="ttwalk" transform="translate(112 90)"><rect x="-8" y="-16" width="16" height="16" rx="4" fill="#ff8fab" ${o}/><rect x="-9" y="-33" width="18" height="17" rx="6" fill="#ffd9b8" ${o}/><rect x="-10" y="-37" width="20" height="7" rx="3" fill="#5a3a22" ${o}/><circle cx="-3" cy="-24" r="1.6" fill="#3b2219"/><circle cx="4" cy="-24" r="1.6" fill="#3b2219"/></g>
    <g class="ttpets">${pet(84, 102, '#7ed957', .9)}${pet(56, 108, '#ffb547', .8)}</g>
    ${pet(250, 100, '#7cc6ff', 1.05)}<path class="ttheart" d="M250 70c-4-6-12-2-8 4l8 8 8-8c4-6-4-10-8-4z" fill="#ff6f9a" stroke="#3b2219" stroke-width="2.5" stroke-linejoin="round"/>
  </svg>`;
}
