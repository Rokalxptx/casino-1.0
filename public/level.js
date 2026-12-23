// Level und Titel. Punkte gibt es fürs Spielen, für Erfolge und für neue Skins, nie für Geld.
export const TITEL = ['Laufkundschaft', 'Zaungast', 'Kleingeldzähler', 'Knopfdrücker', 'Glückskeks', 'Stammgast', 'Zocker', 'Kellerkind', 'Hochstapler', 'Pokerface', 'Hai', 'Großer Hai', 'Bankschreck', 'Pate', 'Halbgott', 'Legende', 'Inventar'];
export const punkte = (p) => Object.values(p.stats || {}).reduce((a, s) => a + s.n, 0) + 15 * Object.keys(p.erfolge || {}).length + 5 * Object.keys(p.skins || {}).length + 10 * (p.aufgabenN || 0);
/** Level n beginnt bei 5 (n - 1)² Punkten. */
export const ab = (n) => 5 * (n - 1) ** 2;
export const stufe = (p) => Math.floor(Math.sqrt(punkte(p) / 5)) + 1;
export const titel = (n) => TITEL[Math.min(TITEL.length - 1, Math.floor((n - 1) / 3))];
