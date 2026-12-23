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
/** Runde Beträge in Cent, durch die Plus, Minus und Regler laufen: 1, 2, 5, 10 € und so weiter. */
export const LEITER = [...Array.from({ length: 8 }, (_, i) => [1, 2, 5].map((x) => x * 10 ** (i + 2))).flat(), MAX_BET];
/** mal(): So oft wird der Betrag auf einmal gesetzt (Bälle bei Plinko). */
export function einsatzFeld(ctx, mal = () => 1) {
  const el = bau(html`<div class="einsatz">
    <label for="einsatz">Einsatz</label>
    <div class="feld"><button type="button" data-s="-1" aria-label="Weniger setzen">−</button><span class="wert"><input id="einsatz" inputmode="decimal" autocomplete="off"><i>€</i></span><button type="button" data-s="1" aria-label="Mehr setzen">+</button></div>
    <input type="range" class="zug" min="0" step="1" aria-label="Einsatz schieben">
    <div class="schnell">
      <button type="button" data-x="0.5" aria-label="Einsatz halbieren">Hälfte</button>
      <button type="button" data-x="2" aria-label="Einsatz verdoppeln">Doppelt</button>
      <button type="button" data-w="alles" class="alles">All-in</button>
    </div><p class="bleibt"></p></div>`);
  const inp = $('input', el), zug = $('.zug', el);
  const lies = () => {
    const s = inp.value.trim().replace(/\./g, '').replace(',', '.');
    return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(parseFloat(s) * 100) : NaN;
  };
  const oben = () => Math.max(100, Math.min(Math.floor(ctx.ich.bal / mal()), MAX_BET));
  /** Alle Stufen, die das Konto hergibt. Die letzte ist immer alles. */
  const stufen = () => [...LEITER.filter((x) => x < oben()), oben()];
  const zeige = () => {
    const c = lies(), l = stufen(), i = l.findLastIndex((x) => x <= c), voll = c >= oben();
    inp.style.width = `${Math.max(1, inp.value.length) + 0.4}ch`; inp.classList.toggle('lang', inp.value.length > 9);
    zug.max = l.length - 1; zug.value = Math.max(0, i); zug.style.setProperty('--p', `${(Math.max(0, i) / Math.max(1, l.length - 1)) * 100}%`); zug.setAttribute('aria-valuetext', geld(c || 0));
    $('.alles', el).textContent = ctx.ich.bal / mal() > MAX_BET ? 'Maximum' : 'All-in'; $('.alles', el).setAttribute('aria-pressed', voll);
    const rest = ctx.ich.bal - c * mal(), p = $('.bleibt', el);
    p.textContent = !Number.isFinite(c) ? 'Gib einen Betrag ein, zum Beispiel 50.' : rest < 0 ? `Dafür fehlen dir ${geld(-rest)}.` : rest < 100 ? 'Das ist alles, was du hast.' : `Danach bleiben dir ${geld(rest)}.`;
    p.classList.toggle('knapp', !(rest >= ctx.ich.bal / 2));
  };
  const setze = (c) => {
    c = Math.max(100, Math.min(c, oben()));
    inp.value = c % 100 ? komma(c / 100) : zahl(c / 100);
    merke('einsatz', c); zeige();
  };
  setze(+merke('einsatz') || 10_000);
  inp.oninput = zeige;
  inp.onfocus = () => inp.select();
  inp.onkeydown = (e) => { const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); schritt(d); } };
  inp.onchange = () => { const c = lies(); if (Number.isFinite(c)) setze(c); };
  zug.oninput = () => { ton.tick(); setze(stufen()[zug.value]); };
  function schritt(d) { const c = lies() || 100, l = stufen(); setze(d > 0 ? l.find((x) => x > c) ?? l.at(-1) : l.findLast((x) => x < c) ?? 100); }
  // Gedrückt halten läuft durch die Stufen weiter.
  let halten; const los = () => clearTimeout(halten);
  el.onpointerdown = (e) => { const b = e.target.closest('[data-s]'); los(); if (!b || b.disabled) return; const f = () => { if (b.disabled || !b.isConnected) return; schritt(+b.dataset.s); ton.tick(); halten = setTimeout(f, 110); }; halten = setTimeout(f, 420); };
  el.onpointerup = el.onpointerleave = el.onpointercancel = los;
  el.onclick = (e) => {
    if (e.target.closest('.wert')) inp.focus();
    const b = e.target.closest('button');
    if (!b) return;
    ton.chip();
    if (b.dataset.s) schritt(+b.dataset.s);
    else if (b.dataset.x) setze(Math.round((lies() || 100) * +b.dataset.x));
    else { setze(oben()); if (ctx.ich.bal <= MAX_BET) ctx.sage?.('allin'); }
  };
  return {
    el, setze, neu: () => { const c = lies(); if (c > oben()) setze(oben()); else zeige(); },
    get cent() { const c = lies(); if (Number.isFinite(c)) merke('einsatz', c); return c; },
    sperre(x) { if (!x) zeige(); $$('input,button', el).forEach((b) => (b.disabled = x)); el.classList.toggle('zu', x); },
  };
}

/* ---------- Chips ---------- */
/** Zeichnet die Chips passend zum Vermögen und gibt den gewählten zurück. */
export function chipReihe(el, ctx, chip, max = MAX_BET) {
  const v = ctx.ich.bal + (ctx.ich.imSpiel || 0);
  const l = v >= MAX_BET && max > MAX_BET ? [1e4, 1e5, 1e6, 1e7, 1e8, 1e9] : v >= 10_000_000_00 ? [1e3, 1e4, 1e5, 1e6, 1e7, 1e8] : v >= 250_000_00 ? [100, 1000, 5000, 25000, 1e5, 5e5] : v >= 25_000_00 ? [10, 100, 500, 1000, 5000, 25000] : v >= 1_000_00 ? [10, 50, 100, 500, 1000, 5000] : [1, 5, 10, 50, 100, 500];
  if (el.dataset.satz !== String(l)) {
    el.dataset.satz = l;
    el.innerHTML = l.map((c) => html`<button role="radio" class="chip c${c}" data-c="${c}">${c >= 1e9 ? c / 1e9 + ' Mrd' : c >= 1e6 ? c / 1e6 + 'M' : c >= 1000 ? c / 1000 + 'k' : c}</button>`).join('');
  }
  if (!l.includes(chip)) chip = l[2];
  $$('.chip', el).forEach((x) => { x.setAttribute('aria-checked', +x.dataset.c === chip); x.classList.toggle('teuer', +x.dataset.c * 100 > ctx.ich.bal); });
  const s = $('.jetipp', el.parentElement); if (s) s.innerHTML = html`Jeder Tipp auf ein Feld setzt <b>${geld(chip * 100)}</b>`;
  return chip;
}
const ZEICHEN = { zurueck: ['Zurück', 'M9 7 4.5 11.5 9 16M5 11.500h9a5 5 0 0 1 0 10h-3'], leer: ['Leeren', 'M6 6l12 12M18 6 6 18'], doppelt: ['Doppelt', 'M4.500 9.200a3.100 3.100 0 1 1 5.500 2L4.500 17.500h6.200M14 11l5.500 6M19.500 11 14 17'], nochmal: ['Wie eben', 'M19 12a7 7 0 1 1-2.200-5.100M19 4v4.500h-4.500'] };
/** Leiste zum Setzen: Chips, was ein Tipp kostet, Werkzeuge und der große Knopf. Bleibt am Handy immer in Reichweite. */
export const setzLeiste = (los, text, tun = ['zurueck', 'leer', 'doppelt', 'nochmal']) => html`<div class="setzleiste"><div class="chips" role="radiogroup" aria-label="Chip wählen"></div><p class="jetipp"></p><div class="knoepfe" style="--n:${tun.length}">${tun.map((t) => html`<button class="leise werkzeug" data-t="${t}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ZEICHEN[t][1]}"/></svg><span>${ZEICHEN[t][0]}</span></button>`)}<button class="haupt" data-t="${los}">${text}</button></div></div>`;
/** Umschalter: nur die einfachen Felder (Klasse leicht) oder alle. Liegt schon ein Chip auf einem anderen Feld, bleibt alles offen. */
export function einfach(el, wo, belegt) {
  const t = $('.tisch', el), w = bau(html`<div class="wahl einfachwahl" role="radiogroup" aria-label="Welche Wetten?"><button role="radio" data-e="1">Einfach</button><button role="radio" data-e="">Alle Wetten</button></div>`);
  const mal = () => { const an = merke('einfach') !== 'nein' && !belegt().some((k) => !$(`.z[data-k="${k}"]`, el)?.classList.contains('leicht')); t.classList.toggle('einfach', an); $$('button', w).forEach((b) => b.setAttribute('aria-checked', !!b.dataset.e === an)); };
  wo.before(w); w.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); ton.chip(); merke('einfach', b.dataset.e ? 'ja' : 'nein'); mal(); if (b.dataset.e && !t.classList.contains('einfach')) w.classList.add('nein'); setTimeout(() => w.classList.remove('nein'), 400); };
  mal(); return mal;
}
/** Warum diese Chips nicht gehen, oder nichts. */
export const zuViel = (summe, bal, max = MAX_BET) => (summe > bal ? 'So viel Geld hast du nicht. Nimm einen kleineren Chip.' : summe > max ? `Mehr als ${zahl(max / 100)} € pro Runde nimmt der Tisch nicht an.` : '');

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
