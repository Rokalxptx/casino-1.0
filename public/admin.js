// Admin-Bereich: alle Konten ansehen, Geld geben und abziehen, Passwörter zurücksetzen. Der Server prüft jede Anfrage selbst.
import { $, avatar, bau, frage, geld, html, plus, ton, zahl } from './ui.js';
import { flurfunk } from './sprueche.js';

const lies = (s) => { s = s.trim().replace(/\./g, '').replace(',', '.'); return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(parseFloat(s) * 100) : NaN; };
export function adminSeite(haupt, { api, ctx, uhrzeit, titel, SPIELE }) {
  let daten = null, auf = '', suche = '', betrag = '1.000', weg = false, zeit = 0;
  const el = bau(html`<div class="verwaltung"><header><div><h1>Admin</h1><p>Alles, was du hier tust, steht rot im Flurfunk. Für jeden sichtbar.</p></div><input class="suche" type="search" placeholder="Spieler suchen" aria-label="Spieler suchen"></header><div class="konten"></div><section class="protokoll"><h2>Protokoll</h2><ol></ol></section></div>`);
  haupt.append(el);
  const konto = (p) => html`<details name="konto" data-id="${p.id}" ${p.id === auf ? 'open' : ''}><summary>${avatar(p)}<span><b>${p.name}${daten.da.includes(p.id) ? html` <i class="anwesend" title="Online"></i>` : ''}</b><small>${p.admin ? 'Dein Admin-Konto' : `${p.chef ? 'Chef, ' : ''}${titel(p.stufe)}, Level ${p.stufe}`}</small></span><b>${geld(p.bal)}</b></summary>
    <div class="innen"><form><label>Betrag in Euro<input name="b" inputmode="decimal" autocomplete="off" value="${betrag}"></label><button class="haupt" value="1">Geben</button><button class="leise gefahr" value="-1">Abziehen</button><div class="schnell">${[1000, 10000, 100000, 1000000].map((x) => html`<button type="button" data-b="${zahl(x)}">${zahl(x)} €</button>`)}<button type="button" data-b="${geld(p.bal).replace(' €', '')}">Alles</button></div></form>
    <dl>${[['Im Spiel', geld(p.imSpiel)], ['Diese Woche', plus(p.woche)], ['Runden', zahl(p.runden)], ['Bester Gewinn', geld(p.best || 0)], ['Skins', p.skins], ['Erfolge', p.erfolge], ['Dabei seit', new Date(p.seit + 'T12:00:00Z').toLocaleDateString('de-DE')]].map(([t, v]) => html`<div><dt>${t}</dt><dd>${v}</dd></div>`)}</dl>
    ${p.letzte.length ? html`<ul class="runden">${p.letzte.slice(0, 8).map((x) => html`<li>${SPIELE[x.s]?.t || x.s} <span class="${x.n < 0 ? 'minus' : 'plus'}">${plus(x.n)}</span></li>`)}</ul>` : ''}
    ${p.admin ? '' : html`<div class="tun"><button class="leise" data-tun="passwort">Neues Passwort</button>${p.chef ? '' : html`<button class="leise" data-tun="chef">Zum Chef machen</button>`}<button class="leise gefahr" data-tun="loeschen">Konto löschen</button></div>`}</div></details>`;
  function zeige() {
    const l = daten.spieler.filter((p) => p.name.toLowerCase().includes(suche.toLowerCase()));
    $('.konten', el).innerHTML = l.length ? l.map(konto).join('') : '<p>Niemand mit diesem Namen.</p>';
    $('.protokoll ol', el).innerHTML = daten.protokoll.length ? daten.protokoll.map((m) => html`<li><span>${flurfunk(m, geld)}${m.art === 'runde' ? `: ${plus(m.cent)}` : ''}</span><time>${uhrzeit(m.t)}</time></li>`).join('') : '<li class="leer">Noch nichts passiert.</li>';
  }
  async function hole() { try { const d = await api.ruf('admin'); if (weg) return; daten = d; zeige(); } catch (x) { ctx.meldung(x.message); } }
  const tu = async (d) => { try { const a = await api.ruf('admin', d); ton.chip(); await hole(); return a; } catch (x) { ctx.meldung(x.message); return null; } };
  $('.suche', el).oninput = (e) => { suche = e.target.value; if (daten) zeige(); };
  el.addEventListener('toggle', (e) => { if (e.target.open) { if (auf !== e.target.dataset.id) $(`details[data-id="${auf}"]`, el)?.removeAttribute('open'); auf = e.target.dataset.id; } else if (auf === e.target.dataset.id) auf = ''; }, true);
  el.addEventListener('input', (e) => { if (e.target.name === 'b') betrag = e.target.value; });
  const von = (x) => daten.spieler.find((p) => p.id === x.closest('details').dataset.id);
  el.onsubmit = async (e) => {
    e.preventDefault(); const p = von(e.target), c = lies(betrag = e.target.b.value), a = await tu({ tun: 'geld', id: p.id, cent: c * +(e.submitter?.value || 1) });
    if (a) ctx.meldung(`${p.name}: ${plus(a.cent)}`);
  };
  el.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.b) { e.preventDefault(); betrag = b.closest('form').b.value = b.dataset.b; return; }
    const { tun } = b.dataset; if (!tun) return; const { id, name } = von(b);
    const ok = await (tun === 'loeschen' ? frage(`${name} löschen?`, 'Konto, Geld und Skins sind dann endgültig weg.', 'Löschen') : tun === 'chef' ? frage(`${name} zum Chef machen?`, 'Der bisherige Chef ist danach ein normaler Spieler.', 'Zum Chef machen') : frage(`Neues Passwort für ${name}?`, 'Das alte gilt dann nicht mehr und alle Geräte werden abgemeldet.', 'Neues Passwort'));
    if (!ok) return; const a = await tu({ tun, id });
    if (a?.neu) await frage(`Passwort für ${name}`, `Das neue Passwort lautet: ${a.neu}. Gib es ${name} weiter, danach lässt es sich im Profil ändern.`, 'Notiert');
  };
  hole();
  // Kommt etwas Neues herein, nachladen, aber nicht mitten im Tippen.
  return { neu() { clearTimeout(zeit); zeit = setTimeout(() => { if (!weg && !el.contains(document.activeElement)) hole(); }, 600); }, ende() { weg = true; clearTimeout(zeit); } };
}
