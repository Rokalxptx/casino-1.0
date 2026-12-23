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
  tag: ['Tageslicht', '#f3f3f6', '#6a6a7a', '#101014', null, '#0d0d10'],
};
export const KONTRAST = { weich: ['Weich', 0.52, 0.06], normal: ['Normal', 0.66, 0.1], hoch: ['Hoch', 0.84, 0.24], maximal: ['Maximal', 1, 0.6] };
export const LEUCHTEN = { aus: ['Aus', 0], dezent: ['Dezent', 0.45], normal: ['Normal', 1], stark: ['Stark', 1.8] };
export const ECKEN = { eckig: ['Eckig', 0.15], weich: ['Leicht rund', 0.55], rund: ['Rund', 1] };
export const SCHRIFT = { klein: ['Klein', 0.92], normal: ['Normal', 1], gross: ['Groß', 1.12] };
export const RUECKEN = { schwarz: ['Schwarz', '#0b0b0e'], rot: ['Rot', '#a30f22'], blau: ['Blau', '#123a9c'], gruen: ['Grün', '#0b6b41'], lila: ['Lila', '#5a1fa8'], gold: ['Gold', '#9a6a10'] };
export const LISTEN = { thema: THEMEN, kontrast: KONTRAST, leuchten: LEUCHTEN, ecken: ECKEN, schrift: SCHRIFT, ruecken: RUECKEN };
export const STANDARD = { thema: 'schwarz', kontrast: 'normal', leuchten: 'normal', ecken: 'rund', schrift: 'normal', ruecken: 'schwarz' };

/** Alle CSS-Variablen für eine Einstellung. */
export function variablen(d) {
  const [, bg, ton, text, akzent, buehne] = THEMEN[d.thema], [, matt, linie] = KONTRAST[d.kontrast], mix = (a, b, x) => `color-mix(in srgb, ${a} ${+(x * 100).toFixed(1)}%, ${b})`;
  const hell = d.thema === 'tag', stufe = (x) => (hell ? mix('#ffffff', bg, x < 0.09 ? 1 : 1 - x * 2.2) : mix(ton, bg, x));
  return {
    '--bg': bg, '--f1': hell ? '#ffffff' : stufe(0.075), '--f2': hell ? '#ffffff' : stufe(0.125), '--f3': hell ? '#e9e9ee' : stufe(0.19), '--f4': hell ? '#dcdce3' : stufe(0.29),
    '--linie': mix(hell ? '#000000' : '#ffffff', 'transparent', linie), '--linie2': mix(hell ? '#000000' : '#ffffff', 'transparent', Math.min(1, linie * 2)),
    '--text': d.kontrast === 'maximal' ? (hell ? '#000000' : '#ffffff') : text, '--matt': mix(text, bg, matt), '--akzent': akzent || '',
    '--plus': hell ? '#0a9a55' : '#2fe08a', '--minus': hell ? '#d3203a' : '#ff5566', '--gold': hell ? '#b97a00' : '#ffcf5a',
    '--b1': buehne, '--b2': hell ? '#050507' : bg, '--glut': String(LEUCHTEN[d.leuchten][1]), '--ecke': String(ECKEN[d.ecken][1]), '--schrift': String(SCHRIFT[d.schrift][1]),
    '--bmatt': mix('#f6f6f8', '#0d0d10', matt), '--blinie': mix('#ffffff', 'transparent', linie),
  };
}
export const gueltig = (d) => Object.fromEntries(Object.entries(STANDARD).map(([k, v]) => [k, Object.hasOwn(LISTEN[k], d?.[k]) ? d[k] : v]));
export function wende(d) {
  const w = document.documentElement;
  for (const [k, v] of Object.entries(variablen(d))) v ? w.style.setProperty(k, v) : w.style.removeProperty(k);
  w.dataset.akzent = THEMEN[d.thema][4] ? 'eigen' : 'spiel'; w.dataset.thema = d.thema;
  w.style.colorScheme = d.thema === 'tag' ? 'light' : 'dark';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', THEMEN[d.thema][1]);
}
