// Runden für alle: Jeder setzt für sich, dann fällt ein Ergebnis für alle. Welche Spiele das können, steht in GEMEINSAM (spiele.js).
import { randInt } from './rng.js';
import { Fehler, GEMEINSAM, einsatz } from './spiele.js';

/** So lange kann man nach der ersten Wette noch mitsetzen. */
export const GEM_ZEIT = 20_000;
const muss = (b, t) => { if (!b) throw new Fehler(t); };

export class Gemeinsam {
  constructor(casino) {
    this.c = casino;
    this.d = casino.store.get('gem') || {};
  }
  stand(s) { return this.d[s] || { nr: 1, ende: null, frei: 0, letzte: [] }; }
  setze(s, x) { this.d = { ...this.d, [s]: { ...this.stand(s), ...x } }; this.c.store.set('gem', this.d); }
  teile(s) { return [...this.c.players.values()].filter((p) => p.gem?.[s]).sort((a, b) => a.gem[s].t - b.gem[s].t || (a.id < b.id ? -1 : 1)); }
  sicht(now) {
    return Object.fromEntries(Object.keys(GEMEINSAM).map((s) => {
      const { nr, ende, letzte } = this.stand(s);
      return [s, { nr, rest: ende && Math.max(0, ende - now), letzte, e: this.teile(s).map((p) => ({ id: p.id, name: p.name, bild: p.bild, cent: p.gem[s].bet, w: p.gem[s].w, bereit: !!p.gem[s].bereit })) }];
    }));
  }

  zug(p, d, now, was) {
    muss(typeof d.spiel === 'string' && Object.hasOwn(GEMEINSAM, d.spiel), 'Das geht nur allein.');
    this[was](p, d.spiel, d, now);
    return { result: { nr: this.stand(d.spiel).nr }, tisch: true };
  }
  rein(p, s, d, now) {
    const st = this.stand(s);
    muss(d.nr === st.nr, 'Zu spät, diese Runde läuft schon.'); muss(!p.gem?.[s], 'Deine Wette steht schon.');
    const [bet, w] = GEMEINSAM[s].wette(d);
    einsatz(p, bet); p.gem = { ...p.gem, [s]: { bet, w, t: now } }; this.c.store.save(p);
    if (!st.ende) this.setze(s, { ende: Math.max(now, st.frei) + GEM_ZEIT });
  }
  raus(p, s) {
    muss(p.gem?.[s], 'Du hast nicht gesetzt.');
    p.bal += p.gem[s].bet; this.nimm(p, s); this.c.store.save(p); this.leer();
  }
  /** Sind alle bereit, die gesetzt haben, geht es sofort los. */
  bereit(p, s, d, now) {
    muss(p.gem?.[s], 'Setz erst etwas.'); muss(now >= this.stand(s).frei, 'Die letzte Runde läuft noch aus.');
    p.gem = { ...p.gem, [s]: { ...p.gem[s], bereit: true } }; this.c.store.save(p);
    if (this.teile(s).every((q) => q.gem[s].bereit)) this.laufe(s, now);
  }
  nimm(p, s) { const { [s]: weg, ...rest } = p.gem; p.gem = rest; return weg; }
  /** samen: damit der Verlauf auf jedem Gerät genau gleich aussieht. */
  laufe(s, now) {
    const spiel = GEMEINSAM[s], lage = spiel.zieh(), { nr, letzte } = this.stand(s), mein = {}, teile = [];
    for (const p of this.teile(s)) {
      const { bet, w } = this.nimm(p, s), r = mein[p.id] = { alle: true, ...spiel.werte(p, bet, w, lage) };
      teile.push({ id: p.id, name: p.name, bild: p.bild, cent: bet, w, zurueck: r.zurueck });
      this.c.merke(p, r, now); this.c.store.save(p); this.c.melden(p, r, now);
    }
    this.setze(s, { nr: nr + 1, ende: null, frei: now + spiel.lauf(lage), letzte: [spiel.kurz(lage), ...letzte].slice(0, 12) });
    this.c.runden.push({ art: 'gemRunde', runde: { spiel: s, nr, ...lage, samen: randInt(1e9), teile }, mein });
  }
  pruefe(now) { for (const s in this.d) if (this.d[s].ende && now >= this.d[s].ende) this.laufe(s, now); }
  naechste() { return Math.min(Infinity, ...Object.values(this.d).map((x) => x.ende || Infinity)); }
  /** Setzt keiner mehr, bleibt die Uhr stehen. */
  leer() { for (const s in this.d) if (this.d[s].ende && !this.teile(s).length) this.setze(s, { ende: null }); }
}
