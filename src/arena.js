// Wettkampf: Tagesturnier, Herausforderungen in fast jedem Spiel, Wertung. Es zählt immer das Vielfache des Einsatzes, nie der Einsatz selbst.
import { MESSBAR, PREISE, RUNDEN, START_WERTUNG, TURNIER_RUNDEN, elo, rundenPunkte, summe, tagesspiel } from '../public/liga.js';
import { MAX_BAL } from '../public/odds.js';
import { randInt } from './rng.js';
import { Fehler, einsatz } from './spiele.js';

const TAG = 24 * 3600e3, HAUS = ['Rüdiger', 'Oma Gerda', 'Der Croupier'];
/** So oft am Tag zählt dasselbe Paar für die Wertung, damit sich niemand hochschieben lässt. */
export const GEWERTET = 5;
const muss = (b, t) => { if (!b) throw new Fehler(t); };
/** Läuft in diesem Spiel gerade eine Runde? Die zählt dann noch nicht mit. */
const offen = (p, spiel) => spiel !== 'roulette' && (!!p[{ blackjack: 'bj' }[spiel] || spiel] || (spiel === 'crash' && !!p.flug) || (spiel === 'rennen' && !!p.derby) || !!p.gem?.[spiel]);

export class Arena {
  constructor(casino) {
    this.c = casino;
    this.kaempfe = casino.store.get('kaempfe') || [];
    this.turnier = casino.store.get('turnier') || null;
    this.spitze = casino.store.get('spitze') || null;
    /** Wem der Worker gleich etwas Neues zeigen muss: id auf 'arena' oder 'ich'. */
    this.anstoss = new Map();
  }
  sichere() { this.c.store.set('kaempfe', this.kaempfe); }
  stupse(id, was = 'arena') { if (this.anstoss.get(id) !== 'ich') this.anstoss.set(id, was); }
  schreibe(p, m) { p.kpost = [...(p.kpost || []), m].slice(-5); this.stupse(p.id, 'ich'); }

  /* ---------- Tagesturnier ---------- */
  /** Legt das Turnier für heute an. Drei vom Haus spielen mit fairer Münze vor, damit immer jemand zu schlagen ist. */
  heute() {
    const tag = this.c.heute;
    if (this.turnier?.tag !== tag) {
      this.turnier = { tag, spiel: tagesspiel(tag), haus: HAUS.map((name) => ({ name, p: Array.from({ length: TURNIER_RUNDEN }, () => (randInt(3) ? 0 : 300)) })), teile: {} };
      this.c.store.set('turnier', this.turnier);
    }
    return this.turnier;
  }
  stand(t = this.heute()) {
    return [...Object.entries(t.teile).map(([id, x]) => ({ id, name: x.name, s: summe(x.p), n: x.p.length, t: x.t })), ...t.haus.map((h) => ({ id: '', name: h.name, haus: true, s: summe(h.p), n: h.p.length, t: Infinity }))]
      .sort((a, b) => b.s - a.s || a.t - b.t);
  }
  rein(p, now) {
    const t = this.heute(); muss(!t.teile[p.id], 'Du bist schon dabei.');
    t.teile[p.id] = { name: p.name, p: [], t: now, vorbei: offen(p, t.spiel) };
    this.c.store.set('turnier', t); this.alleImTurnier();
    return { result: { spiel: t.spiel }, laut: true };
  }
  alleImTurnier() { for (const id in this.turnier.teile) this.stupse(id); }
  /** Rechnet das Turnier des alten Tages ab. Läuft beim Tageswechsel, bevor die Tagesstände festgehalten werden. */
  abrechnen(now) {
    const t = this.turnier; if (!t || t.fertig) return;
    t.fertig = true;
    const l = this.stand(t).filter((x) => x.haus || (x.n && this.c.players.has(x.id))), leute = l.filter((x) => !x.haus);
    this.c.store.set('turnier', t); if (!leute.length) return;
    l.forEach((x, i) => {
      if (x.haus) return;
      const p = this.c.players.get(x.id), cent = PREISE[i] || 0;
      p.bal = Math.min(MAX_BAL, p.bal + cent); if (!i) p.pokale = (p.pokale || 0) + 1;
      this.schreibe(p, { art: 'turnier', platz: i + 1, von: l.length, cent, spiel: t.spiel });
    });
    // Wertung: jeder gegen jeden, mit den Werten von vorher.
    const vor = leute.map((x) => this.c.players.get(x.id).w ?? START_WERTUNG), plus = leute.map(() => 0);
    for (let i = 0; i < leute.length; i++) for (let j = i + 1; j < leute.length; j++) { const [a] = elo(vor[i], vor[j], leute[i].s === leute[j].s ? 0.5 : 1, 32 / (leute.length - 1)); plus[i] += a - vor[i]; plus[j] -= a - vor[i]; }
    leute.forEach((x, i) => { const p = this.c.players.get(x.id); p.w = Math.max(0, vor[i] + plus[i]); this.c.store.save(p); });
    const s = l[0]; this.c.melde({ t: now, name: s.name, art: s.haus ? 'turnierhaus' : 'turnier', spiel: t.spiel, cent: PREISE[0] });
    this.c.store.set('turniere', [{ tag: t.tag, spiel: t.spiel, liste: l.map(({ id, name, s, haus }) => ({ id, name, s, haus })) }, ...(this.c.store.get('turniere') || [])].slice(0, 14));
  }

  /* ---------- Herausforderungen ---------- */
  meine(id) { return this.kaempfe.filter((k) => k.von === id || k.gegen === id); }
  neu(p, d, now) {
    muss(MESSBAR.includes(d.spiel), 'In diesem Spiel geht das nicht.'); muss(RUNDEN.includes(d.runden), 'Wähle 3, 5 oder 10 Runden.');
    const an = d.an ? this.c.players.get(String(d.an)) : null;
    muss(!d.an || (an && an !== p && !an.admin), 'Diesen Spieler gibt es nicht.');
    muss(this.meine(p.id).length < 5, 'Fünf Herausforderungen gleichzeitig reichen. Bring erst eine zu Ende.');
    einsatz(p, d.einsatz); p.einlage = (p.einlage || 0) + d.einsatz; this.c.store.save(p);
    const nr = (this.c.store.get('kampfNr') || 0) + 1; this.c.store.set('kampfNr', nr);
    this.kaempfe.push({ id: nr, von: p.id, an: an?.id || null, gegen: null, spiel: d.spiel, runden: d.runden, bet: d.einsatz, t: now, bis: now + TAG, p: {}, vorbei: {} }); this.sichere();
    return { result: { id: nr }, laut: true };
  }
  an(p, d, now) {
    const k = this.kaempfe.find((x) => x.id === d.id && !x.gegen);
    muss(k && k.von !== p.id && (!k.an || k.an === p.id), 'Zu spät. Die Herausforderung ist schon weg.');
    muss(this.meine(p.id).length < 5, 'Fünf Herausforderungen gleichzeitig reichen. Bring erst eine zu Ende.');
    einsatz(p, k.bet); p.einlage = (p.einlage || 0) + k.bet; this.c.store.save(p);
    Object.assign(k, { gegen: p.id, start: now, bis: now + TAG });
    for (const id of [k.von, p.id]) { k.p[id] = []; k.vorbei[id] = offen(this.c.players.get(id), k.spiel); }
    this.sichere(); this.schreibe(this.c.players.get(k.von), { art: 'los', wer: p.name, spiel: k.spiel, runden: k.runden, cent: k.bet }); this.c.store.save(this.c.players.get(k.von));
    return { result: { spiel: k.spiel }, laut: true };
  }
  /** Zurückziehen oder ablehnen, solange noch niemand angenommen hat. */
  weg(p, d) {
    const k = this.kaempfe.find((x) => x.id === d.id && !x.gegen && (x.von === p.id || x.an === p.id));
    muss(k, 'Zu spät. Der Kampf läuft schon.');
    const q = this.c.players.get(k.von); this.zurueck(q, k.bet);
    if (q !== p) this.schreibe(q, { art: 'nein', wer: p.name, spiel: k.spiel });
    this.c.store.save(q); this.kaempfe = this.kaempfe.filter((x) => x !== k); this.sichere();
    return { result: {}, laut: true };
  }
  zurueck(p, cent, plus = cent) { if (!p) return; p.einlage = Math.max(0, (p.einlage || 0) - cent); p.bal = Math.min(MAX_BAL, p.bal + plus); }

  /** Zählt eine beendete Runde in allem mit, wo der Spieler gerade antritt. */
  zaehle(p, r, now) {
    if (p.admin || !r.gesetzt) return;
    const x = this.turnier?.tag === this.c.heute && this.turnier.spiel === r.spiel && this.turnier.teile[p.id];
    if (x && x.p.length < TURNIER_RUNDEN) {
      if (x.vorbei) x.vorbei = false; else { x.p.push(rundenPunkte(r)); x.t = now; }
      this.c.store.set('turnier', this.turnier); this.alleImTurnier();
    }
    for (const k of this.meine(p.id)) {
      if (!k.gegen || k.spiel !== r.spiel || k.p[p.id].length >= k.runden) continue;
      if (k.vorbei[p.id]) k.vorbei[p.id] = false; else k.p[p.id].push(rundenPunkte(r));
      this.stupse(k.von === p.id ? k.gegen : k.von);
      if (k.p[k.von].length >= k.runden && k.p[k.gegen].length >= k.runden) {
        // Gleichstand geht in die Verlängerung: beide spielen noch eine Runde.
        if (summe(k.p[k.von]) === summe(k.p[k.gegen]) && (k.extra || 0) < 10) {
          k.runden++; k.extra = (k.extra || 0) + 1; this.sichere();
          for (const [x, y] of [[k.von, k.gegen], [k.gegen, k.von]]) { const q = this.c.players.get(x); this.schreibe(q, { art: 'mehr', wer: this.c.players.get(y).name, spiel: k.spiel, s: summe(k.p[x]) }); this.c.store.save(q); }
        } else this.entscheide(k, now);
      } else this.sichere();
    }
  }
  entscheide(k, now) {
    this.kaempfe = this.kaempfe.filter((x) => x !== k); this.sichere();
    const a = this.c.players.get(k.von), b = this.c.players.get(k.gegen), sa = summe(k.p[a.id]), sb = summe(k.p[b.id]), erg = sa === sb ? 0.5 : sa > sb ? 1 : 0;
    this.zurueck(a, k.bet, 2 * k.bet * erg); this.zurueck(b, k.bet, 2 * k.bet * (1 - erg));
    const wa = a.w ?? START_WERTUNG, wb = b.w ?? START_WERTUNG, heute = this.c.heute;
    if (a.gewertet?.tag !== heute) a.gewertet = { tag: heute, n: {} }; if (b.gewertet?.tag !== heute) b.gewertet = { tag: heute, n: {} };
    const n = Math.max(a.gewertet.n[b.id] || 0, b.gewertet.n[a.id] || 0), zaehlt = n < GEWERTET;
    if (zaehlt) { [a.w, b.w] = elo(wa, wb, erg); a.gewertet.n[b.id] = b.gewertet.n[a.id] = n + 1; }
    if (erg !== 0.5) { this.bilanz(erg ? a : b, erg ? b : a); const s = erg ? a : b; s.kampfSiege = (s.kampfSiege || 0) + 1; }
    for (const [x, y, s, t, e, w] of [[a, b, sa, sb, erg, wa], [b, a, sb, sa, 1 - erg, wb]]) { this.schreibe(x, { art: 'ende', wer: y.name, id: y.id, spiel: k.spiel, s, t, e, cent: k.bet, w: (x.w ?? START_WERTUNG) - w }); this.c.store.save(x); }
    if (erg !== 0.5) this.c.melde({ t: now, name: (erg ? a : b).name, gegen: (erg ? b : a).name, art: 'kampf', spiel: k.spiel, cent: k.bet });
  }
  /** Ewige Bilanz zwischen zwei Spielern. */
  bilanz(s, v) { ((s.bilanz ||= {})[v.id] ||= { s: 0, n: 0 }).s++; ((v.bilanz ||= {})[s.id] ||= { s: 0, n: 0 }).n++; }

  /** Fristen: Unbeantwortetes verfällt, angefangene Kämpfe werden mit dem Stand von jetzt gewertet. */
  pruefe(now) {
    for (const k of this.kaempfe.filter((x) => x.bis <= now)) {
      if (k.gegen) { this.entscheide(k, now); continue; }
      const p = this.c.players.get(k.von); this.zurueck(p, k.bet); this.schreibe(p, { art: 'keiner', spiel: k.spiel, cent: k.bet }); this.c.store.save(p);
      this.kaempfe = this.kaempfe.filter((x) => x !== k); this.sichere();
    }
  }
  naechste() { return Math.min(Infinity, ...this.kaempfe.map((k) => k.bis)); }
  /** Ein Konto verschwindet: Wer gegen es angetreten ist, bekommt seinen Einsatz zurück. */
  entferne(id) {
    for (const k of this.kaempfe.filter((x) => [x.von, x.gegen, x.an].includes(id))) { for (const x of [k.von, k.gegen]) if (x && x !== id) { const p = this.c.players.get(x); this.zurueck(p, k.bet); this.c.store.save(p); this.stupse(x, 'ich'); } }
    this.kaempfe = this.kaempfe.filter((x) => ![x.von, x.gegen, x.an].includes(id)); this.sichere();
    if (this.turnier?.teile[id]) { delete this.turnier.teile[id]; this.c.store.set('turnier', this.turnier); }
    if (this.spitze?.id === id) { this.spitze = null; this.c.store.set('spitze', null); }
    this.c.store.set('turniere', (this.c.store.get('turniere') || []).map((t) => ({ ...t, liste: t.liste.filter((x) => x.id !== id) })));
  }

  /** Neuer Erster in der Wochenwertung? Höchstens alle zehn Minuten eine Meldung. */
  pruefeSpitze(p, plus, now) {
    if (p.admin) return;
    const alt = this.spitze && this.c.players.get(this.spitze.id), v = plus(p);
    if (v <= 0 || alt === p || (alt && plus(alt) >= v) || this.c.leute().some((q) => q !== p && plus(q) >= v)) return;
    const still = this.spitze && now - this.spitze.t < 600e3;
    this.spitze = { id: p.id, t: still ? this.spitze.t : now }; this.c.store.set('spitze', this.spitze);
    if (still || this.c.leute().length < 2) return;
    this.c.melde({ t: now, name: p.name, gegen: alt?.name, art: alt ? 'spitze' : 'spitzeneu', cent: v });
    if (alt) { this.schreibe(alt, { art: 'spitze', wer: p.name }); this.c.store.save(alt); }
  }

  /** Was ein Spieler sehen darf. Die Punkte des Gegners bleiben verdeckt, bis man selbst durch ist. */
  sicht(id) {
    const t = this.heute(), name = (x) => this.c.players.get(x)?.name || '', wer = (x) => ({ id: x, name: name(x), bild: this.c.players.get(x)?.bild, w: this.c.players.get(x)?.w ?? START_WERTUNG });
    const p = this.c.players.get(id);
    return {
      w: p?.w ?? START_WERTUNG, siege: p?.kampfSiege || 0, pokale: p?.pokale || 0, bilanz: p?.bilanz || {},
      turnier: { tag: t.tag, spiel: t.spiel, meine: t.teile[id]?.p || null, liste: this.stand(t).map((x) => ({ id: x.id, name: x.name, haus: x.haus, bild: this.c.players.get(x.id)?.bild, s: x.s, n: x.n })) },
      kaempfe: this.kaempfe.filter((k) => k.von === id || k.gegen === id || (!k.gegen && (!k.an || k.an === id))).map((k) => {
        const g = k.von === id ? k.gegen || k.an : k.von, ich = k.p[id], er = g && k.p[g];
        return { id: k.id, spiel: k.spiel, runden: k.runden, bet: k.bet, bis: k.bis, t: k.t, laeuft: !!k.gegen, mein: k.von === id, fuerMich: k.an === id, gegner: g ? wer(g) : null, ich: ich || [], er: er ? (ich.length >= k.runden ? er : null) : null, erN: er?.length || 0 };
      }).sort((a, b) => b.laeuft - a.laeuft || b.fuerMich - a.fuerMich || b.mein - a.mein || b.t - a.t).slice(0, 40),
    };
  }
}
