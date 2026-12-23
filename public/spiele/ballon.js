import { $, $$, bau, bild, html, dauer, einsatzFeld, geld, komma, merke, ruhig, ton } from '../ui.js';
import { BALLON } from '../odds.js';
import { aus, buehne3d, klemme } from '../drei/buehne.js';
import { funken } from '../funken.js';

const ART = { party: ['Partyballon', '#ff2f6d'], fest: ['Festballon', '#ffb01f'], riese: ['Riesenballon', '#8b5cff'] };
const ANGST = [[0.9, 'Bitte nicht.'], [0.75, 'Hör auf. Wirklich.'], [0.6, 'Mir ist nicht gut.'], [0.45, 'Muss das sein?'], [0.3, 'Oh. Du meinst das ernst.'], [0.12, 'Angenehm, danke.'], [0, 'Na, du?']];
const x_ = (N, n) => komma(Math.floor((100 * N) / (N - n)) / 100) + '×';
export default function (el, ctx) {
  let art = Object.hasOwn(BALLON, merke('ballon')) ? merke('ballon') : 'fest', warten = false, weg = false, b = null, pumpe, ballons = {}, schlauch, fuell = 0, ziel = 0, fetzen = [], hub = 0, ruht = null, frei = 0;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="see pumpen">${bild('spiel/ballon', 'Ballon mit Pumpe')}<output class="druck"></output><output class="ansage" hidden></output></div></div>
    <div class="pult"><div class="wurforte ballons" role="radiogroup" aria-label="Ballon">${Object.entries(BALLON).map(([k, N]) => html`<button role="radio" data-k="${k}" style="--a:${ART[k][1]}"><span>${ART[k][0]}</span><small>hält höchstens ${N - 1} Stöße</small><b>bis ${N}×</b></button>`)}</div><p class="info"></p><button class="haupt"></button><button class="leise raus" hidden></button></div></div>`));
  const e = einsatzFeld(ctx), knopf = $('.pult .haupt', el), raus = $('.raus', el), platz = $('.see', el), ansage = $('.ansage', el), druck = $('.druck', el), f = funken($('.buehne', el)); $('.pult', el).prepend(e.el);
  const sag = (t, k = '') => { ansage.textContent = t; ansage.className = `ansage ${k}`; ansage.hidden = !t; };
  function zeige() {
    const r = ctx.ich.ballon, a = r?.art || art, N = BALLON[a], n = r?.n || 0;
    $$('.ballons button', el).forEach((x) => { x.setAttribute('aria-checked', x.dataset.k === a); x.disabled = !!r || warten; }); e.sperre(!!r || warten); knopf.disabled = warten; raus.disabled = warten; raus.hidden = !r;
    knopf.textContent = r ? 'Weiter pumpen' : 'Pumpen'; if (r) raus.textContent = `${geld(Math.floor((r.bet * N) / (N - n)))} mitnehmen`;
    druck.textContent = r ? x_(N, n) : ''; $('.info', el).textContent = `Der nächste Stoß bringt ${x_(N, n + 1)}. Platzgefahr: ${komma(100 / (N - n)).replace(',00', '')} %.`;
    platz.style.setProperty('--a', ART[a][1]); if (!frei) ziel = n / (N - 1); if (b) for (const k in ballons) ballons[k].visible = !frei && k === a;
  }
  buehne3d(platz, { fov: 30, von: [0.4, 0.9, 11.5], ziel: [0, 2.35, 0], weite: 5.4 }).then((x) => {
    if (!x) return; if (weg) return x.ende(); b = x; const { T, M } = b;
    b.szene.environmentIntensity = 0.85; b.licht.intensity = 1.9; b.boden(0, 0.6); pumpe = M.pumpe(); pumpe.position.set(-1.75, 0, 0.5); pumpe.rotation.y = 0.32; b.szene.add(pumpe);
    for (const k in ART) { const o = (ballons[k] = M.ballon(ART[k][1])); o.position.set(0.75, 0.95, 0); b.szene.add(o); }
    const st = M.verschmelze(new T.Group().add(M.rundbox(1.1, 0.12, 1.1, 0.05, M.stahl(0.35), 3), new T.Mesh(new T.CylinderGeometry(0.06, 0.09, 0.85, 24).translate(0, 0.42, 0), M.chrom()))); st.position.set(0.75, 0.06, 0); b.szene.add(st);
    schlauch = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-1.65, 0.3, 0.75], [-1.1, 0.09, 1.25], [-0.2, 0.07, 1.15], [0.5, 0.12, 0.75], [0.75, 0.45, 0.22], [0.75, 0.85, 0]].map((p) => new T.Vector3(...p))), 90, 0.05, 12), M.lack('#22242e', 0.35)); schlauch.castShadow = true; b.szene.add(schlauch);
    $('img', platz).hidden = true; fuell = ziel; zeige(); laeuft();
  });
  let uhr = 0;
  /** Dauerschleife: Ballon atmet und zittert, Fetzen fallen, die Pumpe folgt hub. */
  function laeuft() {
    b.spiele((t) => {
      const jetzt = performance.now() / 1000, dt = Math.min(0.1, jetzt - uhr); uhr = jetzt; fuell += (ziel - fuell) * (1 - Math.exp(-dt * 11));
      const a = ctx.ich.ballon?.art || art, o = ballons[ruht || a]; if (o) o.stelle(klemme(fuell), t);
      if (frei) { const q = jetzt - frei; o.visible = q < 1.5; o.position.set(0.75 + Math.sin(q * 5) * 0.35 * q, 0.95 + q * q * 3.4, 0); o.rotation.z = Math.sin(q * 5) * 0.18; if (q > 1.5) { frei = 0; ruht = null; o.position.set(0.75, 0.95, 0); o.rotation.z = 0; fuell = 0; zeige(); } }
      hub = Math.max(0, hub - dt * 4.2); pumpe.hebel(Math.sin(Math.min(1, hub) * Math.PI)); pumpe.zeiger(fuell + (fuell > 0.4 ? Math.sin(t * 33) * 0.008 : 0));
      for (const x of fetzen) { x.v.y -= 7 * dt; x.v.multiplyScalar(Math.exp(-dt * 1.5)); x.o.position.addScaledVector(x.v, dt); if (x.o.position.y < 0.03) { x.o.position.y = 0.03; x.v.set(0, 0, 0); x.w = 0; x.o.rotation.x = Math.PI / 2; } x.o.rotation.x += x.w * dt; x.o.rotation.y += x.w * 0.7 * dt; }
      return !weg;
    });
  }
  function platze(a) {
    const { T, M } = b, o = ballons[a], r = 0.55 + fuell * 0.95, m = M.mat(ART[a][1], 0.25, 0, { side: T.DoubleSide, clearcoat: 1 }); raeume();
    for (let i = 0; i < 46; i++) { const g = new T.SphereGeometry(r, 8, 6, Math.random() * 6, 0.35 + Math.random() * 0.35, 0.6 + Math.random() * 1.2, 0.3 + Math.random() * 0.4); g.computeBoundingSphere(); const c = g.boundingSphere.center.clone(); g.translate(-c.x, -c.y, -c.z); const q = new T.Mesh(g, m); q.castShadow = true; q.position.set(0.75 + c.x, 0.95 + r * 1.1 + c.y, c.z); b.szene.add(q); fetzen.push({ o: q, v: c.normalize().multiplyScalar(6 + Math.random() * 9).add(new T.Vector3(0, 2, 0)), w: (Math.random() - 0.5) * 26 }); }
    o.visible = false; fuell = 0; const w = platz.getBoundingClientRect(); f.knall(w.width * 0.56, w.height * 0.42, ART[a][1], 90, 620); ton.knall(1); platz.animate([{ transform: 'translate(9px,-6px)' }, { transform: 'translate(-8px,5px)' }, { transform: 'translate(5px,4px)' }, { transform: 'none' }], 260);
  }
  const raeume = () => { for (const x of fetzen) { b.szene.remove(x.o); x.o.geometry.dispose(); } fetzen = []; };
  async function pump() {
    if (warten) return; const r0 = ctx.ich.ballon, c = r0 ? 0 : e.cent; if (!r0 && c > ctx.ich.bal) return ctx.meldung('So viel Geld hast du nicht.');
    warten = true; if (!r0) { if (b) raeume(); frei = 0; ruht = null; if (innerWidth < 1080) platz.scrollIntoView({ block: 'center', behavior: 'smooth' }); } const a = r0?.art || art; hub = 1; ton.zisch(0.09); zeige();
    const [r] = await Promise.all([ctx.zug('ballon.pump', r0 ? {} : { einsatz: c, art: a }, c || undefined), new Promise((q) => setTimeout(q, dauer(170)))]); if (weg) return;
    if (r?.knall) { if (b && !ruhig()) platze(a); sag(r.n === 1 ? 'Beim ersten Stoß. Respekt.' : 'PENG!'); druck.textContent = ''; ctx.fertig(r, `Geplatzt beim ${r.n}. Stoß`); } else if (r) {
      if (!r0) ctx.zeigeGeld(); const n = r.n, N = BALLON[a], p = n / (N - 1); ton.spiel([[180 + p * 700, 0, 0.09], [230 + p * 900, 0.05, 0.12]], 'triangle', 0.06); sag(ANGST.find(([g]) => p >= g)[1]); druck.classList.remove('puls'); void druck.offsetWidth; druck.classList.add('puls'); if (r.fertig) return fort(r, a);
    } warten = false; zeige();
  }
  function fort(r, a) { if (b && !ruhig()) { ruht = a; frei = performance.now() / 1000; } ziel = Math.min(ziel, 0.4); sag(r.max ? 'Voll. Mehr geht wirklich nicht.' : 'Puh. Danke.', 'ja'); ton.jubel(); ctx.fertig(r, `${x_(BALLON[a], r.n)} nach ${r.n} ${r.n === 1 ? 'Stoß' : 'Stößen'}`); warten = false; if (b && !ruhig()) { const v = ballons[a]; zeige(); v.visible = true; } else zeige(); }
  knopf.onclick = pump;
  raus.onclick = async () => { if (warten || !ctx.ich.ballon) return; warten = true; const a = ctx.ich.ballon.art; zeige(); const r = await ctx.zug('ballon.cash'); if (weg) return; if (r) fort(r, a); else { warten = false; zeige(); } };
  $('.ballons', el).onclick = (ev) => { const x = ev.target.closest('button'); if (x && !x.disabled) { art = x.dataset.k; merke('ballon', art); sag(''); ton.chip(); zeige(); } };
  zeige(); return { neu() { if (!warten) zeige(); }, ende() { weg = true; b?.ende(); } };
}
