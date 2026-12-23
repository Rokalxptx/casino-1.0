import { $, $$, bau, html, roh, dauer, geld, komma, ton } from '../ui.js';
import { KISTEN, KISTE_CHANCE, KISTE_STUFE } from '../odds.js';

const STUFE = ['Gewöhnlich', 'Selten', 'Episch', 'Legendär', 'Messer & Handschuhe'];
const FARBE = ['#4b69ff', '#8847ff', '#d32ce6', '#eb4b4b', '#ffd34d'];
// Name, Umriss, zwei Farben der Lackierung
const DINGE = {
  hinterhof: [['Pistole | Kaugummi', 'pistole', '#e58fb0', '#a8496f'], ['MP | Gaffa-Tape', 'mp', '#a7a7a7', '#5d5d5d'], ['Schrotflinte | Rostlaube', 'gewehr', '#b0622b', '#6e3512'], ['Pistole | Pfandflasche', 'pistole', '#58b368', '#1e6b36'], ['MP | Currywurst', 'mp', '#d9502a', '#f2c14e'], ['Sturmgewehr | Graffiti', 'gewehr', '#3bc4c9', '#d94d9b'], ['Scharfschütze | Taubenschiss', 'sniper', '#8b98a5', '#f0f0e8'], ['Sturmgewehr | Shisha-Nebel', 'gewehr', '#7a55c9', '#54c7a2'], ['Scharfschütze | Dönerspieß', 'sniper', '#b5712e', '#e8c07a'], ['Klappmesser | Kellerfund', 'messer', '#c98a4a', '#e8e2d5'], ['Handschuhe | Türsteher', 'hand', '#2f2f38', '#c8202f']],
  neon: [['Pistole | Leuchtreklame', 'pistole', '#29e0d0', '#0d5e6b'], ['MP | Spätkauf', 'mp', '#ff7ac1', '#53256b'], ['Sturmgewehr | Laserpointer', 'gewehr', '#e0344f', '#4a1020'], ['MP | Glühwürmchen', 'mp', '#c7f04a', '#3e6b12'], ['Pistole | Arcade', 'pistole', '#ffb02e', '#6b32c9'], ['Scharfschütze | Nachtbus', 'sniper', '#3d6bff', '#ffd34d'], ['Sturmgewehr | Synthwave', 'gewehr', '#ff4fa3', '#3d3bd6'], ['Scharfschütze | Polarlicht', 'sniper', '#35d6a0', '#5a3dd6'], ['Sturmgewehr | Kurzschluss', 'gewehr', '#ffe14d', '#1f1f2b'], ['Karambit | Stromschlag', 'messer', '#29c7ff', '#f3ff8a'], ['Handschuhe | Neonjäger', 'hand', '#ff3f8e', '#22e0c8']],
  tresor: [['Pistole | Schließfach', 'pistole', '#9aa3ad', '#4c545e'], ['MP | Nadelstreifen', 'mp', '#2f3a52', '#c9d2e3'], ['Sturmgewehr | Alarmanlage', 'gewehr', '#c8202f', '#2b2b33'], ['Pistole | Goldzahn', 'pistole', '#e8b44a', '#7a4a10'], ['Scharfschütze | Panzerglas', 'sniper', '#8fd3e8', '#2f6b80'], ['Sturmgewehr | Schwarzgeld', 'gewehr', '#1d3a2a', '#7fd08f'], ['MP | Diamantraub', 'mp', '#d5f3ff', '#4a9ec4'], ['Scharfschütze | Börsencrash', 'sniper', '#0f6b41', '#e0344f'], ['Sturmgewehr | Goldbarren', 'gewehr', '#ffd34d', '#a86a14'], ['Butterfly | Steueroase', 'messer', '#e8b44a', '#54c7a2'], ['Handschuhe | Tresorknacker', 'hand', '#101014', '#e8b44a']],
  drachen: [['Pistole | Eierschale', 'pistole', '#eadfc8', '#a89a7a'], ['MP | Schuppe', 'mp', '#3f8f5f', '#1a4a2e'], ['Sturmgewehr | Asche', 'gewehr', '#6b6470', '#c25312'], ['Scharfschütze | Lavastrom', 'sniper', '#ff6a1f', '#3a1210'], ['Pistole | Drachenauge', 'pistole', '#ffd34d', '#1f6b2e'], ['MP | Feueratem', 'mp', '#ff4b1f', '#ffd34d'], ['Sturmgewehr | Eisdrache', 'gewehr', '#a5e8ff', '#2f5fc9'], ['Scharfschütze | Hortwächter', 'sniper', '#c8202f', '#ffd34d'], ['Sturmgewehr | Urdrache', 'gewehr', '#8a1020', '#f2a93b'], ['Karambit | Drachenzahn', 'messer', '#f5efe0', '#c8202f'], ['Handschuhe | Drachenhaut', 'hand', '#1f7a4a', '#ffd34d']],
};
const FORM = {
  pistole: (a, b) => `<path d="M22 20h66v16H60l-3 7H44l-5 22H22l7-29h-7z" fill="${a}"/><path d="M22 20h66v7H22zM29 45l-5 20h15l4-20z" fill="${b}"/><path d="M44 36h13v7H45z" fill="none" stroke="#0008" stroke-width="2"/>`,
  mp: (a, b) => `<path d="M12 24h74v14H64l3 26H54l-4-26H38l-4 14H23l4-14H12z" fill="${a}"/><path d="M12 24h50v6H12zM55 44h10l2 20H56z" fill="${b}"/><path d="M86 28h14v5H86z" fill="#2b2833"/>`,
  gewehr: (a, b) => `<path d="M4 28l22-3h58v12H70l6 22-11 3-9-25H44l-4 14H30l4-14H22L4 44z" fill="${a}"/><path d="M26 25h34v5H24zM4 28l16-2v14L4 44zM62 40l6 21 8-2-6-19z" fill="${b}"/><path d="M84 28h28v5H84zM94 20h4v8h-4z" fill="#2b2833"/>`,
  sniper: (a, b) => `<path d="M2 32l24-3h46v11H42l-4 13H28l4-13H20L4 48z" fill="${a}"/><path d="M2 32l16-2v11L4 48zM46 29h26v5H44z" fill="${b}"/><path d="M72 32h46v4H72zM34 15h32v8H34zM40 23h4v6h-4zM56 23h4v6h-4z" fill="#2b2833"/>`,
  messer: (a, b) => `<path d="M46 40C62 14 92 8 112 16 92 20 74 32 60 50z" fill="${b}"/><path d="M48 38c14-20 34-28 60-23-26 0-42 12-54 28z" fill="#fff9"/><path d="M46 37l17 15-32 20c-10 4-16-6-10-13z" fill="${a}"/><circle cx="28" cy="63" r="4" fill="#0006"/>`,
  hand: (a, b) => `<path d="M40 70V44L30 34c-4-5 3-11 8-7l8 7V14c0-6 8-6 9 0v14-20c0-6 9-6 9 0v20-17c0-6 9-6 9 0v20-12c0-6 8-6 8 0v34l-6 17z" fill="${a}"/><path d="M40 60h37l-2 12H40zM55 34h18l3 10H51z" fill="${b}"/>`,
};
const bildDing = ([, f, a, b]) => roh(`<svg viewBox="0 0 120 80" aria-hidden="true">${FORM[f](a, b)}</svg>`);
const KARTONFARBE = { hinterhof: '#6b7360', neon: '#b8327e', tresor: '#5a6675', drachen: '#a32a16' };
const kistenBild = (k) => roh(`<svg viewBox="0 0 120 84" aria-hidden="true"><path d="M12 24L28 8h64l16 16z" fill="${KARTONFARBE[k]}"/><path d="M12 24L28 8h64l16 16z" fill="#fff3"/><rect x="12" y="24" width="96" height="52" rx="4" fill="${KARTONFARBE[k]}"/><path d="M12 42h96M30 24v52M90 24v52" stroke="#0005" stroke-width="4"/><rect x="49" y="34" width="22" height="18" rx="3" fill="#e8b44a"/><circle cx="60" cy="41" r="3" fill="#331505"/><path d="M60 41v7" stroke="#331505" stroke-width="3"/></svg>`);

export default function (el, ctx) {
  let kiste = 'hinterhof', dreht = false;
  el.append(bau(html`<div class="kisten"><div class="buehne filz nacht"><div class="regal" role="radiogroup" aria-label="Kiste wählen">${Object.entries(KISTEN).map(([k, c]) => html`<button role="radio" data-k="${k}">${kistenBild(k)}<b>${c.name}</b><span>${geld(c.preis)}</span></button>`)}</div>
    <div class="rolle"><div class="zug"></div><i class="zeiger"></i></div></div>
    <div class="pult"><button class="haupt"></button></div><section class="inhalt"><h2></h2><ul></ul></section></div>`));
  const knopf = $('.pult .haupt', el), zug = $('.zug', el);
  const wert = (i) => (KISTEN[kiste].preis / 100) * KISTEN[kiste].wert[i];
  const ding = (i, extra) => html`<li style="--f:${FARBE[KISTE_STUFE[i]]}">${bildDing(DINGE[kiste][i])}<span>${DINGE[kiste][i][0]}</span>${extra || ''}</li>`;
  const zufall = () => { let z = Math.floor(Math.random() * 10000), i = 0; while (z >= KISTE_CHANCE[i]) z -= KISTE_CHANCE[i++]; return i; };
  function fuelle(ziel) { zug.innerHTML = Array.from({ length: 48 }, (_, i) => ding(i === 42 && ziel != null ? ziel : zufall())).join(''); }
  function zeige() {
    const c = KISTEN[kiste];
    $$('.regal button', el).forEach((b) => { b.setAttribute('aria-checked', b.dataset.k === kiste); b.disabled = dreht; });
    knopf.textContent = `Für ${geld(c.preis)} öffnen`; knopf.disabled = dreht;
    $('.inhalt h2', el).textContent = `Das steckt in „${c.name}“`;
    $('.inhalt ul', el).innerHTML = c.wert.map((_, i) => ding(i, html`<b>${geld(wert(i))}</b><small>${STUFE[KISTE_STUFE[i]]}, ${komma(KISTE_CHANCE[i] / 100)} %</small>`)).reverse().join('');
  }
  $('.regal', el).onclick = (e) => { const b = e.target.closest('button'); if (b && !dreht) { kiste = b.dataset.k; ton.chip(); zug.style.transform = ''; fuelle(); zeige(); } };
  knopf.onclick = async () => {
    dreht = true; zeige();
    const r = await ctx.zug('kiste', { kiste }, KISTEN[kiste].preis);
    if (r) {
      fuelle(r.ding);
      $('.rolle', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
      const breit = zug.children[1].offsetLeft - zug.children[0].offsetLeft, mitte = $('.rolle', el).clientWidth / 2;
      const nach = `translateX(${mitte - (42.5 + (Math.random() - 0.5) * 0.8) * breit}px)`;
      const a = zug.animate([{ transform: `translateX(${mitte - 3.5 * breit}px)` }, { transform: nach }], { duration: dauer(5600), easing: 'cubic-bezier(.1,.75,.12,1)' });
      let alt = 0;
      const tick = setInterval(() => { const n = Math.floor((a.effect.getComputedTiming().progress || 0) * 39); if (n !== alt) { alt = n; ton.tick(); } }, 45);
      await a.finished.catch(() => {});
      clearInterval(tick);
      zug.style.transform = nach;
      zug.children[42]?.classList.add('gezogen');
      ctx.fertig(r, `${DINGE[kiste][r.ding][0]} für ${geld(r.zurueck)}`);
    }
    dreht = false; zeige();
  };
  fuelle(); zeige();
}
