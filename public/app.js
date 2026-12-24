import { avatar, $, $$, bau, bild, html, roh, geld, plus, zahl, komma, datum, dauer, frage, ruhig, ton, merke } from './ui.js';
import { api as netz } from './api.js';
import { PFERDE, SPINS_PER_DAY, KISTEN, KISTE_STUFE } from './odds.js';
import { LAUT, fliege, rufknopf } from './zuruf.js';
import { DINGE, KISTENFARBE, STUFENFARBE, STUFEN, zustand } from './dinge.js';
import { ERFOLGE } from './erfolge.js';
import { FREI } from './profilbild.js';
import { FISCHE, FISCHFARBE, FISCHSTUFE, gewicht } from './fische.js';
import { adminSeite } from './admin.js';
import { arenaSeite, nachricht, rangStand, spielleiste, wappen } from './arena.js';
import { MESSBAR, PREISE, RAENGE, TURNIER_RUNDEN, rangVon, summe } from './liga.js';
import { STICHEL, lage, wahl, flurfunk, spielspruch } from './sprueche.js';
import { ab, punkte, stufe, titel } from './level.js';
import { MUETZE, schnee } from './winter.js';
import { aufgaben } from './aufgaben.js';
import { pfandSeite } from './pfand.js';
import { gluecksrad } from './rad.js';
import { CHIPS, ECKEN, FILZ, HINTER, JUBEL, KARTEN, KONTRAST, KUGEL, LEUCHTEN, LISTEN, LOOKS, RUECKEN, SCHRIFT, SCHRIFTART, STANDARD, THEMEN, farben, gueltig, stil, wende } from './design.js';
import { rueckenBild, setzeBlatt, setzeRuecken, vorneBild } from './karten.js';
import { hintergrund } from './hintergrund.js';
import { jubel } from './jubel.js';

const api = globalThis.ZERO_API || netz;
// Skins öffnen sich überall im Haus unter der Lupe
document.addEventListener('click', (e) => { const b = e.target.closest('[data-lupe]'); if (b) import('./lupe.js').then((m) => m.lupe(b.dataset.lupe, b.dataset.z ? +b.dataset.z : undefined, ich?.skins[b.dataset.lupe] && !b.closest('.spielerkarte') ? { ist: ich.zeig === b.dataset.lupe, setze: () => zeigeSkin(b.dataset.lupe) } : null)); });
/** t Titel, k Kurztext, a Leuchtfarbe, g Gruppen, r Regeln in Kurzform, h Hausvorteil oder v Vorteil des Spielers */
const SPIELE = {
  korb: { t: 'Basketball', k: 'Vom Korbleger bis zum Oberrang', a: '#ff7a2f', g: 'sofort', h: '0 %', n: 1, r: ['Such dir aus, von wo du wirfst. Je weiter weg, desto mehr gibt es.', 'Der Korbleger sitzt in drei von vier Versuchen und zahlt 1,33×. Vom Oberrang trifft einer von 60 und zahlt 60×.', 'Quote mal Chance ist überall genau 1.'] },
  ballon: { t: 'Ballon', k: 'Pumpen, bis es knallt', a: '#ff2f6d', g: 'sofort', h: '0 %', n: 1, r: ['Jeder Pumpstoß macht den Ballon wertvoller. Platzt er, ist alles weg.', 'Der Partyballon platzt spätestens beim 10. Stoß, der Festballon beim 25., der Riesenballon beim 100. Jeder Stoß davor ist gleich wahrscheinlich der letzte.', 'Du kannst nach jedem Stoß aussteigen. Der Ballon wäre dir dankbar.'] },
  tresor: { t: 'Tresorknacker', k: 'Drei Ziffern, 365,5×', a: '#ffc531', g: 'sofort', h: '0 %', n: 1, r: ['Stell einen dreistelligen Code ein und knack den Tresor.', 'Eine Ziffer an der richtigen Stelle zahlt 1,5×, zwei zahlen 10×, alle drei 365,5×.', 'Alle 1.000 Codes sind gleich wahrscheinlich. Dein Geburtstag auch.'] },
  greifer: { t: 'Greifautomat', k: 'Ente, Teddy, Roboter, Krone', a: '#ff4fa3', g: 'sofort', h: '0 %', n: 1, r: ['Such dir einen Preis aus, die Kralle erledigt den Rest. Oder eben nicht.', 'Die Ente hält in jedem zweiten Versuch und zahlt 2×, die Krone nur in einem von 50 und zahlt 50×.', 'Anders als auf der Kirmes steht die Chance dran. Und sie stimmt.'] },
  murmel: { t: 'Murmelrennen', k: 'Sechs Murmeln, eine Rinne', a: '#4f8bff', g: 'sofort', h: '0 %', n: 1, r: ['Sechs Murmeln rollen zweieinhalb Runden bergab. Alle sind gleich schnell, keine hat einen Trainer.', 'Tipp auf Sieg (6×), auf einen Platz unter den ersten drei (2×) oder auf die Letzte (6×).', 'Jede der 720 Reihenfolgen ist gleich wahrscheinlich. Das Gedrängel unterwegs ist Show.'] },
  jackpot: { t: 'Jackpot', k: 'Ein Topf, alle Spieler', a: '#ffb52e', g: 'tisch', h: '0 %', r: ['Alle werfen Geld in denselben Topf. Sobald zwei drin sind, läuft die Uhr 25 Sekunden.', 'Jeder Cent ist ein Los: Hast du ein Drittel eingeworfen, gewinnst du in einem Drittel der Fälle den ganzen Topf.', 'Niemand da? Dann treten Rüdiger, Oma Gerda und der Croupier mit deinem Einsatz an. Chance 1 zu 4, Auszahlung 4×.'] },
  bowling: { t: 'Bowling', k: 'Strike zahlt bis 20×', a: '#c04aff', g: 'sofort', h: '0 %', r: ['Zwei Kugeln, zehn Pins. Räumst du alle ab, ist es ein Strike oder ein Spare.', 'Gerade ist sicher, mit Kurve zahlt der Strike 4×, blind geworfen 20×.', 'Bei jedem Wurf ergeben alle Ausgänge zusammen genau deinen Einsatz.'] },
  huetchen: { t: 'Hütchenspiel', k: 'Er mogelt. Die Quote nicht.', a: '#ff8a3c', g: 'sofort', h: '0 %', r: ['Schau zu, wie die Becher wandern, und tipp dann, wo die Kugel liegt.', 'Mitverfolgen hilft nicht, der Kerl hat flinke Finger: Die Kugel wird erst bei deinem Tipp fair ausgelost.', 'Bei 3 Bechern triffst du in einem von 3 Fällen und bekommst 3×, bei 5 Bechern 5×.'] },
  craps: { t: 'Craps', k: 'Zwei Würfel, 18 Wetten', a: '#ff3b52', g: 'tisch', h: '0 %', r: ['Setz mit oder gegen den Würfler. Im ersten Wurf gewinnen für ihn 7 und 11, bei 2, 3 und 12 verliert er. Jede andere Zahl wird sein Punkt, und der muss vor der nächsten 7 noch einmal fallen.', 'Zahlen und Pasche bleiben liegen, bis sie kommen oder die 7 fällt. Du kannst sie jederzeit zurücknehmen.', 'Jede Wette zahlt genau den Kehrwert ihrer Chance, ob mit dem Würfler (2,03×) oder auf zwei Sechsen (36×).'] },
  darts: { t: 'Darts', k: 'Drei Pfeile, bis 352×', a: '#ff4a3c', g: 'sofort', h: '0 %', r: ['Such dir ein Ziel und wirf drei Pfeile. Je mehr treffen, desto mehr gibt es.', 'Die einfache 20 triffst du jedes zweite Mal, die Triple 20 jedes fünfte, das Bullseye jedes zehnte.', 'Drei Mal ins Schwarze klappt in einer von 1.000 Runden und zahlt 352×. Alle Ausgänge zusammen ergeben genau deinen Einsatz.'] },
  angeln: { t: 'Nachtangeln', k: '20 Arten, eine heißt Nessie', a: '#2fb4e8', g: 'sofort', v: '+0,1 bis 0,12 %', r: ['Köder wählen, auswerfen, hoffen. Was anbeißt, wird sofort nach Seltenheit bezahlt.', 'Der Wurm fängt oft etwas Kleines, Dynamit fast nur Schrott, dafür ab und zu ein Ungeheuer.', 'Jede Art landet mit deinem Rekordgewicht im Lexikon.', 'Aus 1.000 Würfen kommen im Schnitt gut 1.001 Einsätze zurück.'] },
  duell: { t: 'Duell', k: 'Du gegen echte Spieler', a: '#ff5a3c', g: 'tisch', h: '0 %', r: ['Leg einen Einsatz hin und fordere jemanden heraus oder warte, wer sich traut. Der Gegner legt gleich viel dazu.', 'Dem Forderer gehört die Krone, dem anderen die Null. Der Sieger bekommt beide Einsätze.', 'Kommt keiner, springt das Haus ein. Die Münze ist fair, die Chance immer genau 50 zu 50.'] },
  vulkan: { t: 'Vulkan', k: 'Lawinen, Freispiele, bis 20×', a: '#ff6a1e', g: 'automat', v: '+0,11 %', r: ['Neun gleiche Steine irgendwo auf dem Feld gewinnen. Sie zerplatzen, neue fallen nach, und der Multiplikator steigt.', 'Vier Vulkane bringen acht Freispiele mit doppelten Stufen, bis zu 20×.', 'Alle Lawinen und Freispiele zusammen geben im Schnitt einen Hauch mehr zurück, als du einsetzt.'] },
  elfer: { t: 'Elfmeter', k: 'Fünf Ecken, ein Torwart', a: '#a6f02a', g: 'sofort', h: '0 %', r: ['Such dir eine Ecke aus und schieß. Geht der Ball rein, steigt die Quote, und du darfst noch mal.', 'In der Kreisliga hält der Torwart eine von fünf Ecken, in der Bundesliga zwei, im WM-Finale drei. Welche, wird bei jedem Schuss neu gelost.', 'Jedes Tor zahlt genau das, was es an Risiko kostet. Nach jedem Treffer kannst du aufhören.'] },
  huhn: { t: 'Hühnerstraße', k: '16 Spuren, ein Huhn', a: '#ffd23f', g: 'sofort', h: '0 %', r: ['Bring das Huhn Spur für Spur über die Straße und steig aus, bevor es ein Laster erwischt.', 'Leicht überlebt es jede Spur zu 91,7 %, irre nur zu 60 %.', 'Jede Spur zahlt genau das, was sie an Risiko kostet.'] },
  battle: { t: 'Kisten-Battle', k: 'Gegen Freunde oder Bots', a: '#ff4a5e', g: 'sofort', h: '0 %', r: ['Alle öffnen dieselben Kisten. Wer am Ende am meisten hat, bekommt den Topf und alle Skins. Spiel gegen Bots, oder mach ein Battle auf und lass die anderen einsteigen.', 'Im Topf liegen drei Viertel aller Einsätze und dazu ein Viertel vom Wert aller Funde. Der Sieger macht also immer Gewinn.', 'Im verrückten Modus gewinnt der mieseste Fund.', 'Jeder hat dieselbe Chance, bei Gleichstand entscheidet das Los.'] },
  megarad: { t: 'Mega-Rad', k: '53 Felder, bis 48× und mehr', a: '#b04aff', g: 'tisch', h: '0 %', r: ['Setz auf 2, 4, 6, 12, 24 oder 48. Bleibt das Rad dort stehen, bekommst du so viel mal deinen Einsatz.', 'Auf ×2 und ×3 wird mit doppelter oder dreifacher Quote weitergedreht.', 'Jede Zahl kommt genau so oft vor, wie ihre Quote verlangt: die 2 auf 24 Feldern, die 48 auf einem.'] },
  upgrade: { t: 'Upgrader', k: 'Aus wenig mach Messer', a: '#2fe08a', g: 'sofort', h: '0 %', r: ['Such dir einen Skin aus und setz einen Betrag. Bleibt die Nadel im leuchtenden Bogen stehen, gehört dir sein Wert.', 'Die Chance ist genau dein Einsatz geteilt durch den Wert. 100 € auf einen Skin für 1.000 € sind 10 %.'] },
  roulette: { t: 'Roulette', k: '37 Fächer, echter Kessel', a: '#ff3b52', g: 'tisch', h: '0 %', r: ['Klick auf den Tisch, um den gewählten Chip zu setzen. Du kannst beliebig viele Felder belegen.', 'Eine Zahl zahlt das 37-Fache, Dutzend und Kolonne 3,08×, Rot oder Schwarz 2,06×.', 'Unter „Mit allen“ setzen alle Spieler am selben Tisch. Nach dem ersten Chip bleiben 20 Sekunden, dann rollt eine Kugel für alle.', 'Ein echtes Casino zahlt auf eine Zahl nur das 36-Fache. Der Unterschied ist sein Gewinn.'] },
  blackjack: { t: 'Blackjack', k: 'Der Croupier steht auf 17', a: '#3d8bff', g: 'karten', h: 'rund 0,5 % bei guter Strategie', r: ['Komm näher an 21 als der Croupier, ohne darüber zu landen.', 'Blackjack zahlt 3 zu 2. Teilen geht bis zu vier Hände, Verdoppeln mit den ersten zwei Karten.', 'Sechs Decks, jede Runde frisch gemischt. Hier zählt Können.'] },
  holdem: { t: 'Texas Hold’em', k: 'Du gegen den Croupier', a: '#22d07a', g: 'karten', h: 'rund 0,2 % vom Ante bei perfektem Spiel', r: ['Du bekommst zwei Karten und siehst drei auf dem Tisch. Dann steigst du aus oder legst den doppelten Ante nach.', 'Der Croupier braucht mindestens ein Paar Vieren. Sonst bekommst du den Ante bezahlt und den Rest zurück.', 'Richtig ist Mitgehen in etwa 82 % der Fälle. Wer nur bei starken Händen mitgeht, verliert.'] },
  crash: { t: 'Crash', k: 'Eine Rakete für alle', a: '#ff7a1f', g: 'sofort', h: '0 % ab 1,25×', r: ['Die Rakete startet bei 0,5×. Wer unter 1× aussteigt, macht Verlust.', 'Jede fünfte Rakete stürzt ab, bevor sie 1,25× erreicht. Dein Einsatz ist dann weg.', 'Ab 1,25× ist jeder Ausstieg genau fair: Die Chance auf x ist 1/x. 2× klappt jedes zweite Mal.', 'Unter „Mit allen“ sitzen alle in derselben Rakete. Nach dem Ersten bleiben 12 Sekunden zum Einsteigen, dann springt jeder ab, wann er will.'] },
  plinko: { t: 'Plinko', k: 'Bis zu 500 Bälle pro Klick', a: '#ff3d9a', g: 'sofort', v: '+0,05 %', r: ['Wirf 1 bis 500 Bälle auf einmal oder halte den Knopf gedrückt. Der Einsatz gilt pro Ball.', 'An jedem Stift geht es 50 zu 50 nach links oder rechts. Die Mitte trifft der Ball in 22,6 % der Fälle.', 'Einen der beiden Ränder trifft er in einem von 2.048 Fällen.'] },
  kiste: { t: 'Kisten öffnen', k: '132 Skins in 12 Kisten', a: '#ffb52e', g: 'sofort', h: '0 %', r: ['Fundraten wie bei CS:GO: 79,92 % blau, 15,98 % lila, 3,2 % pink, 0,64 % rot, 0,26 % gold.', 'Der Inhalt ist im Schnitt genau so viel wert, wie die Kiste kostet, und wird sofort ausgezahlt.', 'Jeder Skin landet in deinem Lexikon. Der Zustand ist nur Optik.'] },
  mines: { t: 'Mines', k: '25 Felder, du wählst die Minen', a: '#1fd99a', g: 'sofort', h: '0 %', r: ['Decke Edelsteine auf und steig aus, bevor du eine Mine triffst.', 'Jedes Feld zahlt genau das, was es an Risiko kostet, egal wie viele Minen du wählst.'] },
  turm: { t: 'Turm', k: 'Acht Etagen bis 6.561×', a: '#4d7dff', g: 'sofort', h: '0 %', r: ['Das Huhn klettert den Turm hoch. Wähle auf jeder Etage ein Fenster. Steckt eine Falle drin, stürzt es ab.', 'Leicht zahlt pro Etage 1,33×, mittel 1,5×, schwer 2×, irre 3×.', 'Du kannst nach jeder Etage aussteigen.'] },
  slot: { t: 'Einarmiger Bandit', k: 'Drei Siebenen zahlen 510×', a: '#ff3348', g: 'automat', v: '+0,125 %', r: ['Drei gleiche Symbole in der Mitte gewinnen, zwei Kirschen verdoppeln.', 'Drei Walzen mit je 20 Stopps, 8.000 Stellungen. Alle Gewinne zusammen ergeben 8.010 Einsätze.'] },
  slot5: { t: 'Zero Deluxe', k: 'Fünf Walzen, zehn Linien', a: '#23d57c', g: 'automat', v: '+0,11 %', r: ['Drei oder mehr gleiche Symbole von links auf einer der zehn Linien gewinnen.', 'Die grüne Null ersetzt jedes Symbol.', '3,2 Millionen Stellungen, und jede Linie zahlt über alle einen Hauch mehr zurück, als du setzt.'] },
  poker: { t: 'Video Poker', k: 'Royal Flush zahlt 976×', a: '#6a7bff', g: 'karten', h: '0 % bei perfektem Spiel', r: ['Fünf Karten, behalte die guten, tausche einmal den Rest.', 'Ab einem Paar Buben gibt es Geld. Jeder Fehler kostet dich auf Dauer etwas.'] },
  hilo: { t: 'Hi-Lo', k: 'Höher, tiefer oder gleich', a: '#19c8ff', g: 'karten', h: '0 %', r: ['Rate, ob die nächste Karte höher, tiefer oder gleich ist. Zwei ist die niedrigste, Ass die höchste.', 'Jede Karte kommt aus einem frischen Deck. Jeder Tipp zahlt 13 geteilt durch die Zahl der passenden Ränge.'] },
  baccarat: { t: 'Baccarat', k: 'Spieler, Bank oder Gleichstand', a: '#a35bff', g: 'karten', h: '0 %', r: ['Wer näher an 9 kommt, gewinnt. Bilder und Zehnen zählen null.', 'Acht Decks, echte Ziehregeln. Spieler gewinnt 44,6 %, Bank 45,9 %, Gleichstand 9,5 %.'] },
  bus: { t: 'Ride the Bus', k: 'Vier Karten, vier Fragen', a: '#ff4438', g: 'karten', h: '0 %', r: ['Farbe, höher oder tiefer, dazwischen oder außerhalb, Kartenfarbe. Nach jeder richtigen Antwort darfst du aussteigen.', 'Ein Deck, gezogene Karten kommen nicht zurück. Gleicher Kartenwert zählt immer als falsch.'] },
  sicbo: { t: 'Sic Bo', k: 'Drei Würfel, 45 Wetten', a: '#ffd23f', g: 'tisch', h: '0 %', r: ['Setz auf Summen, Paare, Drillinge oder einzelne Zahlen.', 'Jede Wette zahlt 216 geteilt durch die Zahl der passenden Würfe.', 'Eine einzelne Zahl zahlt 2×, 3× oder 21×, je nachdem wie oft sie fällt.'] },
  keno: { t: 'Keno', k: '20 aus 80 Kugeln', a: '#ff5fb0', g: 'sofort', h: '0 %', r: ['Wähle 1 bis 10 Zahlen, dann werden 20 von 80 Kugeln gezogen.', 'Staatliches Keno behält etwa die Hälfte. Hier kommt im Schnitt alles zurück.'] },
  los: { t: 'Rubbellose', k: '12 Lose bis 100.000 €', a: '#34d1bf', g: 'sofort', v: '+0,125 %', r: ['Zwölf Lose von 2 € bis 100.000 €. Rubbel mit Finger oder Maus, ganz ohne Dreck unterm Nagel.', 'Je nach Los gewinnen drei gleiche Beträge, drei gleiche Symbole oder deine Glückszahlen. Bei manchen Losen vervielfacht das letzte Feld den Gewinn.', 'Von einer Million Losen jeder Sorte steht fest, wie viele was gewinnen. Zusammen zahlen sie 0,125 % mehr aus, als sie kosten.'] },
  rennen: { t: 'Pferderennen', k: 'Ein Rennen für alle', a: '#8bdc3f', g: 'tisch', h: '0 %', r: ['Die Siegchance steht an jedem Pferd, die Quote ist 100 geteilt durch die Chance.', 'Mit allen: Jeder wettet auf sein Pferd, dann seht ihr alle dasselbe Rennen.'] },
  wuerfel: { t: 'Würfel', k: 'Du bestimmst das Risiko', a: '#ff4a6a', g: 'sofort', h: '0 %', r: ['Stell deine Gewinnchance zwischen 1 und 95 % ein. Ausgezahlt wird 100 geteilt durch die Chance.'] },
  muenze: { t: 'Münzwurf', k: 'Doppelt oder nichts', a: '#f5b83d', g: 'tisch', h: '0 %', r: ['Die Münze ist fair. Jeder richtige Tipp verdoppelt, ein falscher kostet alles.', 'Nach jedem Treffer kannst du mitnehmen, was da liegt.'] },
};
const GRUPPEN = [['', 'Alle'], ['lieb', 'Lieblinge'], ['tisch', 'Tische'], ['karten', 'Karten'], ['automat', 'Automaten'], ['sofort', 'Schnelle Spiele']];
const haupt = $('#haupt'), kopf = $('#kopf'), rufer = $('#croupier');
let ich = null, feed = [], halt = false, spiel = null, liveAus = null, seite = '', tafelDaten = null, uhr, rad = null, aufbau = 0;

/* ---------- Eigenes Design ---------- */
let design = STANDARD;
function nimmDesign(d) {
  if (JSON.stringify(d) === JSON.stringify(design) && document.documentElement.dataset.thema) return;
  design = d; wende(d); setzeRuecken(RUECKEN[d.ruecken][1], RUECKEN[d.ruecken][2]); setzeBlatt(d.karten); hintergrund(d.hinter, farben(d)[4] || '#ff3b52'); merke('design', JSON.stringify(d));
}
try { nimmDesign(gueltig(JSON.parse(merke('design')))); } catch { nimmDesign(STANDARD); }

/* ---------- Geldanzeige ---------- */
// verdeckt: schon gutgeschrieben, aber noch nicht gezeigt (Bälle in der Luft). unterwegs: Einsätze, deren Antwort noch fehlt.
let gezeigt = 0, verdeckt = 0, unterwegs = 0, offeneZuege = 0;
const sichtbar = () => ich.bal - verdeckt - unterwegs;
function zeigeGeld() {
  halt = false;
  const el = $('#geld'), c = sichtbar();
  if (!el) return;
  const von = gezeigt; gezeigt = c;
  el.classList.toggle('blank', c < 100); el.classList.toggle('lang', geld(c).length > 11);
  if (von === c) { el.textContent = geld(c); return; }
  el.classList.remove('hoch', 'runter'); void el.offsetWidth; el.classList.add(c > von ? 'hoch' : 'runter');
  if (ruhig()) { el.textContent = geld(c); return; }
  const t0 = performance.now(), nr = `${t0}`;
  el.dataset.lauf = nr;
  const schritt = (t) => {
    if (el.dataset.lauf !== nr) return;
    const x = Math.min(1, Math.max(0, (t - t0) / 550)), e = 1 - (1 - x) ** 3;
    el.textContent = x < 1 ? zahl((von + (c - von) * e) / 100) + ' €' : geld(c);
    if (x < 1) requestAnimationFrame(schritt);
  };
  requestAnimationFrame(schritt);
}
/** Nach einem Update passen neue Dateien nicht zu den schon geladenen. Dann lädt sich die Seite beim nächsten Seitenwechsel neu. */
let version, veraltet = false, aufgeschoben = null;
function neuLaden() {
  const war = +sessionStorage.getItem('neugeladen') || 0; if (Date.now() - war < 15e3) return false;
  sessionStorage.setItem('neugeladen', Date.now()); location.reload(); return true;
}
function neuerStand(neu, vonAussen) {
  // Während eigene Züge laufen, bringt ihre Antwort ohnehin den neuesten Stand.
  // Ein Stand von außen, der dabei eintrifft, kann aber noch neuer sein: Er wartet, bis die Antwort da ist.
  if (vonAussen && offeneZuege) { if (!(aufgeschoben?.nr > neu.nr)) aufgeschoben = neu; return; }
  if (vonAussen && ich && neu.nr < ich.nr) return;
  ich = ctx.ich = neu;
  if (neu.v !== (version ??= neu.v)) veraltet = true;
  if (vonAussen && seite !== 'design') nimmDesign(neu.design);
  if (!halt) { zeigeGeld(); if (vonAussen) { spiel?.neu?.(); malLeiste(); } }
  if (seite === '' && vonAussen && !rad?.dreht) { radInfo(); malTag(); }
}

/* ---------- Croupier ---------- */
let rufzeit;
function croupier(text, titel, art = '') {
  rufer.innerHTML = html`<div class="blase ${art}">${titel ? html`<strong>${titel}</strong>` : ''}<p>${text}</p></div>`;
  clearTimeout(rufzeit);
  rufzeit = setTimeout(() => { rufer.innerHTML = ''; }, 4500);
}
rufer.onclick = () => { rufer.innerHTML = ''; };

/* ---------- Neue Erfolge ---------- */
const wartend = [];
let ehrt = false;
function ehre(l) { wartend.push(...l); if (!ehrt) naechsteEhre(); }
function naechsteEhre() {
  const k = wartend.shift();
  ehrt = !!k;
  if (!k) return;
  const e = ERFOLGE[k], el = bau(html`<a class="ehrung" href="#lexikon">${bild(e.bild)}<span><small>Neuer Erfolg</small><b>${e.name}</b>${e.text}</span></a>`);
  document.body.append(el);
  setTimeout(() => { el.classList.add('weg'); setTimeout(() => { el.remove(); naechsteEhre(); }, 400); }, wartend.length > 2 ? 1500 : 3200);
}

/* ---------- Was ein Spieltisch benutzen darf ---------- */
const ctx = {
  ich: null,
  meldung: (t) => croupier(t, '', 'hinweis'),
  sage: (art, titel, r) => croupier(spielspruch(r?.unter || seite, art, { g: geld(Math.abs(r?.netto || 0)), s: r?.serie }), titel, r ? (r.netto < 0 ? 'minus' : r.netto > 0 ? 'plus' : '') : ''),
  zeigeGeld: () => zeigeGeld(),
  /** Hält einen Gewinn zurück, bis er auf dem Bildschirm angekommen ist. Mit Minus wieder freigeben. */
  verdecke(c) { verdeckt += c; },
  frei: () => sichtbar(),
  /** Schickt einen Zug an den Server. Bis fertig() oder zeigeGeld() bleibt der neue Kontostand verdeckt. */
  async zug(aktion, daten, abzug = 0) {
    if (Number.isNaN(abzug)) { auto = null; ctx.meldung('Gib einen Einsatz in Euro ein, zum Beispiel 50.'); return null; }
    if (abzug > sichtbar()) abzug = 0;
    halt = true; offeneZuege++; unterwegs += abzug;
    if (abzug) { const el = $('#geld'); el.dataset.lauf = ''; el.textContent = geld(gezeigt = sichtbar()); }
    let a;
    try {
      a = await api.ruf('spiel', { aktion, daten });
    } catch (e) {
      offeneZuege--; unterwegs -= abzug; if (aufgeschoben && !offeneZuege && ich) { const s = aufgeschoben; aufgeschoben = null; if (s.nr > ich.nr) ich = ctx.ich = s; }
      if (e.status === 401) { abgemeldet(); return null; }
      auto = null; zeigeGeld(); ctx.meldung(e.message);
      if (e.status === 0 || e.status === 500) holeStand();
      return null;
    }
    offeneZuege--; unterwegs -= abzug;
    if (!ich) return null;
    if (aufgeschoben) { if (aufgeschoben.nr > a.ich.nr) a.ich = aufgeschoben; if (!offeneZuege) aufgeschoben = null; }
    if (a.ich.v !== version) veraltet = true;
    if (a.ich.nr > ich.nr) { geschafft(ich.aufgaben, a.ich.aufgaben); ich = ctx.ich = a.ich; }
    if (a.result.erfolge) neueErfolge.push(...a.result.erfolge);
    wach();
    return a.result;
  },
  async crashEnde(signal) {
    try { const a = await api.ruf('crash', {}, signal); if (!a.ich.crash && ich) { ich = ctx.ich = a.ich; if (a.result?.erfolge) neueErfolge.push(...a.result.erfolge); } return a; } catch { return null; }
  },
  ehre() { malLeiste(); arenaPost(); if (neueErfolge.length) ehre(neueErfolge.splice(0)); aufstieg(); if (neuGeschafft.length) { const t = neuGeschafft.splice(0); setTimeout(() => { if (ich) croupier(wahl('fertig'), `Aufgabe geschafft: ${t[0]}`, 'plus'); }, 2600); } },
  fertig(r, titel) {
    zeigeGeld(); runde++;
    const n = r.netto, vorher = ich.bal - n;
    let art, ton_ = 'verlust';
    if (n < 0) {
      if (ich.bal + ich.imSpiel < 100) art = 'pleite';
      else if (r.serie >= 4 && Math.random() < 0.5) art = 'serie';
      else art = -n >= Math.max(200_000, vorher * 0.25) ? 'gross' : 'verlust';
    } else if (n === 0) { art = 'patt'; ton_ = 'chip'; } else { art = n >= Math.max(200_000, vorher * 0.25) || r.zurueck >= r.gesetzt * 20 ? 'jackpot' : 'gewinn'; ton_ = art === 'jackpot' ? 'gross' : 'gewinn'; }
    ton[ton_]();
    const l = ['verlust', 'gewinn', 'jackpot'].includes(art) && Math.random() < 0.7 ? lage(r, vor, vorher, new Date().getHours()) : null; vor = { netto: n, gesetzt: r.gesetzt, serie: r.serie };
    if (l) croupier(wahl(l, { e: geld(r.gesetzt) }), html`${titel} <em>${plus(n)}</em>`, n < 0 ? 'minus' : 'plus'); else ctx.sage(art, html`${titel} <em>${plus(n)}</em>`, r);
    ctx.blitz(n); malLeiste();
    if (art === 'jackpot') { regen(); auto = null; }
    ctx.ehre(); bilanz();
  },
  /** Lässt den Betrag über der Bühne aufleuchten. */
  blitz(n) {
    const b = $('.buehne');
    if (!b || !n) return;
    $('.betrag', b)?.remove();
    b.classList.remove('gewonnen', 'verloren'); void b.offsetWidth; b.classList.add(n > 0 ? 'gewonnen' : 'verloren');
    if (n > 0) { const el = bau(html`<output class="betrag">${plus(n)}</output>`); b.append(el); setTimeout(() => el.remove(), 2200); }
  },
  bilanz: () => bilanz(),
  /** Alle anderen Spieler, wer gerade online ist zuerst. */
  async spieler() { await holeTafel(); const da = new Set(tafelDaten?.da); return (tafelDaten?.jetzt || []).filter((p) => p.id !== ich?.id).map((p) => ({ ...p, da: da.has(p.id) })).sort((a, b) => b.da - a.da); },
  regen: () => regen(),
};
const neueErfolge = [];

const neuGeschafft = [];
function geschafft(alt, neu) { if (alt.tag !== neu.tag) return; aufgaben(neu.tag).forEach((a, i) => { if (alt.n[i] < a.ziel && neu.n[i] >= a.ziel) neuGeschafft.push(a.text); }); }

/* ---------- Autospiel ---------- */
let vor = null; // letzte Runde, damit der Croupier Muster erkennt
const AUTO = new Set(['slot', 'slot5', 'vulkan', 'wuerfel', 'baccarat', 'kiste', 'upgrade', 'megarad', 'angeln', 'darts', 'bowling', 'greifer', 'korb', 'tresor']);
let auto = null, runde = 0;
/** Drückt den großen Knopf immer wieder, bis jemand stoppt, das Geld nicht reicht oder etwas Großes fällt. */
function autospiel(el) {
  const h = $('.pult .haupt', el), b = bau(html`<button class="leise autoknopf" aria-pressed="false">Autospiel</button>`);
  if (!h) return;
  h.after(b);
  b.onclick = async () => {
    if (auto) { auto = null; return; }
    const ich_ = (auto = {}), da = () => auto === ich_ && b.isConnected; let n = 0;
    b.setAttribute('aria-pressed', true); b.textContent = 'Autospiel stoppen';
    while (da()) {
      if (h.disabled || document.hidden) { await new Promise((ok) => setTimeout(ok, 120)); continue; }
      const vor = runde; h.click();
      for (let i = 0; da() && runde === vor && i < 500; i++) await new Promise((ok) => setTimeout(ok, 120));
      if (runde === vor) break;
      if (da()) b.textContent = `Autospiel stoppen (${++n})`;
      await new Promise((ok) => setTimeout(ok, dauer(900)));
    }
    if (auto === ich_) auto = null;
    b.setAttribute('aria-pressed', false); b.textContent = 'Autospiel';
  };
}

/* ---------- Andere Spieler: Duelle und Sticheleien ---------- */
const gemeldet = new Set();
function zettel(titel, text, ziel, bildname) {
  const el = bau(html`<a class="ehrung zettel" href="${ziel}">${bild(bildname)}<span><small>${titel}</small>${text}</span></a>`);
  $('.zettel')?.remove(); document.body.append(el); ton.gewinn();
  setTimeout(() => { el.classList.add('weg'); setTimeout(() => el.remove(), 400); }, 6500);
}
/** Nachrichten aus der Arena, sobald die laufende Runde auf dem Bildschirm zu Ende ist. */
function arenaPost() {
  if (!ich?.kpost?.length || halt) return;
  const l = ich.kpost; ich.kpost = []; api.ruf('spiel', { aktion: 'kampf.gelesen' }).catch(() => {});
  l.forEach((m, i) => setTimeout(() => { if (!ich) return; const [t, x, b, ziel] = nachricht(m, SPIELE); zettel(t, x, '#' + (ziel || 'arena'), b); if (m.e === 1 || m.platz === 1) { ton.gross(); regen(); } }, 900 + i * 5200));
  if (l.some((m) => m.art === 'ende' || m.art === 'turnier')) holeTafel();
}
/** Meldet neue Forderungen und Sprüche von anderen genau einmal. */
function post() {
  const d = ich.duelle.find((x) => x.fuerMich && !gemeldet.has(x.von + x.t));
  if (d) { gemeldet.add(d.von + d.t); if (seite !== 'duell') zettel(`${d.name} fordert dich heraus`, html`<b>Duell um ${geld(d.bet)}</b>Annehmen oder kneifen?`, '#duell', 'spiel/duell'); }
  for (const x of ich.raeume) if (!gemeldet.has('b' + x.von + x.t)) { gemeldet.add('b' + x.von + x.t); if (seite !== 'battle' && x.von !== ich.id && Date.now() - x.t < 6e5) zettel(`${x.e[0].name} sucht Gegner`, html`<b>Kisten-Battle um ${geld(x.bet)}</b>Noch ${x.plaetze - x.e.length} ${x.plaetze - x.e.length === 1 ? 'Platz' : 'Plätze'} frei. Traust du dich?`, '#battle', 'spiel/battle'); }
  for (const k of ich.arena.kaempfe) if (k.fuerMich && !gemeldet.has('k' + k.id)) { gemeldet.add('k' + k.id); if (seite !== 'arena') zettel(`${k.gegner.name} fordert dich heraus`, html`<b>${SPIELE[k.spiel].t}, ${k.runden} Runden um ${geld(k.bet)}</b>Annehmen oder kneifen?`, '#arena', 'spiel/' + k.spiel); }
  arenaPost();
  if (ich.stiche.length) {
    const l = ich.stiche; ich.stiche = []; api.ruf('spiel', { aktion: 'stiche.weg' }).catch(() => {});
    l.slice(-3).forEach((x, i) => setTimeout(() => { if (ich && STICHEL[x.i]) croupier(STICHEL[x.i], `${x.v} stichelt`, 'stich'); }, i * 4700));
  }
}
const skinTeile = (k) => { const i = k.lastIndexOf('-'), n = +k.slice(i + 1), kiste = k.slice(0, i), [waffe, titel_] = (DINGE[kiste]?.[n]?.[0] || '').split(' | '); return { kiste, n, waffe, titel: titel_, st: KISTE_STUFE[n], f: STUFENFARBE[KISTE_STUFE[n]] }; };
/** Der Lieblingsskin groß im Scheinwerferlicht, ein Klick öffnet ihn in 3D. */
const sockel = (k, z) => { const s = skinTeile(k); return html`<button class="schaustueck" style="--f:${s.f}" data-lupe="${k}" ${z == null ? '' : html`data-z="${z}"`} aria-label="${s.waffe} ${s.titel} in 3D ansehen">${bild('gross/' + k)}<span><small>${s.waffe}, ${STUFEN[s.st]}</small><b>${s.titel}</b><em>${geld(wertVon(s.kiste, s.n))}</em></span></button>`; };
const kleinSkin = (id) => { const k = tafelDaten?.jetzt.find((x) => x.id === id)?.zeig; return k ? html`<span class="zeigt" style="--f:${skinTeile(k).f}">${bild('ding/' + k)}</span>` : ''; };
async function zeigeSkin(k) {
  try { const a = await api.ruf('spiel', { aktion: 'zeig', daten: { k } }); ich.zeig = a.ich.zeig; $('.schaustueck')?.replaceWith(bau(sockel(k, ich.skins[k].z))); if (seite === 'rangliste' || seite === '') holeTafel(); return true; } catch (x) { ctx.meldung(x.message); return false; }
}
/** Was ein Spieler vorzuweisen hat, und wo er am meisten liegen lässt. */
function vitrine(name, v) {
  if (!v.runden) return html`<p>${name} hat noch keine Runde gespielt. Traut sich wohl nicht.</p>`;
  const spiel_ = (s) => SPIELE[s]?.t || s;
  const r = html`<p class="rangzeile">${wappen(v.w, 'klein')}<span><b>${RAENGE[rangVon(v.w)][0]}</b>, ${zahl(v.w)} Wertung${v.pokale ? `, ${v.pokale} ${v.pokale === 1 ? 'Turniersieg' : 'Turniersiege'}` : ''}<small>${v.bilanz ? `Gegen dich: ${v.bilanz.n} ${v.bilanz.n === 1 ? 'Sieg' : 'Siege'}, ${v.bilanz.s} ${v.bilanz.s === 1 ? 'Niederlage' : 'Niederlagen'}` : 'Ihr habt noch nie gegeneinander gespielt.'}</small></span></p>`;
  return html`${v.zeig ? sockel(v.zeig, v.z) : ''}${r}${v.vorn.length ? html`<ul class="regal">${v.vorn.map((k) => { const i = k.lastIndexOf('-'), n = +k.slice(i + 1); return html`<li style="--f:${STUFENFARBE[KISTE_STUFE[n]]}">${bild('ding/' + k)}<span>${DINGE[k.slice(0, i)]?.[n]?.[0].split(' | ').at(-1) || ''}</span></li>`; })}</ul>` : ''}
    <p><b>${zahl(v.runden)}</b> Runden, <b>${v.skins}</b> ${v.skins === 1 ? 'Skin' : 'Skins'}, <b>${v.erfolge}</b> ${v.erfolge === 1 ? 'Erfolg' : 'Erfolge'}. ${v.oft ? `Klebt am liebsten bei ${spiel_(v.oft.s)}.` : ''}</p>
    ${v.top ? html`<p>Größter Gewinn: <b class="plus">${plus(v.top.n)}</b> bei ${spiel_(v.top.s)}. Seitdem redet ${name} von nichts anderem.</p>` : ''}
    ${v.tief ? html`<p>Wunder Punkt: ${spiel_(v.tief.s)}. Dort liegen <b class="minus">${geld(-v.tief.d)}</b> begraben.</p>` : ''}`;
}
function spielerKarte(id) {
  const p = tafelDaten?.jetzt.find((x) => x.id === id), w = tafelDaten?.woche.find((x) => x.id === id);
  if (!p || id === ich.id) return;
  const da = tafelDaten.da?.includes(id);
  const d = bau(html`<dialog class="spielerkarte"><header>${avatar(voll(p))}<div><h2>${p.name}</h2><p>${titel(p.stufe)}, Level ${p.stufe}${da ? html`<em>online</em>` : ''}</p></div></header>
    <dl><div><dt>Vermögen</dt><dd>${geld(p.v)}</dd></div><div><dt>Diese Woche</dt><dd class="${w.v < 0 ? 'minus' : w.v ? 'plus' : ''}">${plus(w.v)}</dd></div></dl>
    <div class="vitrine" aria-live="polite"></div>
    <div class="reihe"><a class="knopf haupt" href="#arena">Herausfordern</a><a class="knopf leise" href="#duell">Münzduell</a></div><h3>Sticheln</h3><ul>${STICHEL.map((t, i) => html`<li><button data-i="${i}">${t}</button></li>`)}</ul><button class="leise" data-zu>Schließen</button></dialog>`);
  document.body.append(d); d.onclose = () => d.remove();
  api.ruf('spieler?id=' + encodeURIComponent(id)).then((v) => { if (d.isConnected) $('.vitrine', d).innerHTML = vitrine(p.name, v); }).catch(() => {});
  d.onclick = async (e) => {
    if (e.target === d || e.target.closest('[data-zu]')) return d.close();
    if (e.target.closest('a')) { ctx.gegen = id; d.close(); return; }
    const b = e.target.closest('[data-i]'); if (!b) return;
    d.close();
    try { await api.ruf('spiel', { aktion: 'stichel', daten: { an: id, i: +b.dataset.i } }); ton.chip(); croupier(da ? wahl('stichda') : wahl('stichweg'), `An ${p.name} geschickt`, 'hinweis'); } catch (x) { ctx.meldung(x.message); }
  };
  d.showModal();
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-spieler]'); if (b && ich) spielerKarte(b.dataset.spieler); });

/* ---------- Level ---------- */
let level = 0;
const fortschritt = () => { const n = stufe(ich), p = punkte(ich); return ((p - ab(n)) / (ab(n + 1) - ab(n))) * 100; };
function malLevel() { const el = $('#level'); if (!el) return; const n = stufe(ich); el.style.setProperty('--p', fortschritt().toFixed(1)); $('b', el).textContent = n; el.setAttribute('aria-label', `Level ${n}, ${titel(n)}. Zum Profil`); el.title = `Level ${n}, ${titel(n)}`; }
function aufstieg() {
  const n = stufe(ich); malLevel();
  if (level && n > level) { const el = bau(html`<a class="ehrung aufstieg" href="#profil"><i>${n}</i><span><small>${titel(n) !== titel(level) ? 'Neuer Titel' : 'Level aufgestiegen'}</small><b>${titel(n)}</b>${wahl('auf', { s: n })}</span></a>`); setTimeout(() => { document.body.append(el); ton.gewinn(); setTimeout(() => { el.classList.add('weg'); setTimeout(() => el.remove(), 400); }, 4200); }, 1600); }
  level = n;
}

/* ---------- Wer trödelt, bekommt einen Spruch ---------- */
let traege, gemeckert = 0;
function wach() { clearTimeout(traege); if (ich && SPIELE[seite] && gemeckert < 3) traege = setTimeout(() => { if (document.hidden || offeneZuege || !SPIELE[seite]) return; gemeckert++; croupier(wahl('still'), '', 'hinweis'); }, 40e3 + gemeckert * 60e3); }
addEventListener('pointerdown', wach, { passive: true });

/** Münzregen bei großen Gewinnen. */
function regen() {
  if (ruhig()) return;
  jubel(stil.jubel);
}

async function holeStand() {
  try {
    const a = await api.ruf('ich');
    if (!a.ich) return abgemeldet();
    neuerStand(a.ich, true);
  } catch { /* nächster Versuch bei der nächsten Aktion */ }
}

/* ---------- Seiten ---------- */
const spielDatei = (k) => `./spiele/${{ kiste: 'kisten' }[k] || k}.js`;
/** Das Spiel lädt schon, während der Finger noch auf der Kachel liegt oder die Maus darüber steht. */
for (const art of ['pointerover', 'pointerdown', 'focusin']) document.addEventListener(art, (e) => { const k = e.target.closest?.('a[href^="#"]')?.hash.slice(1); if (k && k !== seite && ich && SPIELE[k]) import(spielDatei(k)).catch(() => {}); }, { passive: true });
const NAV = [['', 'Spiele'], ['arena', 'Arena'], ['lexikon', 'Lexikon'], ['rangliste', 'Rangliste'], ['quoten', 'Quoten'], ['profil', 'Profil']];
const ICON = {
  admin: '<path d="M12 3l7.500 3v5.500c0 4.600-3 7.800-7.500 9.500-4.500-1.700-7.500-4.900-7.500-9.500V6z"/><path d="M9 12l2.200 2.200L15.200 10"/>',
  '': '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  arena: '<path d="M4 4l10.500 10.500M20 4L9.500 14.500M4 4v3.500l8.500 8.500M20 4v3.500L11.500 16M6.500 13l4.500 4.500M17.500 13L13 17.500M7.500 16.500L4 20M16.500 16.500L20 20"/>',
  lexikon: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7z"/>',
  rangliste: '<path d="M4 20v-7h4.500v7M9.750 20V5h4.500v15M15.5 20v-10H20v10"/>',
  quoten: '<path d="M6 18L18 6"/><circle cx="7.5" cy="7.5" r="2.7"/><circle cx="16.5" cy="16.5" r="2.7"/>',
  profil: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.500c.8-4.3 3.6-6.2 7.5-6.200s6.7 1.9 7.5 6.2"/>',
};
const svg = (d, art = '') => html`<svg viewBox="0 0 24 24" class="${art}" aria-hidden="true">${roh(d)}</svg>`;
const LOGO = roh('<svg viewBox="0 0 40 40" class="zeichen" aria-hidden="true"><ellipse cx="20" cy="20" rx="10" ry="14.5"/>' + MUETZE + '</svg>');
function kopfzeile() {
  kopf.hidden = false;
  kopf.innerHTML = html`<a class="logo" href="#" aria-label="Casino Zero, zu den Spielen">${LOGO}<span>Casino Zero</span></a>
    <nav>${(ich.admin ? [...NAV, ['admin', 'Admin']] : NAV).map(([k, t]) => html`<a href="#${k}" data-nav="${k}">${svg(ICON[k])}<span>${t}</span></a>`)}</nav>
    <div class="konto"><a href="#design" class="malen" data-nav="design" aria-label="Design">${svg('<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.6 0 2-1 1.6-2.1-.5-1.4.3-2.6 1.900-2.600h2a3 3 0 0 0 3-3c0-5.200-3.800-9.300-8.500-9.300z"/><circle cx="8" cy="11" r=".9"/><circle cx="11" cy="7.500" r=".9"/><circle cx="15.500" cy="8.500" r=".9"/>')}</a><a href="#profil" id="level"><b></b></a><output id="geld" aria-label="Kontostand">${geld(ich.bal)}</output><button id="ton" aria-pressed="${ton.an}" aria-label="Ton">${svg('<path d="M4 9.500v5h3.500l4.5 4v-13l-4.5 4z"/><path class="welle" d="M15.5 9.500c1.5 1.5 1.5 3.5 0 5M18 7c3 3 3 7 0 10"/>')}</button></div>`;
  gezeigt = ich.bal; malLevel();
  $('#geld').classList.toggle('blank', ich.bal < 100); $('#geld').classList.toggle('lang', geld(ich.bal).length > 11);
  $('#ton').onclick = (e) => { ton.schalte(); e.currentTarget.setAttribute('aria-pressed', ton.an); ton.chip(); };
}
async function zeigeSeite() {
  if (!ich) return;
  if (veraltet && neuLaden()) return;
  const nr = ++aufbau;
  auto = null; spiel?.ende?.(); spiel = null; rad?.ende(); rad = null; clearInterval(uhr); tauen(); tauen = () => {};
  verdeckt = 0;
  if (halt) zeigeGeld();
  seite = location.hash.slice(1);
  haupt.innerHTML = ''; haupt.onclick = null; rufer.innerHTML = '';
  $$('[data-nav]').forEach((a) => (a.dataset.nav === (SPIELE[seite] ? '' : seite) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  scrollTo(0, 0); $('.zettel')?.remove();
  const s = SPIELE[seite];
  document.title = s ? `${s.t} · Casino Zero` : 'Casino Zero';
  document.body.classList.toggle('imspiel', !!s);
  if (!s) return ({ arena: () => { spiel = arenaSeite(haupt, ctx, { SPIELE, tafel: () => tafelDaten }); }, rangliste, quoten, profil, lexikon, design: designSeite, ...(ich.admin ? { admin: () => { spiel = adminSeite(haupt, { api, ctx, uhrzeit, titel, SPIELE }); } } : {}), pfand: () => { spiel = pfandSeite(haupt, ctx, wahl); } }[seite] || saal)();
  const mod = await import(spielDatei(seite)).catch(() => null);
  if (nr !== aufbau) return;
  if (!mod && neuLaden()) return;
  if (!mod) { haupt.append(bau(html`<div class="leerseite"><h1>Das Spiel lädt nicht</h1><p>Prüf dein Internet und lade die Seite neu.</p><a class="knopf haupt" href="#">Zu den Spielen</a></div>`)); return; }
  const el = bau(html`<div class="spielseite s-${seite}" style="--a:${s.a}"><header class="spielkopf"><a href="#" class="zurueck" aria-label="Zurück zu den Spielen">${svg('<path d="M14.5 5l-7 7 7 7"/>')}</a><h1>${s.t}</h1>${MESSBAR.includes(seite) && !ich.admin ? html`<a class="knopf leise herausfordern" href="#arena" data-kampf="${seite}" aria-label="Jemanden in diesem Spiel herausfordern">${svg(ICON.arena)}<span>Herausfordern</span></a>` : ''}</header><div class="leiste"></div><div class="tischplatz"></div>
    <div class="unterm"><section class="regeln"><h2>So geht’s</h2><ul>${[...s.r, ...(MITALLEN[seite]?.[0].startsWith('mit-') ? ['Unter „Mit allen“ fällt ein Ergebnis für alle. Nach dem ersten Einsatz bleiben 20 Sekunden zum Mitmachen. Sind alle bereit, geht es sofort los.'] : [])].map((x) => html`<li>${x}</li>`)}</ul><p class="vorteil ${s.v ? 'plus' : ''}"><span>${s.v ? 'Dein Vorteil' : 'Hausvorteil'}</span><b>${s.v || s.h}</b></p></section>
    <section class="meine"><h2>Deine Bilanz</h2><div></div></section></div>
    <section class="mehr"><h2>Weiter spielen</h2><div class="streifen">${Object.keys(SPIELE).filter((k) => k !== seite).sort((x, y) => (SPIELE[y].g === s.g) - (SPIELE[x].g === s.g)).slice(0, 9).map((k) => kachel(k))}</div></section></div>`);
  haupt.append(el); bilanz(); malLeiste();
  if (LAUT.includes(seite)) { const wo = seite; $('.spielkopf h1', el).after(rufknopf(async (i) => { try { await api.ruf('spiel', { aktion: 'zuruf', daten: { i, wo } }); return true; } catch (e) { ctx.meldung(e.message); return false; } })); }
  spiel = mod.default($('.tischplatz', el), ctx) || {}; gemeckert = 0; wach(); if (AUTO.has(seite)) autospiel(el);
}
/** Zeigt über dem Spiel, für welches Turnier und welchen Kampf die Runden zählen. */
function malLeiste() {
  const el = $('.leiste'), n = ich?.arena.kaempfe.filter((k) => k.fuerMich).length || 0; $('[data-nav=arena]')?.classList.toggle('ruft', !!n);
  if (el && !ich.admin) { const l = String(spielleiste(ich, seite).join('')); if (el.dataset.war !== l) { el.dataset.war = l; el.innerHTML = l; } }
  malArenaKarte();
}
/** Welche Einstellung einen direkt an den gemeinsamen Tisch setzt. */
const MITALLEN = { crash: ['flugtisch', 'alle'], roulette: ['tisch', 'alle'], rennen: ['derby', 'alle'], battle: ['battleart', 'echt'], ...Object.fromEntries(['murmel', 'megarad', 'baccarat', 'sicbo', 'keno'].map((k) => [k, ['mit-' + k, 'alle']])) };
/** Startseite: Was läuft gerade mit anderen, und wo ist noch Platz? */
function malGemeinsam() {
  const el = $('.tischreihe'); if (!el) return;
  const wir = (l) => l.some((p) => p.id === ich.id), viele = (n) => (n === 1 ? 'Einer wartet' : `${n} warten`), raeume = ich.raeume, duelle = ich.duelle.filter((d) => d.von !== ich.id);
  const l = [
    ['crash', 'Rakete für alle', ich.flug.e, ich.flug.seit != null ? 'Fliegt gerade' : ich.flug.e.length ? 'Luke ist offen' : 'Startplatz frei', ich.flug.e.length > 0 && ich.flug.seit == null],
    ['roulette', 'Roulettetisch', ich.tisch.e, ich.tisch.e.length ? 'Einsätze laufen' : 'Tisch ist leer', ich.tisch.e.length > 0],
    ['rennen', 'Pferderennen', ich.derby.e, ich.derby.e.length ? 'Wetten sind offen' : 'Pferde warten', ich.derby.e.length > 0],
    ...[['murmel', 'Murmelrennen', 'Murmeln liegen bereit'], ['megarad', 'Mega-Rad', 'Rad steht still'], ['sicbo', 'Sic Bo', 'Würfel im Becher'], ['baccarat', 'Baccarat', 'Karten gemischt'], ['keno', 'Keno', 'Kugeln in der Trommel']].map(([k, t, leer]) => [k, t, ich.gem[k].e, ich.gem[k].e.length ? 'Einsätze laufen' : leer, ich.gem[k].e.length > 0]),
    ['battle', 'Kisten-Battle', raeume.flatMap((r) => r.e), raeume.length ? `${raeume.length === 1 ? 'Ein Battle' : `${raeume.length} Battles`} offen` : 'Mach eins auf', raeume.length > 0],
    ['jackpot', 'Gemeinsamer Topf', ich.topf.e, ich.topf.e.length ? `${geld(ich.topf.e.reduce((a, x) => a + x.cent, 0))} im Topf` : 'Topf ist leer', ich.topf.e.length > 0],
    ['duell', 'Münzduell', duelle.map((d) => ({ id: d.von, name: d.name })), duelle.length ? viele(duelle.length) : 'Keiner traut sich', duelle.length > 0],
  ];
  l.sort((a, b) => b[4] - a[4]);
  const neu = String(l.map(([k, t, e, text, an]) => html`<a href="#${k}" data-t="${k}" class="${an ? 'offen_' : ''}" style="--a:${SPIELE[k].a}">${bild('spiel/' + k)}<span><b>${t}</b><small>${text}${wir(e) ? ', du bist dabei' : ''}</small></span><i class="koepfe">${e.slice(0, 4).map((p) => avatar(voll(p)))}${e.length > 4 ? html`<em>+${e.length - 4}</em>` : ''}</i></a>`).join(''));
  if (el.dataset.war !== neu) { el.dataset.war = neu; el.innerHTML = neu; }
  const da = (tafelDaten?.da || []).filter((id) => id !== ich.id).map((id) => tafelDaten.jetzt.find((p) => p.id === id)).filter(Boolean);
  $('.anwesende').innerHTML = da.length ? html`<i class="koepfe">${da.slice(0, 5).map((p) => avatar(voll(p)))}</i>${da.length === 1 ? `${da[0].name} ist gerade online` : `${da.length} andere sind gerade online`}` : 'Gerade ist sonst keiner da. Schick den Link rum.';
}
function malArenaKarte() {
  const el = $('.arenakarte'); if (!el || ich.admin) return;
  const a = ich.arena, t = a.turnier, m = t.meine, s = rangStand(a.w), p = t.liste.findIndex((x) => x.id === ich.id) + 1, f = a.kaempfe.filter((k) => k.fuerMich), l = a.kaempfe.filter((k) => k.laeuft && k.ich.length < k.runden);
  el.style.setProperty('--a', SPIELE[t.spiel].a);
  el.innerHTML = html`<a class="ak rang" href="#arena">${wappen(a.w)}<span><small>Dein Rang</small><b>${s.name}</b><em>${zahl(a.w)} Wertung</em></span></a>
    <a class="ak heutespiel" href="${m && m.length < TURNIER_RUNDEN ? '#' + t.spiel : '#arena'}">${bild('spiel/' + t.spiel)}<span><small>Turnier des Tages</small><b>${SPIELE[t.spiel].t}</b><em>${m ? `Platz ${p} mit ${zahl(summe(m))} Punkten, ${m.length} von ${TURNIER_RUNDEN} Runden` : `10 Runden, Platz 1 bringt ${geld(PREISE[0])}`}</em></span></a>
    <a class="ak ${f.length ? 'mich' : ''}" href="${l.length && !f.length ? '#' + l[0].spiel : '#arena'}">${f.length || l.length ? avatar((f[0] || l[0]).gegner) : svg(ICON.arena)}<span><small>Kämpfe</small><b>${f.length ? `${f[0].gegner.name} fordert dich` : l.length ? `Gegen ${l[0].gegner.name}` : 'Fordere jemanden heraus'}</b><em>${f.length || l.length ? `${SPIELE[(f[0] || l[0]).spiel].t} um ${geld((f[0] || l[0]).bet)}` : 'In jedem Spiel, um jeden Betrag'}</em></span></a>`;
}
document.addEventListener('click', async (e) => {
  const k = e.target.closest('[data-kampf]'); if (k) ctx.kampfspiel = k.dataset.kampf;
  const b = e.target.closest('.leiste [data-rein]'); if (!b || !ich) return; b.disabled = true;
  if (await ctx.zug('turnier.rein', {})) { ton.gewinn(); croupier('Zehn Runden. Blamier dich nicht.', 'Du bist im Turnier', 'plus'); } ctx.zeigeGeld(); malLeiste();
});
/** Eigene Zahlen zum offenen Spiel. */
function bilanz() {
  const el = $('.meine div'), s = ich?.stats[seite];
  if (!el) return;
  const letzte = ich.letzte.filter((x) => x.s === seite);
  el.innerHTML = s ? html`<dl><div><dt>Runden</dt><dd>${zahl(s.n)}</dd></div><div><dt>Gesetzt</dt><dd>${geld(Math.round(s.ein / 100) * 100)}</dd></div><div><dt>Ergebnis</dt><dd class="${s.aus < s.ein ? 'minus' : s.aus > s.ein ? 'plus' : ''}">${plus(s.aus - s.ein)}</dd></div></dl>${letzte.length ? html`<ol class="letzte">${letzte.slice(0, 8).map((x) => html`<li class="${x.n < 0 ? 'minus' : x.n ? 'plus' : ''}">${plus(x.n)}</li>`)}</ol>` : ''}` : html`<p>Noch keine Runde gespielt.</p>`;
}
const kachel = (k) => html`<a href="#${k}" class="kachel" data-g="${SPIELE[k].g}" style="--a:${SPIELE[k].a}">${bild('spiel/' + k)}<span><b>${SPIELE[k].t}</b><small>${SPIELE[k].k}</small></span>${SPIELE[k].n ? html`<i class="neuheit">Neu</i>` : ''}</a>`;

/* ---------- Startseite ---------- */
let tauen = () => {};
/** Tagesaufgaben und an Weihnachten das Geschenk. */
function malTag() {
  const el = $('.tag'), s = ich.aufgaben; if (!el) return;
  el.innerHTML = html`${ich.geschenk ? html`<li class="paket"><b>Frohe Weihnachten</b><span>Ein Geschenk vom Haus. Nicht gewöhnen.</span><button class="haupt" data-g>Auspacken</button></li>` : ''}${aufgaben(s.tag).map((a, i) => { const da = s.n[i] >= a.ziel; return html`<li class="${s.geholt[i] ? 'geholt' : da ? 'da' : ''}"><b>${a.text}</b><i><s style="width:${((s.n[i] / a.ziel) * 100).toFixed(1)}%"></s></i>${s.geholt[i] ? html`<span>Abgeholt. Morgen gibt es Neues.</span>` : da ? html`<button class="haupt" data-i="${i}">${geld(a.lohn)} abholen</button>` : html`<span>${s.n[i]} von ${a.ziel}<em>${geld(a.lohn)}</em></span>${a.spiel ? html`<a href="#${a.spiel}" aria-label="${SPIELE[a.spiel].t} öffnen"></a>` : ''}`}</li>`; })}`;
}
async function tagKlick(e) {
  const b = e.target.closest('button'); if (!b) return; b.disabled = true;
  const r = 'g' in b.dataset ? await ctx.zug('geschenk', {}) : await ctx.zug('aufgabe', { i: +b.dataset.i });
  if (r) { zeigeGeld(); ton.gross(); regen(); croupier(wahl('g' in b.dataset ? 'geschenk' : 'lohn'), html`${'g' in b.dataset ? 'Ausgepackt' : 'Aufgabe geschafft'} <em>${plus(r.plus)}</em>`, 'plus'); ctx.ehre(); }
  malTag();
}
let gruppe = '';
function saal() {
  const pleite = ich.bal + ich.imSpiel < 100, zuletzt = [...new Set(ich.letzte.map((x) => x.s))].filter((k) => SPIELE[k]).slice(0, 6);
  haupt.append(bau(html`<div class="saal">
    <section class="held"><div class="heldtext"><h1>${pleite ? 'Pleite? Mitkommen.' : 'Dreh dir dein Tagesgeld'}</h1><p class="radinfo"></p><div class="drehs" aria-hidden="true">${Array.from({ length: SPINS_PER_DAY }, () => html`<i></i>`)}</div><div class="heldknoepfe"><button class="haupt gross" id="drehen">Rad drehen</button>${pleite ? html`<a class="knopf leise gross" href="#pfand">Pfand sammeln</a>` : ''}</div></div><div class="radplatz">${bild('spiel/rad', 'Glücksrad mit 16 gleich großen Feldern')}</div></section>
    <div class="laufband" hidden><ul></ul></div>
    ${ich.admin ? '' : html`<section class="arenakarte" aria-label="Wettkampf"></section>`}
    <section class="gemeinsam" aria-label="Zusammen spielen"><header><h2>Zusammen spielen</h2><p class="anwesende"></p></header><div class="tischreihe"></div></section>
    <section class="heute"><h2>Heute zu tun</h2><ul class="tag"></ul></section>
    ${zuletzt.length > 1 ? html`<section class="zuletzt"><h2>Zuletzt gespielt</h2><div>${zuletzt.map((k) => html`<a href="#${k}" style="--a:${SPIELE[k].a}">${bild('spiel/' + k)}<b>${SPIELE[k].t}</b></a>`)}</div></section>` : ''}
    <div class="auswahl"><div class="filter" role="radiogroup" aria-label="Spiele filtern">${GRUPPEN.map(([k, t]) => html`<button role="radio" data-g="${k}">${t}</button>`)}</div><input type="search" class="suche" placeholder="Spiel suchen" aria-label="Spiel suchen" autocomplete="off"></div>
    <section class="galerie" aria-label="Spiele">${Object.keys(SPIELE).map((k) => html`<div class="fach" data-s="${k}">${kachel(k)}<button class="stern" aria-label="${SPIELE[k].t} zu den Lieblingen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200-5.600-3.100L6.400 20l1.200-6.200L3 9.500l6.300-.8z"/></svg></button></div>`)}</section><p class="nichts" hidden></p>
    <div class="unten"><section class="kurzliste"><h2>Wer hat am meisten?</h2><ol class="liste"></ol><a href="#rangliste" class="knopf leise">Ganze Rangliste</a></section>
    <section class="funk"><h2>Flurfunk</h2><ul></ul></section></div></div>`));
  const filtere = () => { $$('.filter button').forEach((b) => b.setAttribute('aria-checked', b.dataset.g === gruppe)); 
    const w = $('.suche').value.trim().toLowerCase(), da = $$('.fach').filter((f) => {
      const k = f.dataset.s, s = SPIELE[k], mag = ich.lieb.includes(k);
      $('.stern', f).setAttribute('aria-pressed', mag);
      f.hidden = w ? !`${s.t} ${s.k}`.toLowerCase().includes(w) : gruppe === 'lieb' ? !mag : !!gruppe && s.g !== gruppe;
      return !f.hidden;
    });
    $('.nichts').hidden = !!da.length; $('.nichts').textContent = w ? 'So ein Spiel haben wir nicht. Noch nicht.' : 'Tipp auf den Stern bei einem Spiel, dann steht es hier.';
  };
  $('.suche').oninput = filtere;
  $('.suche').onkeydown = (e) => { const f = $$('.fach').find((x) => !x.hidden); if (e.key === 'Enter' && e.target.value.trim() && f) location.hash = f.dataset.s; };
  $('.galerie').onclick = async (e) => {
    const b = e.target.closest('.stern'); if (!b) return;
    const k = b.parentElement.dataset.s, alt = ich.lieb; ich.lieb = alt.includes(k) ? alt.filter((x) => x !== k) : [...alt, k]; ton.chip(); filtere();
    try { await api.ruf('spiel', { aktion: 'lieb', daten: { l: ich.lieb } }); } catch (x) { ich.lieb = alt; filtere(); ctx.meldung(x.message); }
  };
  $('.filter').onclick = (e) => { const b = e.target.closest('button'); if (b) { gruppe = b.dataset.g; $('.suche').value = ''; filtere(); } };
  filtere(); malTag(); malArenaKarte(); malGemeinsam(); $('.tischreihe').onclick = (e) => { const [k, w] = MITALLEN[e.target.closest('a')?.dataset.t] || []; if (k) merke(k, w); }; $('.tag').onclick = tagKlick; tauen = schnee($('.saal'));
  rad = gluecksrad($('.radplatz'));
  $('#drehen').onclick = radDrehen;
  radInfo(); uhr = setInterval(radInfo, 1000);
  zeigeFunk(); holeTafel();
}
const restzeit = (ts) => { const s = Math.max(0, Math.round((ts - Date.now()) / 1000)); return `${Math.floor(s / 3600)} Std. ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')} Min.`; };
function radInfo() {
  const p = $('.radinfo'), b = $('#drehen');
  if (!p || rad?.dreht) return;
  if (ich.rad.naechste <= Date.now()) { ich.rad.naechste = Date.now() + 15e3; holeStand(); }
  const n = ich.rad.rest;
  const t = n ? `Heute noch ${n} von ${SPINS_PER_DAY} Drehungen, bis zu 100.000 € pro Dreh.` : `Für heute ist Schluss. Neue Drehungen um 0 Uhr, in ${restzeit(ich.rad.naechste)}`;
  if (p.textContent !== t) p.textContent = t;
  $$('.drehs i').forEach((x, i) => x.classList.toggle('an', i < n));
  b.disabled = !n;
}
async function radDrehen() {
  const b = $('#drehen'), dieses = rad;
  b.disabled = true; dieses.dreht = true;
  const r = await ctx.zug('rad', {});
  if (r) {
    if (innerWidth < 900) $('.radplatz').scrollIntoView({ block: 'center', behavior: 'smooth' });
    await dieses.drehe(r.feld);
    if (rad !== dieses) return;
    zeigeGeld();
    ton[r.plus >= 2_000_000 ? 'gross' : r.plus ? 'gewinn' : 'verlust']();
    croupier(wahl(!r.plus ? 'niete' : r.plus >= 2_000_000 ? 'radgross' : 'radklein'), html`Glücksrad <em>${plus(r.plus)}</em>`, r.plus ? 'plus' : 'minus');
    if (r.plus >= 2_500_000) regen();
    ctx.ehre();
  }
  dieses.dreht = false; radInfo();
}
const uhrzeit = (t) => new Date(t).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
function zeigeFunk() {
  const ul = $('.funk ul'), band = $('.laufband');
  if (ul) ul.innerHTML = feed.length ? feed.slice(0, 7).map((m) => html`<li class="${m.art} ${m.admin ? 'vomadmin' : ''}"><span>${flurfunk(m, geld)}</span><time>${uhrzeit(m.t)}</time></li>`).join('') : '<li>Noch nichts passiert. Fang du an.</li>';
  const g = feed.filter((m) => m.cent && m.spiel).slice(0, 12);
  if (band) {
    band.hidden = g.length < 4;
    const eins = g.map((m) => html`<li class="${['verlust', 'pleite'].includes(m.art) ? 'minus' : 'plus'}">${bild('spiel/' + m.spiel)}<b>${m.name}</b><span>${['verlust', 'pleite'].includes(m.art) ? '−' : '+'}${geld(m.cent)}</span></li>`).join('');
    $('ul', band).innerHTML = eins + eins.replaceAll('<li', '<li aria-hidden="true"');
    $('ul', band).style.animationDuration = `${g.length * 5}s`;
  }
}
async function holeTafel() {
  try { tafelDaten = await api.ruf('tafel'); } catch (e) { if (e.status === 401) abgemeldet(); return; }
  feed = tafelDaten.feed; zeigeFunk();
  const ol = $('.kurzliste ol');
  if (ol) ol.innerHTML = zeilen(tafelDaten.jetzt.slice(0, 6));
  malGemeinsam(); if (seite === 'rangliste' && $('.rangliste')) malTafel(); if (seite === 'arena') spiel?.liga?.();
}
/** Ergänzt Bild und Krone, die in alten Ranglisten nicht mitgespeichert sind. */
const voll = (p) => ({ ...p, bild: tafelDaten?.jetzt.find((x) => x.id === p.id)?.bild, krone: tafelDaten?.koenig === p.id });
const zeilen = (l, plusZeichen, tun) => { const max = Math.max(1, ...l.map((p) => Math.abs(p.v))); return l.map((p, i) => html`<li class="${p.id === ich.id ? 'ich' : ''}" style="--w:${((Math.abs(p.v) / max) * 100).toFixed(1)}%"><span class="platz p${i + 1}">${i + 1}</span>${avatar(voll(p))}<span class="name"><span>${p.name}${tafelDaten?.da?.includes(p.id) ? html`<i class="anwesend" title="Online"></i>` : ''}</span>${p.stufe ? html`<small>${titel(p.stufe)}, Level ${p.stufe}</small>` : ''}</span>${tun ? '' : kleinSkin(p.id)}<b class="${plusZeichen ? (p.v < 0 ? 'minus' : p.v ? 'plus' : '') : ''}">${plusZeichen ? plus(p.v) : geld(p.v)}</b>${tun ? tun(p) : p.id !== ich.id && tafelDaten?.jetzt.some((x) => x.id === p.id) ? html`<button class="mehrvon" data-spieler="${p.id}" aria-label="${p.name} ansehen"></button>` : ''}</li>`).join(''); };

/* ---------- Lexikon ---------- */
let lexKiste = 'hinterhof';
const wertVon = (k, i) => (KISTEN[k].preis / 100) * KISTEN[k].wert[i];
function lexikon() {
  const sk = ich.skins, da = Object.keys(sk).length, alle = Object.keys(DINGE).length * 11, erf = Object.keys(ERFOLGE), hab = erf.filter((k) => ich.erfolge[k]).length;
  const wert = Object.keys(sk).reduce((a, k) => { const [x, i] = k.split('-'); return a + wertVon(x, +i); }, 0);
  const ring = (x, n, t) => html`<div class="ring" style="--p:${((x / n) * 100).toFixed(1)}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle cx="60" cy="60" r="52" class="voll" pathLength="100"/></svg><div><b>${x}</b><span>von ${n}</span></div><p>${t}</p></div>`;
  haupt.append(bau(html`<div class="lexikon"><header class="lexkopf"><div><h1>Lexikon</h1><p class="gross">Alles, was du je gezogen, geschafft und abgeräumt hast.</p>${da ? html`<p>Deine verschiedenen Skins sind zusammen ${geld(wert)} wert.</p>` : ''}</div>${ring(da, alle, 'Skins')}${ring(hab, erf.length, 'Erfolge')}</header>
    <section><h2>Skins</h2><div class="kistenwahl" role="radiogroup" aria-label="Kiste">${Object.entries(KISTEN).map(([k, c]) => { const n = DINGE[k].filter((_, i) => sk[`${k}-${i}`]).length; return html`<button role="radio" data-k="${k}" style="--a:${KISTENFARBE[k][1]}">${bild('kiste/' + k)}<b>${c.name}</b><small>${n} von 11</small><i style="--p:${n / 0.11}%"></i></button>`; })}</div><ul class="skins"></ul></section>
    <section><h2>Fische und anderer Fang</h2><ul class="skins fische">${FISCHE.map(([name], i) => { const f = ich.fische[i], st = i >> 2; return html`<li class="${f ? 'da' : ''} ${st === 4 ? 'gold' : ''}" style="--f:${FISCHFARBE[st]}">${bild('fang/' + i, f ? name : '')}<span><small>${FISCHSTUFE[st]}</small><b>${f ? name : 'Noch nicht gefangen'}</b>${f ? html`<em>${gewicht(f.g)}</em><small>${f.n}× gefangen</small>` : ''}</span></li>`; }).reverse()}</ul></section>
    <section><h2>Erfolge</h2><ul class="erfolge">${[...erf].sort((a, b) => (ich.erfolge[b] || 0) - (ich.erfolge[a] || 0)).map((k) => { const e = ERFOLGE[k], t = ich.erfolge[k]; return html`<li class="${t ? 'da' : ''}">${bild(e.bild)}<span><b>${e.name}</b>${e.text}${t ? html`<time>${new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}</time>` : ''}</span></li>`; })}</ul></section>
    <section><h2>Größte Gewinne</h2>${ich.top.length ? html`<ol class="top">${ich.top.map((x, i) => html`<li style="--a:${SPIELE[x.s]?.a || '#fff'}"><span class="platz p${i + 1}">${i + 1}</span>${bild('spiel/' + x.s)}<span class="name"><b>${SPIELE[x.s]?.t || x.s}</b><small>${uhrzeit(x.t)}${x.m ? html`, ${komma(x.m)}×` : ''}</small></span><b class="plus">${plus(x.n)}</b></li>`)}</ol>` : html`<p>Noch kein Gewinn. Das wird schon. Vielleicht.</p>`}</section></div>`));
  const zeige = () => {
    $$('.kistenwahl button').forEach((b) => b.setAttribute('aria-checked', b.dataset.k === lexKiste));
    $('.skins').innerHTML = DINGE[lexKiste].map(([name], i) => { const s = sk[`${lexKiste}-${i}`], st = KISTE_STUFE[i], [waffe, titel] = name.split(' | '); return html`<li class="${s ? 'da' : ''} ${st === 4 ? 'gold' : ''}" style="--f:${STUFENFARBE[st]}">${s ? html`<button class="drehe" data-lupe="${lexKiste}-${i}" data-z="${s.z}" aria-label="${name} in 3D ansehen">${bild(`ding/${lexKiste}-${i}`)}</button>` : bild(`ding/${lexKiste}-${i}`)}<span><small>${s ? waffe : STUFEN[st]}</small><b>${s ? titel : 'Noch nicht gezogen'}</b><em>${geld(wertVon(lexKiste, i))}</em>${s ? html`<small>${zustand(s.z)} (${komma(s.z)}), ${s.n}× gezogen</small>` : ''}</span></li>`; }).reverse().join('');
  };
  $('.kistenwahl').onclick = (e) => { const b = e.target.closest('button'); if (b) { lexKiste = b.dataset.k; ton.chip(); zeige(); } };
  zeige();
}

/* ---------- Rangliste ---------- */
let reiter = 'woche', gewaehlt = 0;
function rangliste() {
  haupt.append(bau(html`<div class="rangliste"><h1>Rangliste</h1>
    <div class="wahl" role="radiogroup" aria-label="Welche Liste?">${[['woche', 'Diese Woche'], ['jetzt', 'Vermögen'], ['tage', 'Tagesstände'], ['wochen', 'Wochensieger']].map(([k, t]) => html`<button role="radio" data-r="${k}">${t}</button>`)}</div><div class="tafel"><p>Wird geladen …</p></div></div>`));
  $('.wahl').onclick = (e) => { const b = e.target.closest('button'); if (b) { reiter = b.dataset.r; gewaehlt = 0; malTafel(); } };
  holeTafel();
}
function malTafel() {
  const d = tafelDaten, el = $('.tafel');
  if (!d || !el) return;
  $$('.wahl button').forEach((b) => b.setAttribute('aria-checked', b.dataset.r === reiter));
  const auswahl = (l, f) => html`<select id="auswahl" aria-label="Zeitraum">${l.map((x, i) => html`<option value="${i}" ${roh(i === gewaehlt ? 'selected' : '')}>${f(x)}</option>`)}</select>`;
  if (reiter === 'woche') {
    el.innerHTML = html`<p>Wer hat seit Montag am meisten dazugewonnen? Abgerechnet wird Sonntag um Mitternacht, in ${tageBis(d.wochenende)}.</p>${jagd(d.woche)}${podest(d.woche)}<ol class="liste">${roh(zeilen(d.woche, true))}</ol>`;
  } else if (reiter === 'jetzt') {
    el.innerHTML = html`<p>Kontostand plus alles, was gerade auf den Tischen liegt.</p><ol class="liste">${roh(zeilen(d.jetzt))}</ol>`;
  } else if (reiter === 'tage') {
    el.innerHTML = d.tage.length ? html`<p>Der Zwischenstand jeden Tag um Mitternacht.</p>${auswahl(d.tage, (t) => datum(t.tag, { weekday: 'long', day: 'numeric', month: 'long' }))}<ol class="liste">${roh(zeilen(d.tage[gewaehlt].stand))}</ol>`
      : html`<p>Der erste Zwischenstand wird heute um Mitternacht festgehalten.</p>`;
  } else {
    el.innerHTML = d.wochen.length ? html`<p>Abgeschlossene Wochen, sortiert nach Gewinn.</p>${auswahl(d.wochen, (w) => `Woche ab ${datum(w.montag, { day: 'numeric', month: 'long', year: 'numeric' })}`)}${podest(d.wochen[gewaehlt].liste.map((p) => ({ ...p, v: p.plus })))}<ol class="liste">${roh(zeilen(d.wochen[gewaehlt].liste.map((p) => ({ ...p, v: p.plus })), true))}</ol>`
      : html`<p>Der erste Wochensieger steht in ${tageBis(d.wochenende)} fest.</p>`;
  }
  const s = $('#auswahl');
  if (s) s.onchange = () => { gewaehlt = +s.value; malTafel(); };
}
const tageBis = (ts) => { const h = Math.max(0, (ts - Date.now()) / 36e5); return h > 48 ? `${Math.floor(h / 24)} Tagen` : h >= 2 ? `${Math.floor(h)} Stunden` : 'weniger als 2 Stunden'; };
/** Wer vor dir steht und was fehlt, oder wer dir im Nacken sitzt. */
function jagd(l) {
  const i = l.findIndex((p) => p.id === ich.id); if (i < 0 || l.length < 2) return '';
  const [z, text] = i ? [l[i - 1], `Noch ${geld(l[i - 1].v - l[i].v + 1)}, dann überholst du ${l[i - 1].name}.`] : [l[1], `${l[1].name} sitzt dir im Nacken, nur ${geld(l[0].v - l[1].v)} dahinter.`];
  return html`<div class="jagd">${avatar(voll(z))}<b>${text}</b><button class="leise" data-spieler="${z.id}">Herausfordern</button></div>`;
}
const podest = (l) => (l.length < 2 ? '' : html`<div class="podest">${[1, 0, 2].map((i) => (l[i] ? html`<div class="p${i + 1}">${avatar(voll(l[i]))}${kleinSkin(l[i].id)}<span>${l[i].name}</span><small class="${l[i].v < 0 ? 'minus' : 'plus'}">${plus(l[i].v)}</small><b>${i + 1}</b></div>` : html`<div></div>`))}</div>`);

/* ---------- Design ---------- */
let sendeDesign;
function designSeite() {
  const knoepfe = (k, l) => html`<div class="wahl" role="radiogroup" data-k="${k}">${Object.entries(l).map(([w, [n]]) => html`<button role="radio" data-w="${w}">${n}</button>`)}</div>`;
  const wahl_ = (k, t, l) => html`<div><h3>${t}</h3>${knoepfe(k, l)}</div>`;
  const kachel = (w, [n, bg, ton_, text, akzent, b], attr) => html`<button ${attr} style="--v:${akzent || '#ff3b52'}"><span class="vorschau" style="--v0:${bg};--v1:${w === 'tag' ? '#fff' : `color-mix(in srgb, ${ton_} 16%, ${bg})`};--v2:${text};--v3:${b}"><i></i><i></i></span><span>${n}</span></button>`;
  haupt.append(bau(html`<div class="design"><header><h1>Dein Casino</h1><p class="gross">Stell es dir ein, wie du willst. Gilt nur für dich, auf allen deinen Geräten.</p></header>
    <section class="schaufenster" aria-hidden="true"><div class="auslage"><span class="akarten"></span><span class="achips"><i class="chip c100">100</i><i class="chip c1000">1k</i><i class="chip c5000">5k</i></span><i class="akugel"></i><span class="aknopf"><b class="haupt">All-in</b><small>Schlechte Idee.</small></span></div></section>
    <section><div class="zeile"><h2>Fertige Looks</h2><button class="leise" id="zufall">Überrasch mich</button></div><div class="themen looks">${Object.entries(LOOKS).map(([w, [n, l]]) => kachel(l.thema, [n, ...THEMEN[l.thema].slice(1)], html`data-look="${w}"`))}</div></section>
    <section><h2>Farben</h2><div class="themen" role="radiogroup" aria-label="Farben" data-k="thema">${Object.entries(THEMEN).map(([w, t]) => kachel(w, t, html`role="radio" data-w="${w}"`))}
      <div class="mischer"><button role="radio" data-w="eigen"><span class="topfbild"></span><span>Eigene Farben</span></button><label>Grund<input type="color" id="grund" value="${design.grund}"></label><label>Leuchten<input type="color" id="akzent" value="${design.akzent}"></label></div></div></section>
    <section><h2>Hintergrund</h2>${knoepfe('hinter', HINTER)}</section>
    <section><h2>Am Tisch</h2><div class="regler4">${wahl_('chips', 'Chips', CHIPS)}${wahl_('jubel', 'Wenn du groß gewinnst', JUBEL)}<div class="breit"><h3>Tuch auf den Kartentischen</h3><div class="kugelwahl tuchwahl" role="radiogroup" aria-label="Tuch" data-k="filz">${Object.entries(FILZ).map(([w, [n, f]]) => html`<button role="radio" data-w="${w}" style="--f:${f}"><i></i><span>${n}</span></button>`)}</div></div><div class="breit"><h3>Kugel bei Roulette und Plinko</h3><div class="kugelwahl" role="radiogroup" aria-label="Kugel" data-k="kugel">${Object.entries(KUGEL).map(([w, [n, f]]) => html`<button role="radio" data-w="${w}" style="--f:${f === 'bunt' ? 'conic-gradient(#ff3b5c, #ffc531, #2fe08a, #3da5ff, #b04aff, #ff3b5c)' : f || '#f4f3ee'}"><i></i><span>${n}</span></button>`)}</div></div></div></section>
    <section><h2>Karten</h2><div class="rueckenwahl" role="radiogroup" aria-label="Vorderseite" data-k="karten">${Object.entries(KARTEN).map(([w, [n]]) => html`<button role="radio" data-w="${w}" aria-label="${n}"><span class="paar"><img src="${vorneBild(37, w)}" alt=""><img src="${vorneBild(6, w)}" alt=""></span><small>${n}</small></button>`)}</div>
      <div class="rueckenwahl" role="radiogroup" aria-label="Kartenrücken" data-k="ruecken">${Object.entries(RUECKEN).map(([w, [n, f, m]]) => html`<button role="radio" data-w="${w}" aria-label="${n}"><img src="${rueckenBild(f, m)}" alt=""></button>`)}</div></section>
    <section><h2>Feinheiten</h2><div class="regler4">${wahl_('schriftart', 'Schrift', SCHRIFTART)}${wahl_('schrift', 'Schriftgröße', SCHRIFT)}${wahl_('kontrast', 'Kontrast', KONTRAST)}${wahl_('leuchten', 'Leuchten', LEUCHTEN)}${wahl_('ecken', 'Ecken', ECKEN)}</div></section>
    <section><h2>Ton</h2><div class="regler tonregler"><label for="laut"><span>Lautstärke: <output>${Math.round(ton.laut * 100)} %</output></span></label><input type="range" id="laut" min="5" max="100" value="${Math.round(ton.laut * 100)}"><p class="info">Gilt nur auf diesem Gerät.</p></div></section>
    <div><button class="leise" id="standard">Alles zurücksetzen</button></div></div>`));
  const seite_ = $('.design');
  const zeige = () => {
    $$('[data-w]', seite_).forEach((b) => b.setAttribute('aria-checked', design[b.closest('[data-k]').dataset.k] === b.dataset.w));
    $$('[data-look]', seite_).forEach((b) => b.setAttribute('aria-pressed', Object.entries(LOOKS[b.dataset.look][1]).every(([k, v]) => design[k] === v)));
    $('.akarten', seite_).innerHTML = html`<img src="${rueckenBild(...RUECKEN[design.ruecken].slice(1))}" alt=""><img src="${vorneBild(51, design.karten)}" alt=""><img src="${vorneBild(37, design.karten)}" alt="">`;
    const f = KUGEL[design.kugel][1]; $('.akugel', seite_).style.setProperty('--f', f === 'bunt' ? 'conic-gradient(#ff3b5c, #ffc531, #2fe08a, #3da5ff, #b04aff, #ff3b5c)' : f || '#f4f3ee');
    $('#grund').value = design.grund; $('#akzent').value = design.akzent; $('.mischer').style.cssText = `--g:${design.grund};--k:${design.akzent}`;
  };
  const setze = (d, leise) => {
    nimmDesign(d); ich.design = d; if (!leise) ton.chip(); zeige(); clearTimeout(sendeDesign);
    sendeDesign = setTimeout(() => api.ruf('design', d).catch((e) => ctx.meldung(e.message)), 400);
  };
  seite_.onclick = (e) => {
    const l = e.target.closest('[data-look]'); if (l) return setze({ ...design, ...LOOKS[l.dataset.look][1] });
    const b = e.target.closest('[data-w]'); if (!b) return; const k = b.closest('[data-k]').dataset.k; setze({ ...design, [k]: b.dataset.w }); if (k === 'jubel') jubel(b.dataset.w);
  };
  for (const k of ['grund', 'akzent']) $('#' + k).oninput = (e) => setze({ ...design, thema: 'eigen', [k]: e.target.value }, true);
  // Würfelt alles aus, was Geschmackssache ist. Lesbarkeit bleibt, wie sie eingestellt ist.
  $('#zufall').onclick = () => {
    const z = { ...design }, farbe = (s, l) => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = `hsl(${Math.floor(Math.random() * 360)} ${s}% ${l}%)`; return c.fillStyle; };
    for (const k of ['thema', 'leuchten', 'ecken', 'schriftart', 'ruecken', 'hinter', 'chips', 'filz', 'kugel', 'karten', 'jubel']) { const l = Object.keys(LISTEN[k]).filter((x) => x !== 'aus' && x !== 'tag'); z[k] = l[Math.floor(Math.random() * l.length)]; }
    z.grund = farbe(60, 7); z.akzent = farbe(95, 62); setze(z);
  };
  $('#laut').oninput = (e) => { ton.stelle(e.target.value / 100); $('.tonregler output').textContent = `${e.target.value} %`; };
  $('#laut').onchange = () => { if (!ton.an) $('#ton').click(); ton.gewinn(); };
  $('#standard').onclick = () => setze({ ...STANDARD });
  zeige();
}

/* ---------- Quoten ---------- */
/** Spiele, bei denen im Schnitt mehr zurückkommt, als man setzt. */
const VORTEIL = Object.keys(SPIELE).filter((k) => SPIELE[k].v);
function quoten() {
  haupt.append(bau(html`<div class="quoten"><h1>Das Haus verdient hier nichts. Bei ${VORTEIL.length} Spielen zahlt es einen Hauch drauf.</h1>
    <p class="gross">In echten Casinos bleibt von jedem Euro ein Teil beim Haus. Hier sind die Wahrscheinlichkeiten echt, aber die Quoten so berechnet, dass im Schnitt jeder Euro zurückkommt. Bei ${VORTEIL.slice(0, -1).map((k) => SPIELE[k].t).join(', ')} und ${SPIELE[VORTEIL.at(-1)].t} sogar bis zu 0,125 % mehr. Wer da noch verliert, hatte Pech. Oder ist einfach du.</p>
    <dl>${Object.entries(SPIELE).sort((a, b) => !!b[1].v - !!a[1].v).map(([k, s]) => html`<div style="--a:${s.a}"><dt><a href="#${k}">${bild('spiel/' + k)}${s.t}</a></dt><dd>${s.r.slice(-1)[0]}</dd><dd class="vorteil ${s.v ? 'plus' : ''}"><span>${s.v ? 'Dein Vorteil' : 'Hausvorteil'}</span><b>${s.v || s.h}</b></dd></div>`)}</dl>
    <p>Der Server würfelt mit einem kryptografischen Zufallsgenerator. Bruchteile eines Cents werden fair ausgelost, statt sie abzuschneiden. Der Höchsteinsatz liegt bei 100 Millionen Euro, der Höchstgewinn einer Runde bei 50 Billionen.</p>
    <p>Alles hier ist Spielgeld. Wenn dich echtes Glücksspiel belastet: Das Bundesinstitut für Öffentliche Gesundheit berät kostenlos und anonym unter <a href="tel:08001372700">0800 1 37 27 00</a>.</p></div>`));
}

/* ---------- Profil ---------- */
/** Profilbild aussuchen: freie Symbole und alles, was man selbst gezogen oder gefangen hat. */
function bildWahl() {
  const eigene = [...Object.keys(ich.skins).map((k) => 'ding/' + k), ...Object.keys(ich.fische).map((k) => 'fang/' + k)];
  const knopf = (b) => html`<button role="radio" data-b="${b}" aria-checked="${(ich.bild || '') === b}" aria-label="${b ? 'Bild wählen' : 'Anfangsbuchstabe'}">${avatar({ name: ich.name, bild: b })}</button>`;
  const d = bau(html`<dialog class="bildkarte"><h2>Dein Profilbild</h2><p>So sehen dich die anderen in der Rangliste und im Duell.</p><div role="radiogroup" aria-label="Profilbild"><h3>Für alle</h3>${['', ...FREI].map(knopf)}<h3>Deine Sammlung</h3>${eigene.length ? eigene.map(knopf) : html`<p>Noch leer. Zieh Skins aus Kisten oder geh angeln.</p>`}</div><button class="leise" data-zu>Schließen</button></dialog>`);
  document.body.append(d); d.onclose = () => d.remove();
  d.onclick = async (e) => {
    if (e.target === d || e.target.closest('[data-zu]')) return d.close();
    const b = e.target.closest('[data-b]'); if (!b) return;
    try { ich.bild = (await api.ruf('spiel', { aktion: 'bild', daten: { b: b.dataset.b } })).ich.bild; ton.chip(); d.close(); $('#bildwahl').innerHTML = avatar({ ...ich, krone: ich.koenig }); } catch (x) { ctx.meldung(x.message); }
  };
  d.showModal();
}
function skinWahl() {
  const l = Object.keys(ich.skins).sort((a, b) => { const x = skinTeile(a), y = skinTeile(b); return wertVon(y.kiste, y.n) - wertVon(x.kiste, x.n); });
  const d = bau(html`<dialog class="bildkarte skinkarte"><h2>Womit willst du angeben?</h2><p>Der teuerste steht vorn. Du darfst natürlich auch Schrott lieben.</p><div role="radiogroup" aria-label="Lieblingsskin">${l.map((k) => { const s = skinTeile(k); return html`<button role="radio" data-s="${k}" style="--f:${s.f}" aria-checked="${ich.zeig === k}">${bild('ding/' + k)}<b>${s.titel}</b><small>${geld(wertVon(s.kiste, s.n))}</small></button>`; })}</div><button class="leise" data-zu>Schließen</button></dialog>`);
  document.body.append(d); d.onclose = () => d.remove();
  d.onclick = async (e) => { if (e.target === d || e.target.closest('[data-zu]')) return d.close(); const b = e.target.closest('[data-s]'); if (b && (await zeigeSkin(b.dataset.s))) { ton.gewinn(); d.close(); } };
  d.showModal();
}
/** Verlauf des Vermögens als Linie. */
function kurve(l) {
  if (l.length < 2) return '';
  const lo = Math.min(...l), hi = Math.max(...l), y = (v) => 150 - ((v - lo) / (hi - lo || 1)) * 130, x = (i) => (i / (l.length - 1)) * 600;
  const d = l.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  return html`<figure class="kurve ${l.at(-1) < l[0] ? 'minus' : 'plus'}"><figcaption>Dein Vermögen in den letzten ${l.length} Runden<span>Hoch ${geld(hi)}, tief ${geld(lo)}</span></figcaption><svg viewBox="0 0 600 170" preserveAspectRatio="none" role="img" aria-label="Von ${geld(l[0])} auf ${geld(l.at(-1))}"><path class="fl" d="${d}L600 170L0 170Z"/><path class="li" d="${d}"/></svg></figure>`;
}
function profil() {
  const s = Object.entries(ich.stats).sort((a, b) => b[1].n - a[1].n);
  const ges = s.reduce((a, [, x]) => ({ n: a.n + x.n, d: a.d + x.aus - x.ein }), { n: 0, d: 0 });
  const wert = (t, v, art = '') => html`<div><dt>${t}</dt><dd class="${art}">${v}</dd></div>`;
  haupt.append(bau(html`<div class="profil"><header><button class="bildwahl" id="bildwahl" aria-label="Profilbild ändern">${avatar({ ...ich, krone: ich.koenig })}</button><div><h1>${ich.name}</h1><p>Dabei seit ${datum(ich.seit, { day: 'numeric', month: 'long', year: 'numeric' })}${ich.admin ? ', Admin' : ''}</p></div><div class="stand"><span><b>${titel(stufe(ich))}</b>Level ${stufe(ich)}</span><i><s style="width:${fortschritt().toFixed(1)}%"></s></i><small>Noch ${zahl(ab(stufe(ich) + 1) - punkte(ich))} Punkte bis Level ${stufe(ich) + 1}. Jede Runde gibt 1, ein neuer Skin 5, eine Tagesaufgabe 10, ein Erfolg 15.</small></div></header>
    <dl class="werte">${wert('Runden', zahl(ges.n))}${wert('An den Tischen', plus(ges.d), ges.d < 0 ? 'minus' : ges.d ? 'plus' : '')}${wert('Vom Glücksrad', plus(ich.rad.summe), ich.rad.summe ? 'plus' : '')}${wert('Bester Gewinn', geld(ich.best))}</dl>
    ${ich.zeig ? html`<section class="lieblingsplatz"><div><h2>Dein Lieblingsskin</h2><p>Damit gibst du in der Rangliste und auf deiner Karte an.</p><button class="leise" id="skinwahl">Anderen aussuchen</button></div>${sockel(ich.zeig, ich.skins[ich.zeig]?.z)}</section>` : ''}
    ${kurve(ich.kurve)}
    ${s.length ? html`<div class="tabelle"><table><thead><tr><th>Spiel</th><th>Runden</th><th>Gesetzt</th><th>Ergebnis</th></tr></thead><tbody>${s.map(([k, x]) => html`<tr><td>${SPIELE[k] ? bild('spiel/' + k) : ''}${SPIELE[k]?.t || k}</td><td>${zahl(x.n)}</td><td>${zahl(x.ein / 100)} €</td><td class="${x.aus < x.ein ? 'minus' : 'plus'}">${plus(x.aus - x.ein)}</td></tr>`)}</tbody></table></div>` : html`<p>Noch keine Runde gespielt.</p>`}
    ${api.probe ? '' : html`<div class="zwei"><form id="pw"><h2>Passwort ändern</h2><label>Altes Passwort<input type="password" name="alt" autocomplete="current-password" required></label><label>Neues Passwort<input type="password" name="neu" autocomplete="new-password" minlength="6" required></label><button class="leise">Passwort ändern</button></form>
    <section><h2>Als App installieren</h2><p><b>Windows:</b> In Chrome oder Edge oben rechts im Menü auf „Installieren“ klicken.</p><p><b>iPhone:</b> In Safari auf Teilen, dann „Zum Home-Bildschirm“.</p><p><b>Android:</b> In Chrome im Menü „App installieren“.</p></section></div>
    <label class="schalter"><input type="checkbox" id="ruhe" ${roh(ich.ruhe ? 'checked' : '')}><i></i><span><b>Ohren zuhalten</b>Andere können dir dann keine Sticheleien schicken.</span></label>
    <div class="abschied"><button class="leise" id="raus">Abmelden</button><button class="leise gefahr" id="weg">Konto löschen</button></div>`}</div>`));
  $('#bildwahl').onclick = bildWahl; if ($('#skinwahl')) $('#skinwahl').onclick = skinWahl;
  if (api.probe) return;
  $('#raus').onclick = async () => { try { await api.ruf('logout', {}); } finally { abgemeldet(); croupier(wahl('tschuess'), '', 'hinweis'); } };
  $('#weg').onclick = kontoLoeschen;
  $('#pw').onsubmit = async (e) => {
    e.preventDefault();
    try { await api.ruf('passwort', Object.fromEntries(new FormData(e.target))); e.target.reset(); live(); croupier('Passwort geändert. Deine anderen Geräte sind abgemeldet.', '', 'hinweis'); } catch (x) { croupier(x.message, '', 'hinweis'); }
  };
  $('#ruhe').onchange = async (e) => { const an = e.target.checked; try { ich.ruhe = (await api.ruf('spiel', { aktion: 'ruhe', daten: { an } })).ich.ruhe; } catch (x) { e.target.checked = !an; ctx.meldung(x.message); } };
}
/** Konto endgültig löschen: nur mit Passwort. */
function kontoLoeschen() {
  const d = bau(html`<dialog><form><h2>Konto „${ich.name}“ löschen?</h2><p>Geld, Skins, Erfolge und alle Einträge in der Rangliste sind dann endgültig weg. Das lässt sich nicht rückgängig machen.</p><label>Dein Passwort<input type="password" name="pw" autocomplete="current-password" required></label><p class="fehler" role="alert"></p><div class="reihe"><button type="button" class="leise">Abbrechen</button><button class="haupt gefahr">Endgültig löschen</button></div></form></dialog>`);
  document.body.append(d); d.onclose = () => d.remove(); $('.leise', d).onclick = () => d.close();
  $('form', d).onsubmit = async (e) => {
    e.preventDefault(); $('.gefahr', d).disabled = true; $('.fehler', d).textContent = '';
    try { liveAus?.(); await api.ruf('loeschen', { pw: new FormData(e.target).get('pw') }); d.close(); merke('name', ''); abgemeldet(); croupier('Konto gelöscht. Es war uns ein Vergnügen. Also mir.', '', 'hinweis'); } catch (x) { live(); $('.fehler', d).textContent = x.message; $('.gefahr', d).disabled = false; }
  };
  d.showModal();
}

/* ---------- Anmeldung ---------- */
function abgemeldet() { liveAus?.(); liveAus = null; spiel?.ende?.(); spiel = null; rad?.ende(); rad = null; clearInterval(uhr); aufbau++; ich = null; verdeckt = unterwegs = 0; halt = false; document.body.classList.remove('imspiel'); tuer(); }
async function tuer(mitCode) {
  kopf.hidden = true; rufer.innerHTML = '';
  if (mitCode === undefined) { try { mitCode = (await api.ruf('ich')).code; } catch { mitCode = false; } }
  let neu = !merke('name');
  const el = bau(html`<div class="tuer"><div class="schild"><p class="logo">${LOGO}<span>Casino Zero</span></p><h2>Das einzige Casino, in dem das Haus nichts verdient.</h2><p>Du leider auch nicht.</p><div class="ausstellung" aria-hidden="true">${['roulette', 'rad', 'crash'].map((k) => html`<img src="bilder/spiel/${k}.webp" alt="" class="a-${k}">`)}</div></div>
    <form><h1></h1><label>Name<input name="name" autocomplete="username" autocapitalize="off" spellcheck="false" minlength="3" maxlength="16" required value="${merke('name') || ''}"></label>
    <label>Passwort<input name="pw" type="password" minlength="6" required></label>
    ${mitCode ? html`<label class="code">Einladungscode<input name="code" autocomplete="off"></label>` : ''}
    <p class="fehler" role="alert"></p><button class="haupt gross"></button><button type="button" class="link"></button></form></div>`);
  const mal = () => {
    $('h1', el).textContent = neu ? 'Konto anlegen' : 'Willkommen zurück';
    $('.haupt', el).textContent = neu ? 'Konto anlegen und 10.000 € abholen' : 'Anmelden';
    $('.link', el).textContent = neu ? 'Ich habe schon ein Konto' : 'Neues Konto anlegen';
    $('[name=pw]', el).autocomplete = neu ? 'new-password' : 'current-password';
    if ($('.code', el)) $('.code', el).hidden = !neu;
    $('.fehler', el).textContent = '';
  };
  $('.link', el).onclick = () => { neu = !neu; mal(); };
  $('form', el).onsubmit = async (e) => {
    e.preventDefault();
    const b = $('.haupt', el);
    b.disabled = true; $('.fehler', el).textContent = '';
    try {
      const d = Object.fromEntries(new FormData(e.target));
      const a = await api.ruf(neu ? 'neu' : 'login', d);
      merke('name', a.ich.name);
      rein(a.ich);
      if (!neu) croupier(wahl(new Date().getHours() < 5 ? 'nacht' : 'hallo'), `Hallo, ${a.ich.name}`, 'hinweis');
      if (neu) croupier('Hier sind 10.000 €. Mal sehen, wie lange die halten.', `Willkommen, ${a.ich.name}`, 'plus');
    } catch (x) { $('.fehler', el).textContent = x.message; b.disabled = false; }
  };
  haupt.replaceChildren(el); mal();
}
function live() {
  liveAus?.();
  liveAus = api.live((m) => {
    if (m.raus) return abgemeldet();
    if (m.duell && ich) {
      if (m.duell.erfolge) neueErfolge.push(...m.duell.erfolge);
      if (seite === 'duell' && spiel?.frei) { halt = true; neuerStand(m.ich, true); return spiel.duell(m.duell); }
      const { netto, gegner } = m.duell; zettel(netto > 0 ? 'Duell gewonnen' : 'Duell verloren', html`<b class="${netto > 0 ? 'plus' : 'minus'}">${plus(netto)}</b>${netto > 0 ? `${gegner} hat angenommen und verloren.` : `${gegner} hat angenommen und gewonnen.`}`, '#duell', 'spiel/duell');
    }
    if (m.zuruf && ich) { if (m.zuruf.wo === seite && (!ich.ruhe || m.zuruf.id === ich.id)) fliege(m.zuruf); return; }
    if (m.raumZug?.mein && ich) {
      const r = m.raumZug.mein; if (r.erfolge) neueErfolge.push(...r.erfolge);
      if (seite === 'battle' && spiel?.frei) { halt = true; ich.raeume = m.ich.raeume; neuerStand(m.ich, true); return spiel.raum(r); }
      zettel(r.sieger === 0 ? 'Battle gewonnen' : 'Battle verloren', html`<b class="${r.netto > 0 ? 'plus' : 'minus'}">${plus(r.netto)}</b>${r.sieger === 0 ? 'Alle Skins sind schon in deinem Lexikon.' : `${r.leute[r.sieger]?.name || 'Ein Bot'} hat alles mitgenommen.`}`, '#battle', 'spiel/battle');
    }
    if (m.topfRunde && ich) {
      const r = m.topfRunde; if (r.mein?.erfolge) neueErfolge.push(...r.mein.erfolge);
      if (seite === 'jackpot' && spiel?.frei) { if (m.ich) { halt = true; neuerStand(m.ich, true); } return spiel.runde(r); }
      if (r.mein) zettel(r.mein.netto > 0 ? 'Der Topf gehört dir' : 'Topf verloren', html`<b class="${r.mein.netto > 0 ? 'plus' : 'minus'}">${plus(r.mein.netto)}</b>${r.mein.netto > 0 ? 'Alle anderen gehen leer aus.' : `${r.teile[r.sieger].name} nimmt alles.`}`, '#jackpot', 'spiel/jackpot');
    }
    if (m.adminGeld && ich) zettel(m.adminGeld > 0 ? 'Geschenk vom Admin' : 'Der Admin langt zu', html`<b class="${m.adminGeld > 0 ? 'plus' : 'minus'}">${plus(m.adminGeld)}</b>${m.adminGeld > 0 ? 'Frag nicht. Gib es einfach aus.' : 'Du wirst schon wissen, wofür.'}`, '#', 'spiel/jackpot');
    if (m.tischRunde && ich) {
      const r = m.tischRunde; if (r.mein?.erfolge) neueErfolge.push(...r.mein.erfolge);
      if (seite === 'roulette' && spiel?.frei) { if (m.ich) { halt = true; neuerStand(m.ich, true); } return spiel.runde(r); }
      if (r.mein) zettel(`Roulette: ${r.zahl} ist gefallen`, html`<b class="${r.mein.netto > 0 ? 'plus' : 'minus'}">${plus(r.mein.netto)}</b>${r.mein.netto > 0 ? 'Und du hast nicht mal zugeschaut.' : 'Besser, dass du nicht hingeschaut hast.'}`, '#roulette', 'spiel/roulette');
    }
    if (m.flugRaus && ich) {
      const r = m.flugRaus; if (r.mein?.erfolge) neueErfolge.push(...r.mein.erfolge);
      if (seite === 'crash' && spiel?.alle) { if (m.ich) { halt = true; neuerStand(m.ich, true); m.ich = null; } spiel.sprung(r); }
      else if (r.mein) zettel(`Crash: raus bei ${komma(r.mult)}×`, html`<b class="${r.mein.netto > 0 ? 'plus' : 'minus'}">${plus(r.mein.netto)}</b>Dein Autopilot denkt wenigstens mit.`, '#crash', 'spiel/crash');
    }
    if (m.flugRunde && ich) {
      const r = m.flugRunde; if (r.mein?.erfolge) neueErfolge.push(...r.mein.erfolge);
      if (seite === 'crash' && spiel?.alle) { if (m.ich) { halt = true; neuerStand(m.ich, true); m.ich = null; } spiel.absturz(r); }
      else if (r.mein) zettel(`Crash: abgestürzt bei ${komma(Math.floor(r.punkt * 100) / 100)}×`, html`<b class="minus">${plus(r.mein.netto)}</b>Du hättest halt da sein müssen.`, '#crash', 'spiel/crash');
    }
    if (m.flug && ich) {
      const war = ich.flug.e.length; ich.flug = m.flug;
      if (seite === 'crash') { if (spiel?.alle || !halt) spiel?.neu?.(); } else if (!war && m.flug.seit == null && m.flug.e.length === 1 && m.flug.e[0].id !== ich.id) zettel('Rakete für alle', html`<b>${m.flug.e[0].name} steigt mit ${geld(m.flug.e[0].cent)} ein</b>Noch ist die Luke offen.`, '#crash', 'spiel/crash');
    }
    if (seite === '' && ich && (m.flug || m.derby || m.gem || m.tisch || m.raeume || m.duelle || m.topf)) queueMicrotask(malGemeinsam);
    if (m.gemRunde && ich) {
      const r = m.gemRunde, t = SPIELE[r.spiel].t; if (r.mein?.erfolge) neueErfolge.push(...r.mein.erfolge);
      if (seite === r.spiel && spiel?.alle && spiel.frei) { if (m.ich) { halt = true; neuerStand(m.ich, true); m.ich = null; } spiel.runde(r); }
      else if (r.mein) zettel(`${t}: Runde vorbei`, html`<b class="${r.mein.netto > 0 ? 'plus' : 'minus'}">${plus(r.mein.netto)}</b>${r.mein.netto > 0 ? 'Gewonnen, ohne hinzuschauen.' : r.mein.netto < 0 ? 'Zuschauen hätte auch nicht geholfen.' : 'Einsatz zurück. Aufregend.'}`, '#' + r.spiel, 'spiel/' + r.spiel);
    }
    if (m.gem && ich) {
      const war = ich.gem; ich.gem = m.gem;
      for (const k in m.gem) { const l = m.gem[k].e; if (seite !== k && !war[k].e.length && l.length === 1 && l[0].id !== ich.id) zettel(`${SPIELE[k].t} mit allen`, html`<b>${l[0].name} setzt ${geld(l[0].cent)}</b>Noch ist Zeit zum Mitmachen.`, '#' + k, 'spiel/' + k); }
      if (m.gem[seite]) spiel?.neu?.();
    }
    if (m.derbyRunde && ich) {
      const r = m.derbyRunde; if (r.mein?.erfolge) neueErfolge.push(...r.mein.erfolge);
      if (seite === 'rennen' && spiel?.alle && spiel.frei) { if (m.ich) { halt = true; neuerStand(m.ich, true); m.ich = null; } spiel.runde(r); }
      else if (r.mein) zettel(`${PFERDE[r.platz[0]][0]} gewinnt`, html`<b class="${r.mein.netto > 0 ? 'plus' : 'minus'}">${plus(r.mein.netto)}</b>${r.mein.netto > 0 ? 'Dein Pferd hat auch ohne dich gewonnen.' : `${PFERDE[r.mein.pferd][0]} wird ${r.platz.indexOf(r.mein.pferd) + 1}.`}`, '#rennen', 'spiel/rennen');
    }
    if (m.derby && ich) {
      const war = ich.derby.e.length; ich.derby = m.derby;
      if (seite === 'rennen') spiel?.neu?.(); else if (!war && m.derby.e.length === 1 && m.derby.e[0].id !== ich.id) zettel('Rennen für alle', html`<b>${m.derby.e[0].name} setzt ${geld(m.derby.e[0].cent)}</b>auf ${PFERDE[m.derby.e[0].pferd][0]}. Das Wettbüro ist noch offen.`, '#rennen', 'spiel/rennen');
    }
    if (m.tisch && ich) {
      const war = ich.tisch.e.length; ich.tisch = m.tisch;
      if (seite === 'roulette') spiel?.neu?.(); else if (!war && m.tisch.e.length === 1 && m.tisch.e[0].id !== ich.id) zettel('Roulette für alle', html`<b>${m.tisch.e[0].name} setzt ${geld(m.tisch.e[0].cent)}</b>Noch ist Zeit zum Mitsetzen.`, '#roulette', 'spiel/roulette');
    }
    if (m.topf && ich) {
      const war = ich.topf.e.length; ich.topf = m.topf;
      if (seite === 'jackpot') spiel?.neu?.(); else if (!war && m.topf.e.length === 1 && m.topf.e[0].id !== ich.id) zettel('Der Topf ist offen', html`<b>${m.topf.e[0].name} wirft ${geld(m.topf.e[0].cent)} ein</b>Traust du dich dazu?`, '#jackpot', 'spiel/jackpot');
    }
    if (m.ich) { neuerStand(m.ich, true); post(); }
    if (m.arena && ich) { ich.arena = m.arena; if (!halt) { malLeiste(); if (seite === 'arena') spiel?.neu?.(); post(); } }
    if (m.raeume && ich) { ich.raeume = m.raeume; if (seite === 'battle') spiel?.neu?.(); }
    if (m.duelle && ich) { ich.duelle = m.duelle; post(); if (seite === 'duell') spiel?.neu?.(); }
    if (m.feed) { feed = m.feed; zeigeFunk(); if (seite === '' || seite === 'rangliste' || seite === 'arena') holeTafel(); if (seite === 'admin') spiel?.neu?.(); }
  }, holeStand);
}
function rein(a) { ich = ctx.ich = a; version ??= a.v; level = stufe(a); nimmDesign(a.design); halt = false; kopfzeile(); live(); zeigeSeite(); setTimeout(() => { if (ich) post(); }, 5200); }

addEventListener('hashchange', zeigeSeite);
// Leertaste löst den großen Knopf aus, wenn gerade nichts anderes ausgewählt ist.
addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || !document.body.classList.contains('imspiel') || e.target.closest('input,button,a,select,dialog')) return;
  e.preventDefault();
  const b = $$('.pult button.haupt').find((x) => !x.disabled && x.offsetParent);
  if (b && !e.repeat) b.click();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && ich && !halt) holeStand(); });
await document.fonts.load('700 40px Geist').catch(() => {});
try {
  const a = await api.ruf('ich');
  if (a.ich) rein(a.ich); else tuer(a.code);
} catch (e) {
  haupt.replaceChildren(bau(html`<div class="tuer"><div class="schild"><p class="logo">${LOGO}<span>Casino Zero</span></p><p>${e.message}</p><button class="haupt">Nochmal versuchen</button></div></div>`));
  $('button', haupt).onclick = () => location.reload();
}
