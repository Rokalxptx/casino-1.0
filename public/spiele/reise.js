// Die Aussicht beim Crash: je höher der Multiplikator, desto weiter draußen. Höhe 0 = 0,5×, jede Verdopplung ist eine Stufe.
const TAU = Math.PI * 2, klemme = (x) => Math.min(1, Math.max(0, x));
const zufall = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const leinwand = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const STATION = [[9.6, 'Jenseits von allem'], [8.4, 'Am Schwarzen Loch'], [7, 'Mitten im Nebel'], [5.9, 'Am Saturn vorbei'], [4.9, 'Am Jupiter vorbei'], [4.1, 'Im Asteroidengürtel'], [3.2, 'Am Mars vorbei'], [2.1, 'Am Mond vorbei'], [1.5, 'Im Weltall']];
export const hoehe = (m) => Math.log2(Math.max(0.5, m) / 0.5);
export const station = (m) => STATION.find(([h]) => hoehe(m) >= h)?.[1] || (m < 1 ? 'Noch im Minus' : 'Über den Wolken');

/** Kugel mit Oberfläche, Tag- und Nachtseite und Lichtsaum. */
function planet(maler, saum) {
  return leinwand(560, 560, (c) => {
    c.save(); c.shadowColor = saum; c.shadowBlur = 46; c.fillStyle = saum; c.beginPath(); c.arc(280, 280, 200, 0, TAU); c.fill(); c.restore();
    c.save(); c.beginPath(); c.arc(280, 280, 203, 0, TAU); c.clip(); c.translate(77, 77); maler(c, 406); c.translate(-77, -77);
    const g = c.createRadialGradient(205, 190, 30, 290, 300, 260); g.addColorStop(0, 'rgba(255,255,255,.26)'); g.addColorStop(0.35, 'rgba(0,0,0,0)'); g.addColorStop(0.75, 'rgba(0,0,8,.6)'); g.addColorStop(1, 'rgba(0,0,8,.95)'); c.fillStyle = g; c.fillRect(0, 0, 560, 560); c.restore();
  });
}
const flecken = (c, w, z, n, farben, von, bis, deck = 0.35) => { for (let i = 0; i < n; i++) { c.globalAlpha = deck * z(); c.fillStyle = farben[Math.floor(z() * farben.length)]; c.beginPath(); c.ellipse(z() * w, z() * w, von + z() * bis, (von + z() * bis) * 0.6, z() * 3, 0, TAU); c.fill(); } c.globalAlpha = 1; };
const baender = (c, w, z, farben) => { let y = 0; while (y < w) { const h = 8 + z() * 34; c.fillStyle = farben[Math.floor(z() * farben.length)]; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 12) c.lineTo(x, y + Math.sin(x / 38 + y) * 4); c.lineTo(w, y + h + 6); c.lineTo(0, y + h + 6); c.fill(); y += h; } for (let i = 0; i < 90; i++) { c.globalAlpha = 0.18; c.strokeStyle = z() < 0.5 ? '#fff' : '#3a1a08'; c.lineWidth = 1 + z() * 2; const Y = z() * w, X = z() * w; c.beginPath(); c.moveTo(X, Y); c.bezierCurveTo(X + 30, Y - 6, X + 60, Y + 6, X + 110, Y); c.stroke(); } c.globalAlpha = 1; };

const BILD = {
  mond: () => { const z = zufall(7); return planet((c, w) => { c.fillStyle = '#b9bcc6'; c.fillRect(0, 0, w, w); flecken(c, w, z, 16, ['#7c808c', '#8d909b'], 24, 60, 0.6); for (let i = 0; i < 60; i++) { const x = z() * w, y = z() * w, r = 3 + z() ** 3 * 30; c.fillStyle = 'rgba(70,72,82,.55)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = r * 0.14; c.beginPath(); c.arc(x, y, r, 0.4, 2.8); c.stroke(); } }, '#c9d4ff'); },
  mars: () => { const z = zufall(11); return planet((c, w) => { c.fillStyle = '#c4572a'; c.fillRect(0, 0, w, w); flecken(c, w, z, 90, ['#7c2c12', '#e08a4e', '#99401c', '#f0a46a'], 8, 62, 0.55); c.fillStyle = '#fff3e6'; c.beginPath(); c.ellipse(w / 2, 4, 78, 24, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(70,18,4,.75)'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(80, 225); c.bezierCurveTo(150, 205, 210, 245, 320, 212); c.stroke(); }, '#ff7a45'); },
  jupiter: () => { const z = zufall(23); return planet((c, w) => { baender(c, w, z, ['#d9b48a', '#a8683c', '#f1dcc0', '#c48a5c', '#e8c9a0', '#8a4f2c']); c.fillStyle = '#b8401f'; c.beginPath(); c.ellipse(255, 268, 52, 29, 0, 0, TAU); c.fill(); c.strokeStyle = '#f4d9bb'; c.lineWidth = 7; c.stroke(); }, '#ffc48a'); },
  saturn: () => { const z = zufall(31), k = planet((c, w) => baender(c, w, z, ['#e8cf9a', '#cfae72', '#f5e6bf', '#b8965c']), '#ffe2a0'); return leinwand(1100, 560, (c) => {
    const ring = (von, bis) => { c.save(); c.translate(550, 280); c.rotate(-0.22); for (let r = 285; r < 500; r += 3) { if (r > 398 && r < 414) continue; c.strokeStyle = `hsl(${36 + z() * 10} ${40 + z() * 20}% ${52 + z() * 32}%)`; c.globalAlpha = 0.35 + z() * 0.5; c.lineWidth = 3.2; c.beginPath(); c.ellipse(0, 0, r, r * 0.26, 0, von, bis); c.stroke(); } c.restore(); };
    ring(Math.PI, TAU); c.drawImage(k, 270, 0); ring(0, Math.PI); }); },
  loch: () => leinwand(900, 900, (c) => { c.translate(450, 450); c.globalCompositeOperation = 'lighter'; c.save(); c.rotate(-0.28); for (let i = 0; i < 170; i++) { const u = i / 170, r = 165 + u * 260; c.strokeStyle = `hsla(${44 - u * 34} 100% ${76 - u * 38}% / ${0.13 * (1 - u) + 0.012})`; c.lineWidth = 9; c.beginPath(); c.ellipse(0, 0, r, r * 0.24, 0, 0, TAU); c.stroke(); } c.restore(); for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(255,${200 - i * 4},${130 - i * 4},${0.2 - i * 0.007})`; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 150 + i * 2, 0, TAU); c.stroke(); } c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.beginPath(); c.arc(0, 0, 147, 0, TAU); c.fill(); c.globalCompositeOperation = 'lighter'; c.rotate(-0.28); for (let i = 0; i < 110; i++) { const u = i / 110, r = 165 + u * 240; c.strokeStyle = `hsla(${48 - u * 34} 100% ${80 - u * 40}% / ${0.16 * (1 - u)})`; c.lineWidth = 7; c.beginPath(); c.ellipse(0, 0, r, r * 0.24, 0, 0.05, Math.PI - 0.05); c.stroke(); } }),
  nebel: () => { const z = zufall(47); return leinwand(700, 460, (c, w, h) => { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 70; i++) { const x = w * (0.15 + z() * 0.7), y = h * (0.2 + z() * 0.6), r = 50 + z() * 130, g = c.createRadialGradient(x, y, 0, x, y, r), f = ['255,60,150', '90,80,255', '40,190,255', '255,130,60'][Math.floor(z() * 4)]; g.addColorStop(0, `rgba(${f},.15)`); g.addColorStop(1, `rgba(${f},0)`); c.fillStyle = g; c.fillRect(0, 0, w, h); } }); },
  stein: () => { const z = zufall(61); return leinwand(160, 160, (c) => { c.beginPath(); for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU, r = 48 + z() * 24; c.lineTo(80 + Math.cos(a) * r, 80 + Math.sin(a) * r); } c.closePath(); const g = c.createLinearGradient(30, 20, 130, 140); g.addColorStop(0, '#a79c92'); g.addColorStop(0.5, '#5c544e'); g.addColorStop(1, '#151312'); c.fillStyle = g; c.fill(); c.clip(); for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.arc(z() * 160, z() * 160, 4 + z() * 13, 0, TAU); c.fill(); } }); },
  stadt: () => { const z = zufall(73); return leinwand(1800, 340, (c, w, h) => { for (let e = 0; e < 3; e++) { let x = -20; while (x < w) { const b = 26 + z() * 62, H = (0.24 + z() * 0.36) * h * (0.75 + (2 - e) * 0.28), y = h - H; c.fillStyle = ['#2b2050', '#1a1438', '#0b0a1c'][e]; c.fillRect(x, y, b, H); if (z() < 0.3) c.fillRect(x + b / 2 - 1.5, y - 26, 3, 26); if (e) for (let Y = y + 9; Y < h - 8; Y += 13) for (let X = x + 7; X < x + b - 8; X += 11) if (z() < 0.4) { c.fillStyle = z() < 0.75 ? `rgba(255,205,120,${0.35 + z() * 0.6})` : `rgba(130,205,255,${0.35 + z() * 0.5})`; c.fillRect(X, Y, 5, 7); } x += b + z() * 7; } } }); },
  wolke: () => { const z = zufall(89); return leinwand(520, 220, (c) => { for (let i = 0; i < 34; i++) { const u = z(), x = 70 + u * 380, r = 28 + Math.sin(u * Math.PI) * 48 * (0.6 + z() * 0.5), y = 160 - z() * r * 0.8, g = c.createRadialGradient(x - r * 0.2, y - r * 0.4, 0, x, y, r); g.addColorStop(0, 'rgba(255,226,236,.42)'); g.addColorStop(0.6, 'rgba(200,150,205,.2)'); g.addColorStop(1, 'rgba(120,90,190,0)'); c.fillStyle = g; c.fillRect(0, 0, 520, 220); } }); },
};
// Bilder entstehen erst, wenn die Rakete in ihre Nähe kommt.
const fertig = {}, hol = (n) => (fertig[n] ||= BILD[n]());
const WOLKEN = Array.from({ length: 9 }, (_, i) => [((i * 0.37) % 1) * 1.3 - 0.1, 0.35 + ((i * 0.61) % 1) * 1.15, 0.5 + ((i * 0.43) % 1) * 0.9]);
const STEINE = Array.from({ length: 34 }, (_, i) => { const z = zufall(i * 977 + 5); z(); return [z() * 1.5 - 0.1, z() * 1.7 - 0.85, 0.08 + z() ** 2 * 0.34, z() * TAU, z() - 0.5]; });

/** Malt die Aussicht auf Höhe a (siehe hoehe), t läuft für kleine Bewegungen mit. */
export function reise(c, B, H, a, t) {
  const S = Math.min(H, B * 0.9);
  if (a < 1.9) {
    const k = 1 - klemme((a - 0.2) / 1.6); c.globalAlpha = k; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d0a33'); g.addColorStop(0.45, '#3b1a63'); g.addColorStop(0.75, '#a8386e'); g.addColorStop(1, '#ff8b52'); c.fillStyle = g; c.fillRect(-20, -20, B + 40, H + 40);
  }
  // Erde als leuchtender Bogen, der unter der Rakete wegsinkt
  if (a > 0.9 && a < 4) { const k = klemme((a - 0.9) / 0.7) * (1 - klemme((a - 2.6) / 1.2)), R = B * (1.5 - klemme((a - 1) / 3) * 0.9), y = H * (0.86 + Math.max(0, a - 1.5) * 0.12) + R, g = c.createRadialGradient(B * 0.42, y, R * 0.93, B * 0.42, y, R * 1.05); g.addColorStop(0, '#071a3d'); g.addColorStop(0.42, '#1c62b8'); g.addColorStop(0.58, '#7fd0ff'); g.addColorStop(0.66, 'rgba(70,150,255,.35)'); g.addColorStop(1, 'rgba(40,90,255,0)'); c.globalAlpha = k; c.fillStyle = g; c.beginPath(); c.arc(B * 0.42, y, R * 1.05, 0, TAU); c.fill(); }
  if (a < 1.4) { const s = hol('stadt'), h = Math.min(H * 0.42, 260), w = h * (s.width / s.height), y = H - h + a * H * 0.75; c.globalAlpha = 1; for (let x = -((a * 160) % w); x < B; x += w - 2) c.drawImage(s, x, y, w, h); }
  if (a < 2.2) { const s = hol('wolke'); for (const [x, y, g] of WOLKEN) { const w = 340 * g * (0.6 + B / 2200), Y = (y * -1.1 + a * 1.15) * H; if (Y < -w || Y > H + w) continue; c.globalAlpha = klemme((a - 0.05) * 5) * 0.95; c.drawImage(s, (((x - a * 0.24 * g + t * 0.004) % 1.4) + 1.4) % 1.4 * B - w * 0.4, Y, w, w * 0.42); } }
  // [Name, Höhe, Größe, x]
  if (a > 6.2) { const k = klemme((a - 6.2) / 0.9) * (1 - klemme((a - 8.7) / 1) * 0.6); c.globalAlpha = k * 0.5; const q = 1.15 + Math.sin(t * 0.1) * 0.05; c.drawImage(hol('nebel'), B * (0.5 - q / 2), H * (0.5 - q / 2), B * q, H * q); }
  for (const [n, h, g, x] of [['mond', 2.5, 0.52, 0.36], ['mars', 3.6, 0.56, 0.52], ['jupiter', 5.35, 0.86, 0.3], ['saturn', 6.35, 0.62, 0.5], ['loch', 9, 1.15, 0.42]]) {
    const d = a - h; if (Math.abs(d) > 0.95) continue; const s = hol(n), hh = S * g * (1 + d * 0.25), w = hh * (s.width / s.height); c.globalAlpha = klemme((0.95 - Math.abs(d)) * 4) * 0.85; c.drawImage(s, B * (x - d * 0.32) - w / 2, H * (0.46 + d * 0.95) - hh / 2, w, hh);
  }
  if (a > 3.6 && a < 5.5) { const s = hol('stein'); for (const [x, y, g, r, w] of STEINE) { const d = (a - 4.5) * (0.8 + g * 2.4), q = S * g, X = B * (x - d * 0.5), Y = H * (0.5 + y + d * 0.9); if (Y < -q || Y > H + q) continue; c.globalAlpha = klemme((0.95 - Math.abs(a - 4.55)) * 4); c.save(); c.translate(X, Y); c.rotate(r + t * w); c.drawImage(s, -q / 2, -q / 2, q, q); c.restore(); } }
  c.globalAlpha = 1;
}
