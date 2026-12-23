// Testversion ohne Server: dieselben Regeln, aber alles läuft in diesem einen Browser.
import { Casino, Fehler, crashEnde } from './src/casino.js';

const K = 'zero.probe';
let daten = { spieler: {}, meta: {} };
try { daten = JSON.parse(localStorage.getItem(K)) || daten; } catch { /* ohne Speicher gilt der Stand nur bis zum Neuladen */ }
const sichern = () => { try { localStorage.setItem(K, JSON.stringify(daten)); } catch { /* egal */ } };
const casino = new Casino({
  players: () => Object.values(daten.spieler),
  save: (p) => { daten.spieler[p.id] = p; sichern(); },
  remove: (id) => { delete daten.spieler[id]; sichern(); },
  get: (k) => daten.meta[k],
  set: (k, v) => { daten.meta[k] = v; sichern(); },
});
const ich = casino.players.get('test') || casino.neu('test', 'Testspieler', {}, Date.now());
const kopie = (x) => structuredClone(x);

// Statt der Live-Verbindung: gemeinsamer Roulettetisch, an dem hier nur einer sitzt.
let melde = () => {}, wecker = 0;
function verschicke() {
  const jetzt = Date.now(); casino.pruefe(jetzt);
  for (const { art = 'topfRunde', runde, mein } of casino.runden.splice(0)) melde(kopie({ [art]: { ...runde, mein: mein.test }, ...(mein.test ? { ich: casino.sicht(ich, jetzt) } : {}) }));
  melde(kopie({ flug: casino.flug.sicht(jetzt), derby: casino.derby.sicht(jetzt), gem: casino.gem.sicht(jetzt) }));
  clearTimeout(wecker); const t = casino.naechste(); if (t < Infinity) wecker = setTimeout(verschicke, Math.max(0, t - jetzt) + 20);
}
globalThis.ZERO_API = {
  probe: true,
  live(f) { melde = f; setTimeout(verschicke); return () => { melde = () => {}; }; },
  async ruf(pfad, d) {
    if (pfad === 'ich') return { ich: kopie(casino.sicht(ich, Date.now())) };
    if (pfad === 'tafel') return kopie(casino.tafel(Date.now()));
    if (pfad === 'design') { casino.design(ich, d); return {}; }
    if (pfad === 'spiel') {
      try {
        const { result, ruf } = casino.spiele(ich, d.aktion, d.daten, Date.now()); verschicke(); if (ruf) melde({ zuruf: ruf });
        return kopie({ result, ich: casino.sicht(ich, Date.now()) });
      } catch (e) {
        if (e instanceof Fehler) e.status = 400;
        throw e;
      }
    }
    if (pfad === 'crash') {
      const t0 = ich.crash?.t0;
      if (ich.crash) await new Promise((r) => setTimeout(r, Math.max(0, crashEnde(ich.crash) - Date.now()) + 5));
      const sicht = casino.sicht(ich, Date.now());
      return kopie({ result: t0 && ich.crashLetzte?.t0 === t0 ? ich.crashLetzte : null, ich: sicht });
    }
    throw new Error('In der Testversion gibt es das nicht.');
  },
};
await import('./public/app.js');
