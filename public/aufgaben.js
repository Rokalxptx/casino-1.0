// Drei Aufgaben am Tag, für alle dieselben. Server und Seite rechnen sie aus dem Datum aus.
const A = (text, ziel, spiel, f) => ({ text, ziel, spiel, f });
const von = (s, f = () => 1) => (r) => (r.spiel === s ? f(r) : 0);
const sieg = (r) => (r.netto > 0 ? 1 : 0), mal = (r) => r.zurueck / r.gesetzt;
export const LOHN = [1_000_00, 2_500_00, 5_000_00];
const POOL = [
  [
    A('Spiel 20 Runden', 20, '', () => 1), A('Verlier 10 Runden. Das kannst du.', 10, '', (r) => (r.netto < 0 ? 1 : 0)), A('Dreh 15 Mal am Vulkan', 15, 'vulkan', von('vulkan')),
    A('Öffne 10 Kisten', 10, 'kiste', von('kiste', (r) => r.anzahl || 1)), A('Rubbel 5 Lose', 5, 'los', von('los')), A('Spiel 10 Runden Blackjack', 10, 'blackjack', von('blackjack')), A('Zieh 15 Mal am Banditen', 15, 'slot', von('slot')),
  ],
  [
    A('Gewinn 12 Runden', 12, '', sieg), A('Spiel 6 verschiedene Spiele', 6, '', null), A('Bring Hühner über 15 Spuren', 15, 'huhn', von('huhn', (r) => r.n || 0)), A('Schieß 8 Tore', 8, 'elfer', von('elfer', (r) => r.n || 0)),
    A('Gewinn 4 Runden Roulette', 4, 'roulette', von('roulette', sieg)), A('Gewinn 5 Runden Blackjack', 5, 'blackjack', von('blackjack', sieg)), A('Gewinn 3 Pferderennen', 3, 'rennen', von('rennen', sieg)), A('Gewinn 3 Mal am Mega-Rad', 3, 'megarad', von('megarad', sieg)),
  ],
  [
    A('Hol das 10-Fache deines Einsatzes', 1, '', (r) => (mal(r) >= 10 ? 1 : 0)), A('Gewinn 2 Kisten-Battles', 2, 'battle', von('battle', sieg)), A('Schaff 3 Upgrades mit höchstens 50 %', 3, 'upgrade', von('upgrade', (r) => (r.ok && r.chance <= 0.5 ? 1 : 0))),
    A('Steig 3 Mal bei Crash über 3× aus', 3, 'crash', von('crash', (r) => (mal(r) >= 3 ? 1 : 0))), A('Hol bei Mines das 5-Fache', 1, 'mines', von('mines', (r) => (mal(r) >= 5 ? 1 : 0))), A('Klettere am Turm auf das 5-Fache', 1, 'turm', von('turm', (r) => (mal(r) >= 5 ? 1 : 0))), A('Gewinn 25 Runden', 25, '', sieg),
  ],
];
const misch = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };
export const aufgaben = (tag) => POOL.map((l, i) => ({ ...l[misch(tag + '#' + i) % l.length], lohn: LOHN[i] }));

/** Frischer Stand für den Tag, falls der alte abgelaufen ist. */
export const standVon = (p, tag) => (p.aufgaben?.tag === tag ? p.aufgaben : { tag, n: [0, 0, 0], geholt: [false, false, false], sah: [] });
/** Zählt eine beendete Runde mit. */
export function zaehle(p, r, tag) {
  const s = structuredClone(standVon(p, tag));
  if (!s.sah.includes(r.spiel)) s.sah.push(r.spiel);
  aufgaben(tag).forEach((a, i) => { s.n[i] = Math.min(a.ziel, a.f ? s.n[i] + a.f(r) : s.sah.length); });
  p.aufgaben = s;
}
/** Weihnachten: ein Geschenk an jedem der drei Tage. */
export const festtag = (tag) => /-12-2[456]$/.test(tag);
export const GESCHENKE = [1_000, 2_500, 5_000, 10_000, 24_000];
