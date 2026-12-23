// Kleine Helfer für die Oberfläche.
import { kartenBild } from './karten.js';
import { ton } from './ton.js';
import { MAX_BET } from './odds.js';
export { ton };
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
const RANG = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Bube', 'Dame', 'König', 'Ass'];
const NAME = ['Kreuz', 'Karo', 'Herz', 'Pik'];
export const kartenName = (k) => `${NAME[Math.floor(k / 13)]} ${RANG[k % 13]}`;
/** neu: fliegt aus dem Schlitten auf den Tisch und dreht sich um. i verzögert, damit Karten nacheinander kommen. */
export function karte(k, { neu = false, i = 0, dreh = false } = {}) {
  if (neu) ton.karte(i * 0.14);
  return html`<div class="karte ${k == null ? 'zu' : ''} ${neu ? 'neu' : ''} ${dreh ? 'dreh' : ''}" style="--i:${i}" role="img" aria-label="${k == null ? 'Verdeckte Karte' : kartenName(k)}"><div><img src="${kartenBild(null)}" alt="" class="hinten">${k == null ? '' : html`<img src="${kartenBild(k)}" alt="" class="vorn">`}</div></div>`;
}
export const bild = (n, alt = '', art = '') => html`<img src="bilder/${n}.webp" alt="${alt}" class="${art}" loading="lazy" decoding="async" draggable="false">`;

/* ---------- Bewegung ---------- */
/** Ruft f(sekunden, dt) in jedem Bild auf, bis f false zurückgibt. Gibt eine Stopp-Funktion zurück. */
export function lauf(f) {
  let id, start, vor;
  const s = (t) => { start ??= t; const dt = Math.min(0.05, (t - (vor ?? t)) / 1000); vor = t; if (f((t - start) / 1000, dt) !== false) id = requestAnimationFrame(s); };
  id = requestAnimationFrame(s);
  return () => cancelAnimationFrame(id);
}
/** Leinwand in voller Schärfe, die mit ihrem Rahmen mitwächst. */
export function flaeche(cv, beiGroesse) {
  const c = cv.getContext('2d'), m = { c, b: 0, h: 0 };
  const o = new ResizeObserver(() => {
    const r = Math.min(2, devicePixelRatio || 1), b = cv.clientWidth, h = cv.clientHeight;
    if (!b || !h) return;
    cv.width = b * r; cv.height = h * r; c.setTransform(r, 0, 0, r, 0, 0); m.b = b; m.h = h; beiGroesse?.();
  });
  o.observe(cv); m.ende = () => o.disconnect();
  return m;
}

/* ---------- Einsatzfeld ---------- */
export function einsatzFeld(ctx) {
  const el = bau(html`<div class="einsatz">
    <label for="einsatz">Einsatz</label>
    <div class="feld"><input id="einsatz" inputmode="decimal" autocomplete="off"><span>€</span></div>
    <div class="schnell">
      <button type="button" data-x="0.5" aria-label="Einsatz halbieren">½</button>
      <button type="button" data-x="2" aria-label="Einsatz verdoppeln">2×</button>
      <button type="button" data-w></button>
      <button type="button" data-w></button>
      <button type="button" data-w="alles" class="alles">All-in</button>
    </div></div>`);
  const inp = $('input', el);
  const lies = () => {
    const s = inp.value.trim().replace(/\./g, '').replace(',', '.');
    return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(parseFloat(s) * 100) : NaN;
  };
  /** Die Schnellbeträge wachsen mit dem Kontostand. */
  const stufen = () => {
    const w = ctx.ich.bal >= 10_000_000_00 ? [1e6, 1e7] : ctx.ich.bal >= 100_000_00 ? [1e4, 1e5] : [100, 1000];
    $$('.schnell [data-w]', el).forEach((b, i) => { if (i < 2) { b.dataset.w = w[i]; b.textContent = w[i] >= 1e6 ? w[i] / 1e6 + ' Mio' : zahl(w[i]); } else b.textContent = ctx.ich.bal > MAX_BET ? 'Max' : 'All-in'; });
  };
  const setze = (c) => {
    c = Math.max(100, Math.min(c, MAX_BET, Math.max(ctx.ich.bal, 100)));
    inp.value = c % 100 ? komma(c / 100) : zahl(c / 100);
    merke('einsatz', c); stufen();
  };
  setze(+merke('einsatz') || 10_000);
  inp.onchange = () => { const c = lies(); if (Number.isFinite(c)) setze(c); };
  el.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    ton.chip();
    if (b.dataset.x) setze(Math.round((lies() || 100) * +b.dataset.x));
    else setze(b.dataset.w === 'alles' ? ctx.ich.bal : +b.dataset.w * 100);
    if (b.dataset.w === 'alles' && ctx.ich.bal <= MAX_BET) ctx.sage?.('allin');
  };
  return {
    el, setze,
    get cent() { const c = lies(); if (Number.isFinite(c)) merke('einsatz', c); return c; },
    sperre(x) { stufen(); $$('input,button', el).forEach((b) => (b.disabled = x)); },
  };
}

/* ---------- Chips ---------- */
/** Zeichnet die Chips passend zum Vermögen und gibt den gewählten zurück. */
export function chipReihe(el, ctx, chip) {
  const v = ctx.ich.bal + (ctx.ich.imSpiel || 0);
  const l = v >= 10_000_000_00 ? [1e3, 1e4, 1e5, 1e6, 1e7, 1e8] : v >= 250_000_00 ? [100, 1000, 5000, 25000, 1e5, 5e5] : [10, 100, 500, 1000, 5000, 25000];
  if (el.dataset.satz !== String(l)) {
    el.dataset.satz = l;
    el.innerHTML = l.map((c) => html`<button role="radio" class="chip c${c}" data-c="${c}">${c >= 1e6 ? c / 1e6 + 'M' : c >= 1000 ? c / 1000 + 'k' : c}</button>`).join('');
  }
  if (!l.includes(chip)) chip = l[1];
  $$('.chip', el).forEach((x) => x.setAttribute('aria-checked', +x.dataset.c === chip));
  return chip;
}
/** Warum diese Chips nicht gehen, oder nichts. */
export const zuViel = (summe, bal) => (summe > bal ? 'So viel Geld hast du nicht. Nimm einen kleineren Chip.' : summe > MAX_BET ? 'Mehr als 100.000.000 € pro Runde nimmt der Tisch nicht an.' : '');

/** Rückfrage im Spiel statt confirm(). */
export function frage(titel, text, knopf) {
  return new Promise((ok) => {
    const d = bau(html`<dialog><h2>${titel}</h2><p>${text}</p><form method="dialog"><button class="leise" value="">Abbrechen</button><button class="haupt" value="ja">${knopf}</button></form></dialog>`);
    document.body.append(d);
    d.onclose = () => { d.remove(); ok(d.returnValue === 'ja'); };
    d.showModal();
  });
}

/** Rundes Profilbild: Bild oder Anfangsbuchstabe in einer Farbe, die zum Namen gehört. */
export const avatar = ({ name, bild: b, krone }) => html`<span class="avatar ${b ? 'mitbild' : ''}" style="--h:${[...name].reduce((a, c) => (a * 31 + c.codePointAt(0)) % 360, 7)}" aria-hidden="true">${b ? bild(b) : name[0].toUpperCase()}${krone ? KRONE : ''}</span>`;
const KRONE = new Roh('<svg class="krone" viewBox="0 0 24 18"><path d="M2 16 1 4l6 5 5-8 5 8 6-5-1 12z"/></svg>');
