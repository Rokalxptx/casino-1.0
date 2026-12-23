// Rennbahn bei Flutlicht: Himmel, Hügel, Tribüne, Bande und Sand liegen als fertige Kacheln in Ebenen, die verschieden schnell ziehen.
const TAU = Math.PI * 2, FAN = ['#ff3348', '#3d7bff', '#ffc83d', '#e9e9f0', '#ff6ac0', '#2fd06a', '#5b6276', '#434a5e', '#777f94'];
const zufall = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
let satz = null;
function kachel(w, h, k, f) { const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d'); x.scale(k, k); f(x, w, h); return { c, w, h }; }

function baue(H, oben) {
  const k = Math.min(2, devicePixelRatio || 1), unten = H - oben;
  return {
    H, oben,
    huegel: kachel(1400, oben, k, (c, w, h) => { const z = zufall(5); for (let e = 0; e < 3; e++) { c.fillStyle = ['#4a2b5e', '#2c1c46', '#160f2a'][e]; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 10) { const u = (x / w) * TAU; c.lineTo(x, h * (0.4 + e * 0.11) - Math.sin(u * (2 + e) + e * 2) * h * 0.08 - Math.sin(u * (5 + e * 2)) * h * 0.035); } c.lineTo(w, h); c.fill(); if (e === 1) for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,205,130,${0.3 + z() * 0.6})`; c.fillRect(z() * w, h * (0.6 + z() * 0.25), 2, 2); } } }),
    rang: kachel(1100, oben, k, (c, w, h) => {
      const z = zufall(17), d = h * 0.27, u = h * 0.9; c.fillStyle = '#10121c'; c.beginPath(); c.moveTo(30, h); c.lineTo(30, d + 16); c.lineTo(w - 90, d + 16); c.lineTo(w - 90, h); c.fill();
      const reihen = 7, rh = (u - d - 22) / reihen; for (let r = 0; r < reihen; r++) { const y = d + 24 + r * rh, hell = 0.4 + (r / reihen) * 0.6; c.fillStyle = `rgba(255,255,255,${0.025 + r * 0.008})`; c.fillRect(34, y + rh * 0.72, w - 128, 1.5); for (let x = 42 + (r % 2) * 5; x < w - 98; x += 10.5) { if (z() < 0.07) continue; const s = 2.7 + r * 0.16, X = x + z() * 3, Y = y + z() * 2.5; c.globalAlpha = hell; c.fillStyle = FAN[Math.floor(z() ** 1.5 * 9) % 9]; c.beginPath(); c.roundRect(X - s, Y + s, s * 2, rh * 0.62, s * 0.8); c.fill(); c.fillStyle = ['#e0ac86', '#b67a52', '#7a4a2e', '#f0c8a8'][Math.floor(z() * 4)]; c.beginPath(); c.arc(X, Y, s * 0.82, 0, TAU); c.fill(); if (z() < 0.05) { c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(X + s, Y + s * 2); c.lineTo(X + s * 2, Y - s * 1.8); c.stroke(); } } } c.globalAlpha = 1;
      // Dach mit Lichtleiste und Fahnen
      const g = c.createLinearGradient(0, d - 14, 0, d + 18); g.addColorStop(0, '#5b6480'); g.addColorStop(1, '#1d2130'); c.fillStyle = g; c.beginPath(); c.moveTo(4, d + 4); c.lineTo(40, d - 14); c.lineTo(w - 80, d - 14); c.lineTo(w - 62, d + 14); c.lineTo(8, d + 14); c.fill(); c.save(); c.shadowColor = '#fff0c4'; c.shadowBlur = 16; c.fillStyle = '#fff6dc'; for (let x = 40; x < w - 100; x += 44) c.fillRect(x, d + 13, 27, 3); c.restore(); const li = c.createLinearGradient(0, d + 14, 0, u); li.addColorStop(0, 'rgba(255,238,190,.3)'); li.addColorStop(0.6, 'rgba(255,238,190,0)'); c.fillStyle = li; c.fillRect(30, d + 14, w - 120, u - d);
      for (let i = 0; i < 7; i++) { const x = 70 + i * 148; c.strokeStyle = '#9aa2b8'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, d - 12); c.lineTo(x, d - 44); c.stroke(); c.fillStyle = FAN[i % 6]; c.beginPath(); c.moveTo(x, d - 44); c.quadraticCurveTo(x + 14, d - 50, x + 28, d - 40); c.lineTo(x + 28, d - 27); c.quadraticCurveTo(x + 14, d - 36, x, d - 30); c.fill(); c.fillStyle = '#2a3042'; c.fillRect(x + 40, d + 14, 5, u - d); }
    }),
    bande: kachel(1500, 30, k, (c, w, h) => { c.fillStyle = '#070912'; c.fillRect(0, 0, w, h); c.font = '700 17px Geist'; c.textAlign = 'center'; c.textBaseline = 'middle'; [['ZERO DERBY', '#8bdc3f'], ['HAFER STATT HOFFNUNG', '#ffc83d'], ['DREIBEIN GLAUBT AN SICH', '#ff6ac0'], ['HAUSVORTEIL 0 %', '#4fc8ff'], ['PFERDE KÖNNEN NICHT RECHNEN', '#ff7a4a']].forEach(([t, f], i) => { c.fillStyle = c.shadowColor = f; c.shadowBlur = 12; c.fillText(t, 150 + i * 300, h / 2 + 1); }); }),
    sand: kachel(1200, unten, k, (c, w, h) => { const z = zufall(29), g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8a6440'); g.addColorStop(0.5, '#a17648'); g.addColorStop(1, '#6d4a2a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) { c.fillStyle = z() < 0.5 ? 'rgba(50,28,10,.2)' : 'rgba(255,222,165,.16)'; c.fillRect(z() * w, z() * h, 1 + z() * 4, 1 + z() * 1.4); }
      // Geharkte Rillen und Hufabdrücke
      for (let y = 5; y < h; y += 7) { c.strokeStyle = `rgba(60,34,14,${0.1 + z() * 0.12})`; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 60) c.lineTo(x, y + Math.sin((x / w) * TAU * 2 + y) * 1.6); c.stroke(); }
      for (let i = 0; i < 230; i++) { const x = 14 + z() * (w - 28), y = z() * h; c.fillStyle = 'rgba(48,26,10,.38)'; c.beginPath(); c.ellipse(x, y, 6.5, 3, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,220,160,.2)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y + 1, 6.5, 3, 0, 0.2, 2.9); c.stroke(); } }),
    rasen: kachel(700, 46, k, (c, w, h) => { const z = zufall(41); for (let i = 0; i < 2600; i++) { const x = z() * w, l = 9 + z() * 24, t = z(); c.strokeStyle = `hsl(${92 + z() * 28} ${45 + z() * 25}% ${9 + t * 20}%)`; c.lineWidth = 1.8; for (const X of [x, x - w, x + w]) { c.beginPath(); c.moveTo(X, h); c.quadraticCurveTo(X + 2, h - l * 0.6, X + (z() - 0.5) * 14, h - l); c.stroke(); } } }),
  };
}
const lege = (c, B, k, y, zug, h = k.h) => { const w = k.w * (h / k.h); for (let x = -(((zug % w) + w) % w); x < B; x += w - 0.5) c.drawImage(k.c, x, y, w, h); };

/** Alles hinter den Pferden. zug = Weg der Kamera in Bildpunkten, t = Zeit, jubel = die Menge tobt. */
export function hinten(c, B, H, oben, zug, t, jubel) {
  if (!satz || satz.H !== H || satz.oben !== oben) satz = baue(H, oben);
  const g = c.createLinearGradient(0, 0, 0, oben); g.addColorStop(0, '#0b0a2a'); g.addColorStop(0.5, '#43235f'); g.addColorStop(1, '#d0605a'); c.fillStyle = g; c.fillRect(0, 0, B, oben);
  c.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { c.globalAlpha = 0.25 + ((i * 7) % 10) / 16; c.fillRect((i * 197.3) % B, ((i * 61.7) % 100) / 100 * oben * 0.42, 1.5, 1.5); } c.globalAlpha = 1;
  const mx = B * 0.8 - zug * 0.008, my = oben * 0.2, mg = c.createRadialGradient(mx, my, 6, mx, my, 100); mg.addColorStop(0, 'rgba(255,240,214,.6)'); mg.addColorStop(1, 'rgba(255,200,170,0)'); c.fillStyle = mg; c.fillRect(mx - 100, my - 100, 200, 200); c.fillStyle = '#fff4de'; c.beginPath(); c.arc(mx, my, Math.min(20, oben * 0.11), 0, TAU); c.fill();
  lege(c, B, satz.huegel, 0, zug * 0.06); lege(c, B, satz.rang, jubel ? Math.abs(Math.sin(t * 11)) * -1.6 : 0, zug * 0.24);
  // Blitzlichter in der Menge
  if (jubel) for (let i = 0; i < 5; i++) { const q = Math.floor(t * 7) * 13.7 + i * 91.3, z = Math.sin(q) * 43758.5, u = z - Math.floor(z), v = (u * 97) % 1; c.globalAlpha = 1 - ((t * 7) % 1); const x = u * B, y = oben * (0.42 + v * 0.4), f = c.createRadialGradient(x, y, 0, x, y, 17); f.addColorStop(0, '#fff'); f.addColorStop(0.2, 'rgba(210,230,255,.7)'); f.addColorStop(1, 'rgba(180,210,255,0)'); c.fillStyle = f; c.fillRect(x - 17, y - 17, 34, 34); } c.globalAlpha = 1;
  lege(c, B, satz.sand, oben, zug); lege(c, B, satz.bande, oben - 30, zug * 0.9, 26);
  // Flutlicht auf dem Sand, zur Kamera hin dunkler
  c.save(); c.globalCompositeOperation = 'lighter'; for (let i = -1; i < 4; i++) { const x = i * 460 - ((zug * 0.24) % 460) + 200, l = c.createRadialGradient(x, oben, 0, x, oben, 330); l.addColorStop(0, 'rgba(255,225,160,.24)'); l.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = l; c.fillRect(x - 330, oben, 660, H - oben); } c.restore();
  const s = c.createLinearGradient(0, oben, 0, H); s.addColorStop(0, 'rgba(0,0,0,.26)'); s.addColorStop(0.12, 'rgba(0,0,0,.05)'); s.addColorStop(1, 'rgba(8,3,12,.5)'); c.fillStyle = s; c.fillRect(0, oben, B, H - oben);
  c.fillStyle = 'rgba(255,255,255,.95)'; c.fillRect(0, oben - 5, B, 3.5); for (let x = -((zug * 0.95) % 64); x < B; x += 64) c.fillRect(x, oben - 5, 3.5, 14);
}
/** Grashalme vor den Pferden, ziehen am schnellsten. */
export function vorne(c, B, H, zug) { if (satz) lege(c, B, satz.rasen, H - 34, zug * 1.5); }
