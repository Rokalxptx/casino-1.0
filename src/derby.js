// Pferderennen für alle: ein Rennen, jeder hat vorher auf sein Pferd gesetzt.
import { PFERDE } from '../public/odds.js';
import { randInt } from './rng.js';
import { Fehler, einlauf, einsatz, ende, rennenGewinn } from './spiele.js';

/** So lange sind die Wetten offen, und so lange läuft danach das Rennen samt Siegerehrung. */
export const DERBY_ZEIT = 20_000, DERBY_LAUF = 14_000;
const muss = (b, t) => { if (!b) throw new Fehler(t); };

export class Derby {
  constructor(casino) {
    this.c = casino;
    this.d = casino.store.get('derby') || { nr: 1, ende: null, frei: 0, letzte: [] };
  }
  setze(x) { this.d = { ...this.d, ...x }; this.c.store.set('derby', this.d); }
  teile() { return [...this.c.players.values()].filter((p) => p.derby).sort((a, b) => a.derby.t - b.derby.t || (a.id < b.id ? -1 : 1)); }
  sicht(now) {
    const { nr, ende: e, letzte } = this.d;
    return { nr, rest: e && Math.max(0, e - now), letzte, e: this.teile().map((p) => ({ id: p.id, name: p.name, bild: p.bild, cent: p.derby.bet, pferd: p.derby.pferd, bereit: !!p.derby.bereit })) };
  }

  rein(p, d, now) {
    muss(d.nr === this.d.nr, 'Zu spät, die Pferde laufen schon.'); muss(!p.derby, 'Deine Wette steht schon.');
    muss(Number.isInteger(d.pferd) && d.pferd >= 0 && d.pferd < PFERDE.length, 'Wähle ein Pferd.');
    einsatz(p, d.einsatz); p.derby = { bet: d.einsatz, pferd: d.pferd, t: now }; this.c.store.save(p);
    if (!this.d.ende) this.setze({ ende: Math.max(now, this.d.frei) + DERBY_ZEIT });
    return { result: { nr: this.d.nr }, tisch: true };
  }
  weg(p) {
    muss(p.derby, 'Du hast nicht gewettet.');
    p.bal += p.derby.bet; p.derby = null; this.c.store.save(p); this.leer();
    return { result: {}, tisch: true };
  }
  /** Sind alle bereit, die gewettet haben, geht das Tor sofort auf. */
  bereit(p, d, now) {
    muss(p.derby, 'Wette erst auf ein Pferd.'); muss(now >= this.d.frei, 'Die Pferde vom letzten Rennen sind noch auf der Bahn.');
    p.derby.bereit = true; this.c.store.save(p);
    if (this.teile().every((q) => q.derby.bereit)) this.laufe(now);
    return { result: {}, tisch: true };
  }
  /** samen: damit das Rennen auf jedem Gerät genau gleich aussieht. */
  laufe(now) {
    const platz = einlauf(), leute = this.teile(), mein = {}, teile = [], { nr } = this.d;
    for (const p of leute) {
      const { bet, pferd } = p.derby; p.derby = null;
      const r = mein[p.id] = { platz, pferd, alle: true, ...ende(p, 'rennen', bet, rennenGewinn(platz, pferd, bet)) };
      teile.push({ id: p.id, name: p.name, bild: p.bild, pferd, cent: bet, zurueck: r.zurueck });
      this.c.merke(p, r, now); this.c.store.save(p); this.c.melden(p, r, now);
    }
    this.setze({ nr: nr + 1, ende: null, frei: now + DERBY_LAUF, letzte: [platz[0], ...this.d.letzte].slice(0, 12) });
    this.c.runden.push({ art: 'derbyRunde', runde: { nr, platz, samen: randInt(1e9), teile }, mein });
  }
  pruefe(now) { if (this.d.ende && now >= this.d.ende) this.laufe(now); }
  naechste() { return this.d.ende || Infinity; }
  /** Wettet keiner mehr, bleibt die Uhr stehen. */
  leer() { if (this.d.ende && !this.teile().length) this.setze({ ende: null }); }
}
