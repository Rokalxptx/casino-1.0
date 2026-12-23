// Was im See steckt. Vier Arten je Stufe, Gewicht in Gramm von bis.
export const FISCHSTUFE = ['Schrott', 'Gewöhnlich', 'Selten', 'Riesenfang', 'Legendär'];
export const FISCHFARBE = ['#8a8f9c', '#5fb8ff', '#b07aff', '#ff5a7a', '#ffc83a'];
export const FISCHE = [
  ['Alter Stiefel', 400, 1400], ['Konservendose', 50, 450], ['Fahrradreifen', 500, 1900], ['Handy, noch an', 140, 260],
  ['Rotauge', 120, 1300], ['Barsch', 150, 2100], ['Karpfen', 1500, 14000], ['Aal', 300, 3500],
  ['Hecht', 1800, 15000], ['Zander', 900, 9500], ['Lachs', 2500, 21000], ['Regenbogenforelle', 400, 6500],
  ['Wels', 15000, 98000], ['Stör', 20000, 160000], ['Hai, verirrt', 80000, 680000], ['Schwertfisch', 60000, 450000],
  ['Goldener Karpfen', 9000, 32000], ['Riesenkrake', 40000, 270000], ['Schatztruhe', 50000, 190000], ['Nessie', 2000000, 9900000],
];
const f = new Intl.NumberFormat('de-DE', { maximumSignificantDigits: 3 });
export const gewicht = (g) => (g < 1000 ? `${g} g` : g < 1e6 ? `${f.format(g / 1000)} kg` : `${f.format(g / 1e6)} t`);
