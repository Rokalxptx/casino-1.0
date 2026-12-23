// Gezeichnete Symbole und Tischbilder.
import { roh, radSvg } from './ui.js';
import { KESSEL, ROT } from './odds.js';

const S = {
  sieben: '<path d="M14 14h38v11C41 36 36 45 34 56H20c2-12 8-22 17-30H14z" fill="#d42a3c" stroke="#7a0f1d" stroke-width="2.5"/>',
  bar: '<rect x="4" y="19" width="56" height="26" rx="4" fill="#1c1a3a"/><rect x="8" y="23" width="48" height="18" rx="2" fill="none" stroke="#e8b44a" stroke-width="2"/><text x="32" y="33" font-size="17" font-weight="700" fill="#f8eed9" text-anchor="middle" dominant-baseline="central">BAR</text>',
  glocke: '<circle cx="32" cy="51" r="6" fill="#9a5b12"/><path d="M32 9c13 0 15 12 16 22 1 8 4 11 7 15H9c3-4 6-7 7-15 1-10 3-22 16-22z" fill="#e8b44a" stroke="#9a5b12" stroke-width="2.5"/><path d="M24 20c-3 6-3 12-4 17" stroke="#fff3c9" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
  pflaume: '<path d="M33 14c4-7 9-8 13-7-1 5-5 9-12 9z" fill="#3f8f3f"/><ellipse cx="32" cy="37" rx="19" ry="21" fill="#6a2b86" stroke="#3b1250" stroke-width="2.5"/><path d="M33 17c-5 10-5 27 0 40" stroke="#3b1250" stroke-width="2.5" fill="none"/><ellipse cx="22" cy="31" rx="3.5" ry="7" fill="#b98ad0"/>',
  zitrone: '<path d="M7 38c0-3 3-4 5-8 5-10 15-15 26-13 6 1 9 5 14 5 4 0 6 4 4 7-2 4 0 8-5 15-6 9-17 12-27 9-6-2-8-6-12-7-4 0-5-4-5-8z" fill="#f4cf2f" stroke="#a87f0a" stroke-width="2.5"/><path d="M20 33c4-6 9-8 15-8" stroke="#fff6bd" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
  kirsche: '<path d="M19 42C22 28 30 16 46 9M45 45C46 30 46 20 46 9" stroke="#3f8f3f" stroke-width="3.5" fill="none"/><path d="M46 9c-9-4-16-1-20 5 8 3 15 2 20-5z" fill="#3f8f3f"/><circle cx="18" cy="46" r="11" fill="#d42a3c" stroke="#7a0f1d" stroke-width="2.5"/><circle cx="45" cy="48" r="11" fill="#d42a3c" stroke="#7a0f1d" stroke-width="2.5"/><circle cx="14" cy="42" r="3" fill="#ffb9b3"/><circle cx="41" cy="44" r="3" fill="#ffb9b3"/>',
};
export const symbol = (n) => roh(`<svg viewBox="0 0 64 64" aria-hidden="true">${S[n]}</svg>`);

export const kessel = () => roh(`<svg viewBox="-215 -215 430 430" aria-hidden="true">
  <circle r="212" fill="#5a2a12"/><circle r="205" fill="#8a4a1f"/><circle r="186" fill="#3a1a0c"/>
  <g class="scheibe"><g>${radSvg(KESSEL.map((n) => ({ text: n, farbe: n === 0 ? '#138a4e' : ROT.has(n) ? '#c8202f' : '#17131c' })), { r: 168, innen: 96, schrift: 16, text: 0.9 })}</g>
  <circle r="124" fill="none" stroke="#e8b44a" stroke-width="1.5"/><circle r="96" fill="#8a4a1f" stroke="#e8b44a" stroke-width="3"/><circle r="60" fill="#6b3516"/>
  <path d="M0-46V46M-46 0H46" stroke="#e8b44a" stroke-width="8" stroke-linecap="round"/><circle r="17" fill="#e8b44a"/><circle r="8" fill="#fff3c9"/></g>
  <g class="kugelbahn"><circle r="118" fill="none"/><circle class="kugel" cy="-110" r="7.5" fill="#fffdf5" stroke="#8d8577" stroke-width="1"/></g></svg>`);

const k = (x, y, w, r, f, rot) => `<g transform="translate(${x} ${y}) rotate(${w})"><rect x="-26" y="-37" width="52" height="74" rx="6" fill="#fbf3e2" stroke="#00000030"/><text y="-13" font-size="25" font-weight="700" text-anchor="middle" fill="${rot ? '#c8202f' : '#17131c'}">${r}</text><text y="24" font-size="33" text-anchor="middle" fill="${rot ? '#c8202f' : '#17131c'}">${f}&#xFE0E;</text></g>`;
const chip = (x, y, f) => `<g transform="translate(${x} ${y})"><circle r="17" fill="${f}"/><circle r="17" fill="none" stroke="#fbf3e2" stroke-width="6" stroke-dasharray="8.9 8.9"/><circle r="10" fill="${f}" stroke="#fbf3e2" stroke-width="1.5"/></g>`;
const svg = (s) => roh(`<svg viewBox="0 0 200 130" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${s}</svg>`);
export const bild = {
  roulette: roh(`<svg viewBox="-215 -215 430 280" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${String(kessel()).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`),
  blackjack: svg(k(78, 70, -10, 'A', '♠') + k(118, 66, 9, 'B', '♥', 1) + chip(162, 104, '#c8202f') + chip(156, 94, '#17131c')),
  slot: svg(`<rect x="22" y="18" width="156" height="94" rx="14" fill="#e8b44a"/><rect x="32" y="30" width="136" height="70" rx="5" fill="#fbf3e2"/>${[0, 1, 2].map((i) => `<svg x="${36 + i * 44}" y="44" width="42" height="42" viewBox="0 0 64 64">${S[['kirsche', 'sieben', 'kirsche'][i]]}</svg>`).join('')}<path d="M77 30v70M121 30v70" stroke="#c9b48a" stroke-width="2"/><path d="M178 70h12V38" stroke="#fbf3e2" stroke-width="5" fill="none"/><circle cx="190" cy="33" r="8" fill="#17131c"/>`),
  poker: svg([['10', -28, 40, 78], ['B', -14, 70, 67], ['D', 0, 100, 63], ['K', 14, 130, 67], ['A', 28, 160, 78]].map(([r, w, x, y]) => k(x, y, w, r, '♥', 1)).join('')),
  baccarat: svg(k(50, 66, -5, '9', '♦', 1) + k(82, 66, 5, 'K', '♣') + k(130, 66, -5, '4', '♠') + k(162, 66, 5, '3', '♥', 1)),
  crash: svg(`<path d="M12 116C80 112 128 92 158 30V116Z" fill="#00000028"/><path d="M12 116C80 112 128 92 158 30" stroke="#fbf3e2" stroke-width="6" fill="none" stroke-linecap="round"/><g transform="translate(163 22) rotate(24)"><path d="M0-24c12 10 12 26 8 38H-8C-12 2-12-14 0-24z" fill="#fbf3e2"/><circle cy="-4" r="5" fill="#17131c"/><path d="M-8 4l-9 14 10-4zM8 4l9 14-10-4z" fill="#c8202f"/><path d="M-5 15L0 32 5 15z" fill="#ffd34d"/></g>`),
  mines: svg([0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const x = 32 + (i % 4) * 36, y = 24 + ((i / 4) | 0) * 44; return `<rect x="${x}" y="${y}" width="31" height="38" rx="5" fill="${i === 5 ? '#17131c' : i % 3 ? '#fbf3e2' : '#ffffff40'}"/>` + (i === 5 ? `<circle cx="${x + 15.5}" cy="${y + 21}" r="9" fill="#c8202f"/><path d="M${x + 19} ${y + 13}q3-7 7-5" stroke="#ffd34d" stroke-width="2.5" fill="none"/>` : i % 3 ? `<path d="M${x + 15.5} ${y + 9}l8 9-8 12-8-12z" fill="#138a7a"/>` : ''); }).join('')),
  plinko: svg([3, 4, 5, 6].map((n, r) => Array.from({ length: n }, (_, i) => `<circle cx="${100 + (i - (n - 1) / 2) * 28}" cy="${18 + r * 24}" r="4" fill="#fbf3e2"/>`).join('')).join('') + '<circle cx="114" cy="55" r="9" fill="#ffd34d"/>' + ['#c8202f', '#e87a2a', '#e8b44a', '#e8b44a', '#e87a2a', '#c8202f'].map((f, i) => `<rect x="${17 + i * 28}" y="105" width="25" height="16" rx="4" fill="${f}"/>`).join('')),
};
