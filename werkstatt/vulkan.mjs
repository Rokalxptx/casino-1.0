// Exakter Erwartungswert von „Vulkan“. Es zählt nur, wie oft ein Symbol im Feld liegt, nicht wo.
// Zustand = Anzahl je Symbol (Summe höchstens 30, der Rest ist noch leer). Rang über das kombinatorische Zahlensystem.
const N = 30, C = Array.from({ length: 48 }, () => new Float64Array(12));
for (let n = 0; n < 48; n++) { C[n][0] = 1; for (let k = 1; k < 12; k++) C[n][k] = n ? C[n - 1][k - 1] + C[n - 1][k] : 0; }
const zahl = (k) => C[N + k][k];
/** Läuft über alle Zustände mit voll belegten Feldern: f(anzahl, summen, rang, leer). */
function alle(k, f) {
  const c = new Int32Array(k), s = new Int32Array(k);
  const geh = (i, summe, rang) => {
    if (i < 0) { return f(c, s, rang); }
    // s[i] = Summe der ersten i + 1 Symbole; von hinten nach vorn wählen
    for (let v = 0; v <= summe; v++) { s[i] = v; if (i < k - 1) c[i + 1] = s[i + 1] - v; if (i) geh(i - 1, v, rang + C[v + i][i + 1]); else { c[0] = v; f(c, s, rang + C[v][1]); } }
  };
  return (voll) => { s[k - 1] = voll; geh(k - 2, voll, C[voll + k - 1][k]); };
}
/**
 * p: Chance je Symbol, plan(sym, anzahl) -> Auszahlung oder 0, stufen: Multiplikator je Welle (der letzte bleibt),
 * ende(anzahl) -> Wert, wenn nichts mehr fällt.
 */
export function wert(p, plan, stufen, ende, runden = 14) {
  const k = p.length, W = new Float64Array(zahl(k)), rang = (c) => { let s = 0, r = 0; for (let i = 0; i < k; i++) { s += c[i]; r += C[s + i][i + 1]; } return r; };
  const einmal = (mult) => {
    // Volle Felder werten: Der Gewinn plus das, was nach dem Auffüllen kommt. Der alte Stand von W liefert die nächste Welle.
    const neu = new Float64Array(C[N + k - 1][k - 1]); let z = 0; const rest = new Int32Array(k);
    alle(k, (c) => { let g = 0, t = false; for (let i = 0; i < k; i++) { const w = plan(i, c[i]); if (w) { g += w; t = true; rest[i] = 0; } else rest[i] = c[i]; } neu[z++] = t ? g * mult + W[rang(rest)] : ende(c); })(N);
    z = 0; alle(k, (c, s, r) => { W[r] = neu[z++]; })(N);
    for (let v = N - 1; v >= 0; v--) alle(k, (c, s, r) => { let e = 0, d = 0; for (let j = k - 1; j >= 0; j--) { d += C[s[j] + j][j]; e += p[j] * W[r + d]; } W[r] = e; })(v);
  };
  let alt = 0;
  for (let i = 0; i < runden; i++) { einmal(stufen.at(-1)); if (Math.abs(W[0] - alt) < 1e-9 * Math.abs(W[0])) break; alt = W[0]; }
  for (let i = stufen.length - 2; i >= 0; i--) einmal(stufen[i]);
  return W[0];
}
