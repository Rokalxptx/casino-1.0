// Zufall aus der Krypto-Quelle, ohne Modulo-Verzerrung.
const buf = new Uint32Array(1);
export function randInt(n) {
  const grenze = Math.floor(2 ** 32 / n) * n;
  do crypto.getRandomValues(buf); while (buf[0] >= grenze);
  return buf[0] % n;
}
/** Wie randInt, aber für n bis 2^53. */
export function randGross(n) {
  const grenze = Math.floor(2 ** 53 / n) * n;
  for (;;) { const b = crypto.getRandomValues(new Uint32Array(2)), x = (b[0] >>> 11) * 2 ** 32 + b[1]; if (x < grenze) return x % n; }
}
/** Gleichverteilt in (0, 1], 53 Bit. */
export function randUnit() {
  const b = crypto.getRandomValues(new Uint32Array(2));
  return ((b[0] >>> 5) * 67108864 + (b[1] >>> 6) + 1) / 9007199254740992;
}
/**
 * cent * num / den als ganze Cent. Der Bruchteil wird nicht abgeschnitten, sondern
 * ausgelost (0,55 Cent = mit 55 % Chance ein Cent mehr). So bleibt der Erwartungswert exakt.
 */
export function anteil(cent, num, den) {
  const z = BigInt(cent) * BigInt(num), n = BigInt(den);
  const q = z / n, r = z % n;
  if (r === 0n) return Number(q);
  return Number(q) + (randUnit() <= Number(r) / Number(n) ? 1 : 0);
}
export function malFaktor(cent, faktor) {
  const x = cent * faktor, q = Math.floor(x);
  return q + (randUnit() <= x - q ? 1 : 0);
}
