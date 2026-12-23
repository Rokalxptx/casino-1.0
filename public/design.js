// Aussehen, das jeder Spieler für sich einstellt. Der Server prüft gegen dieselben Listen und merkt es sich im Konto.
// Ein Design: Name, Hintergrund, Flächen-Ton, Text, Akzent (null = jedes Spiel leuchtet in seiner eigenen Farbe), Bühne, zweites Licht.
export const THEMEN = {
  schwarz: ['Schwarz', '#000000', '#8a8aa0', '#f6f6f8', null, '#0d0d10'],
  graphit: ['Graphit', '#101114', '#a6aab8', '#f2f3f6', null, '#1a1b20'],
  mitternacht: ['Mitternacht', '#05071a', '#6d7cff', '#eef0ff', '#7488ff', '#0b0f2c'],
  neon: ['Neonnacht', '#08020f', '#d23cff', '#fdf0ff', '#ff3df2', '#16061f'],
  synthwave: ['Synthwave', '#120526', '#ff5aa8', '#fff0fa', '#ff8a3c', '#210a3d'],
  ozean: ['Ozean', '#00111c', '#2ab6ff', '#eafaff', '#1fd0ff', '#04202f'],
  smaragd: ['Smaragd', '#00120b', '#2fe08a', '#ecfff5', '#2fe08a', '#052317'],
  hacker: ['Hacker', '#000300', '#2bff4a', '#c9ffd0', '#2bff4a', '#041006'],
  rubin: ['Rubin', '#120104', '#ff4a66', '#fff0f2', '#ff3655', '#23060c'],
  vegas: ['Vegas', '#160306', '#ffb52e', '#fff6e6', '#ffc83d', '#2c070d'],
  gold: ['Schwarzgold', '#050402', '#e2b04a', '#fdf5e2', '#e9b949', '#120e06'],
  kupfer: ['Kupfer', '#0f0805', '#e8895a', '#fff3ec', '#f08a54', '#1e110b'],
  eis: ['Eis', '#0a1016', '#b8dcff', '#f4faff', '#a8dcff', '#131d27'],
  lava: ['Lava', '#0f0300', '#ff5a1f', '#fff1e8', '#ff6a26', '#240a02'],
  aurora: ['Polarlicht', '#020d12', '#4affc3', '#effffa', '#4affc3', '#062229'],
  kirsche: ['Kirschblüte', '#1a0a12', '#ff9ec7', '#fff3f8', '#ffa3cb', '#2d1420'],
  galaxie: ['Galaxie', '#07031a', '#9a6bff', '#f5f0ff', '#a97bff', '#140a35'],
  wald: ['Nachtwald', '#060d07', '#a6d06a', '#f5fbea', '#b4e06f', '#122014'],
  tag: ['Tageslicht', '#f3f3f6', '#6a6a7a', '#101014', null, '#0d0d10'],
};
export const KONTRAST = { weich: ['Weich', 0.52, 0.06], normal: ['Normal', 0.66, 0.1], hoch: ['Hoch', 0.84, 0.24], maximal: ['Maximal', 1, 0.6] };
export const LEUCHTEN = { aus: ['Aus', 0], dezent: ['Dezent', 0.45], normal: ['Normal', 1], stark: ['Stark', 1.8] };
export const ECKEN = { eckig: ['Eckig', 0.15], weich: ['Leicht rund', 0.55], rund: ['Rund', 1] };
export const SCHRIFT = { klein: ['Klein', 0.92], normal: ['Normal', 1], gross: ['Groß', 1.12] };
/** Name, Grundfarbe, Muster (ohne = Rauten). */
export const RUECKEN = {
  schwarz: ['Schwarz', '#0b0b0e'], rot: ['Rot', '#a30f22'], blau: ['Blau', '#123a9c'], gruen: ['Grün', '#0b6b41'], lila: ['Lila', '#5a1fa8'], gold: ['Gold', '#9a6a10'],
  welle: ['Wellen', '#0a5c7a', 'wellen'], strahl: ['Strahlen', '#c2410c', 'strahlen'], nacht: ['Sternenhimmel', '#1a1050', 'sterne'], karbon: ['Karbon', '#17181c', 'karbon'], rosa: ['Rosa Punkte', '#d13b7f', 'punkte'], neon: ['Neonlinien', '#0b0318', 'neon'],
};
export const HINTER = { aus: ['Ruhig'], sterne: ['Sternenhimmel'], nebel: ['Nebel'], gitter: ['Neongitter'], blasen: ['Blasen'], glut: ['Glut'], code: ['Zahlenregen'], karten: ['Kartenregen'] };
export const CHIPS = { klassisch: ['Klassisch'], neon: ['Neon'], gold: ['Goldrand'], karbon: ['Karbon'], juwel: ['Juwel'] };
/** Tuch der Kartentische; ohne Farbe hat jeder Tisch seine eigene. */
export const FILZ = { original: ['Wie im Casino', 'conic-gradient(#0d3a86 25%, #0a5a33 0 50%, #7a1512 0 75%, #43186f 0)'], gruen: ['Grün', '#0a5a33'], rot: ['Rot', '#8c1220'], blau: ['Blau', '#0d3a86'], lila: ['Lila', '#4a1a80'], schwarz: ['Schwarz', '#1b1c22'] };
/** Kugel bei Roulette und Plinko. Ohne Farbe behält jedes Spiel seine eigene. */
export const KUGEL = { klassisch: ['Klassisch', null], gold: ['Gold', '#ffc531'], eis: ['Eis', '#7fdcff'], lava: ['Lava', '#ff5a1f'], gift: ['Gift', '#8dff2a'], galaxie: ['Galaxie', '#9a5bff'], perle: ['Perle', '#f0e4ff'], bunt: ['Regenbogen', 'bunt'] };
export const KARTEN = { klassisch: ['Klassisch'], vier: ['Vier Farben'], dunkel: ['Dunkel'], pastell: ['Pastell'] };
export const JUBEL = { muenzen: ['Münzen'], konfetti: ['Konfetti'], feuerwerk: ['Feuerwerk'], scheine: ['Geldscheine'] };
export const SCHRIFTART = { modern: ['Modern', "Geist, 'Segoe UI', system-ui, sans-serif"], elegant: ['Elegant', "'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif"], rund: ['Rund', "ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', 'Varela Round', Nunito, system-ui, sans-serif"], technik: ['Technik', "ui-monospace, 'Cascadia Code', Consolas, Menlo, monospace"] };
export const LISTEN = { thema: { ...THEMEN, eigen: ['Eigene Farben'] }, kontrast: KONTRAST, leuchten: LEUCHTEN, ecken: ECKEN, schrift: SCHRIFT, schriftart: SCHRIFTART, ruecken: RUECKEN, hinter: HINTER, chips: CHIPS, filz: FILZ, kugel: KUGEL, karten: KARTEN, jubel: JUBEL };
export const STANDARD = { thema: 'schwarz', kontrast: 'normal', leuchten: 'normal', ecken: 'rund', schrift: 'normal', schriftart: 'modern', ruecken: 'schwarz', hinter: 'aus', chips: 'klassisch', filz: 'original', kugel: 'klassisch', karten: 'klassisch', jubel: 'muenzen', grund: '#0b0620', akzent: '#ff3df2' };
/** Fertige Looks: setzen alles auf einmal, Schriftgröße und Kontrast bleiben, wie sie sind. */
export const LOOKS = {
  vegas: ['Vegas, 3 Uhr nachts', { thema: 'vegas', leuchten: 'stark', ecken: 'rund', schriftart: 'elegant', ruecken: 'rot', hinter: 'karten', chips: 'gold', filz: 'rot', kugel: 'gold', karten: 'klassisch', jubel: 'scheine' }],
  cyber: ['Cyberpunk', { thema: 'neon', leuchten: 'stark', ecken: 'eckig', schriftart: 'modern', ruecken: 'neon', hinter: 'gitter', chips: 'neon', filz: 'lila', kugel: 'galaxie', karten: 'dunkel', jubel: 'feuerwerk' }],
  eis: ['Eispalast', { thema: 'eis', leuchten: 'normal', ecken: 'rund', schriftart: 'rund', ruecken: 'welle', hinter: 'nebel', chips: 'juwel', filz: 'blau', kugel: 'eis', karten: 'pastell', jubel: 'konfetti' }],
  drache: ['Drachenhöhle', { thema: 'lava', leuchten: 'stark', ecken: 'weich', schriftart: 'elegant', ruecken: 'strahl', hinter: 'glut', chips: 'karbon', filz: 'rot', kugel: 'lava', karten: 'dunkel', jubel: 'muenzen' }],
  hacker: ['Im Mainframe', { thema: 'hacker', leuchten: 'normal', ecken: 'eckig', schriftart: 'technik', ruecken: 'karbon', hinter: 'code', chips: 'neon', filz: 'schwarz', kugel: 'gift', karten: 'dunkel', jubel: 'feuerwerk' }],
  weltall: ['Außer Reichweite', { thema: 'galaxie', leuchten: 'normal', ecken: 'rund', schriftart: 'modern', ruecken: 'nacht', hinter: 'sterne', chips: 'juwel', filz: 'schwarz', kugel: 'bunt', karten: 'vier', jubel: 'feuerwerk' }],
  zucker: ['Zuckerschock', { thema: 'kirsche', leuchten: 'stark', ecken: 'rund', schriftart: 'rund', ruecken: 'rosa', hinter: 'blasen', chips: 'klassisch', filz: 'lila', kugel: 'perle', karten: 'pastell', jubel: 'konfetti' }],
  geld: ['Altes Geld', { thema: 'gold', leuchten: 'dezent', ecken: 'weich', schriftart: 'elegant', ruecken: 'gold', hinter: 'aus', chips: 'gold', filz: 'gruen', kugel: 'gold', karten: 'klassisch', jubel: 'scheine' }],
};
/** Das gerade eingestellte Design, für Spiele, die selbst malen. */
export let stil = STANDARD;
/** Farbe der i-ten Kugel oder null, wenn das Spiel seine eigene nehmen soll. */
export const kugelFarbe = (i = 0) => { const f = KUGEL[stil.kugel][1]; return f === 'bunt' ? `hsl(${(i * 47) % 360} 95% 60%)` : f; };
const HEX = /^#[0-9a-f]{6}$/;
const licht = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); return 0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2; };
const mische = (a, b, x) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * x + parseInt(b.slice(i, i + 2), 16) * (1 - x)).toString(16).padStart(2, '0')).join('');
/** Die sechs Grundwerte eines Designs, auch für selbst gemischte Farben. Mittelhelle Töne werden abgedunkelt, damit alles lesbar bleibt. */
export function farben(d) {
  if (d.thema !== 'eigen') return THEMEN[d.thema];
  let g = d.grund; const hell = licht(g) > 0.45; while (!hell && licht(g) > 0.045) g = mische(g, '#000000', 0.85); if (hell) while (licht(g) < 0.8) g = mische(g, '#ffffff', 0.8);
  let a = d.akzent; while (licht(a) < 0.12) a = mische(a, '#ffffff', 0.85);
  return ['Eigene Farben', g, hell ? '#6a6a7a' : mische(a, g, 0.6), hell ? '#101014' : mische('#ffffff', a, 0.94), a, hell ? '#0d0d10' : mische(a, g, 0.09)];
}
export const istHell = (d) => d.thema === 'tag' || (d.thema === 'eigen' && licht(farben(d)[1]) > 0.45);

/** Alle CSS-Variablen für eine Einstellung. */
export function variablen(d) {
  const [, bg, ton, text, akzent, buehne] = farben(d), [, matt, linie] = KONTRAST[d.kontrast], mix = (a, b, x) => `color-mix(in srgb, ${a} ${+(x * 100).toFixed(1)}%, ${b})`;
  const hell = istHell(d), stufe = (x) => (hell ? mix('#ffffff', bg, x < 0.09 ? 1 : 1 - x * 2.2) : mix(ton, bg, x));
  return {
    '--bg': bg, '--f1': hell ? '#ffffff' : stufe(0.075), '--f2': hell ? '#ffffff' : stufe(0.125), '--f3': hell ? '#e9e9ee' : stufe(0.19), '--f4': hell ? '#dcdce3' : stufe(0.29),
    '--linie': mix(hell ? '#000000' : '#ffffff', 'transparent', linie), '--linie2': mix(hell ? '#000000' : '#ffffff', 'transparent', Math.min(1, linie * 2)),
    '--text': d.kontrast === 'maximal' ? (hell ? '#000000' : '#ffffff') : text, '--matt': mix(text, bg, matt), '--akzent': akzent || '',
    '--plus': hell ? '#0a9a55' : '#2fe08a', '--minus': hell ? '#d3203a' : '#ff5566', '--gold': hell ? '#b97a00' : '#ffcf5a',
    '--b1': buehne, '--b2': hell ? '#050507' : bg, '--glut': String(LEUCHTEN[d.leuchten][1]), '--ecke': String(ECKEN[d.ecken][1]), '--schrift': String(SCHRIFT[d.schrift][1]), '--familie': SCHRIFTART[d.schriftart][1],
    '--bmatt': mix('#f6f6f8', '#0d0d10', matt), '--blinie': mix('#ffffff', 'transparent', linie),
  };
}
export const gueltig = (d) => Object.fromEntries(Object.entries(STANDARD).map(([k, v]) => [k, (LISTEN[k] ? typeof d?.[k] === 'string' && Object.hasOwn(LISTEN[k], d[k]) : HEX.test(d?.[k])) ? d[k] : v]));
export function wende(d) {
  stil = d; const w = document.documentElement, f = farben(d), hell = istHell(d);
  for (const [k, v] of Object.entries(variablen(d))) v ? w.style.setProperty(k, v) : w.style.removeProperty(k);
  w.dataset.akzent = f[4] ? 'eigen' : 'spiel'; w.dataset.thema = hell ? 'tag' : d.thema; w.dataset.chips = d.chips; w.dataset.filz = d.filz;
  w.style.colorScheme = hell ? 'light' : 'dark';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', f[1]);
}
