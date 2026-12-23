// Wettkampf: Ränge, Turnierspiel des Tages und Punkte. Server und Seite rechnen damit gleich.
/** Name, ab Wertung, Farbe, zweite Farbe */
export const RAENGE = [['Holz', 0, '#a0714a', '#5b3a22'], ['Bronze', 940, '#e08a4a', '#7a3d17'], ['Silber', 1020, '#dfe6f2', '#77839a'], ['Gold', 1100, '#ffcf4a', '#a86a06'], ['Platin', 1180, '#5fe6d6', '#157a86'], ['Diamant', 1270, '#6fb4ff', '#2a45d6'], ['Zero', 1380, '#c6ff2e', '#0f9b4a']];
export const START_WERTUNG = 1000;
export const rangVon = (w) => RAENGE.findLastIndex((r) => w >= r[1]);
/** Spiele, in denen man sich messen kann: eine Runde, ein Ergebnis, kein Mitspieler. */
export const MESSBAR = ['slot', 'slot5', 'vulkan', 'korb', 'elfer', 'huhn', 'crash', 'mines', 'turm', 'ballon', 'roulette', 'blackjack', 'holdem', 'poker', 'hilo', 'baccarat', 'bus', 'sicbo', 'keno', 'rennen', 'murmel', 'wuerfel', 'muenze', 'megarad', 'bowling', 'darts', 'angeln', 'greifer', 'huetchen', 'tresor'];
export const RUNDEN = [3, 5, 10];
export const TURNIER_RUNDEN = 10;
export const PREISE = [25_000_00, 10_000_00, 5_000_00];
const TAGESSPIELE = ['korb', 'blackjack', 'slot', 'elfer', 'crash', 'huhn', 'bowling', 'roulette', 'vulkan', 'turm', 'darts', 'mines', 'megarad', 'ballon', 'greifer', 'hilo', 'angeln', 'wuerfel', 'slot5', 'murmel'];
/** Reihum, damit kein Spiel zweimal hintereinander kommt. */
export const tagesspiel = (tag) => TAGESSPIELE[Math.floor(Date.parse(tag + 'T12:00:00Z') / 86400e3) % TAGESSPIELE.length];
/** Punkte einer Runde: 100 für den ganzen Einsatz zurück. Wie viel jemand setzt, ist egal. */
export const rundenPunkte = (r) => Math.round((r.zurueck / r.gesetzt) * 100);
export const summe = (l) => l.reduce((a, x) => a + x, 0);
/** Neue Wertungen nach einem Sieg (1), Patt (0,5) oder einer Niederlage (0) von a gegen b. */
export function elo(a, b, erg, k = 32) { const d = Math.round(k * (erg - 1 / (1 + 10 ** ((b - a) / 400)))); return [Math.max(0, a + d), Math.max(0, b - d)]; }
