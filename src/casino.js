// Das Casino: Spieler, Tageswechsel, Ranglisten. Kennt weder HTTP noch Datenbank,
// der Speicher wird hereingereicht (siehe worker.js).
import { START, SPINS_PER_DAY } from '../public/odds.js';
import { AKTIONEN, Fehler, bjDarf, crashEnde, crashPruefen, imSpiel } from './spiele.js';
import { mitternacht, montag, plusTage, tag } from './zeit.js';

export { Fehler, crashEnde };
export const vermoegen = (p) => p.bal + imSpiel(p);
const GROSS = 5_000_00;

export class Casino {
  /** store: { players(): p[], save(p), remove(id), get(key), set(key, wert) } */
  constructor(store) {
    this.store = store;
    this.players = new Map(store.players().map((p) => [p.id, p]));
    this.feed = store.get('feed') || [];
    this.heute = store.get('heute') || null;
  }

  finde(name) {
    const n = name.toLowerCase();
    for (const p of this.players.values()) if (p.name.toLowerCase() === n) return p;
    return null;
  }

  neu(id, name, extra, now) {
    this.wechsel(now);
    const p = {
      id, name, ...extra, bal: START, wocheStart: START, seit: this.heute,
      stats: {}, best: 0, serie: 0, chef: this.players.size === 0,
    };
    this.players.set(id, p);
    this.store.save(p);
    this.melde({ t: now, name, art: 'neu' });
    return p;
  }

  entferne(id) {
    this.players.delete(id);
    this.store.remove(id);
  }

  /**
   * Tageswechsel um 0 Uhr. Läuft vor jeder Aktion: Solange niemand etwas tut,
   * ändert sich kein Kontostand, also ist der nachgeholte Zwischenstand exakt.
   */
  wechsel(now) {
    const heute = tag(now);
    if (!this.heute) { this.heute = heute; this.store.set('heute', heute); }
    if (this.heute >= heute) return;
    // Laufende Crash-Runden, die vor Mitternacht endeten, zählen noch zum alten Tag.
    for (const p of this.players.values()) if (crashPruefen(p, now)) this.store.save(p);
    const stand = [...this.players.values()].map((p) => ({ id: p.id, name: p.name, v: vermoegen(p) })).sort((a, b) => b.v - a.v);
    const tage = this.store.get('tage') || [];
    const wochen = this.store.get('wochen') || [];
    for (let t = this.heute; t < heute; t = plusTage(t, 1)) {
      tage.unshift({ tag: t, stand });
      if (montag(plusTage(t, 1)) !== montag(t)) {
        const liste = [...this.players.values()]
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
    if (!Object.hasOwn(AKTIONEN, aktion)) throw new Fehler('Dieses Spiel gibt es nicht.');
    this.wechsel(now);
    const alt = this.crashNachholen(p, now);
    // Kam der Ausstieg zu spät, ist das Ergebnis der gerade beendeten Runde die Antwort.
    if (alt && aktion === 'crash.cash') return { result: alt, laut: true };
    // Auf einer Kopie arbeiten: Bricht die Aktion ab, bleibt der Spieler unverändert.
    const kopie = structuredClone(p);
    const result = AKTIONEN[aktion](kopie, daten || {}, now, this.heute);
    Object.assign(p, kopie);
    this.store.save(p);
    return { result, laut: this.melden(p, result, now) };
  }

  crashNachholen(p, now) {
    const r = crashPruefen(p, now);
    if (r) { this.store.save(p); this.melden(p, r, now); }
    return r;
  }

  melden(p, r, now) {
    if (r.plus >= GROSS) return this.melde({ t: now, name: p.name, art: 'rad', cent: r.plus });
    if (!r.fertig) return false;
    if (r.netto < 0 && vermoegen(p) < 1_00) return this.melde({ t: now, name: p.name, art: 'pleite', spiel: r.spiel, cent: -r.netto });
    if (Math.abs(r.netto) >= GROSS) return this.melde({ t: now, name: p.name, art: r.netto > 0 ? 'gewinn' : 'verlust', spiel: r.spiel, cent: Math.abs(r.netto) });
    return false;
  }
  melde(m) {
    this.feed = [m, ...this.feed].slice(0, 30);
    this.store.set('feed', this.feed);
    return true;
  }

  /** Was der Spieler sehen darf. Verdeckte Karten, Minen und Crash-Punkt bleiben hier. */
  sicht(p, now) {
    this.wechsel(now);
    this.crashNachholen(p, now);
    return {
      id: p.id, name: p.name, chef: !!p.chef, bal: p.bal, imSpiel: imSpiel(p),
      woche: vermoegen(p) - p.wocheStart, seit: p.seit,
      rad: { rest: SPINS_PER_DAY - (p.radTag === this.heute ? p.radN : 0), naechste: mitternacht(plusTage(this.heute, 1)), summe: p.radSumme || 0 },
      stats: p.stats, best: p.best, kugel: p.kugel || [], crashs: p.crashs || [],
      mines: p.mines && { bet: p.mines.bet, minen: p.mines.lage.length, offen: p.mines.offen },
      crash: p.crash && { bet: p.crash.bet, auto: p.crash.auto, seit: now - p.crash.t0 },
      bus: p.bus && { bet: p.bus.bet, k: p.bus.k, mult: p.bus.num / p.bus.den },
      muenze: p.muenze && { bet: p.muenze.bet, n: p.muenze.n },
      poker: p.poker && { bet: p.poker.bet, karten: p.poker.used.slice(0, 5) },
      bj: p.bj && { bet: p.bj.bet, D: [p.bj.D[0]], i: p.bj.i, H: p.bj.H.map((h) => ({ k: h.k, bet: h.bet })), darf: bjDarf(p) },
    };
  }

  tafel(now) {
    this.wechsel(now);
    const alle = [...this.players.values()];
    return {
      heute: this.heute, montag: montag(this.heute),
      naechsterTag: mitternacht(plusTage(this.heute, 1)),
      wochenende: mitternacht(plusTage(montag(this.heute), 7)),
      jetzt: alle.map((p) => ({ id: p.id, name: p.name, v: vermoegen(p) })).sort((a, b) => b.v - a.v),
      woche: alle.map((p) => ({ id: p.id, name: p.name, v: vermoegen(p) - p.wocheStart })).sort((a, b) => b.v - a.v),
      tage: this.store.get('tage') || [], wochen: this.store.get('wochen') || [], feed: this.feed,
    };
  }
}
