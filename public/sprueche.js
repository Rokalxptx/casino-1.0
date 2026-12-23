// Alles, was der Croupier von sich gibt. {g} = Betrag, {n} = Name.
const S = {
  verlust: [
    'Danke für die Spende.', 'Die Bank kennt deinen Namen jetzt auswendig.', 'Das war kein Pech. Das warst du.',
    'Ich hätte anders gesetzt. Aber mich fragt ja keiner.', 'Schön, dass du da bist. Also dein Geld.',
    'Mutig. Falsch, aber mutig.', 'Erwartungswert null, und du schaffst es trotzdem.', 'Mathe war auch nicht dein Fach, oder?',
    'Kurz geblinzelt, schon weg.', 'Das Geld ist nicht weg. Es hat nur jemand anderes.',
    'Soll ich dir den Ausgang zeigen?', 'Meine Oma spielt besser. Und die schläft gerade.',
    'Kann passieren. Dir halt öfter.', 'Das nennt man hier einen Klassiker.',
  ],
  gross: [
    '{g} in einer Runde. Respekt, das muss man erstmal hinkriegen.', 'Das war mal ein Kleinwagen.',
    'Ich habe kurz die Musik ausgemacht, aus Anstand.', '{g} weg. Sollen wir den Tisch nach dir benennen?',
    'Dafür hättest du sehr viele Döner bekommen.', 'So sieht ein Plan aus, wenn man keinen hat.',
  ],
  pleite: [
    'Pleite. Komplett. Selbst die Fliege im Glas hat mehr.', 'Konto leer, Kopf hoffentlich nicht auch.',
    'Null Euro. Passt immerhin zum Namen vom Laden.', 'Die Garderobe behält deine Jacke als Pfand.',
    'Das Glücksrad hat Mitleid. Ich nicht.',
  ],
  serie: [
    '{s} Mal in Folge verloren. Das ist fast schon Talent.', '{s} Niederlagen am Stück. Der Zufall mag dich nicht.',
    'Serie: {s} verloren. Andere sammeln Briefmarken.',
  ],
  gewinn: [
    'Na gut. Der ging an dich.', 'Auch ein blindes Huhn trinkt mal einen Korn.', 'Genieß es, solange es da ist.',
    'Das behältst du sowieso nicht lange.', 'Glück gehabt. Können war das nicht.', 'Ich notiere: einmal richtig gelegen.',
    'Leg es wieder hin, dann sind wir quitt.',
  ],
  jackpot: [
    '{g}?! Ich muss kurz telefonieren.', 'Security, bitte unauffällig zu diesem Tisch.',
    '{g}. Ich sage nichts mehr. Heute nicht.', 'Jetzt wäre ein guter Moment, um aufzuhören. Machst du eh nicht.',
  ],
  patt: ['Unentschieden. Wie aufregend.', 'Einsatz zurück. Wir tun so, als wäre nichts gewesen.', 'Viel Lärm um null.'],
  niete: ['Niete. Das Rad hat dich angeschaut und nein gesagt.', 'Null Euro. Immerhin ehrlich.'],
  radklein: ['Reicht für einen Kaffee und eine schlechte Entscheidung.', 'Nicht viel. Du machst eh kurzen Prozess damit.', 'Taschengeld ist da.'],
  radgross: ['Das Rad mag dich. Einer muss ja.', 'Frisches Geld. Wie lange hält das diesmal?'],
};
let letzter = '';
export function wahl(art, w = {}) {
  let s;
  do s = S[art][Math.floor(Math.random() * S[art].length)]; while (s === letzter && S[art].length > 1);
  letzter = s;
  return s.replace(/\{(\w)\}/g, (_, k) => w[k] ?? '');
}

const SPIEL = { roulette: 'beim Roulette', slot: 'am Automaten', plinko: 'beim Plinko', baccarat: 'beim Baccarat', mines: 'im Minenfeld', crash: 'beim Crash', poker: 'beim Video Poker', blackjack: 'beim Blackjack', slot5: 'an Zero Deluxe', bus: 'im Bus', los: 'mit Rubbellosen', kiste: 'beim Kistenöffnen', rennen: 'beim Pferderennen', wuerfel: 'beim Würfeln', muenze: 'beim Münzwurf', holdem: 'beim Hold’em', sicbo: 'beim Sic Bo', keno: 'beim Keno', turm: 'am Turm', hilo: 'bei Hi-Lo' };
const F = {
  verlust: ['{n} hat {g} {o} liegen gelassen.', '{n} verschenkt {g} {o}.', '{g} weg {o}. {n} sagt, das war Absicht.'],
  gewinn: ['{n} räumt {g} {o} ab.', '{n} holt {g} {o}. Unverschämt.', '{g} für {n} {o}. Verdächtig.'],
  pleite: ['{n} ist pleite. Bitte nicht füttern.', '{n} hat alles {o} verspielt. Schweigeminute.', '{n} steht bei null. Applaus.'],
  rad: ['{n} dreht {g} am Glücksrad.'],
  neu: ['{n} ist neu hier und hat noch Geld.', '{n} betritt das Casino. Noch lächelnd.'],
};
export function flurfunk(m, geld) {
  const l = F[m.art] || F.neu;
  return l[Math.floor(m.t / 1000) % l.length].replace('{n}', m.name).replace('{g}', geld(m.cent || 0)).replace('{o}', SPIEL[m.spiel] || 'hier');
}
