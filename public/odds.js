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

/* ---------- Automat mit 5 Walzen, 10 Linien ---------- */
export const SYMBOLE5 = ['zero', 'sieben', 'diamant', 'glocke', 'pflaume', 'zitrone', 'kirsche'];
// Je Walze: 1x Zero (Joker), 1x Sieben, 2x Diamant, 3x Glocke, 4x Pflaume, 4x Zitrone, 5x Kirsche
export const WALZEN5 = [
  [6, 4, 5, 3, 6, 2, 5, 4, 0, 6, 3, 5, 4, 6, 1, 5, 3, 6, 4, 2],
  [5, 6, 3, 4, 6, 1, 5, 4, 6, 2, 3, 5, 6, 0, 4, 5, 2, 6, 3, 4],
  [4, 6, 2, 5, 3, 6, 4, 0, 5, 6, 3, 4, 1, 6, 5, 2, 4, 6, 3, 5],
  [6, 5, 4, 1, 6, 3, 5, 2, 6, 4, 5, 3, 0, 6, 4, 2, 5, 6, 3, 4],
  [5, 4, 6, 3, 2, 6, 5, 4, 1, 6, 3, 5, 4, 6, 0, 3, 6, 2, 5, 4],
];
/** Gewinn je Linie für 3, 4, 5 gleiche von links, in Linieneinsätzen (ein Zehntel des Einsatzes). */
export const PLAN5 = [null, [60, 250, 6750], [20, 120, 500], [15, 40, 150], [6, 20, 75], [4, 15, 50], [3, 10, 30]];
export const LINIEN5 = [
  [1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 1, 2, 1], [1, 2, 1, 0, 1], [0, 1, 1, 1, 0],
];
export function linie5(s) {
  const sym = s.find((x) => x !== 0) ?? 1;
  let n = 0;
  while (n < 5 && (s[n] === sym || s[n] === 0)) n++;
  return { sym, n, pay: n >= 3 ? PLAN5[sym][n - 3] : 0 };
}

/* ---------- Ride the Bus: ein Deck, ohne Zurücklegen ---------- */
export const BUS = [['rot', 'schwarz'], ['hoeher', 'tiefer'], ['innen', 'aussen'], ['kreuz', 'karo', 'herz', 'pik']];
/** Trifft der Tipp zu, wenn nach den Karten vorher die Karte k kommt? Gleicher Rang verliert immer. */
export function busTrifft(tipp, vorher, k) {
  const r = rang(k), f = farbe(k);
  switch (tipp) {
    case 'rot': return f === 1 || f === 2;
    case 'schwarz': return f === 0 || f === 3;
    case 'hoeher': return r > rang(vorher[0]);
    case 'tiefer': return r < rang(vorher[0]);
    default:
  }
  const a = Math.min(rang(vorher[0]), rang(vorher[1])), b = Math.max(rang(vorher[0]), rang(vorher[1]));
  if (tipp === 'innen') return r > a && r < b;
  if (tipp === 'aussen') return r < a || r > b;
  return f === ['kreuz', 'karo', 'herz', 'pik'].indexOf(tipp);
}
/** Treffer unter den verbleibenden Karten: [treffer, rest]. Auszahlung ist rest / treffer. */
export function busChance(tipp, vorher) {
  let t = 0;
  for (let k = 0; k < 52; k++) if (!vorher.includes(k) && busTrifft(tipp, vorher, k)) t++;
  return [t, 52 - vorher.length];
}

/* ---------- Rubbellose: Stück je 1.000.000 Lose ---------- */
export const LOSE = {
  klee: { name: 'Glücksklee', preis: 5_00, plan: [[1, 150000], [2, 90000], [5, 30000], [10, 12000], [50, 2400], [500, 300], [10000, 13]] },
  schatz: { name: 'Schatztruhe', preis: 50_00, plan: [[1, 120000], [2, 100000], [4, 40000], [10, 14000], [25, 4800], [100, 1200], [1000, 140]] },
  teppich: { name: 'Roter Teppich', preis: 500_00, plan: [[0.5, 200000], [1, 150000], [2, 100000], [5, 40000], [20, 7500], [100, 1000], [1000, 100]] },
  wahnsinn: { name: 'Totaler Wahnsinn', preis: 5000_00, plan: [[1, 100000], [2, 150000], [5, 60000], [10, 15000], [50, 1500], [100, 500], [500, 50]] },
};

/* ---------- Kisten: Fundraten wie bei CS:GO ---------- */
// 79,92 % / 15,98 % / 3,2 % / 0,64 % / 0,26 %, verteilt auf 3 + 2 + 2 + 2 + 2 Gegenstände, je 10.000 Kisten.
export const KISTE_CHANCE = [2664, 2664, 2664, 799, 799, 160, 160, 32, 32, 13, 13];
export const KISTE_STUFE = [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
/** Wert je Gegenstand in Prozent des Kistenpreises. */
export const KISTEN = {
  hinterhof: { name: 'Hinterhof', preis: 10_00, wert: [8, 23, 49, 97, 169, 406, 679, 1880, 3226, 6920, 11338] },
  neon: { name: 'Neonlicht', preis: 100_00, wert: [8, 24, 34, 76, 128, 438, 777, 1920, 3471, 7870, 14766] },
  tresor: { name: 'Tresorraum', preis: 1000_00, wert: [4, 11, 24, 71, 153, 432, 785, 2180, 3742, 8730, 16878] },
  drachen: { name: 'Drachenhort', preis: 10000_00, wert: [1, 5, 10, 37, 83, 268, 689, 2530, 5037, 12390, 23474] },
};

/* ---------- Pferderennen: Siegchance in Prozent, zahlt 100 / Chance ---------- */
export const PFERDE = [['Blitz von Böblingen', 30], ['Rüdiger', 24], ['Dönerspieß', 18], ['Kein Plan', 14], ['Lasagne', 9], ['Dreibein', 5]];

/* ---------- Würfel (0,00 bis 99,99) und Münzwurf ---------- */
export const WUERFEL_MIN = 1, WUERFEL_MAX = 95;
export const MUENZE_MAX = 20;
