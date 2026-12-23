// Das Casino: Spieler, Tageswechsel, Ranglisten. Kennt weder HTTP noch Datenbank,
// der Speicher wird hereingereicht (siehe worker.js).
import { START, SPINS_PER_DAY } from '../public/odds.js';
import { gueltig } from '../public/design.js';
import { stufe } from '../public/level.js';
import { festtag, standVon, zaehle } from '../public/aufgaben.js';
import { ERFOLGE } from '../public/erfolge.js';
import { LAUT, STICHEL, ZURUFE } from '../public/sprueche.js';
import { MAX_BAL, MAX_BET, MAX_ROULETTE, kistenWert } from '../public/odds.js';
import { randGross, randInt } from './rng.js';
import { AKTIONEN, Fehler, bjDarf, crashEnde, crashPruefen, einsatz, ende, hiloSicht, imSpiel, rouletteEnde, rouletteSumme } from './spiele.js';
import { Arena } from './arena.js';
import { Flug } from './flug.js';
import { Raum } from './raum.js';
import { Derby } from './derby.js';
import { Gemeinsam } from './gemeinsam.js';
import { START_WERTUNG } from '../public/liga.js';
import { mitternacht, montag, plusTage, tag } from './zeit.js';

export { Fehler, crashEnde };
export const vermoegen = (p) => p.bal + imSpiel(p);
const skinWert = (k) => { const i = k.lastIndexOf('-'); return kistenWert(k.slice(0, i), +k.slice(i + 1)); };
/** Der Skin, mit dem jemand angibt: der selbst gewählte, sonst der teuerste. */
export const vorzeige = (p) => (p.skins?.[p.zeig] ? p.zeig : Object.keys(p.skins || {}).reduce((a, k) => (!a || skinWert(k) > skinWert(a) ? k : a), ''));
/** So lange bleibt der gemeinsame Topf offen, sobald zwei Spieler drin sind. */
export const TOPF_ZEIT = 25_000;
/** Roulette für alle: so lange darf gesetzt werden, und so lange dreht danach das Rad. */
export const TISCH_ZEIT = 20_000, TISCH_DREHT = 10_000;
/** Name des Verwaltungskontos und das meiste, was auf ein Konto passt (in Cent, noch genau rechenbar). */
export const ADMIN = 'Admin', MAX_KONTO = MAX_BAL;
const HAUS = ['Rüdiger', 'Oma Gerda', 'Der Croupier'];
const GROSS = 5_000_00, GROSS_RAD = 25_000_00;

export class Casino {
  /** store: { players(): p[], save(p), remove(id), get(key), set(key, wert) } */
  constructor(store) {
    this.store = store;
    this.players = new Map(store.players().map((p) => [p.id, p]));
    this.feed = store.get('feed') || [];
    this.heute = store.get('heute') || null;
    /** Zeitpunkt der nächsten Ziehung und Runden, die der Worker noch verschicken muss. */
    this.topfEnde = store.get('topfEnde') || null;
    this.runden = [];
    /** Roulettetisch für alle: laufende Nummer, Annahmeschluss, Ende des letzten Laufs, letzte Zahlen. */
    this.tisch = store.get('tisch') || { nr: 1, ende: null, frei: 0, kugeln: [] };
    this.arena = new Arena(this);
    this.flug = new Flug(this);
    this.raum = new Raum(this);
    this.derby = new Derby(this);
    this.gem = new Gemeinsam(this);
    // Rechte hat allein das Konto „Admin“. Reste der früheren Chef-Rolle verschwinden hier.
    for (const p of this.players.values()) if ('chef' in p || (p.admin && p.name !== ADMIN)) { delete p.chef; if (p.name !== ADMIN) delete p.admin; store.save(p); }
  }

  /** Alle, die in Ranglisten zählen. Das Admin-Konto steht daneben. */
  leute() { return [...this.players.values()].filter((p) => !p.admin); }
  finde(name) {
    const n = name.toLowerCase();
    for (const p of this.players.values()) if (p.name.toLowerCase() === n) return p;
    return null;
  }

  neu(id, name, extra, now) {
    this.wechsel(now);
    const p = {
      id, name, ...extra, bal: START, wocheStart: START, seit: this.heute,
      stats: {}, best: 0, serie: 0,
    };
    this.players.set(id, p);
    this.store.save(p);
    this.melde({ t: now, name, art: 'neu' });
    return p;
  }

  /** Das Admin-Konto: genau eins, ohne Platz in der Rangliste. Gibt es das schon, bekommt es nur das neue Passwort. */
  admin() { return [...this.players.values()].find((p) => p.admin) || null; }
  legeAdminAn(id, extra, now) {
    this.wechsel(now);
    const alt = this.admin() || this.finde(ADMIN);
    if (alt) { Object.assign(alt, extra, { name: ADMIN, admin: true }); this.store.save(alt); return alt; }
    const p = { id, name: ADMIN, ...extra, admin: true, bal: START, wocheStart: START, seit: this.heute, stats: {}, best: 0, serie: 0 };
    this.players.set(id, p); this.store.save(p);
    this.adminLog({ tun: 'da' }, now);
    return p;
  }
  /** Jede Handlung des Admins steht rot im Flurfunk und dauerhaft im Protokoll. */
  adminLog(m, now) { this.melde({ t: now, name: ADMIN, art: 'admin', ...m }); }
  protokolliere(m) { this.store.set('protokoll', [m, ...(this.store.get('protokoll') || [])].slice(0, 300)); }
  /** Gibt oder nimmt Geld. Mehr als auf dem Konto liegt, lässt sich nicht abziehen. Für die Wochenwertung zählt es nicht. */
  adminGeld(p, cent, now) {
    if (!Number.isSafeInteger(cent) || !cent) throw new Fehler('Gib einen Betrag in Euro ein, zum Beispiel 500.');
    this.wechsel(now); this.crashNachholen(p, now);
    const d = Math.max(-p.bal, Math.min(cent, MAX_KONTO - p.bal));
    if (!d) throw new Fehler(cent < 0 ? `${p.name} hat nichts auf dem Konto.` : 'Mehr passt auf dieses Konto nicht.');
    p.bal += d; p.wocheStart += d; p.kurve = [...(p.kurve || []), vermoegen(p)].slice(-60);
    this.store.save(p);
    this.adminLog({ tun: d > 0 ? 'gibt' : 'nimmt', wen: p.name, cent: Math.abs(d) }, now);
    return d;
  }
  adminSicht(now) {
    this.wechsel(now);
    return {
      spieler: [...this.players.values()].map((p) => ({
        id: p.id, name: p.name, bild: p.bild, admin: !!p.admin, bal: p.bal, imSpiel: imSpiel(p), woche: vermoegen(p) - p.wocheStart, seit: p.seit, stufe: stufe(p), best: p.best,
        runden: Object.values(p.stats).reduce((a, x) => a + x.n, 0), skins: Object.keys(p.skins || {}).length, erfolge: Object.keys(p.erfolge || {}).length, letzte: p.letzte || [],
      })).sort((a, b) => b.admin - a.admin || b.bal + b.imSpiel - a.bal - a.imSpiel),
      protokoll: this.store.get('protokoll') || [],
    };
  }

  /** Löscht ein Konto samt allen Spuren in Ranglisten und Flurfunk. */
  entferne(id) {
    const name = this.players.get(id)?.name;
    this.arena.entferne(id);
    if (name) this.raum.raeume(this.players.get(id));
    this.players.delete(id);
    this.store.remove(id);
    if (this.topfTeile().length < 2) this.setzeTopfEnde(null);
    if (!this.tischTeile().length) this.setzeTisch({ ende: null });
    this.flug.entferne(); this.derby.leer(); this.gem.leer();
    this.feed = this.feed.filter((m) => m.name !== name && m.gegen !== name && m.wen !== name);
    this.store.set('feed', this.feed);
    this.store.set('tage', (this.store.get('tage') || []).map((t) => ({ ...t, stand: t.stand.filter((p) => p.id !== id) })));
    this.store.set('wochen', (this.store.get('wochen') || []).map((w) => ({ ...w, liste: w.liste.filter((p) => p.id !== id) })));
  }

  loescheSelbst(p) {
    this.entferne(p.id);
  }
  design(p, d) { p.design = gueltig(d); this.store.save(p); }

  /**
   * Tageswechsel um 0 Uhr. Läuft vor jeder Aktion: Solange niemand etwas tut,
   * ändert sich kein Kontostand, also ist der nachgeholte Zwischenstand exakt.
   */
  wechsel(now) {
    const heute = tag(now);
    if (!this.heute) { this.heute = heute; this.store.set('heute', heute); }
    if (this.heute >= heute) return;
    // Laufende Crash-Runden, die vor Mitternacht endeten, zählen noch zum alten Tag.
    for (const p of this.players.values()) { const r = crashPruefen(p, now); if (r) { this.merke(p, r, now); this.store.save(p); } }
    this.arena.pruefe(now); this.arena.abrechnen(now);
    const stand = this.leute().map((p) => ({ id: p.id, name: p.name, v: vermoegen(p) })).sort((a, b) => b.v - a.v);
    const tage = this.store.get('tage') || [];
    const wochen = this.store.get('wochen') || [];
    for (let t = this.heute; t < heute; t = plusTage(t, 1)) {
      tage.unshift({ tag: t, stand });
      if (montag(plusTage(t, 1)) !== montag(t)) {
        const liste = this.leute()
          .map((p) => ({ id: p.id, name: p.name, plus: vermoegen(p) - p.wocheStart, v: vermoegen(p) }))
          .sort((a, b) => b.plus - a.plus || b.v - a.v);
        wochen.unshift({ montag: montag(t), liste });
        for (const p of this.players.values()) { p.wocheStart = vermoegen(p); this.store.save(p); }
      }
    }
    this.store.set('tage', tage.slice(0, 30));
    this.store.set('wochen', wochen.slice(0, 26));
    this.heute = heute;
    this.store.set('heute', heute);
  }

  /** Führt eine Aktion aus und gibt { result, laut } zurück; laut = Meldung für alle. */
  spiele(p, aktion, daten, now) {
    const zuZweit = { 'duell.an': 'duellAn', stichel: 'stichle', zuruf: 'rufe', 'topf.rein': 'topfRein', 'topf.raus': 'topfRaus', 'topf.haus': 'topfHaus', 'tisch.setz': 'tischSetz', 'tisch.bereit': 'tischBereit', 'turnier.rein': 'arenaZug', 'kampf.neu': 'arenaZug', 'kampf.an': 'arenaZug', 'kampf.weg': 'arenaZug', 'kampf.gelesen': 'arenaZug', 'flug.rein': 'flugZug', 'flug.weg': 'flugZug', 'flug.bereit': 'flugZug', 'flug.raus': 'flugZug', 'derby.rein': 'derbyZug', 'derby.weg': 'derbyZug', 'derby.bereit': 'derbyZug', 'gem.rein': 'gemZug', 'gem.raus': 'gemZug', 'gem.bereit': 'gemZug', 'raum.neu': 'raumZug', 'raum.rein': 'raumZug', 'raum.weg': 'raumZug', 'raum.bots': 'raumZug' }[aktion];
    if (!zuZweit && !Object.hasOwn(AKTIONEN, aktion)) throw new Fehler('Dieses Spiel gibt es nicht.');
    this.wechsel(now);
    this.pruefe(now);
    const alt = this.crashNachholen(p, now);
    // Kam der Ausstieg zu spät, ist das Ergebnis der gerade beendeten Runde die Antwort.
    if (alt && aktion === 'crash.cash') return { result: alt, laut: true };
    if (zuZweit) return this[zuZweit](p, daten || {}, now, aktion);
    // Auf einer Kopie arbeiten: Bricht die Aktion ab, bleibt der Spieler unverändert.
    const kopie = structuredClone(p);
    const result = AKTIONEN[aktion](kopie, daten || {}, now, this.heute);
    Object.assign(p, kopie);
    this.merke(p, result, now);
    this.store.save(p);
    return { result, laut: this.melden(p, result, now) || aktion.startsWith('duell.') };
  }

  derbyZug(p, d, now, aktion) { return this.derby[aktion.split('.')[1]](p, d, now); }
  gemZug(p, d, now, aktion) { return this.gem.zug(p, d, now, aktion.split('.')[1]); }
  raumZug(p, d, now, aktion) { return this.raum[aktion.split('.')[1]](p, d, now); }
  flugZug(p, d, now, aktion) { return this.flug[aktion.split('.')[1]](p, d, now); }
  /** Turnier und Herausforderungen. Das Admin-Konto bleibt außen vor. */
  arenaZug(p, d, now, aktion) {
    if (aktion === 'kampf.gelesen') { p.kpost = []; this.store.save(p); return { result: {}, laut: false }; }
    if (p.admin) throw new Fehler('Der Admin tritt nicht an. Das wäre ja auch unfair.');
    return this.arena[aktion.split('.')[1]](p, d, now);
  }
  /** Nimmt das offene Duell eines anderen an. Geprüft wird alles, bevor sich ein Konto ändert. */
  duellAn(p, d, now) {
    const q = this.players.get(String(d.wer));
    if (!q?.duell || q === p || (q.duell.an && q.duell.an !== p.id)) throw new Fehler('Zu spät. Das Duell ist schon weg.');
    if (q.duell.bet !== d.einsatz) throw new Fehler('Der Einsatz hat sich geändert. Schau noch mal hin.');
    this.crashNachholen(q, now);
    const { bet } = q.duell;
    einsatz(p, bet);
    q.duell = null;
    const kopf = randInt(2) === 0, basis = { kopf: q.name, seite: kopf ? 'kopf' : 'zahl' };
    const von = { ...basis, gegner: p.name, ...ende(q, 'duell', bet, kopf ? bet * 2 : 0) }, result = { ...basis, gegner: q.name, ...ende(p, 'duell', bet, kopf ? 0 : bet * 2) };
    this.arena.bilanz(...(kopf ? [q, p] : [p, q]));
    for (const [x, r] of [[q, von], [p, result]]) { this.merke(x, r, now); this.store.save(x); }
    const [s, v] = kopf ? [q, p] : [p, q];
    this.melde({ t: now, name: s.name, gegen: v.name, art: 'duell', spiel: 'duell', cent: bet });
    if (vermoegen(v) < 1_00) this.melde({ t: now, name: v.name, art: 'pleite', spiel: 'duell', cent: bet });
    return { result, laut: true, auch: { id: q.id, duell: von } };
  }
  /** Schickt einen festen Spruch an einen anderen Spieler. Freie Texte gibt es bewusst nicht. */
  stichle(p, d, now) {
    const q = this.players.get(String(d.an));
    if (!q || q === p) throw new Fehler('Diesen Spieler gibt es nicht.');
    if (!Number.isInteger(d.i) || !STICHEL[d.i]) throw new Fehler('Diesen Spruch gibt es nicht.');
    if (now - (p.stichT || 0) < 10e3) throw new Fehler('Langsam. Guter Spott braucht zehn Sekunden Pause.');
    if (q.ruhe) throw new Fehler(`${q.name} hat sich die Ohren zugehalten.`);
    p.stichT = now; q.stiche = [...(q.stiche || []), { v: p.name, i: d.i }].slice(-5);
    this.store.save(p); this.store.save(q);
    return { result: { an: q.name }, laut: false, auch: { id: q.id } };
  }
  /** Ruft allen am selben Spiel einen festen Spruch zu. Nichts davon wird gespeichert. */
  rufe(p, d, now) {
    if (!Number.isInteger(d.i) || !ZURUFE[d.i] || !LAUT.includes(d.wo)) throw new Fehler('Das kann man nicht rufen.');
    const t = (this.rufT ||= new Map()); if (now - (t.get(p.id) || 0) < 2e3) throw new Fehler('Luft holen, dann weiterrufen.');
    t.set(p.id, now);
    return { result: {}, laut: false, ruf: { id: p.id, name: p.name, bild: p.bild, i: d.i, wo: d.wo } };
  }
  /** Offene Duelle, die dieser Spieler sehen darf. */
  duelle(id) {
    return [...this.players.values()].filter((q) => q.duell && (!q.duell.an || q.duell.an === id || q.id === id))
      .map((q) => ({ von: q.id, name: q.name, bet: q.duell.bet, an: q.duell.an && (this.players.get(q.duell.an)?.name || 'niemanden'), t: q.duell.t, fuerMich: q.duell.an === id })).sort((a, b) => b.fuerMich - a.fuerMich || b.t - a.t).slice(0, 30);
  }

  /* ---------- Gemeinsamer Topf ---------- */
  setzeTopfEnde(t) { this.topfEnde = t; this.store.set('topfEnde', t); }
  topfTeile() {
    return [...this.players.values()].filter((p) => p.topf).sort((a, b) => a.topf.t - b.topf.t || (a.id < b.id ? -1 : 1));
  }
  topfSicht(now) {
    return { e: this.topfTeile().map((p) => ({ id: p.id, name: p.name, bild: p.bild, cent: p.topf.bet })), rest: this.topfEnde && Math.max(0, this.topfEnde - now) };
  }
  topfRein(p, d, now) {
    if ((p.topf?.bet || 0) + d.einsatz > MAX_BET) throw new Fehler('Mehr als 100.000.000 € pro Spieler passen nicht in den Topf.');
    einsatz(p, d.einsatz);
    p.topf = { bet: (p.topf?.bet || 0) + d.einsatz, t: p.topf?.t || now };
    this.store.save(p);
    if (!this.topfEnde && this.topfTeile().length > 1) this.setzeTopfEnde(now + TOPF_ZEIT);
    return { result: { bet: p.topf.bet }, laut: true };
  }
  topfRaus(p) {
    if (!p.topf) throw new Fehler('Du hast nichts im Topf.');
    if (this.topfEnde) throw new Fehler('Zu spät, die Ziehung läuft schon.');
    p.bal += p.topf.bet; p.topf = null;
    this.store.save(p);
    return { result: {}, laut: true };
  }
  /** Zieht den Gewinner: Jeder Cent im Topf ist ein Los. */
  topfZiehen(teile, now) {
    const topf = teile.reduce((a, x) => a + x.cent, 0), los = randGross(topf);
    let sieger = 0;
    for (let x = los; x >= teile[sieger].cent; sieger++) x -= teile[sieger].cent;
    const runde = { teile, topf, sieger, wurf: (los + 0.5) / topf }, mein = {};
    for (const [i, x] of teile.entries()) {
      const p = this.players.get(x.id);
      if (!p) continue;
      p.topf = null;
      mein[p.id] = ende(p, 'jackpot', x.cent, i === sieger ? topf : 0);
      this.merke(p, mein[p.id], now); this.store.save(p);
    }
    this.melde({ t: now, name: teile[sieger].name, art: 'topf', spiel: 'jackpot', cent: topf, n: teile.length });
    return { runde, mein };
  }
  /** Wer allein im Topf sitzt, kann gegen drei vom Haus spielen, jeder mit demselben Einsatz. */
  topfHaus(p, d, now) {
    if (!p.topf || this.topfTeile().length > 1) throw new Fehler('Das geht nur, solange du allein im Topf bist.');
    const cent = p.topf.bet, teile = [{ id: p.id, name: p.name, bild: p.bild, cent }, ...HAUS.map((name) => ({ id: '', name, cent }))];
    const { runde, mein } = this.topfZiehen(teile, now);
    return { result: { ...mein[p.id], ...runde, mein: mein[p.id] }, laut: true };
  }
  /* ---------- Roulette für alle ---------- */
  setzeTisch(x) { this.tisch = { ...this.tisch, ...x }; this.store.set('tisch', this.tisch); }
  tischTeile() { return [...this.players.values()].filter((p) => p.tisch).sort((a, b) => a.tisch.t - b.tisch.t || (a.id < b.id ? -1 : 1)); }
  tischSicht(now) {
    const { nr, ende: e, kugeln } = this.tisch;
    return { nr, rest: e && Math.max(0, e - now), kugeln, e: this.tischTeile().map((p) => ({ id: p.id, name: p.name, bild: p.bild, w: p.tisch.w, cent: p.tisch.bet, bereit: !!p.tisch.bereit })) };
  }
  /** Ersetzt die eigenen Chips auf dem gemeinsamen Tisch. nr verhindert, dass zu späte Chips in der nächsten Runde landen. */
  tischSetz(p, d, now) {
    if (d.nr !== this.tisch.nr) throw new Fehler('Nichts geht mehr. Die Kugel rollt schon.');
    const w = { ...d.wetten }, summe = rouletteSumme(w), alt = p.tisch;
    p.bal += alt?.bet || 0;
    try { if (summe) einsatz(p, summe, MAX_ROULETTE); } catch (e) { p.bal -= alt?.bet || 0; throw e; }
    p.tisch = summe ? { bet: summe, w, t: alt?.t || now } : null;
    this.store.save(p);
    if (!this.tischTeile().length) this.setzeTisch({ ende: null });
    else if (!this.tisch.ende) this.setzeTisch({ ende: Math.max(now, this.tisch.frei) + TISCH_ZEIT });
    return { result: { nr: this.tisch.nr }, tisch: true };
  }
  /** Sind alle bereit, die gesetzt haben, rollt die Kugel sofort. */
  tischBereit(p, d, now) {
    if (d.nr !== this.tisch.nr) throw new Fehler('Nichts geht mehr. Die Kugel rollt schon.');
    if (!p.tisch) throw new Fehler('Setz erst etwas auf den Tisch.');
    if (now < this.tisch.frei) throw new Fehler('Die letzte Kugel rollt noch.');
    p.tisch.bereit = true; this.store.save(p);
    const los = this.tischTeile().every((q) => q.tisch.bereit);
    if (los) this.tischZiehen(now);
    return { result: { gezogen: los }, tisch: true };
  }
  /** Eine Kugel, eine Zahl, für jeden dieselbe. */
  tischZiehen(now) {
    const zahl = randInt(37), leute = this.tischTeile(), mein = {}, teile = [], { nr } = this.tisch;
    for (const p of leute) {
      const { w, bet } = p.tisch; p.tisch = null;
      const r = mein[p.id] = rouletteEnde(p, w, zahl);
      teile.push({ id: p.id, name: p.name, bild: p.bild, w, cent: bet, zurueck: r.zurueck });
      this.merke(p, r, now); this.store.save(p); this.melden(p, r, now);
    }
    this.setzeTisch({ nr: nr + 1, ende: null, frei: now + TISCH_DREHT, kugeln: [zahl, ...this.tisch.kugeln].slice(0, 14) });
    this.runden.push({ art: 'tischRunde', runde: { nr, zahl, teile }, mein });
  }
  /** Alles, was an einer Uhr hängt. Läuft per Wecker und vor jeder Aktion. */
  pruefe(now) {
    this.topfPruefen(now);
    if (this.tisch.ende && now >= this.tisch.ende) this.tischZiehen(now);
    this.flug.pruefe(now);
    this.derby.pruefe(now);
    this.gem.pruefe(now);
    this.arena.pruefe(now);
  }
  /** Wann der Wecker das nächste Mal klingeln muss, oder null. */
  naechste() { return Math.min(this.topfEnde || Infinity, this.tisch.ende || Infinity, this.arena.naechste(), this.flug.naechste(), this.derby.naechste(), this.gem.naechste()); }

  /** Zieht den Topf, sobald die Zeit um ist. */
  topfPruefen(now) {
    if (!this.topfEnde || now < this.topfEnde) return;
    this.setzeTopfEnde(null);
    this.runden.push(this.topfZiehen(this.topfSicht(now).e, now));
  }

  crashNachholen(p, now) {
    const r = crashPruefen(p, now);
    if (r) { this.merke(p, r, now); this.store.save(p); this.melden(p, r, now); }
    return r;
  }

  /** Verlauf für das Profil: Vermögen nach jeder Runde und die letzten Ergebnisse. */
  merke(p, r, now) {
    if (!r.fertig && r.plus == null) return;
    if (r.fertig) { zaehle(p, r, this.heute); this.arena.zaehle(p, r, now); this.arena.pruefeSpitze(p, (q) => vermoegen(q) - q.wocheStart, now); }
    p.kurve = [...(p.kurve || []), vermoegen(p)].slice(-60);
    for (const [kiste, ding, z] of r.skins || []) {
      const k = `${kiste}-${ding}`, s = ((p.skins ||= {})[k] ||= { n: 0, z: 1, t: now });
      s.n++; s.z = Math.min(s.z, z);
      if (s.n === 1) r.neuerSkin = true;
    }
    if (r.netto > 0) p.top = [...(p.top || []), { s: r.spiel, n: r.netto, m: Math.round((r.zurueck / r.gesetzt) * 100) / 100, t: now }].sort((a, b) => b.n - a.n).slice(0, 10);
    const e = (p.erfolge ||= {}), neu = Object.keys(ERFOLGE).filter((k) => !e[k] && ERFOLGE[k].pruefe(p, r));
    if (neu.length) { r.erfolge = neu; for (const k of neu) e[k] = now; }
    if (r.fertig) p.letzte = [{ s: r.spiel, n: r.netto, t: now }, ...(p.letzte || [])].slice(0, 12);
  }

  melden(p, r, now) {
    if (r.plus >= GROSS_RAD) return this.melde({ t: now, name: p.name, art: 'rad', cent: r.plus });
    if (!r.fertig) return false;
    // Beim Admin steht auch jede kleine Runde im Protokoll, damit nichts heimlich passiert.
    if (p.admin && Math.abs(r.netto) < GROSS) this.protokolliere({ t: now, name: p.name, art: 'runde', admin: true, spiel: r.spiel, cent: r.netto });
    if (r.netto < 0 && vermoegen(p) < 1_00) return this.melde({ t: now, name: p.name, art: 'pleite', spiel: r.spiel, cent: -r.netto });
    if (Math.abs(r.netto) >= GROSS) return this.melde({ t: now, name: p.name, art: r.netto > 0 ? 'gewinn' : 'verlust', spiel: r.spiel, cent: Math.abs(r.netto) });
    return false;
  }
  melde(m) {
    if ([m.name, m.gegen].some((n) => n && this.finde(n)?.admin)) { m.admin = true; this.protokolliere(m); }
    this.feed = [m, ...this.feed].slice(0, 30);
    this.store.set('feed', this.feed);
    return true;
  }

  /** Was der Spieler sehen darf. Verdeckte Karten, Minen und Crash-Punkt bleiben hier. */
  sicht(p, now) {
    this.wechsel(now);
    this.crashNachholen(p, now);
    // Laufende Nummer, damit bei vielen schnellen Zügen nie ein älterer Stand einen neueren überschreibt.
    this.nr = Math.max((this.nr || 0) + 1, now * 1000);
    return {
      nr: this.nr, v: this.version, id: p.id, name: p.name, admin: !!p.admin, bal: p.bal, imSpiel: imSpiel(p),
      woche: vermoegen(p) - p.wocheStart, seit: p.seit,
      rad: { rest: SPINS_PER_DAY - (p.radTag === this.heute ? p.radN : 0), naechste: mitternacht(plusTage(this.heute, 1)), summe: p.radSumme || 0 },
      stats: p.stats, best: p.best, kurve: p.kurve || [], letzte: p.letzte || [],
      skins: p.skins || {}, zeig: vorzeige(p), fische: p.fische || {}, erfolge: p.erfolge || {}, top: p.top || [], design: gueltig(p.design), kugel: p.kugel || [], crashs: p.crashs || [],
      duelle: this.duelle(p.id), raeume: this.raum.sicht(), topf: this.topfSicht(now), tisch: this.tischSicht(now), flug: this.flug.sicht(now), derby: this.derby.sicht(now), gem: this.gem.sicht(now), arena: this.arena.sicht(p.id), kpost: p.kpost || [], stiche: p.stiche || [], ruhe: !!p.ruhe, lieb: p.lieb || [],
      mines: p.mines && { bet: p.mines.bet, minen: p.mines.lage.length, offen: p.mines.offen },
      crash: p.crash && { bet: p.crash.bet, auto: p.crash.auto, seit: now - p.crash.t0 },
      bus: p.bus && { bet: p.bus.bet, k: p.bus.k, mult: p.bus.num / p.bus.den },
      muenze: p.muenze && { bet: p.muenze.bet, n: p.muenze.n },
      sicbos: p.sicbos || [], craps: p.craps || null, bild: p.bild || '', koenig: this.koenig() === p.id,
      holdem: p.holdem && { bet: p.holdem.bet, H: p.holdem.used.slice(0, 2), B: p.holdem.used.slice(2, 5) },
      turm: p.turm || null, huhn: p.huhn || null, elfer: p.elfer || null, ballon: p.ballon || null, megas: p.megas || [], pfand: p.pfand || 0, aufgaben: standVon(p, this.heute), aufgabenN: p.aufgabenN || 0, geschenk: festtag(this.heute) && p.geschenk !== this.heute, hilo: hiloSicht(p.hilo),
      poker: p.poker && { bet: p.poker.bet, karten: p.poker.used.slice(0, 5) },
      bj: p.bj && { bet: p.bj.bet, D: [p.bj.D[0]], i: p.bj.i, H: p.bj.H.map((h) => ({ k: h.k, bet: h.bet })), darf: bjDarf(p) },
    };
  }

  /** Wer die letzte Woche gewonnen hat, trägt eine Woche lang die Krone. */
  koenig() {
    const w = (this.store.get('wochen') || [])[0], s = w?.liste[0];
    return s?.plus > 0 && w.montag === plusTage(montag(this.heute), -7) ? s.id : null;
  }
  /** Vitrine eines Spielers für die anderen: nur Zahlen, mit denen man angeben oder aufziehen kann. */
  vitrine(id, ich) {
    const p = this.players.get(id); if (!p) return null;
    const l = Object.entries(p.stats).map(([s, x]) => ({ s, n: x.n, d: x.aus - x.ein })), max = (f) => l.reduce((a, b) => (!a || f(b) > f(a) ? b : a), null);
    const zeig = vorzeige(p), skins = Object.keys(p.skins || {}), tief = max((x) => -x.d);
    return {
      runden: l.reduce((a, x) => a + x.n, 0), oft: max((x) => x.n), tief: tief?.d < 0 ? tief : null, top: p.top?.[0] || null, erfolge: Object.keys(p.erfolge || {}).length, w: p.w ?? START_WERTUNG, siege: p.kampfSiege || 0, pokale: p.pokale || 0, bilanz: ich?.bilanz?.[id] || null,
      skins: skins.length, zeig, z: p.skins?.[zeig]?.z, vorn: skins.filter((k) => k !== zeig).sort((a, b) => skinWert(b) - skinWert(a)).slice(0, 4),
    };
  }
  tafel(now) {
    this.wechsel(now);
    const alle = this.leute();
    return {
      heute: this.heute, montag: montag(this.heute),
      naechsterTag: mitternacht(plusTage(this.heute, 1)),
      wochenende: mitternacht(plusTage(montag(this.heute), 7)),
      jetzt: alle.map((p) => ({ id: p.id, name: p.name, bild: p.bild, zeig: vorzeige(p), v: vermoegen(p), stufe: stufe(p) })).sort((a, b) => b.v - a.v),
      woche: alle.map((p) => ({ id: p.id, name: p.name, v: vermoegen(p) - p.wocheStart, stufe: stufe(p) })).sort((a, b) => b.v - a.v),
      tage: this.store.get('tage') || [], wochen: this.store.get('wochen') || [], feed: this.feed, koenig: this.koenig(), turniere: this.store.get('turniere') || [],
      liga: alle.map((p) => ({ id: p.id, name: p.name, bild: p.bild, w: p.w ?? START_WERTUNG, siege: p.kampfSiege || 0, pokale: p.pokale || 0 })).sort((a, b) => b.w - a.w || b.siege - a.siege),
    };
  }
}
