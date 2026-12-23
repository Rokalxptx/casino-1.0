// Erfolge fürs Lexikon. pruefe(p, r) sieht den Spieler nach der Runde und das Ergebnis der Runde.
import { DINGE } from './dinge.js';

const runden = (p) => Object.values(p.stats).reduce((a, s) => a + s.n, 0);
const mult = (r) => (r.gesetzt ? r.zurueck / r.gesetzt : 0);
const spiel = (n, f) => (p, r) => r.spiel === n && f(r, p);
const arten = (p) => Object.keys(p.skins || {}).length;
const E = (name, text, bild, pruefe) => ({ name, text, bild, pruefe });

export const ERFOLGE = {
  erste: E('Willkommen an Bord', 'Spiel deine erste Runde', 'spiel/roulette', (p) => runden(p) >= 1),
  stamm: E('Stammgast', 'Spiel 100 Runden', 'spiel/blackjack', (p) => runden(p) >= 100),
  inventar: E('Teil vom Inventar', 'Spiel 1.000 Runden', 'spiel/slot', (p) => runden(p) >= 1000),
  suechtig: E('Frische Luft wäre auch was', 'Spiel 10.000 Runden', 'spiel/plinko', (p) => runden(p) >= 10000),
  tourist: E('Einmal alles bitte', 'Spiel jedes der 20 Spiele', 'spiel/wuerfel', (p) => Object.keys(p.stats).length >= 20),
  gewinn10: E('Fünfstellig', 'Gewinn 10.000 € in einer Runde', 'spiel/holdem', (p, r) => r.netto >= 10_000_00),
  gewinn100: E('Kleiner Porsche', 'Gewinn 100.000 € in einer Runde', 'spiel/baccarat', (p, r) => r.netto >= 100_000_00),
  gewinn1m: E('Die Bank weint', 'Gewinn 1.000.000 € in einer Runde', 'spiel/rad', (p, r) => r.netto >= 1_000_000_00),
  reich100: E('Sechsstellig', 'Besitz 100.000 €', 'spiel/slot5', (p) => p.bal >= 100_000_00),
  reich1m: E('Millionär', 'Besitz 1.000.000 €', 'symbol/diamant', (p) => p.bal >= 1_000_000_00),
  reich10m: E('Steuerprüfung', 'Besitz 10.000.000 €', 'kiste/tresor', (p) => p.bal >= 10_000_000_00),
  mal10: E('Verzehnfacht', 'Hol das 10-Fache deines Einsatzes', 'symbol/kirsche', (p, r) => mult(r) >= 10),
  mal100: E('Hundert zu eins', 'Hol das 100-Fache deines Einsatzes', 'symbol/bar', (p, r) => mult(r) >= 100),
  mal1000: E('Statistisch unmöglich', 'Hol das 1.000-Fache deines Einsatzes', 'symbol/zero', (p, r) => mult(r) >= 1000),
  pleite: E('Null Komma nichts', 'Verlier dein gesamtes Geld', 'teil/bombe', (p, r) => r.netto < 0 && p.bal < 100),
  phoenix: E('Phönix aus der Asche', 'Komm nach einer Pleite wieder auf 10.000 €', 'kiste/drachen', (p) => !!p.erfolge?.pleite && p.bal >= 10_000_00),
  pech: E('Vom Pech verfolgt', 'Verlier 10 Runden in Folge', 'spiel/mines', (p) => (p.serie || 0) >= 10),
  allin: E('Alles oder nichts', 'Gewinn eine Runde mit deinem ganzen Geld', 'spiel/muenze', (p, r) => r.netto > 0 && r.gesetzt >= 1_000_00 && p.bal === r.zurueck),
  plein: E('Plein', 'Triff beim Roulette eine einzelne Zahl', 'spiel/roulette', spiel('roulette', (r) => r.treffer?.some((k) => k[0] === 'n'))),
  blackjack: E('Einundzwanzig', 'Bekomm einen Blackjack', 'spiel/blackjack', spiel('blackjack', (r) => r.H?.some((h) => h.aus === 'blackjack'))),
  siebenen: E('Sieben, sieben, sieben', 'Drei Siebenen am Einarmigen Banditen', 'symbol/sieben', spiel('slot', (r) => r.mult === 500)),
  fuenfer: E('Volle Linie', 'Fünf gleiche bei Zero Deluxe', 'symbol/glocke', spiel('slot5', (r) => r.linien?.some((l) => l.n === 5))),
  vierling: E('Vier auf einen Streich', 'Vierling oder besser bei Video Poker oder Hold’em', 'spiel/poker', (p, r) => ['vier', 'sflush', 'royal'].includes(r.hand) || (r.spiel === 'holdem' && r.ich?.w[0] >= 7)),
  royal: E('Königlich', 'Royal Flush', 'spiel/poker', (p, r) => r.hand === 'royal' || (r.spiel === 'holdem' && r.ich?.w[0] === 9)),
  mond: E('Zum Mond', 'Steig bei Crash über 10× aus', 'spiel/crash', spiel('crash', (r) => r.mult >= 10)),
  mars: E('Zum Mars', 'Steig bei Crash über 100× aus', 'teil/rakete', spiel('crash', (r) => r.mult >= 100)),
  feigling: E('Fallschirm', 'Steig bei Crash unter 1× aus', 'teil/rakete', spiel('crash', (r) => r.mult && r.mult < 1)),
  rand: E('Ganz außen', 'Triff bei Plinko das äußerste Fach', 'spiel/plinko', spiel('plinko', (r) => r.baelle?.some((b) => b.fach === 0 || b.fach === 12))),
  raeumer: E('Kampfmittelräumdienst', 'Decke bei Mines 10 Felder in einer Runde auf und nimm das Geld', 'teil/gem', spiel('mines', (r) => r.zurueck > 0 && r.offen?.length >= 10)),
  endstation: E('Endstation', 'Beantworte bei Ride the Bus alle vier Fragen', 'spiel/bus', spiel('bus', (r) => r.zurueck > 0 && r.karten?.length === 4)),
  gipfel: E('Gipfelstürmer', 'Erreiche das Dach des Turms', 'spiel/turm', spiel('turm', (r) => r.zurueck > 0 && r.weg?.length === 8)),
  hellseher: E('Hellseher', 'Lieg bei Hi-Lo 8 Mal in Folge richtig', 'spiel/hilo', spiel('hilo', (r) => r.zurueck > 0 && r.karten?.length > 8)),
  muenzer: E('Kopf hoch', 'Gewinn 5 Münzwürfe in Folge', 'spiel/muenze', spiel('muenze', (r) => r.mult >= 32)),
  drilling: E('Dreimal das Gleiche', 'Wette bei Sic Bo auf einen Drilling und triff', 'spiel/sicbo', spiel('sicbo', (r) => r.w[0] === r.w[1] && r.w[1] === r.w[2] && mult(r) > 1)),
  lotto: E('Lottofee', 'Triff bei Keno 6 Zahlen', 'spiel/keno', spiel('keno', (r) => r.treffer >= 6)),
  dreibein: E('Außenseiter', 'Gewinn mit Dreibein beim Pferderennen', 'spiel/rennen', spiel('rennen', (r) => r.netto > 0 && r.platz?.[0] === 5)),
  rubbel: E('Goldener Daumen', 'Rubbel mindestens das 100-Fache frei', 'spiel/los', spiel('los', (r) => mult(r) >= 100)),
  jackpotrad: E('Hauptgewinn', 'Dreh 100.000 € am Glücksrad', 'spiel/rad', (p, r) => r.plus === 100_000_00),
  gold: E('Es ist golden!', 'Zieh ein Messer oder Handschuhe', 'ding/neon-9', spiel('kiste', (r) => r.ding >= 9)),
  skins10: E('Sammler', 'Besitz 10 verschiedene Skins', 'ding/hinterhof-5', (p) => arten(p) >= 10),
  skins40: E('Kurator', 'Besitz 40 verschiedene Skins', 'ding/tresor-7', (p) => arten(p) >= 40),
  skins88: E('Alles meins', 'Sammle alle 88 Skins', 'ding/kosmos-9', (p) => arten(p) >= Object.keys(DINGE).length * 11),
};
