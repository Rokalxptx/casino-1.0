// Welche Bilder ein Spieler als Profilbild nehmen darf. Server und Seite fragen dieselbe Liste.
export const FREI = ['teil/huhn', 'teil/gem', 'teil/bombe', 'teil/rakete', 'teil/muenze', 'teil/wuerfel', 'spiel/roulette', 'spiel/blackjack', 'spiel/slot', 'spiel/plinko', 'spiel/rennen', 'spiel/vulkan'];
export function darfBild(p, b) {
  if (typeof b !== 'string') return false;
  if (FREI.includes(b)) return true;
  const [art, k] = b.split('/');
  return (art === 'ding' && Object.hasOwn(p.skins || {}, k)) || (art === 'fang' && Object.hasOwn(p.fische || {}, k)) || false;
}
