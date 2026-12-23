// Kleine Helfer für die Oberfläche.
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
class Roh { constructor(s) { this.s = s; } toString() { return this.s; } }
export const roh = (s) => new Roh(s);
const teil = (v) => (v == null || v === false ? '' : Array.isArray(v) ? v.map(teil).join('') : v instanceof Roh ? v.s : esc(v));
/** HTML-Vorlage: eingesetzte Werte werden immer maskiert, außer sie kommen selbst aus html`` oder roh(). */
export const html = (t, ...v) => new Roh(t.reduce((a, s, i) => a + s + (i < v.length ? teil(v[i]) : ''), ''));
export function bau(vorlage) {
  const t = document.createElement('template');
  t.innerHTML = String(vorlage).trim();
  return t.content.firstElementChild;
}
const f0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const f2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const zahl = (n) => f0.format(n);
export const komma = (n) => f2.format(n);
export const geld = (c) => (c % 100 ? f2.format(c / 100) : f0.format(c / 100)) + ' €';
export const plus = (c) => (c > 0 ? '+' : c < 0 ? '−' : '±') + geld(Math.abs(c));
export const warte = (ms) => new Promise((r) => setTimeout(r, ms));
export const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Dauer einer Animation, stark gekürzt bei reduzierter Bewegung. */
export const dauer = (ms) => (ruhig() ? Math.min(ms, 150) : ms);
export const datum = (t, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(t + 'T12:00:00Z').toLocaleDateString('de-DE', { ...o, timeZone: 'UTC' });
export function merke(k, v) {
  try { if (v === undefined) return localStorage.getItem('zero.' + k); localStorage.setItem('zero.' + k, v); } catch { return null; }
}

/* ---------- Spielkarten ---------- */
const RANG = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K', 'A'];
const FARBE = ['♣', '♦', '♥', '♠'];
const NAME = ['Kreuz', 'Karo', 'Herz', 'Pik'];
export function karte(k, { neu = false, i = 0 } = {}) {
  if (k == null) return html`<div class="karte zu ${neu ? 'neu' : ''}" style="--i:${i}" role="img" aria-label="Verdeckte Karte"></div>`;
  const f = Math.floor(k / 13), r = RANG[k % 13];
  return html`<div class="karte ${f === 1 || f === 2 ? 'rot' : ''} ${neu ? 'neu' : ''}" style="--i:${i}" role="img" aria-label="${NAME[f]} ${r}"><b>${r}</b><i>${FARBE[f]}&#xFE0E;</i></div>`;
}

/* ---------- Rad mit Segmenten (Glücksrad und Roulette) ---------- */
export function radSvg(felder, { r = 200, innen = 0, schrift = 18, text = 0.86 } = {}) {
  const n = felder.length, w = (2 * Math.PI) / n;
  const pt = (a, x) => `${(Math.sin(a) * x).toFixed(2)} ${(-Math.cos(a) * x).toFixed(2)}`;
  return roh(felder.map((f, i) => {
    const a = i * w - w / 2, b = a + w;
    return `<path d="M${pt(a, innen)}L${pt(a, r)}A${r} ${r} 0 0 1 ${pt(b, r)}L${pt(b, innen)}Z" fill="${f.farbe}"/>` +
      `<text transform="rotate(${(i * 360) / n}) translate(0 ${-r * text}) rotate(${f.quer ? 90 : 0})" fill="${f.tinte || '#f8eed9'}" font-size="${schrift}" text-anchor="middle" dominant-baseline="central">${esc(f.text)}</text>`;
  }).join(''));
}
/** Dreht el auf den Zielwinkel (Grad) mit einigen Umdrehungen und sanftem Auslauf. */
export async function drehe(el, ziel, umdrehungen, ms) {
  const von = el._w || 0;
  let diff = (ziel - von) % 360;
  if (umdrehungen > 0 && diff < 0) diff += 360;
  if (umdrehungen < 0 && diff > 0) diff -= 360;
  const nach = von + diff + umdrehungen * 360;
  el._w = nach;
  const a = el.animate([{ transform: `rotate(${von}deg)` }, { transform: `rotate(${nach}deg)` }], { duration: dauer(ms), easing: 'cubic-bezier(.12,.6,.16,1)', fill: 'forwards' });
  await a.finished.catch(() => {});
}

/* ---------- Töne ---------- */
let ac;
export const ton = {
  an: merke('ton') !== 'aus',
  schalte() { this.an = !this.an; merke('ton', this.an ? 'an' : 'aus'); },
  spiel(noten, typ = 'triangle', laut = 0.07) {
    if (!this.an) return;
    try {
      ac ||= new AudioContext();
      if (ac.state === 'suspended') ac.resume();
      for (const [hz, t, d] of noten) {
        const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
        o.type = typ; o.frequency.value = hz;
        g.gain.setValueAtTime(laut, s); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
        o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d);
      }
    } catch { /* ohne Ton geht es auch */ }
  },
  chip() { this.spiel([[1900, 0, 0.04], [2500, 0.03, 0.05]], 'square', 0.02); },
  tick() { this.spiel([[900, 0, 0.03]], 'square', 0.02); },
  gewinn() { this.spiel([[523, 0, 0.15], [659, 0.09, 0.15], [784, 0.18, 0.3]]); },
  gross() { this.spiel([[523, 0, 0.15], [659, 0.08, 0.15], [784, 0.16, 0.15], [1047, 0.24, 0.5], [1319, 0.34, 0.6]]); },
  verlust() { this.spiel([[220, 0, 0.2], [165, 0.14, 0.35]], 'sawtooth', 0.035); },
};

/* ---------- Einsatzfeld ---------- */
export function einsatzFeld(ctx) {
  const el = bau(html`<div class="einsatz">
    <label for="einsatz">Einsatz</label>
    <div class="feld"><input id="einsatz" inputmode="decimal" autocomplete="off"><span>€</span></div>
    <div class="schnell">
      <button type="button" data-x="0.5" aria-label="Einsatz halbieren">½</button>
      <button type="button" data-x="2" aria-label="Einsatz verdoppeln">2×</button>
      <button type="button" data-w="100">100</button>
      <button type="button" data-w="1000">1.000</button>
      <button type="button" data-w="alles" class="alles">All-in</button>
    </div></div>`);
  const inp = $('input', el);
  const lies = () => {
    const s = inp.value.trim().replace(/\./g, '').replace(',', '.');
    return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(parseFloat(s) * 100) : NaN;
  };
  const setze = (c) => {
    c = Math.max(100, Math.min(c, 100_000_000, Math.max(ctx.ich.bal, 100)));
    inp.value = c % 100 ? komma(c / 100) : zahl(c / 100);
    merke('einsatz', c);
  };
  setze(+merke('einsatz') || 10_000);
  inp.onchange = () => { const c = lies(); if (Number.isFinite(c)) setze(c); };
  el.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    ton.chip();
    if (b.dataset.x) setze(Math.round((lies() || 100) * +b.dataset.x));
    else setze(b.dataset.w === 'alles' ? ctx.ich.bal : +b.dataset.w * 100);
  };
  return {
    el, setze,
    get cent() { const c = lies(); if (Number.isFinite(c)) merke('einsatz', c); return c; },
    sperre(x) { $$('input,button', el).forEach((b) => (b.disabled = x)); },
  };
}

/** Rückfrage im Spiel statt confirm(). */
export function frage(titel, text, knopf) {
  return new Promise((ok) => {
    const d = bau(html`<dialog><h2>${titel}</h2><p>${text}</p><form method="dialog"><button class="leise" value="">Abbrechen</button><button class="haupt" value="ja">${knopf}</button></form></dialog>`);
    document.body.append(d);
    d.onclose = () => { d.remove(); ok(d.returnValue === 'ja'); };
    d.showModal();
  });
}
