// Spielkarten, auf eine Leinwand gemalt: als Bild für die Tische und als Textur für die 3D-Szenen.
const TAU = Math.PI * 2;
export const FONT = '"Geist", "Segoe UI", system-ui, sans-serif';
export const FARBPFAD = [
  'M50 6c12 0 21 9 21 20 0 6-3 11-7 15 3-2 7-3 11-3 11 0 20 9 20 20s-9 20-20 20c-9 0-17-5-20-12 1 13 5 21 13 26H32c8-5 12-13 13-26-3 7-11 12-20 12C14 78 5 69 5 58s9-20 20-20c4 0 8 1 11 3-4-4-7-9-7-15C29 15 38 6 50 6z',
  'M50 3C60 21 72 36 88 50 72 64 60 79 50 97 40 79 28 64 12 50 28 36 40 21 50 3z',
  'M50 93C40 76 8 60 8 33 8 18 19 8 31 8c9 0 16 5 19 13C53 13 60 8 69 8c12 0 23 10 23 25 0 27-32 43-42 60z',
  'M50 4c8 17 42 34 42 57 0 13-9 21-20 21-8 0-15-4-18-11 1 12 5 19 12 24H34c7-5 11-12 12-24-3 7-10 11-18 11C17 82 8 74 8 61 8 38 42 21 50 4z',
];
const RANG = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K', 'A'];
const L = 0.27, R = 0.73, M = 0.5;
const PIPS = [[[M, .17], [M, .83]], [[M, .17], [M, .5], [M, .83]], [[L, .17], [R, .17], [L, .83], [R, .83]], [[L, .17], [R, .17], [M, .5], [L, .83], [R, .83]], [[L, .17], [R, .17], [L, .5], [R, .5], [L, .83], [R, .83]], [[L, .17], [R, .17], [M, .335], [L, .5], [R, .5], [L, .83], [R, .83]], [[L, .17], [R, .17], [M, .335], [L, .5], [R, .5], [M, .665], [L, .83], [R, .83]], [[L, .17], [R, .17], [L, .39], [R, .39], [M, .5], [L, .61], [R, .61], [L, .83], [R, .83]], [[L, .17], [R, .17], [M, .28], [L, .39], [R, .39], [L, .61], [R, .61], [M, .72], [L, .83], [R, .83]]];
/** Vorderseiten: Papier, Farben für Kreuz, Karo, Herz, Pik, Grund der Bildkarten rot und schwarz. */
const BLATT = {
  klassisch: ['#fdfdfb', ['#0c0c10', '#d0142c', '#d0142c', '#0c0c10'], '#fdeef0', '#eef0f6'],
  vier: ['#fdfdfb', ['#0b7a3b', '#1257d6', '#d0142c', '#0c0c10'], '#f4f2fa', '#eef4f0'],
  dunkel: ['#15161c', ['#f1f2f7', '#ff4d63', '#ff4d63', '#f1f2f7'], '#2b1a20', '#23252f'],
  pastell: ['#fff5ec', ['#4a4680', '#e2557d', '#e2557d', '#4a4680'], '#ffe3ea', '#e6e6fa'],
};
let blatt = 'klassisch';
/** Stil der Vorderseiten, gilt ab der nächsten gemalten Karte. */
export function setzeBlatt(b) { if (b !== blatt) { blatt = b; const r = bilder.get(null); bilder.clear(); if (r) bilder.set(null, r); } }
/** Zeichnet Karte k (0 bis 51) auf 500 x 700. */
export function zeichneKarte(c, k, b = blatt) {
  const r = k % 13, f = Math.floor(k / 13), rot = f === 1 || f === 2, [papier, tinte, gRot, gSchwarz] = BLATT[b], col = tinte[f], p = new Path2D(FARBPFAD[f]);
  const pip = (x, y, g, um) => { c.save(); c.translate(x, y); if (um) c.rotate(Math.PI); c.scale(g / 100, g / 100); c.translate(-50, -50); c.fillStyle = col; c.fill(p); c.restore(); };
  c.fillStyle = papier; c.fillRect(0, 0, 500, 700);
  for (const um of [0, 1]) {
    c.save(); if (um) { c.translate(500, 700); c.rotate(Math.PI); }
    c.fillStyle = col; c.font = `700 ${r === 8 ? 82 : 92}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.letterSpacing = r === 8 ? '-10px' : '0px'; c.fillText(RANG[r], r === 8 ? 50 : 55, 96); c.letterSpacing = '0px'; pip(55, 144, 58); c.restore();
  }
  if (r === 12) { pip(250, 350, 300); return; }
  if (r < 9) { for (const [x, y] of PIPS[r]) pip(80 + x * 340, 40 + y * 620, 102, y > 0.5); return; }
  // Bildkarten: gespiegelte Halbfigur in einem Rahmen
  c.save(); c.beginPath(); c.roundRect(104, 76, 292, 548, 14); c.fillStyle = rot ? gRot : gSchwarz; c.fill(); c.lineWidth = 5; c.strokeStyle = col; c.stroke(); c.clip();
  const A = rot ? '#d0142c' : '#1d2c66', B = '#e4ab3c', D = '#0c0c10';
  for (const um of [0, 1]) {
    c.save(); if (um) { c.translate(500, 700); c.rotate(Math.PI); }
    c.beginPath(); c.rect(104, 0, 292, 350); c.clip();
    const F = (farbe, d) => { c.fillStyle = farbe; c.fill(new Path2D(d)); }, Z = (farbe, w, d) => { c.strokeStyle = farbe; c.lineWidth = w; c.stroke(new Path2D(d)); };
    F(A, 'M104 350C110 290 160 262 212 254h76c52 8 102 36 108 96z');
    F(B, 'M205 254l45 96 45-96z'); F('#fff', 'M222 252l28 58 28-58z'); Z(D, 3, 'M205 254l45 96 45-96');
    for (let i = 0; i < 4; i++) { F(B, `M${122 + i * 20} 350l10-${36 + i * 12} 10 ${36 + i * 12}z`); F(B, `M${378 - i * 20} 350l-10-${36 + i * 12}-10 ${36 + i * 12}z`); }
    if (r === 10) F('#7a3d14', 'M188 170c-18 50-12 90 2 112h34v-90h52v90h34c14-22 20-62 2-112z');
    if (r === 11) F('#6d6258', 'M194 180c-6 50 2 86 56 118 54-32 62-68 56-118z');
    if (r === 9) F(B, 'M190 178c-6 30-6 56 4 74l22-8v-62zM310 178c6 30 6 56-4 74l-22-8v-62z');
    F('#f3cfa9', 'M202 168h96v46c0 34-22 58-48 58s-48-24-48-58z'); Z(D, 3, 'M202 168h96v46c0 34-22 58-48 58s-48-24-48-58z');
    Z(D, 4, 'M216 196q10-7 20 0M264 196q10-7 20 0M250 200v22l-7 4M236 244q14 8 28 0'); c.fillStyle = D; c.beginPath(); c.arc(227, 205, 4.5, 0, TAU); c.arc(273, 205, 4.5, 0, TAU); c.fill();
    if (r === 11) { F('#6d6258', 'M204 226c12 6 26 6 46-2 20 8 34 8 46 2-2 34-22 58-46 66-24-8-44-32-46-66z'); Z('#f3cfa9', 5, 'M236 246q14 8 28 0'); }
    if (r === 9) { F(A, 'M184 176c0-44 34-62 78-58 36 4 54 26 54 58z'); F(B, 'M184 164h132v16H184z'); F('#fff', 'M300 150c30-10 40-44 26-66-22 10-36 38-26 66z'); Z(D, 3, 'M184 164h132v16H184z'); } else { F(B, 'M188 176v-66l24 26 18-40 20 34 20-34 18 40 24-26v66z'); Z(D, 3, 'M188 176v-66l24 26 18-40 20 34 20-34 18 40 24-26v66z'); F(A, 'M188 160h124v14H188z'); c.fillStyle = '#fff'; for (const x of [212, 250, 288]) { c.beginPath(); c.arc(x, 167, 5, 0, TAU); c.fill(); } }
    pip(146, 128, 56); c.restore();
  }
  c.fillStyle = col; c.fillRect(104, 348, 292, 4); c.restore();
}
/** Muster der Rückseite; ohne Eintrag sind es Rauten. */
const MUSTER = {
  wellen(c) { c.lineWidth = 5; for (let y = -20; y < 760; y += 34) { c.strokeStyle = y % 68 ? 'rgba(255,255,255,.4)' : 'rgba(120,230,255,.5)'; c.beginPath(); for (let x = 0; x <= 500; x += 10) c.lineTo(x, y + Math.sin(x / 32 + y) * 13); c.stroke(); } },
  strahlen(c) { c.save(); c.translate(250, 350); for (let i = 0; i < 24; i++) { c.rotate(TAU / 24); c.fillStyle = i % 2 ? 'rgba(255,210,120,.5)' : 'rgba(0,0,0,.2)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-62, -470); c.lineTo(62, -470); c.fill(); } c.restore(); },
  sterne(c) { for (let i = 0; i < 90; i++) { const z = (n) => { const s = Math.sin(i * 127.1 + n * 311.7) * 43758.5; return s - Math.floor(s); }, r = 3 + z(3) ** 3 * 22, x = z(1) * 500, y = z(2) * 700; c.fillStyle = z(4) > 0.7 ? '#ffd97a' : '#e6e0ff'; c.globalAlpha = 0.4 + z(5) * 0.6; c.beginPath(); for (let k = 0; k < 8; k++) { const q = k % 2 ? r * 0.28 : r; c.lineTo(x + Math.cos(k * TAU / 8) * q, y + Math.sin(k * TAU / 8) * q); } c.fill(); } c.globalAlpha = 1; },
  karbon(c) { for (let y = 0; y < 24; y++) for (let x = 0; x < 17; x++) { const g = c.createLinearGradient(x * 30, y * 30, x * 30 + ((x + y) % 2 ? 30 : 0), y * 30 + ((x + y) % 2 ? 0 : 30)); g.addColorStop(0, '#3d4049'); g.addColorStop(1, '#0d0e11'); c.fillStyle = g; c.fillRect(x * 30, y * 30, 29, 29); } },
  punkte(c) { for (let y = 0; y < 16; y++) for (let x = 0; x < 12; x++) { c.fillStyle = (x + y) % 3 ? 'rgba(255,255,255,.75)' : '#ffd0e4'; c.beginPath(); c.arc(x * 48 + (y % 2) * 24, y * 48, (x + y) % 3 ? 9 : 14, 0, TAU); c.fill(); } },
  neon(c) { ['#ff2fa8', '#2fd8ff', '#b04aff'].forEach((f, k) => { c.strokeStyle = f; c.shadowColor = f; c.shadowBlur = 22; c.lineWidth = 5; for (let i = 0; i < 5; i++) { const r = 60 + i * 84 + k * 28; c.beginPath(); c.moveTo(250, 350 - r * 1.3); c.lineTo(250 + r, 350); c.lineTo(250, 350 + r * 1.3); c.lineTo(250 - r, 350); c.closePath(); c.stroke(); } }); c.shadowBlur = 0; },
};
let ruecken = '#0b0b0e', muster = '';
/** Farbe der Kartenrückseite, gilt ab der nächsten gemalten Karte. */
export function setzeRuecken(f, m = '') { if (f !== ruecken || m !== muster) { ruecken = f; muster = m; bilder.delete(null); } }
export function zeichneRuecken(c, f = ruecken, m = muster) {
  c.fillStyle = '#fdfdfb'; c.fillRect(0, 0, 500, 700);
  c.save(); c.beginPath(); c.roundRect(26, 26, 448, 648, 22); c.clip(); c.fillStyle = f; c.fillRect(0, 0, 500, 700);
  c.lineWidth = 2.2;
  if (MUSTER[m]) MUSTER[m](c); else for (let y = 0; y <= 14; y++) for (let x = 0; x <= 10; x++) { const X = x * 50 + (y % 2) * 25, Y = y * 50; c.strokeStyle = 'rgba(255,255,255,.34)'; for (const r of [24, 16, 8]) { c.beginPath(); c.moveTo(X, Y - r); c.lineTo(X + r, Y); c.lineTo(X, Y + r); c.lineTo(X - r, Y); c.closePath(); c.stroke(); } }
  c.fillStyle = f; c.beginPath(); c.arc(250, 350, 92, 0, TAU); c.fill(); c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke(); c.lineWidth = 17; c.beginPath(); c.ellipse(250, 350, 30, 46, 0, 0, TAU); c.stroke(); c.restore();
}

const bilder = new Map();
export function vorneBild(k, b) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 160; c.height = 224; x.scale(0.32, 0.32); zeichneKarte(x, k, b); return c.toDataURL('image/webp', 0.9); }
export function rueckenBild(f, m = '') { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 160; c.height = 224; x.scale(0.32, 0.32); zeichneRuecken(x, f, m); return c.toDataURL('image/webp', 0.9); }
/** Bild einer Karte als Data-URL, null = Rückseite. Wird nur einmal gemalt. */
export function kartenBild(k) {
  if (!bilder.has(k)) {
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = 320; c.height = 448; x.scale(0.64, 0.64);
    if (k == null) zeichneRuecken(x); else zeichneKarte(x, k);
    bilder.set(k, c.toDataURL('image/webp', 0.92));
  }
  return bilder.get(k);
}
