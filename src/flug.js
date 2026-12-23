// Crash für alle: eine Rakete, ein Absturz, jeder entscheidet selbst, wann er abspringt.
import { CRASH_MAX, CRASH_START, crashMs, crashMult, crashPunkt } from '../public/odds.js';
import { malFaktor, randUnit } from './rng.js';
import { Fehler, einsatz, ende } from './spiele.js';

/** So lange ist die Luke offen, sobald der Erste einsteigt, und so lange bleibt danach der Absturz stehen. */
export const FLUG_ZEIT = 12_000, FLUG_PAUSE = 4_000;
const muss = (b, t) => { if (!b) throw new Fehler(t); };

export class Flug {
  constructor(casino) {
    this.c = casino;
    /** start: Abflug laut Uhr. t0: tatsächlicher Abflug, solange die Rakete fliegt. raus: wer schon abgesprungen ist. */
    this.f = casino.store.get('flug') || { nr: 1, start: null, frei: 0, t0: null, punkt: null, raus: [], letzte: [] };
  }
  setze(x) { this.f = { ...this.f, ...x }; this.c.store.set('flug', this.f); }
  teile() { return [...this.c.players.values()].filter((p) => p.flug).sort((a, b) => a.flug.t - b.flug.t || (a.id < b.id ? -1 : 1)); }
  /** Der Absturzpunkt und der Auto-Ausstieg der anderen bleiben hier. */
  sicht(now) {
    const { nr, start, t0, raus, letzte } = this.f;
    return { nr, rest: start && !t0 ? Math.max(0, start - now) : null, seit: t0 ? Math.max(0, now - t0) : null, letzte, raus, e: this.teile().map((p) => ({ id: p.id, name: p.name, bild: p.bild, cent: p.flug.bet, bereit: !!p.flug.bereit })) };
  }

  rein(p, d, now) {
    muss(d.nr === this.f.nr && !this.f.t0, 'Die Rakete ist schon weg. Nimm die nächste.'); muss(!p.flug, 'Du sitzt schon drin.');
    let auto = null;
    if (d.auto != null) { auto = Number(d.auto); muss(auto >= 0.51 && auto <= CRASH_MAX, 'Auto-Ausstieg zwischen 0,51x und 10.000x.'); }
    einsatz(p, d.einsatz); p.flug = { bet: d.einsatz, auto, t: now }; this.c.store.save(p);
    if (!this.f.start) this.setze({ start: Math.max(now, this.f.frei) + FLUG_ZEIT });
    return { result: { nr: this.f.nr }, tisch: true };
  }
  weg(p) {
    muss(p.flug, 'Du sitzt nicht drin.'); muss(!this.f.t0, 'Die Luke ist zu. Jetzt hilft nur noch abspringen.');
    p.bal += p.flug.bet; p.flug = null; this.c.store.save(p);
    if (!this.teile().length) this.setze({ start: null });
    return { result: {}, tisch: true };
  }
  /** Sind alle bereit, die drinsitzen, geht es sofort los. */
  bereit(p, d, now) {
    muss(p.flug && !this.f.t0, 'Steig erst ein.'); muss(now >= this.f.frei, 'Die Trümmer der letzten Rakete rauchen noch.');
    p.flug.bereit = true; this.c.store.save(p);
    if (this.teile().every((q) => q.flug.bereit)) this.hebeAb(now);
    return { result: {}, tisch: true };
  }
  raus(p, d, now) {
    muss(p.flug && this.f.t0 && d.nr === this.f.nr, 'Zu spät. Die Rakete ist Schrott.');
    return { result: this.springe(p, Math.max(CRASH_START, crashMult(now - this.f.t0)), now), tisch: true };
  }

  hebeAb(now) { this.setze({ t0: now, punkt: crashPunkt(randUnit()), raus: [] }); this.c.runden.push({ art: 'flugStart', runde: { nr: this.f.nr }, mein: {} }); }
  buche(p, mult, now, mehr = {}) {
    const { bet } = p.flug; p.flug = null;
    const r = { mult, alle: true, ...mehr, ...ende(p, 'crash', bet, mult ? malFaktor(bet, mult) : 0) };
    this.c.merke(p, r, now); this.c.store.save(p); this.c.melden(p, r, now); return r;
  }
  /** von: Der Server löst den Auto-Ausstieg aus, dann muss der Spieler sein Ergebnis noch erfahren. */
  springe(p, mult, now, auto) {
    const r = this.buche(p, mult, now), x = { id: p.id, name: p.name, bild: p.bild, mult: Math.floor(mult * 100) / 100, cent: r.gesetzt, zurueck: r.zurueck };
    this.setze({ raus: [...this.f.raus, x] });
    this.c.runden.push({ art: 'flugRaus', runde: x, mein: auto ? { [p.id]: r } : {} });
    return r;
  }
  ende() { return this.f.t0 + crashMs(Math.min(this.f.punkt, CRASH_MAX)); }
  pruefe(now) {
    if (this.f.start && !this.f.t0 && now >= this.f.start) this.hebeAb(now);
    if (!this.f.t0) return;
    const { nr, t0, punkt } = this.f;
    for (const p of this.teile().filter((q) => q.flug.auto && q.flug.auto <= punkt && now >= t0 + crashMs(q.flug.auto)).sort((a, b) => a.flug.auto - b.flug.auto)) this.springe(p, p.flug.auto, now, true);
    if (now < this.ende()) return;
    const mein = {}, tot = [], oben = punkt >= CRASH_MAX, x = Math.min(punkt, CRASH_MAX);
    for (const p of this.teile()) { const cent = p.flug.bet; const r = mein[p.id] = this.buche(p, oben ? CRASH_MAX : null, now, { punkt: x }); tot.push({ id: p.id, name: p.name, bild: p.bild, cent, zurueck: r.zurueck, mult: oben ? CRASH_MAX : null }); }
    this.c.runden.push({ art: 'flugRunde', runde: { nr, punkt: x, raus: this.f.raus, tot }, mein });
    this.setze({ nr: nr + 1, start: null, t0: null, punkt: null, raus: [], frei: now + FLUG_PAUSE, letzte: [Math.floor(x * 100) / 100, ...this.f.letzte].slice(0, 12) });
  }
  naechste() {
    if (!this.f.t0) return this.f.start || Infinity;
    return Math.min(this.ende(), ...this.teile().filter((p) => p.flug.auto && p.flug.auto <= this.f.punkt).map((p) => this.f.t0 + crashMs(p.flug.auto)));
  }
  /** Ein Konto verschwindet. */
  entferne() { if (!this.f.t0 && !this.teile().length) this.setze({ start: null }); }
}
