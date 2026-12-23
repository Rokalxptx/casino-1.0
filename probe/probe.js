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

globalThis.ZERO_API = {
  probe: true,
  live: () => () => {},
  async ruf(pfad, d) {
    if (pfad === 'ich') return { ich: kopie(casino.sicht(ich, Date.now())) };
    if (pfad === 'tafel') return kopie(casino.tafel(Date.now()));
    if (pfad === 'design') { casino.design(ich, d); return {}; }
    if (pfad === 'spiel') {
      try {
        const { result } = casino.spiele(ich, d.aktion, d.daten, Date.now());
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
