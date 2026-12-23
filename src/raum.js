// Kisten-Battle gegen echte Spieler: Einer macht auf, wer mitmacht, legt gleich viel hin, und beim letzten Platz geht es los.
import { BATTLE_MAX, KISTEN } from '../public/odds.js';
import { Fehler, einsatz, ende, imSpiel, kaempfe } from './spiele.js';

export const RAUM_MAX = 4;
const muss = (b, t) => { if (!b) throw new Fehler(t); };

/** Der Raum steht beim Gastgeber (p.raum mit Kisten), jeder Gast merkt sich nur, bei wem er sitzt. Das Geld liegt schon auf dem Tisch. */
export class Raum {
  constructor(casino) { this.c = casino; }
  gastgeber() { return [...this.c.players.values()].filter((p) => p.raum?.kisten); }
  teile(h) { return [h, ...[...this.c.players.values()].filter((p) => p.raum?.wo === h.id).sort((a, b) => a.raum.t - b.raum.t || (a.id < b.id ? -1 : 1))]; }
  sicht() {
    return this.gastgeber().sort((a, b) => b.raum.t - a.raum.t).slice(0, 30).map((h) => ({ von: h.id, t: h.raum.t, kisten: h.raum.kisten, verrueckt: h.raum.verrueckt, plaetze: h.raum.plaetze, bet: h.raum.bet, e: this.teile(h).map((p) => ({ id: p.id, name: p.name, bild: p.bild })) }));
  }

  neu(p, d, now) {
    const k = d.kisten; muss(!p.raum, 'Du sitzt schon in einem Battle.');
    muss(Array.isArray(k) && k.length >= 1 && k.length <= BATTLE_MAX && k.every((x) => typeof x === 'string' && Object.hasOwn(KISTEN, x)), 'Wähle 1 bis 6 Kisten.');
    muss(Number.isInteger(d.plaetze) && d.plaetze >= 2 && d.plaetze <= RAUM_MAX, 'Ein Battle hat 2 bis 4 Plätze.');
    const bet = k.reduce((a, x) => a + KISTEN[x].preis, 0); einsatz(p, bet);
    p.raum = { kisten: [...k], verrueckt: !!d.verrueckt, plaetze: d.plaetze, bet, t: now }; this.c.store.save(p);
    return { result: { offen: true }, laut: true };
  }
  rein(p, d, now) {
    const h = this.c.players.get(String(d.wer)); muss(!p.raum, 'Du sitzt schon in einem Battle.');
    muss(h?.raum?.kisten && h.raum.t === d.t && this.teile(h).length < h.raum.plaetze, 'Zu spät. Das Battle ist schon weg.');
    einsatz(p, h.raum.bet); p.raum = { wo: h.id, bet: h.raum.bet, t: now }; this.c.store.save(p);
    return this.teile(h).length === h.raum.plaetze ? this.los(h, p, now) : { result: { offen: true }, laut: true };
  }
  weg(p) { muss(p.raum, 'Du sitzt in keinem Battle.'); this.raeume(p); return { result: { offen: false }, laut: true }; }
  /** Kommt keiner mehr, übernimmt das Haus die freien Plätze. */
  bots(p, d, now) { muss(p.raum?.kisten, 'Das darf nur, wer das Battle aufgemacht hat.'); return this.los(p, p, now); }

  /** Zahlt zurück: der Gast nur sich selbst, der Gastgeber alle, weil ohne ihn der Raum weg ist. */
  raeume(p) { for (const q of p.raum?.kisten ? this.teile(p) : p.raum ? [p] : []) { q.bal += q.raum.bet; q.raum = null; this.c.store.save(q); if (q !== p) this.c.arena.anstoss.set(q.id, 'ich'); } }

  /** Jeder bekommt sein Ergebnis aus seiner Sicht: Platz 0 ist immer er selbst. */
  los(h, wer, now) {
    const { kisten, verrueckt, plaetze, bet } = h.raum, wir = this.teile(h), n = plaetze, { zuege, summen, sieger, topf } = kaempfe(kisten, n, verrueckt), mein = {};
    for (const p of wir) this.c.crashNachholen(p, now);
    wir.forEach((p, i) => {
      const dreh = (l) => l.map((_, j) => l[(i + j) % n]), ich = i === sieger; p.raum = null;
      mein[p.id] = { raum: true, kisten, verrueckt, topf, zuege: dreh(zuege), summen: dreh(summen), sieger: (sieger - i + n) % n, leute: dreh(Array.from({ length: n }, (_, j) => (wir[j] ? { name: wir[j].name, bild: wir[j].bild } : null))), skins: ich ? zuege.flatMap((z) => z.map(([s, z_], j) => [kisten[j], s, z_])) : [], ...ende(p, 'battle', bet, ich ? topf : 0) };
    });
    const s = wir[sieger]; if (s) for (const v of wir) if (v !== s) this.c.arena.bilanz(s, v);
    for (const p of wir) { this.c.merke(p, mein[p.id], now); this.c.store.save(p); }
    if (s && wir.length === 2) {
      const v = wir.find((p) => p !== s); this.c.melde({ t: now, name: s.name, gegen: v.name, art: 'battle', spiel: 'battle', cent: bet });
      if (v.bal + imSpiel(v) < 1_00) this.c.melde({ t: now, name: v.name, art: 'pleite', spiel: 'battle', cent: bet });
    } else for (const p of wir) this.c.melden(p, mein[p.id], now);
    const { [wer.id]: result, ...andere } = mein;
    if (wir.length > 1) this.c.runden.push({ art: 'raumZug', runde: {}, mein: andere });
    return { result, laut: true };
  }
}
