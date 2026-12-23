// Weiche Körper aus Abstandsfunktionen: f(x, y, z) < 0 ist innen. Daraus entsteht ein glattes Netz (Surface Nets).
import * as T from './three.js';

/** Zwei Abstände weich verschmelzen, k = Breite des Übergangs. */
export const weich = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
/** Stab von a nach b, dessen Dicke von r nach r2 läuft. */
export const kugelstab = ([ax, ay, az], [bx, by, bz], r, r2 = r) => { const dx = bx - ax, dy = by - ay, dz = bz - az, l = 1 / (dx * dx + dy * dy + dz * dz); return (x, y, z) => { const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) * l)); return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - r - (r2 - r) * t; }; };

export function knete(f, [x0, y0, z0, x1, y1, z1], s) {
  const nx = Math.ceil((x1 - x0) / s) + 1, ny = Math.ceil((y1 - y0) / s) + 1, nz = Math.ceil((z1 - z0) / s) + 1, w = new Float32Array(nx * ny * nz), I = (x, y, z) => x + nx * (y + ny * z);
  // Blockweise: weit weg von der Oberfläche genügt der Wert in der Blockmitte, das spart rund neun Zehntel der Rechnung
  const K = 5, weit = (K / 2 + 0.5) * s * 1.9;
  for (let bz = 0; bz < nz; bz += K) for (let by = 0; by < ny; by += K) for (let bx = 0; bx < nx; bx += K) {
    const m = f(x0 + (bx + (K - 1) / 2) * s, y0 + (by + (K - 1) / 2) * s, z0 + (bz + (K - 1) / 2) * s), fern = Math.abs(m) > weit;
    for (let z = bz; z < Math.min(nz, bz + K); z++) for (let y = by; y < Math.min(ny, by + K); y++) for (let x = bx; x < Math.min(nx, bx + K); x++) {
      const v = fern ? m : f(x0 + x * s, y0 + y * s, z0 + z * s); w[I(x, y, z)] = x && y && z && x < nx - 1 && y < ny - 1 && z < nz - 1 ? v : Math.max(0.001, v);
    }
  }
  const nr = new Int32Array(w.length).fill(-1), po = [], ix = [];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let a = 0, X = 0, Y = 0, Z = 0; const v = (i, j, k) => w[I(x + i, y + j, z + k)], kante = (i, j, k, l, m, n) => { const p = v(i, j, k), q = v(l, m, n); if (p < 0 === q < 0) return; const t = p / (p - q); X += i + (l - i) * t; Y += j + (m - j) * t; Z += k + (n - k) * t; a++; };
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { kante(0, i, j, 1, i, j); kante(i, 0, j, i, 1, j); kante(i, j, 0, i, j, 1); }
    if (a) { nr[I(x, y, z)] = po.length / 3; po.push(x0 + (x + X / a) * s, y0 + (y + Y / a) * s, z0 + (z + Z / a) * s); }
  }
  const viereck = (a, b, c, d, um) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; um ? ix.push(a, c, b, a, d, c) : ix.push(a, b, c, a, c, d); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const i = I(x, y, z), p = w[i] < 0;
    if (p !== w[i + 1] < 0) viereck(nr[I(x, y - 1, z - 1)], nr[I(x, y, z - 1)], nr[i], nr[I(x, y - 1, z)], !p);
    if (p !== w[i + nx] < 0) viereck(nr[I(x - 1, y, z - 1)], nr[I(x - 1, y, z)], nr[i], nr[I(x, y, z - 1)], !p);
    if (p !== w[i + nx * ny] < 0) viereck(nr[I(x - 1, y - 1, z)], nr[I(x, y - 1, z)], nr[i], nr[I(x - 1, y, z)], !p);
  }
  // Normalen direkt aus der Abstandsfunktion, das ist glatter als aus dem Netz
  const no = new Float32Array(po.length), e = s * 0.6; for (let i = 0; i < po.length; i += 3) { const [x, y, z] = [po[i], po[i + 1], po[i + 2]], a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = 1 / (Math.hypot(a, b, c) || 1); no[i] = a * l; no[i + 1] = b * l; no[i + 2] = c * l; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(po, 3)); g.setAttribute('normal', new T.BufferAttribute(no, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((po.length / 3) * 2), 2)); g.setIndex(ix); return g;
}
