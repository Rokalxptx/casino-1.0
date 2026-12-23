// Quoten und Gewinnpläne. Server und Oberfläche lesen dieselbe Datei,
// damit nie etwas anderes angezeigt als ausgezahlt wird.

/** Alle Beträge im Spiel sind ganze Cent. */
export const START = 10_000_00;
export const MIN_BET = 1_00;
export const MAX_BET = 100_000_000_00;
/** Beim Roulette darf mehr auf den Tisch. */
export const MAX_ROULETTE = 1_000_000_000_00;
/** Höchster Gewinn einer Runde und höchster Kontostand. Darüber rechnet JavaScript nicht mehr centgenau. */
export const MAX_GEWINN = 5e15, MAX_BAL = 9e15;

/** Glücksrad: 16 gleich große Felder, Werte in Euro. */
export const WHEEL = [1000, 5000, 10000, 2500, 25000, 5000, 0, 15000, 2500, 10000, 50000, 1000, 7500, 20000, 5000, 100000];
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
export const SLOT_DREI = [500, 120, 50, 15, 8, 10];
export const SLOT_ZWEI_KIRSCHEN = 2;
export function slotPays(a, b, c) {
  if (a === b && b === c) return SLOT_DREI[a];
  return [a, b, c].filter((s) => s === 5).length === 2 ? SLOT_ZWEI_KIRSCHEN : 0;
}

/* ---------- Plinko: 12 Reihen, Multiplikatoren in Zehnteln, im Schnitt 3 bis 4 % über dem Einsatz ---------- */
const spiegeln = (h) => [...h, ...h.slice(0, 6).reverse()];
export const PLINKO = {
  niedrig: spiegeln([103, 27, 16, 14, 11, 10, 7]),
  mittel: spiegeln([331, 107, 40, 20, 11, 6, 5]),
  hoch: spiegeln([1701, 244, 83, 20, 7, 3, 2]),
};

export const PLINKO_MAX = 500;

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

/* ---------- Crash: startet bei 0,5x ---------- */
// Ab CRASH_FAIR ist jeder Ausstieg genau fair: P(erreicht x) = 1/x. Davor stürzen 20 % der Raketen ab,
// ein früherer Ausstieg kostet deshalb im Schnitt Geld.
export const CRASH_START = 0.5;
export const CRASH_FAIR = 1.25;
export const CRASH_K = 0.16;
export const CRASH_MAX = 10_000;
/** Absturzpunkt aus einer Zufallszahl u in (0, 1]. */
export const crashPunkt = (u) => (u <= 1 / CRASH_FAIR ? 1 / u : CRASH_START + ((CRASH_FAIR - CRASH_START) * (1 - u)) / (1 - 1 / CRASH_FAIR));
export const crashMult = (ms) => CRASH_START * Math.exp((CRASH_K * ms) / 1000);
export const crashMs = (mult) => (Math.log(mult / CRASH_START) / CRASH_K) * 1000;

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
export const PLAN5 = [null, [60, 250, 6750], [20, 120, 500], [15, 40, 150], [7, 20, 75], [4, 15, 50], [4, 10, 30]];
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
// drei: drei gleiche Beträge. symbol: drei gleiche Symbole, jedes steht für eine Zeile im Plan. zahlen: Glückszahl getroffen, Betrag daneben gewonnen. mal: drei gleiche Beträge mal Faktor. alles: Glückszahlen und Faktor.
export const LOSE = {
  pfand: { name: 'Pfandbon', preis: 2_00, art: 'drei', plan: [[1, 250000], [2, 110000], [5, 30000], [10, 12000], [25, 4000], [100, 1000], [2500, 40]], spruch: 'Dafür hast du zehn Flaschen gesammelt.' },
  klee: { name: 'Glücksklee', preis: 5_00, art: 'drei', plan: [[1, 150000], [2, 110000], [5, 30000], [10, 12000], [50, 2400], [500, 300], [10000, 13]], spruch: 'Vier Blätter, null Garantie.' },
  sieben: { name: 'Heiße Sieben', preis: 20_00, art: 'zahlen', plan: [[1, 162230], [2, 100000], [4, 40000], [10, 15000], [20, 5000], [100, 900], [1000, 100], [7777, 10]], spruch: 'Heiß ist hier vor allem der Verlust.' },
  schatz: { name: 'Schatztruhe', preis: 50_00, art: 'symbol', plan: [[1, 120000], [2, 120000], [4, 40000], [10, 14000], [25, 4800], [100, 1200], [1000, 140]], spruch: 'Der Schatz ist dein Geld. War es mal.' },
  bombe: { name: 'Bombenstimmung', preis: 100_00, art: 'mal', plan: [[1, 125000], [2, 110000], [5, 40000], [10, 15000], [30, 4000], [100, 1000], [500, 150], [2500, 20]], spruch: 'Dein Konto hat gleich auch einen Knall.' },
  teppich: { name: 'Roter Teppich', preis: 500_00, art: 'drei', plan: [[0.5, 200000], [1, 150000], [2, 120000], [5, 40000], [20, 7500], [100, 1000], [1000, 100]], spruch: 'Alle schauen zu, wie du verlierst.' },
  rausch: { name: 'Goldrausch', preis: 1000_00, art: 'zahlen', plan: [[1, 120000], [2, 110000], [5, 45000], [10, 14000], [25, 4000], [100, 1000], [500, 150], [3000, 20]], spruch: 'Reich wurde damals nur, wer Schaufeln verkauft hat.' },
  wahnsinn: { name: 'Totaler Wahnsinn', preis: 5000_00, art: 'mal', plan: [[1, 100000], [2, 170000], [5, 60000], [10, 15000], [50, 1500], [100, 500], [500, 50]], spruch: 'Der Name ist auch die Diagnose.' },
  fieber: { name: 'Diamantenfieber', preis: 10000_00, art: 'symbol', plan: [[1, 125000], [2, 130000], [5, 45000], [10, 16000], [25, 4000], [100, 900], [1000, 80]], spruch: 'Fieber senkt man normalerweise.' },
  krone: { name: 'Kronjuwelen', preis: 25000_00, art: 'zahlen', plan: [[1, 150000], [2, 120000], [4, 50000], [10, 18000], [25, 4000], [100, 900], [500, 100], [2000, 15]], spruch: 'Majestät geruhen, Miete zu verbrennen.' },
  vulkan: { name: 'Vulkanausbruch', preis: 50000_00, art: 'mal', plan: [[1, 130000], [2, 130000], [5, 40000], [10, 16000], [30, 4000], [100, 1000], [500, 80], [2000, 15]], spruch: 'Hier verbrennt nur einer, und zwar du.' },
  groesse: { name: 'Größenwahn', preis: 100000_00, art: 'alles', plan: [[1, 100000], [2, 140000], [5, 45000], [10, 16000], [30, 3500], [100, 900], [500, 80], [5000, 8]], spruch: 'Ein Neuwagen zum Rubbeln. Dein Bankberater weint.' },
};
/** Bilder für die Lose mit Symbolen, vom kleinsten zum größten Gewinn. */
export const LOS_SYMBOLE = ['zitrone', 'kirsche', 'glocke', 'topas', 'saphir', 'rubin', 'diamant'];
export const LOS_MAL = [1, 2, 3, 5, 10, 20, 50];

/* ---------- Kisten: Fundraten wie bei CS:GO ---------- */
// 79,92 % / 15,98 % / 3,2 % / 0,64 % / 0,26 %, verteilt auf 3 + 2 + 2 + 2 + 2 Gegenstände, je 10.000 Kisten.
export const KISTE_CHANCE = [2664, 2664, 2664, 799, 799, 160, 160, 32, 32, 13, 13];
export const KISTE_STUFE = [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
/** Wert je Gegenstand in Prozent des Kistenpreises. */
export const KISTEN = {
  hinterhof: { name: 'Hinterhof', preis: 10_00, wert: [8, 23, 49, 97, 169, 406, 679, 1880, 3226, 6920, 11338] },
  spaeti: { name: 'Späti', preis: 50_00, wert: [9, 20, 41, 92, 175, 390, 720, 1733, 3267, 7327, 12872] },
  neon: { name: 'Neonlicht', preis: 100_00, wert: [8, 24, 34, 76, 128, 438, 777, 1920, 3471, 7870, 14766] },
  dschungel: { name: 'Dschungel', preis: 250_00, wert: [6, 17, 33, 80, 150, 420, 760, 1963, 3532, 8048, 15214] },
  tresor: { name: 'Tresorraum', preis: 1000_00, wert: [4, 11, 24, 71, 153, 432, 785, 2180, 3742, 8730, 16878] },
  tiefsee: { name: 'Tiefsee', preis: 2500_00, wert: [3, 8, 19, 60, 130, 380, 820, 2246, 4099, 9666, 19044] },
  drachen: { name: 'Drachenhort', preis: 10000_00, wert: [1, 5, 10, 37, 83, 268, 689, 2530, 5037, 12390, 23474] },
  kosmos: { name: 'Kosmos', preis: 25000_00, wert: [1, 3, 8, 30, 75, 260, 700, 2415, 5017, 12820, 25081] },
  palast: { name: 'Goldpalast', preis: 100_000_00, wert: [1, 3, 7, 29, 76, 280, 705, 2432, 5020, 12749, 25000] },
  olymp: { name: 'Olymp', preis: 500_000_00, wert: [1, 3, 6, 28, 80, 260, 700, 2444, 5080, 12900, 25000] },
  unterwelt: { name: 'Unterwelt', preis: 1_000_000_00, wert: [1, 2, 6, 27, 78, 253, 690, 2424, 5060, 12597, 26000] },
  unendlich: { name: 'Unendlich', preis: 2_500_000_00, wert: [1, 2, 5, 22, 68, 222, 640, 2201, 4600, 12402, 30000] },
};

/* ---------- Pferderennen: Siegchance in Prozent, zahlt 100 / Chance ---------- */
export const PFERDE = [['Blitz von Böblingen', 30], ['Rüdiger', 24], ['Dönerspieß', 18], ['Kein Plan', 14], ['Lasagne', 9], ['Dreibein', 5]];

/* ---------- Würfel (0,00 bis 99,99) und Münzwurf ---------- */
export const WUERFEL_MIN = 1, WUERFEL_MAX = 95;
export const MUENZE_MAX = 20;

/* ---------- Texas Hold'em gegen den Croupier (Casino Hold'em) ---------- */
// Nach dem Flop: aussteigen oder den doppelten Ante nachlegen. Der Croupier braucht mindestens ein Paar Vieren.
// Gewinn auf den Ante nach Stärke der eigenen Hand; Mitgehen zahlt 1 zu 1.
export const HOLDEM = [
  ['Royal Flush', 100], ['Straight Flush', 20], ['Vierling', 10], ['Full House', 4], ['Flush', 2], ['Straße oder weniger', 1],
];
const ARTEN = ['Höchste Karte', 'Paar', 'Zwei Paare', 'Drilling', 'Straße', 'Flush', 'Full House', 'Vierling', 'Straight Flush', 'Royal Flush'];
export const handName = (w) => ARTEN[w[0]];
/** Bewertet genau fünf Karten: [Art, Ränge ...], elementweise vergleichbar. */
function wert5(k) {
  const n = {};
  for (const x of k) n[rang(x)] = (n[rang(x)] || 0) + 1;
  const g = Object.entries(n).map(([r, c]) => [c, +r]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const r = g.map((x) => x[1]), flush = k.every((x) => farbe(x) === farbe(k[0]));
  let hoch = g.length === 5 && (r[0] - r[4] === 4 ? r[0] : r.join() === '12,3,2,1,0' ? 3 : -1);
  if (hoch === false) hoch = -1;
  if (flush && hoch >= 0) return [hoch === 12 ? 9 : 8, hoch];
  if (g[0][0] === 4) return [7, ...r];
  if (g[0][0] === 3 && g[1][0] === 2) return [6, ...r];
  if (flush) return [5, ...r];
  if (hoch >= 0) return [4, hoch];
  if (g[0][0] === 3) return [3, ...r];
  if (g[0][0] === 2) return [g[1][0] === 2 ? 2 : 1, ...r];
  return [0, ...r];
}
export function vergleiche(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? -1) !== (b[i] ?? -1)) return (a[i] ?? -1) - (b[i] ?? -1);
  return 0;
}
/** Beste Fünferhand aus fünf bis sieben Karten: { w, k }. */
export function besteHand(karten) {
  let best = null;
  const n = karten.length;
  const nimm = (i, h) => {
    if (h.length === 5) { const w = wert5(h); if (!best || vergleiche(w, best.w) > 0) best = { w, k: h }; return; }
    if (n - i < 5 - h.length) return;
    nimm(i + 1, [...h, karten[i]]); nimm(i + 1, h);
  };
  nimm(0, []);
  return best;
}
export const holdemAnte = (w) => HOLDEM[Math.min(5, 9 - w[0])][1];
export const holdemQualifiziert = (w) => w[0] > 1 || (w[0] === 1 && w[1] >= 2);

/* ---------- Sic Bo: drei Würfel, 216 Würfe ---------- */
export const SICBO = {
  klein: (s, a, b, c) => s <= 10 && !(a === b && b === c),
  gross: (s, a, b, c) => s >= 11 && !(a === b && b === c),
  ungerade: (s) => s % 2 === 1,
  gerade: (s) => s % 2 === 0,
  drilling: (s, a, b, c) => a === b && b === c,
};
for (let n = 1; n <= 6; n++) {
  SICBO['t' + n] = (s, a, b, c) => a === n && b === n && c === n;
  SICBO['p' + n] = (s, ...w) => w.filter((x) => x === n).length >= 2;
  SICBO['e' + n] = (s, ...w) => w.includes(n);
  for (let m = n + 1; m <= 6; m++) SICBO[`k${n}${m}`] = (s, ...w) => w.includes(n) && w.includes(m);
}
for (let n = 4; n <= 17; n++) SICBO['s' + n] = (s) => s === n;
/** Treffer unter allen 216 Würfen. */
export const SICBO_N = Object.fromEntries(Object.entries(SICBO).map(([k, f]) => {
  let n = 0;
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) if (f(a + b + c, a, b, c)) n++;
  return [k, n];
}));
/** Einzelne Zahl: 1, 2 oder 3 Treffer. 75 x 2 + 15 x 3 + 1 x 21 = 216. */
export const SICBO_EINZEL = [0, 2, 3, 21];
export function sicboPays(k, w) {
  if (k[0] === 'e') return [SICBO_EINZEL[w.filter((x) => x === +k[1]).length], 1];
  return SICBO[k](w[0] + w[1] + w[2], ...w) ? [216, SICBO_N[k]] : [0, 1];
}

/* ---------- Keno: 20 aus 80 ---------- */
const ueber = (n, k) => { let r = 1n; for (let i = 0; i < k; i++) r = (r * BigInt(n - i)) / BigInt(i + 1); return r; };
// Grundform je Anzahl getippter Zahlen und Treffer. Die Auszahlung wird daraus so gestreckt, dass genau der Einsatz zurückkommt.
const KENO_FORM = [null,
  [0, 4], [0, 1, 9], [0, 0, 3, 40], [0, 0, 2, 7, 90], [0, 0, 1, 3, 15, 500], [0, 0, 0, 3, 8, 70, 1500],
  [0, 0, 0, 1, 5, 25, 250, 5000], [0, 0, 0, 0, 4, 14, 90, 1200, 15000], [0, 0, 0, 0, 2, 8, 40, 300, 4000, 25000], [5, 0, 0, 0, 0, 5, 24, 130, 1000, 8000, 50000],
];
export const KENO_MAX = 10;
export const KENO_ALLE = (k) => ueber(80, k);
/** Zahl der Möglichkeiten, von k Tipps genau h zu treffen (von KENO_ALLE(k)). */
export const kenoFaelle = (k, h) => ueber(20, h) * ueber(60, k - h);
const KENO_SUMME = KENO_FORM.map((f, k) => f && f.reduce((a, m, h) => a + BigInt(m) * kenoFaelle(k, h), 0n));
export const kenoPays = (k, h) => [BigInt(KENO_FORM[k][h]) * KENO_ALLE(k), KENO_SUMME[k]];
export const kenoMult = (k, h) => { const [a, b] = kenoPays(k, h); return Number((a * 10000n) / b) / 10000; };

/* ---------- Turm: acht Etagen ---------- */
export const TURM_HOCH = 8;
/** Felder je Etage und davon Fallen. */
export const TURM = { leicht: [4, 1], mittel: [3, 1], schwer: [2, 1], irre: [3, 2] };
export const turmPays = (stufe, n) => { const [f, x] = TURM[stufe]; return [BigInt(f) ** BigInt(n), BigInt(f - x) ** BigInt(n)]; };

/* ---------- Hi-Lo: jede Karte aus einem frischen Deck ---------- */
export const HILO_MAX = 1_000_000;
/** Wie viele der 13 Ränge gewinnen? Auszahlung ist 13 / Anzahl. */
export const hiloChance = (tipp, k) => (tipp === 'hoeher' ? 12 - rang(k) : tipp === 'tiefer' ? rang(k) : 1);
export const hiloTrifft = (tipp, alt, neu) => { const d = rang(neu) - rang(alt); return tipp === 'hoeher' ? d > 0 : tipp === 'tiefer' ? d < 0 : d === 0; };
export const hiloPays = (schritte) => schritte.reduce(([a, b], n) => [a * 13n, b * BigInt(n)], [1n, 1n]);

/* ---------- Vulkan: 6 x 5 Felder, neun oder mehr gleiche irgendwo gewinnen und machen Platz für neue ---------- */
// Chancen je Feld in Zehnmillionsteln. Sie sind so gewählt, dass samt Nachfallen, Multiplikatoren und Freispielen
// im Schnitt 103,4 % des Einsatzes zurückkommen; werkstatt/vulkan.mjs rechnet das exakt nach.
export const VULKAN = ['topas', 'smaragd', 'saphir', 'amethyst', 'rubin', 'maske', 'vulkan'];
export const VULKAN_CHANCE = [1999066, 1850000, 1700000, 1600000, 1400000, 1210000, 240934];
/** Zehntel des Einsatzes für 9 bis 10, 11 bis 12, ab 13 Stück. */
export const VULKAN_PLAN = [[1, 3, 10], [3, 4, 20], [3, 6, 30], [4, 10, 50], [6, 20, 100], [20, 80, 500]];
export const VULKAN_STUFEN = [1, 2, 3, 5, 10], VULKAN_FREI = [2, 4, 6, 10, 20];
export const VULKAN_AB = 9, VULKAN_BONUS = 4, VULKAN_SPINS = 8;
export const vulkanPlan = (sym, n) => (sym > 5 || n < VULKAN_AB ? 0 : VULKAN_PLAN[sym][n < 11 ? 0 : n < 13 ? 1 : 2]);

/* ---------- Hühnerstraße: [von, Unfälle], jede Spur zahlt von / (von - Unfälle) ---------- */
export const HUHN = { leicht: [12, 1], mittel: [6, 1], schwer: [4, 1], irre: [5, 2] };
export const HUHN_SPUREN = 16;
export const huhnPays = (stufe, n) => { const [v, u] = HUHN[stufe]; return [BigInt(v) ** BigInt(n), BigInt(v - u) ** BigInt(n)]; };

/* ---------- Elfmeter: Der Torwart deckt so viele der fünf Ecken ---------- */
export const ELFER = { kreisliga: 1, bundesliga: 2, wm: 3 };
export const ELFER_TORE = 10;
export const elferPays = (liga, n) => [5n ** BigInt(n), BigInt(5 - ELFER[liga]) ** BigInt(n)];

/* ---------- Nachtangeln: von je 1.000 Würfen, Quote in Zehnteln ---------- */
// Jede Zeile zahlt im Schnitt 3 bis 4,5 % mehr als den Einsatz, zum Beispiel Wurm: 450 x 0,9 + 150 x 2 + 45 x 5 + 5 x 23 = 1.045.
export const KOEDER = {
  wurm: { n: [350, 450, 150, 45, 5], q: [0, 9, 20, 50, 230] },
  blinker: { n: [550, 290, 110, 44, 6], q: [0, 9, 24, 60, 400] },
  dynamit: { n: [800, 100, 70, 25, 5], q: [0, 10, 35, 120, 780] },
};

/* ---------- Darts: drei Pfeile, jeder trifft mit Chance 1/p ---------- */
// q: Quote in Zehnteln bei 0, 1, 2 oder 3 Treffern. Bull zum Beispiel: (243 x 1 + 27 x 15 + 1 x 352) / 1000 = 1.
export const DARTS = { zwanzig: { p: 2, q: [0, 5, 11, 32] }, triple: { p: 5, q: [0, 10, 40, 290] }, bull: { p: 10, q: [0, 10, 150, 3520] } };

/* ---------- Mega-Rad: 53 Felder ---------- */
// Ein Feld mit Quote m gibt es 48 / m Mal. Auf x2 und x5 wird mit doppelter oder fünffacher Quote weitergedreht:
// V = (48 + 7 V) / 53, also V = 48 / 46: im Schnitt kommen 104,3 % zurück.
export const MEGARAD = [2, 'x5', 4, 6, 2, 2, 12, 4, 2, 6, 2, 4, 2, 48, 2, 4, 24, 6, 2, 2, 12, 4, 2, 6, 2, 4, 2, 2, 4, 6, 2, 2, 12, 4, 2, 6, 2, 4, 'x2', 2, 24, 2, 4, 6, 2, 2, 12, 4, 2, 6, 2, 4, 2];
export const MEGA_QUOTEN = [2, 4, 6, 12, 24, 48];

/* ---------- Kisten-Battle und Upgrader ---------- */
export const BATTLE_MAX = 6, BATTLE_GEGNER = 3;
export const kistenWert = (k, i) => (KISTEN[k].preis / 100) * KISTEN[k].wert[i];
/** Der Upgrader nimmt höchstens 90 % des Wunschwerts als Einsatz. Die Chance ist Einsatz durch Wert. */
export const UPGRADE_MAX = 0.9;

/* ---------- Pfand sammeln: nur für Pleitegeier ---------- */
export const PFAND_CENT = 25, PFAND_MAX = 20;

/* ---------- Craps ---------- */
/** zahlt: faire Quote als Bruch. einmal: gilt nur für den nächsten Wurf. wie(punkt, a, b): 1 gewonnen, 0 verloren, null bleibt liegen. */
const EINS = (n, f) => ({ zahlt: [36, n], einmal: true, wie: (_, a, b) => (f(a + b) ? 1 : 0) });
const linie = (punkt, s) => (punkt ? (s === punkt ? 1 : s === 7 ? 0 : null) : s === 7 || s === 11 ? 1 : s === 2 || s === 3 || s === 12 ? 0 : null);
export const CRAPS = {
  pass: { zahlt: [495, 244], wie: (p, a, b) => linie(p, a + b) },
  gegen: { zahlt: [495, 251], wie: (p, a, b) => { const x = linie(p, a + b); return x == null ? null : 1 - x; } },
  feld: EINS(16, (s) => s < 5 || s > 8), sieben: EINS(6, (s) => s === 7), elf: EINS(2, (s) => s === 11), zwei: EINS(1, (s) => s === 2), zwoelf: EINS(1, (s) => s === 12), craps: EINS(4, (s) => s < 4 || s === 12),
};
for (const [n, w] of [[4, 3], [5, 4], [6, 5], [8, 5], [9, 4], [10, 3]]) CRAPS['p' + n] = { zahlt: [w + 6, w], wie: (_, a, b) => (a + b === n ? 1 : a + b === 7 ? 0 : null) };
for (const [n, w] of [[4, 9], [6, 11], [8, 11], [10, 9]]) CRAPS['h' + n] = { zahlt: [w, 1], wie: (_, a, b) => (a + b === n ? (a === b ? 1 : 0) : a + b === 7 ? 0 : null) };
export const CRAPSPUNKT = [4, 5, 6, 8, 9, 10];

/* ---------- Hütchenspiel und Bowling ---------- */
export const HUETCHEN = [3, 4, 5];
/** So viele Kisten lassen sich auf einmal öffnen. */
export const KISTEN_AUFEINMAL = [1, 2, 3, 5];
/** Greifautomat: Quote je Preis, die Kralle hält in einem von so vielen Versuchen. */
export const GREIFER = { ente: 2, teddy: 4, robo: 10, krone: 50 };
/** Basketball: [Treffer, Würfe]; die Quote ist der Kehrwert. */
export const KORB = { leger: [3, 4], frei: [1, 2], drei: [1, 4], mitte: [1, 12], rang: [1, 60] };
/** Ballon: platzt gleich wahrscheinlich bei jedem Stoß von 1 bis N. Nach n Stößen lebt er noch mit (N - n) / N, also zahlt er N / (N - n). */
export const BALLON = { party: 10, fest: 25, riese: 100 };
/** Tresor: halbe Einsätze für 0, 1, 2, 3 richtige Ziffern. 729·0 + 243·3 + 27·20 + 1·731 = 2.000 halbe auf 1.000 Versuche. */
export const TRESOR = [0, 3, 20, 731];
/** Murmelrennen: [Quote, trifft der Platz (0 = Erste)]. */
export const MURMELWETTE = { sieg: [6, (p) => p === 0], podest: [2, (p) => p < 3], letzte: [6, (p) => p === 5] };
/** n: Anteile von 1.000 Runden, q: Quote in Zehnteln, für Strike, Spare, 9 Pins, 8 Pins und weniger. */
export const BOWLING = {
  ruhig: { n: [200, 250, 250, 100, 200], q: [20, 14, 8, 5, 0] },
  kurve: { n: [120, 180, 160, 140, 400], q: [40, 20, 10, 0, 0] },
  blind: { n: [40, 50, 110, 200, 600], q: [200, 40, 0, 0, 0] },
};
