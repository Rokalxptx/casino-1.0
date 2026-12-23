// Quoten und Gewinnpläne. Server und Oberfläche lesen dieselbe Datei,
// damit nie etwas anderes angezeigt als ausgezahlt wird.

/** Alle Beträge im Spiel sind ganze Cent. */
export const START = 10_000_00;
export const MIN_BET = 1_00;
export const MAX_BET = 1_000_000_00;

/** Glücksrad: 16 gleich große Felder, Werte in Euro. */
export const WHEEL = [100, 500, 1000, 250, 2500, 500, 0, 1500, 250, 1000, 5000, 100, 750, 2000, 500, 10000];
export const SPINS_PER_DAY = 3;

/* ---------- Roulette: echter europäischer Kessel, 37 Fächer ---------- */
export const KESSEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const ROT = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const alle = range(1, 36);
export const ROULETTE = {
  rot: alle.filter((n) => ROT.has(n)),
  schwarz: alle.filter((n) => !ROT.has(n)),
  gerade: alle.filter((n) => n % 2 === 0),
  ungerade: alle.filter((n) => n % 2 === 1),
  tief: range(1, 18),
  hoch: range(19, 36),
  d1: range(1, 12), d2: range(13, 24), d3: range(25, 36),
  k1: alle.filter((n) => n % 3 === 1),
  k2: alle.filter((n) => n % 3 === 2),
  k3: alle.filter((n) => n % 3 === 0),
};
for (let n = 0; n <= 36; n++) ROULETTE['n' + n] = [n];
/** Gesamtauszahlung (inkl. Einsatz) = 37 / Anzahl gedeckter Zahlen. */
export const roulettePays = (key) => [37, ROULETTE[key].length];

/* ---------- Spielautomat: 3 Walzen mit je 20 Stopps ---------- */
export const SYMBOLE = ['sieben', 'bar', 'glocke', 'pflaume', 'zitrone', 'kirsche'];
// 1x Sieben, 2x BAR, 3x Glocke, 4x Pflaume, 5x Zitrone, 5x Kirsche
export const WALZE = [5, 4, 3, 2, 5, 4, 1, 3, 5, 4, 0, 5, 3, 4, 2, 5, 1, 4, 3, 2];
export const SLOT_DREI = [500, 120, 40, 15, 8, 10];
export const SLOT_ZWEI_KIRSCHEN = 2;
export function slotPays(a, b, c) {
  if (a === b && b === c) return SLOT_DREI[a];
  return [a, b, c].filter((s) => s === 5).length === 2 ? SLOT_ZWEI_KIRSCHEN : 0;
}

/* ---------- Plinko: 12 Reihen, Multiplikatoren in Zehnteln ---------- */
const spiegeln = (h) => [...h, ...h.slice(0, 6).reverse()];
export const PLINKO = {
  niedrig: spiegeln([103, 27, 16, 13, 11, 10, 6]),
  mittel: spiegeln([331, 107, 40, 19, 11, 6, 4]),
  hoch: spiegeln([1701, 244, 83, 20, 7, 2, 2]),
};

/* ---------- Baccarat: exakte Kombinationen bei 8 Decks ---------- */
const BP = 2230518282592256n, BB = 2292252566437888n, BT = 475627426473216n;
export const BACCARAT = {
  spieler: { win: BP, pays: [BP + BB, BP] },
  bank: { win: BB, pays: [BP + BB, BB] },
  gleich: { win: BT, pays: [BP + BB + BT, BT] },
};
export const BACCARAT_ALLE = BP + BB + BT;

/* ---------- Mines: 25 Felder ---------- */
export function minesPays(minen, offen) {
  let num = 1n, den = 1n;
  for (let i = 0; i < offen; i++) {
    num *= BigInt(25 - i);
    den *= BigInt(25 - minen - i);
  }
  return [num, den];
}

/* ---------- Crash: P(Crash >= x) = 1/x ---------- */
export const CRASH_K = 0.12;
export const CRASH_MAX = 10_000;
export const crashMult = (ms) => Math.exp((CRASH_K * ms) / 1000);
export const crashMs = (mult) => (Math.log(mult) / CRASH_K) * 1000;

/* ---------- Video Poker (Buben oder besser, 9/6) ---------- */
export const POKER = {
  royal: ['Royal Flush', 976],
  sflush: ['Straight Flush', 50],
  vier: ['Vierling', 25],
  full: ['Full House', 9],
  flush: ['Flush', 6],
  strasse: ['Straße', 4],
  drei: ['Drilling', 3],
  zweipaar: ['Zwei Paare', 2],
  paar: ['Buben oder besser', 1],
};
/** Karte 0..51: Wert = k % 13 (0 = Zwei ... 12 = Ass), Farbe = floor(k / 13). */
export const rang = (k) => k % 13;
export const farbe = (k) => Math.floor(k / 13);
export function pokerHand(karten) {
  const r = karten.map(rang).sort((a, b) => a - b);
  const flush = karten.every((k) => farbe(k) === farbe(karten[0]));
  const n = {};
  for (const x of r) n[x] = (n[x] || 0) + 1;
  const z = Object.values(n).sort((a, b) => b - a);
  const strasse = z.length === 5 && (r[4] - r[0] === 4 || r.join() === '0,1,2,3,12');
  if (flush && strasse) return r[0] === 8 ? 'royal' : 'sflush';
  if (z[0] === 4) return 'vier';
  if (z[0] === 3 && z[1] === 2) return 'full';
  if (flush) return 'flush';
  if (strasse) return 'strasse';
  if (z[0] === 3) return 'drei';
  if (z[0] === 2 && z[1] === 2) return 'zweipaar';
  if (z[0] === 2 && Object.entries(n).some(([w, c]) => c === 2 && +w >= 9)) return 'paar';
  return null;
}

/* ---------- Blackjack ---------- */
export const bjWert = (k) => (rang(k) === 12 ? 11 : Math.min(rang(k) + 2, 10));
export function bjSumme(karten) {
  let s = 0, asse = 0;
  for (const k of karten) {
    const w = bjWert(k);
    s += w;
    if (w === 11) asse++;
  }
  while (s > 21 && asse) { s -= 10; asse--; }
  return { s, soft: asse > 0 };
}
export const istBJ = (karten) => karten.length === 2 && bjSumme(karten).s === 21;
