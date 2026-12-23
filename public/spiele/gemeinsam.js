// Umschalter „Allein / Mit allen“ für Spiele, bei denen ein Ergebnis für alle fällt: Uhr, Mitspieler, Wetten und Ablauf der Runde.
import { $, $$, avatar, bau, dauer, geld, html, merke, plus, ton, warte } from '../ui.js';

/** Zufall mit festem Startwert: So sehen alle denselben Verlauf. */
export const wuerfler = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/**
 * o.knopf     der große Knopf, o.vor: davor kommt der Umschalter, o.nach: danach kommen die Mitspieler
 * o.wette()   [Einsatz in Cent, Daten für den Server], oder null, solange nichts gewählt ist
 * o.text(w)   die Wette eines Spielers in wenigen Worten
 * o.orte(w)   Felder, auf denen die Köpfe der anderen liegen
 * o.nimm(w)   zeigt die eigene stehende Wette an
 * o.zeige()   malt das Spiel neu, ruft am Ende g.male() auf
 * o.zeig(r)   spielt die Runde ab und gibt die Überschrift für die Meldung zurück, oder nichts, wenn das Spiel verlassen wurde
 */
export function gemeinsam(el, ctx, spiel, o) {
  const d = () => ctx.ich.gem[spiel], drin = () => d().e.find((p) => p.id === ctx.ich.id), schluessel = 'mit-' + spiel;
  let alle = !!d().e.length || merke(schluessel) === 'alle', laeuft = false, weg = false, start = 0, schickt = false;
  const wahl = bau(html`<div class="wahl tischwahl" role="radiogroup" aria-label="Allein oder mit allen"><button type="button" role="radio" data-gm="">Allein</button><button type="button" role="radio" data-gm="alle">Mit allen <i></i></button></div>`);
  const uhr = bau(html`<p class="startuhr" hidden></p>`), leute = bau(html`<ul class="leute" hidden></ul>`), wegda = bau(html`<button type="button" class="leise wegda" hidden>Einsatz zurücknehmen</button>`);
  o.vor.before(wahl); o.nach.after(wegda, leute); $('.buehne', el).append(uhr);
  const zeile = (p, betrag, art = '') => html`<li class="${p.id === ctx.ich.id ? 'ich' : ''} ${art}">${avatar(p)}<span><b>${p.name}</b><small>${o.text(p.w)}${p.bereit ? ', bereit' : ''}</small></span><em class="${art === 'sieger' ? 'plus' : art === 'raus' ? 'minus' : ''}">${betrag}</em></li>`;
  function koepfe(l) {
    $$('.fremd', el).forEach((x) => x.remove()); if (!o.orte) return;
    const m = new Map(); for (const p of l) if (p.id !== ctx.ich.id) for (const z of o.orte(p.w)) if (z) m.set(z, [...(m.get(z) || []), p]);
    for (const [z, ps] of m) z.append(bau(html`<span class="fremd">${ps.slice(0, 3).map(avatar)}${ps.length > 3 ? html`<b>+${ps.length - 3}</b>` : ''}</span>`));
  }
  function ticke() {
    const s = start && alle && !laeuft ? Math.max(0, Math.ceil((start - performance.now()) / 1000)) : null; uhr.hidden = s == null; if (s == null) return;
    const t = s ? `Los geht es in ${s} s` : 'Gleich geht es los'; if (uhr.textContent !== t) { uhr.textContent = t; if (s && s <= 3) ton.tick(); }
  }
  const takt = setInterval(ticke, 250);
  const g = {
    get alle() { return alle; },
    /** Keine Runde für alle auf dem Schirm, und auch keine eigene. */
    get laeuft() { return laeuft; },
    /** Steht die eigene Wette schon, lässt sich nichts mehr ändern. */
    get zu() { return laeuft || schickt || (alle && !!drin()); },
    drin,
    /** Beschriftet Knopf, Uhr und Mitspieler. allein: Es läuft gerade eine eigene Runde. */
    male(allein = false) {
      $$('button', wahl).forEach((b) => { b.setAttribute('aria-checked', !!b.dataset.gm === alle); b.disabled = laeuft || allein; }); $('i', wahl).textContent = d().e.length || '';
      leute.hidden = !alle; if (!alle || laeuft) { wegda.hidden = true; if (!alle) { uhr.hidden = true; koepfe([]); } return; }
      const { e, rest } = d(), ich = drin(); start = rest == null ? 0 : performance.now() + rest;
      leute.innerHTML = e.length ? e.map((p) => zeile(p, geld(p.cent))).join('') : '<li class="leer">Noch keiner dabei. Der erste Einsatz startet die Uhr.</li>';
      const w = ich ? null : o.wette(), k = o.knopf; wegda.hidden = !ich;
      k.disabled = schickt || (ich ? ich.bereit : !w); k.textContent = ich ? (ich.bereit ? 'Warte auf die anderen' : e.length > 1 ? 'Ich bin bereit' : 'Sofort starten') : w ? (Number.isFinite(w[0]) ? `${geld(w[0])} setzen` : 'Setzen') : o.leer || 'Setz erst etwas';
      koepfe(e); ticke();
    },
    /** Ein Tipp auf den großen Knopf. Gibt false zurück, wenn allein gespielt wird. */
    los() {
      if (!alle) return false; if (laeuft || schickt) return true;
      const ich = drin(), w = ich ? null : o.wette(); if (!ich && !w) return true;
      schickt = true; (async () => {
        const r = ich ? await ctx.zug('gem.bereit', { spiel }) : await ctx.zug('gem.rein', { spiel, nr: d().nr, ...w[1] }, w[0]);
        schickt = false; if (r && !ich) ton.chip(); if (weg) return; if (!laeuft) { ctx.zeigeGeld(); g.neu(); }
      })(); o.zeige(); return true;
    },
    neu() { if (laeuft) return; const ich = alle && drin(); if (ich) o.nimm(ich.w, ich.cent); o.zeige(); },
    async runde(r) {
      laeuft = true; start = 0; ticke(); if (r.mein) { const w = r.teile.find((p) => p.id === ctx.ich.id); o.nimm(w.w, w.cent); }
      o.knopf.disabled = true; o.knopf.textContent = 'Läuft für alle'; o.zeige(); koepfe(r.teile); leute.innerHTML = r.teile.map((p) => zeile(p, geld(p.cent))).join('');
      const titel = await o.zeig(r); if (weg || titel == null) return;
      leute.innerHTML = [...r.teile].sort((a, b) => b.zurueck - b.cent - (a.zurueck - a.cent)).map((p) => zeile(p, plus(p.zurueck - p.cent), p.zurueck > p.cent ? 'sieger' : p.zurueck < p.cent ? 'raus' : '')).join('');
      if (r.mein) ctx.fertig(r.mein, titel); else ton.gewinn();
      o.knopf.textContent = 'Nächste Runde gleich'; await warte(dauer(2800)); if (weg) return; laeuft = false; o.danach?.(); g.neu();
    },
    ende() { weg = true; clearInterval(takt); },
  };
  wegda.onclick = async (ev) => { ev.stopPropagation(); wegda.disabled = true; await ctx.zug('gem.raus', { spiel }); wegda.disabled = false; if (!weg && !laeuft) { ctx.zeigeGeld(); o.danach?.(); g.neu(); } };
  wahl.onclick = (ev) => {
    ev.stopPropagation(); const b = ev.target.closest('button'); if (!b || b.disabled || !!b.dataset.gm === alle) return;
    if (alle && drin()) return ctx.meldung('Nimm erst deinen Einsatz zurück.');
    $('.autoknopf[aria-pressed=true]', el.closest('.spielseite'))?.click(); alle = !alle; merke(schluessel, alle ? 'alle' : 'allein'); ton.chip(); o.danach?.(); g.neu();
  };
  return g;
}
