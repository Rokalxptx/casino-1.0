// Alle Geräusche entstehen im Browser, es gibt keine Tondateien.
let ac, summe, hall, rausch;
const lies = (k) => { try { return localStorage.getItem('zero.' + k); } catch { return null; } };
const schreib = (k, v) => { try { localStorage.setItem('zero.' + k, v); } catch { /* gilt dann nur bis zum Neuladen */ } };

function an() {
  if (!ac) {
    ac = new AudioContext();
    // Kompressor am Ausgang, damit viele Töne auf einmal nicht übersteuern, und ein kleiner Raum für den Nachhall.
    const k = ac.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 5; k.connect(ac.destination);
    summe = ac.createGain(); summe.gain.value = ton.laut; summe.connect(k);
    const n = Math.floor(ac.sampleRate * 1.1), raum = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = raum.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    const f = ac.createConvolver(); f.buffer = raum; hall = ac.createGain(); hall.gain.value = 0.2; hall.connect(f).connect(summe);
    rausch = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const r = rausch.getChannelData(0); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume();
  return ac.currentTime;
}
/** Lautstärkeverlauf: kurz anschwellen, dann ausklingen. */
function huelle(t, d, laut, weich = 0.004) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(laut, t + weich); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g.connect(summe); g.connect(hall); return g; }
function wenn(f) { if (!ton.an || document.hidden) return; try { f(an()); } catch { /* ohne Ton geht es auch */ } }
/** Gefiltertes Rauschen, dessen Klangfarbe von hz nach bis gleitet. */
function wisch(t, d, hz, bis, laut, q = 1, typ = 'bandpass', weich = 0.004) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = rausch; s.loop = true;
  f.type = typ; f.Q.value = q; f.frequency.setValueAtTime(hz, t); f.frequency.exponentialRampToValueAtTime(bis, t + d);
  s.connect(f).connect(huelle(t, d, laut, weich)); s.start(t, Math.random()); s.stop(t + d);
}
/** Glocke: Ein zweiter Ton verstimmt den ersten, das klingt metallisch. */
function glocke(t, hz, d, laut) {
  const o = ac.createOscillator(), m = ac.createOscillator(), tiefe = ac.createGain();
  o.frequency.value = hz; m.frequency.value = hz * 3.01; tiefe.gain.setValueAtTime(hz * 1.6, t); tiefe.gain.exponentialRampToValueAtTime(1, t + d * 0.5);
  m.connect(tiefe).connect(o.frequency); o.connect(huelle(t, d, laut)); for (const x of [o, m]) { x.start(t); x.stop(t + d); }
}
function gleit(t, d, von, bis, laut, typ = 'sine') { const o = ac.createOscillator(); o.type = typ; o.frequency.setValueAtTime(von, t); o.frequency.exponentialRampToValueAtTime(bis, t + d); o.connect(huelle(t, d, laut)); o.start(t); o.stop(t + d); }

export const ton = {
  an: lies('ton') !== 'aus',
  laut: Math.min(1, Math.max(0.05, +(lies('laut') ?? 0.7) || 0.7)),
  schalte() { this.an = !this.an; schreib('ton', this.an ? 'an' : 'aus'); },
  stelle(x) { this.laut = x; schreib('laut', x); if (summe) summe.gain.value = x; },
  /** noten: [Hertz, Beginn, Dauer] in Sekunden */
  spiel(noten, typ = 'triangle', laut = 0.07) {
    wenn((t0) => {
      for (const [hz, t, d] of noten) {
        const o = ac.createOscillator(), h = huelle(t0 + t, d, laut * 1.3, Math.min(0.004, d / 4)); o.type = typ; o.frequency.value = hz;
        if (typ === 'square' || typ === 'sawtooth') { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(700, hz * 4); o.connect(f).connect(h); } else o.connect(h);
        o.start(t0 + t); o.stop(t0 + t + d);
      }
    });
  },
  chip() { wenn((t) => { for (const [s, l] of [[0, 1], [0.045, 0.6]]) { for (const hz of [2850, 4270, 6100]) gleit(t + s, 0.05, hz * (0.97 + Math.random() * 0.06), hz * 0.96, 0.035 * l); wisch(t + s, 0.02, 5200, 3000, 0.09 * l); } }); },
  karte(warte = 0) { wenn((t) => { wisch(t + warte, 0.11, 1400, 5200, 0.1, 0.8, 'bandpass', 0.03); wisch(t + warte + 0.09, 0.03, 900, 500, 0.12, 1.2); }); },
  tick() { wenn((t) => { wisch(t, 0.018, 3200, 2200, 0.14, 2); }); },
  gewinn() { wenn((t) => [523, 659, 784, 1047].forEach((hz, i) => glocke(t + i * 0.075, hz, 0.55, 0.075))); },
  gross() {
    wenn((t) => {
      [523, 659, 784, 1047, 1319, 1568].forEach((hz, i) => glocke(t + i * 0.085, hz, 1.1, 0.08));
      [262, 330, 392].forEach((hz) => gleit(t + 0.5, 1.3, hz, hz, 0.035, 'triangle'));
      for (let i = 0; i < 26; i++) glocke(t + 0.35 + Math.random() * 1.7, 2400 + Math.random() * 2600, 0.16, 0.016); // Münzregen
    });
  },
  verlust() { wenn((t) => { gleit(t, 0.24, 247, 208, 0.075, 'triangle'); gleit(t + 0.17, 0.5, 196, 139, 0.085, 'triangle'); }); },
  knall(laut = 1) { wenn((t) => { wisch(t, 1.1, 1900, 70, 0.55 * laut, 0.4, 'lowpass', 0.002); gleit(t, 0.7, 120, 32, 0.4 * laut); wisch(t, 0.07, 5000, 1500, 0.25 * laut); }); },
  jubel(laut = 1) { wenn((t) => { wisch(t, 2.2, 750, 1150, 0.2 * laut, 0.7, 'bandpass', 0.35); wisch(t, 1.8, 1900, 1500, 0.09 * laut, 1.4, 'bandpass', 0.25); for (let i = 0; i < 22; i++) wisch(t + 0.2 + Math.random() * 1.5, 0.03, 1500 + Math.random() * 900, 1100, 0.07 * laut, 1.5); }); },
  zisch(d = 0.35) { wenn((t) => wisch(t, d, 500, 3200, 0.13, 0.9, 'bandpass', d * 0.5)); },
};
