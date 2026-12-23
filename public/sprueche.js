// Alles, was der Croupier von sich gibt. {g} = Betrag, {n} = Name.
const S = {
  verlust: [
    'Das ging schneller als dein letztes Date.', 'Du spielst, als wäre es fremdes Geld. Ist es jetzt auch.', 'Ich würde ja sagen, übe weiter. Aber wozu?', 'Stark angefangen, schwach geendet. Und der Anfang war auch nicht stark.', 'Selbst der Zufall schüttelt den Kopf.', 'Das war so schlecht, das war fast Kunst.', 'Ein Euro weniger, eine Lektion mehr. Gelernt hast du trotzdem nichts.', 'Du hast einen Lauf. Nur in die falsche Richtung.', 'Ich hab weggeschaut. Aus Respekt.', 'Und weg. Wie dein Selbstvertrauen.', 'Drück ruhig noch mal. Diesmal klappt es bestimmt. Hihi.', 'Deine Strategie ist sehr mutig. Welche war das noch mal?', 'Taschentücher liegen links neben dem Eingang.', 'Wenn Verlieren weh täte, müsste ich jetzt einen Arzt rufen.', 'Der Tisch bedankt sich. Er hatte Hunger.', 'Fast! Also, nicht wirklich. Aber ich wollte nett sein.',
    'Weg damit. Belastet dich nur.', 'Dein Geld wollte schon immer mal raus.', 'Das Haus nimmt nichts, sagst du? Stimmt. Das schaffst du allein.', 'Ich habe Leute verlieren sehen. Du machst es mit Hingabe.', 'Kein Mitleid. Das war angekündigt.', 'Noch so eine Runde und ich fühle mich schuldig. Kurz.', 'Zeig das bitte niemandem, der dich mal respektiert hat.', 'Danke für die Spende.', 'Die Bank kennt deinen Namen jetzt auswendig.', 'Das war kein Pech. Das warst du.',
    'Ich hätte anders gesetzt. Aber mich fragt ja keiner.', 'Schön, dass du da bist. Also dein Geld.',
    'Mutig. Falsch, aber mutig.', 'Erwartungswert null, und du schaffst es trotzdem.', 'Mathe war auch nicht dein Fach, oder?',
    'Kurz geblinzelt, schon weg.', 'Das Geld ist nicht weg. Es hat nur jemand anderes.',
    'Soll ich dir den Ausgang zeigen?', 'Meine Oma spielt besser. Und die schläft gerade.',
    'Kann passieren. Dir halt öfter.', 'Das nennt man hier einen Klassiker.',
  ],
  gross: [
    '{g}. Ich hätte dafür wenigstens Danke gesagt.', 'Mit {g} wärst du auch in den Urlaub gekommen. Einfach so. Ohne mich.', '{g} verbrannt. Immerhin ist jetzt warm hier.', 'Das hat man bis auf die Straße gehört.', '{g}. Ich rahme mir das ein.', 'Du weißt, dass man auch weniger setzen kann, oder?',
    '{g} in einer Runde. Respekt, das muss man erstmal hinkriegen.', 'Das war mal ein Kleinwagen.',
    'Ich habe kurz die Musik ausgemacht, aus Anstand.', '{g} weg. Sollen wir den Tisch nach dir benennen?',
    'Dafür hättest du sehr viele Döner bekommen.', 'So sieht ein Plan aus, wenn man keinen hat.',
  ],
  pleite: [
    'Leer. Wie das Versprechen, nur noch eine Runde zu spielen.', 'Du hast das Spiel durchgespielt. Rückwärts.', 'Pleite. Hinterm Haus liegen Pfandflaschen, falls du Arbeit suchst.', 'Von 10.000 auf null. Andere brauchen dafür ein Studium.',
    'Pleite. Komplett. Selbst die Fliege im Glas hat mehr.', 'Konto leer, Kopf hoffentlich nicht auch.',
    'Null Euro. Passt immerhin zum Namen vom Laden.', 'Die Garderobe behält deine Jacke als Pfand.',
    'Das Glücksrad hat Mitleid. Ich nicht.',
  ],
  serie: [
    '{s} am Stück. Ab zehn gibt es ein Mitleidsbonbon.', '{s} Mal daneben. Eine kaputte Uhr liegt öfter richtig.', '{s} Niederlagen. Hast du mal an Minigolf gedacht?', '{s} verloren. Ich fange an, dich zu mögen.',
    '{s} Mal in Folge verloren. Das ist fast schon Talent.', '{s} Niederlagen am Stück. Der Zufall mag dich nicht.',
    'Serie: {s} verloren. Andere sammeln Briefmarken.',
  ],
  gewinn: [
    'Gewonnen. Reiner Zufall, aber schön für dich.', 'Na also. Und jetzt schön übermütig werden.', 'Ich hab mich verguckt, oder? Nein? Na dann.', 'Freu dich leise, die anderen verlieren gerade.', 'Das war Können. Haha, nein.', 'Steck es ein und geh. Machst du nicht, ich weiß.', 'Sogar du. Unglaublich.', 'Der Tisch will das bald zurück.',
    'Plus. Merk dir das Gefühl, das wird selten.', 'Du hast gewonnen und der Mond ist aus Käse. Beides heute passiert.', 'Schau an, der Zufall kann dich doch leiden.', 'Bild dir nichts ein. Das hätte auch eine Zimmerpflanze geschafft.', 'Na gut. Der ging an dich.', 'Auch ein blindes Huhn trinkt mal einen Korn.', 'Genieß es, solange es da ist.',
    'Das behältst du sowieso nicht lange.', 'Glück gehabt. Können war das nicht.', 'Ich notiere: einmal richtig gelegen.',
    'Leg es wieder hin, dann sind wir quitt.',
  ],
  jackpot: [
    '{g}. Wer hat dir das erlaubt?', 'Moment. {g}? Ich zähle noch mal nach.', '{g}! Ich hasse es, wenn das passiert.', 'Herzlichen Glückwunsch. Sagt man das so? Ich übe noch.', '{g}. Kauf dir was Schönes. Zum Beispiel Zurückhaltung.',
    '{g}. Der Croupier braucht jetzt einen Schnaps. Der Croupier bin ich.', 'Du hast gerade {g} gewonnen und guckst trotzdem so.', '{g}?! Ich muss kurz telefonieren.', 'Security, bitte unauffällig zu diesem Tisch.',
    '{g}. Ich sage nichts mehr. Heute nicht.', 'Jetzt wäre ein guter Moment, um aufzuhören. Machst du eh nicht.',
  ],
  patt: [
    'Nichts gewonnen, nichts verloren, nichts erlebt.', 'Eine Runde Leben verschwendet, dafür kostenlos.','Unentschieden. Wie aufregend.', 'Einsatz zurück. Wir tun so, als wäre nichts gewesen.', 'Viel Lärm um null.'],
  // Sprüche für besondere Lagen, siehe lage()
  nacht: ['Andere schlafen jetzt. Und haben morgen noch Geld.', 'Um die Uhrzeit trifft man nur noch schlechte Entscheidungen. Hallo.', 'Dein Wecker klingelt bald. Deine Kasse nicht.', 'Nachts verliert es sich doch am schönsten.', 'Die Putzkolonne fragt, ob du auch mit wegsoll.', 'Draußen wird es hell. Hier drin eher nicht.'],
  geizig: ['{e} Einsatz. Soll ich Applaus einspielen?', 'Für {e} habe ich nicht mal hingeschaut.', '{e} verloren. Schaffst du das finanziell?', 'Bei dem Einsatz verdient sogar der Tisch lieber Pfand.', 'Vorsichtig, vorsichtig. Nachher passiert noch etwas.'],
  jagd: ['Verloren, erhöht, verloren. Du bist berechenbarer als der Zufall.', 'Hinterherlaufen macht das Geld nur schneller.', 'Verdoppeln, bis es klappt. Hat noch nie jemand vor dir probiert.', 'Mehr Einsatz, gleiches Talent.', 'Dein Geld rennt weg und du wirfst ihm noch was nach.'],
  endlich: ['Na endlich. Ich wollte schon den Pfarrer rufen.', 'Nach der Serie zählt das als Wunder.', 'Ein Gewinn! Rahm ihn ein, bevor der nächste Verlust kommt.', 'Ich hatte dich schon abgeschrieben. Mache ich gleich wieder.', 'Der Zufall hatte Mitleid. Einmal im Jahr hat er das.'],
  allin: ['Alles gesetzt und gewonnen. Das bestärkt dich jetzt in den falschen Dingen.', 'All-in und durch. Nicht nachmachen, auch du nicht.', 'Du hättest jetzt pleite sein können. Bist du halt nächstes Mal.', 'Kein Plan, kein Netz, kein Verlust. Unfassbar.'],
  niete: ['Niete. Das Rad hat dich angeschaut und nein gesagt.', 'Null Euro. Immerhin ehrlich.'],
  radklein: ['Reicht für einen Kaffee und eine schlechte Entscheidung.', 'Nicht viel. Du machst eh kurzen Prozess damit.', 'Taschengeld ist da.'],
  radgross: ['Das Rad mag dich. Einer muss ja.', 'Frisches Geld. Wie lange hält das diesmal?'],
};
// Sprüche, die nur zu einem Spiel passen. v = verloren, g = gewonnen.
const EIGEN = {
  roulette: { v: ['Die Kugel hat dich gesehen und ist woanders hingegangen.', 'Dein Feld lag direkt daneben. Auf der anderen Seite des Kessels.', 'Rot, Schwarz, egal. Du findest immer das andere.'], g: ['Die Kugel war betrunken. Zählt trotzdem.', 'Einmal richtig getippt. Jetzt hältst du dich für ein Medium.'] },
  blackjack: { v: ['Bei 16 noch eine Karte. Ein Klassiker der Weltliteratur.', 'Der Croupier hat nicht mal geschwitzt.', 'Zählen bis 21. Lernt man eigentlich in der ersten Klasse.'], g: ['Du kannst ja doch bis 21 zählen.', 'Der Croupier hatte nur einen schlechten Tag.'] },
  holdem: { v: ['Dein Pokerface sieht aus wie Panik.', 'Mit dem Blatt hätte ich nicht mal Mau-Mau gespielt.'], g: ['Sauber gespielt. Ich suche noch nach dem Haken.', 'Der Croupier will Revanche.'] },
  crash: { v: ['Gierig. Einfach nur gierig.', 'Der Knopf heißt Raus. Er ist groß und bunt.', 'Die Rakete ist weg. Dein Geld auch. Schöner Ausblick, oder?', 'Eine Sekunde früher und du wärst ein Genie.'], g: ['Ausgestiegen wie ein Profi. Oder wie ein Angsthase.', 'Die flog noch weiter. Aber red dir das ruhig schön.', 'Feige. Aber reich.'] },
  plinko: { v: ['Der Ball mag die Mitte. So wie du die Mittelmäßigkeit.', 'Er wollte zum Rand. Dann hat er dich gesehen.'], g: ['Schwerkraft: 1. Verstand: 0. Konto: plus.', 'Ein Ball mit Charakter.'] },
  kiste: { v: ['Blau. So blau wie du, wenn du noch eine aufmachst.', 'Glückwunsch, ein Skin für den Mülleimer.', 'Der Verkäufer der Kiste lacht gerade.', 'Den will nicht mal dein kleiner Bruder.'], g: ['Den Skin kannst du herzeigen. Dein Können eher nicht.', 'Schönes Teil. Spielst du damit auch besser? Nein.'] },
  mines: { v: ['Bumm. Kannst du mal kurz auf die Mine zeigen? Ach, hast du schon.', 'Von 25 Feldern genau das. Respekt.', 'Ein Feld mehr, hat er gesagt.'], g: ['Mit heilen Füßen raus. Langweilig, aber klug.', 'Minensuchhund wäre auch ein Beruf für dich.'] },
  turm: { v: ['Hoch hinaus, tief gefallen.', 'Höhenangst wäre hier von Vorteil gewesen.'], g: ['Rechtzeitig wieder runter. Hätte ich dir nicht zugetraut.'] },
  slot: { v: ['Der Bandit heißt nicht ohne Grund so.', 'Drei verschiedene Früchte. Macht einen Obstsalat.', 'Zieh fester. Bringt nichts, sieht aber lustig aus.'], g: ['Der Automat hat Schluckauf.', 'Er spuckt was aus. Schnell weg, bevor er es merkt.'] },
  slot5: { v: ['Zehn Linien und keine trifft. Das muss man auch erst mal schaffen.', 'Fünf Walzen, null Ergebnis. Der Name passt.'], g: ['Eine Linie! Fast wie im Matheheft.'] },
  poker: { v: ['Du hast die falsche Karte behalten. Beide Male.', 'Dein Blatt taugt höchstens zum Wedeln.'], g: ['Ein ordentliches Blatt. Von wem hast du das?'] },
  hilo: { v: ['Höher oder tiefer. Zwei Möglichkeiten. Und dann so was.', 'Meine Katze liegt öfter richtig, und die schläft auf den Karten.'], g: ['Richtig geraten. Raten ist ja auch dein Spezialgebiet.'] },
  baccarat: { v: ['James Bond hätte gewonnen. Nur so.', 'Du hattest drei Möglichkeiten. Drei.'], g: ['Geschüttelt, nicht gerührt, aber bezahlt.'] },
  bus: { v: ['Endstation. Alle aussteigen.', 'Den Bus verpasst. Und die Karte auch.'], g: ['Richtige Haltestelle. Schnell raus hier.'] },
  jackpot: { v: ['Danke für deine Spende. Der Gewinner lässt grüßen.', 'Du hast den Topf gefüllt. Jemand anders hat ihn geleert.', 'Oma Gerda kauft sich davon ein neues Gebiss.', 'Teilen macht Freude. Vor allem den anderen.'], g: ['Alles deins. Die anderen hassen dich jetzt, zu Recht.', 'Der Topf ist leer, dein Konto nicht.', 'Eingesackt. Nicht mal rot geworden bist du.'] },
  korb: { v: ['Der Ball war rund. Damit endet die Liste deiner Ausreden.', 'Selbst der Hausmeister hat weggeschaut.', 'Das Netz hat sich nicht bewegt. Dein Kontostand schon.', 'Ziegelstein. Schöner Ziegelstein.', 'Airball fürs Leben.'], g: ['Drin! Sogar mit deinen Armen.', 'Ein blindes Huhn trifft auch mal den Korb.', 'Die Scouts waren leider gerade auf dem Klo.'] },
  ballon: { v: ['Peng. Wie deine Selbstbeherrschung.', 'Nur noch einer, hast du gesagt.', 'Der Ballon hatte Familie.', 'Er hat dich angefleht. Du hast gepumpt.', 'Heiße Luft. Kennst du ja.'], g: ['Aufgehört, bevor es knallt. Wer bist du?', 'Der Ballon schreibt dir eine Dankeskarte.', 'Feige. Aber reich.'] },
  tresor: { v: ['Alarm. Und die Kamera hat dein Gesicht.', 'Probier doch mal 1234. Ach nein, das ist deine PIN.', 'Der Tresor hat sich nicht mal bemüht.', 'Profis hören auf das Klicken. Du hörst nur dich.', 'Dein Komplize ist schon weg.'], g: ['Finger weg von meinem Tresor. Zu spät.', 'Einbruch mit Quittung. Stilvoll.', 'Merk dir das Gefühl. Es kommt selten.'] },
  greifer: { v: ['Die Kralle hat losgelassen. Du solltest das auch mal probieren.', 'Achtjährige schaffen das. Mit Mamas Geld.', 'Der Teddy hat dich gesehen und sich gewehrt.', 'Für das Geld hättest du drei Enten kaufen können.'], g: ['Ein Plüschtier. Endlich jemand, der bei dir bleibt.', 'Raus damit, bevor der Automat es sich anders überlegt.', 'Die Kralle hatte Mitleid.'] },
  murmel: { v: ['Du hast auf Glas gesetzt. Es ist an dir zerbrochen.', 'Deine Murmel macht noch Sightseeing.', 'Sie hat ihr Bestes gegeben. Das war es also.', 'Angefeuert hast du sie auch nicht. Merkt die sich.'], g: ['Deine Murmel hat mehr Ehrgeiz als du.', 'Ein Riecher für runde Dinge. Respekt.', 'Sie gewinnt, du kassierst. Klassischer Trainer.'] },
  huetchen: { v: ['Du hättest schwören können, was? Alle schwören.', 'Weg ist sie. Die Kugel auch.', 'Er macht das seit dreißig Jahren. Du seit dreißig Sekunden.', 'Selbst die Tauben haben gesehen, dass das falsch war.'], g: ['Er guckt, als hättest du ihm die Kugel geklaut.', 'Adleraugen. Oder Glück. Es war Glück.', 'Schnell weg hier, bevor er seine Freunde ruft.'] },
  bowling: { v: ['Die Schuhe waren geliehen, das Talent offenbar auch.', 'Rinne ist auch eine Richtung.', 'Die Kinderbande wäre noch frei gewesen.', 'Die Pins haben gelacht. Alle zehn.'], g: ['Strike dich selbst. Sauber abgeräumt.', 'The Dude nickt dir zu.', 'Die Nachbarbahn tut so, als hätte sie nichts gesehen.'] },
  craps: { v: ['Sieben raus. Der Tisch hasst dich jetzt offiziell.', 'Du hast gepustet. Es hat nichts gebracht. Es bringt nie was.', 'Der Würfler geht, dein Geld auch.', 'Zwei Würfel, 36 Möglichkeiten, und du nimmst die falsche.'], g: ['Der ganze Tisch jubelt. Genieß es, das passiert dir sonst nie.', 'Heiße Hand. Wasch sie trotzdem.', 'Punkt getroffen. Las Vegas ist kurz neidisch.'] },
  sicbo: { v: ['Drei Würfel, und keiner mag dich.', 'Sollen wir sie noch mal schütteln? Hilft nichts, aber beruhigt.'], g: ['Die Würfel sind gefallen. Diesmal auf deine Seite.'] },
  keno: { v: ['20 von 80 Kugeln, und du triffst die anderen 60.', 'Such dir nächstes Mal Zahlen aus, die es auch gibt.'], g: ['Getippt wie eine Oma am Samstagabend. Und gewonnen.'] },
  los: { v: ['Schön gerubbelt. Jetzt noch staubsaugen.', 'Das Los eignet sich noch als Lesezeichen.', 'Unter der Schicht war: noch mehr Enttäuschung.'], g: ['Da war tatsächlich was drunter.', 'Der Fingernagel ist hin, dafür ist Geld da.'] },
  rennen: { v: ['Dein Pferd hat unterwegs gegrast.', 'Rüdiger entschuldigt sich. Nicht bei dir, bei den anderen Pferden.', 'Zu Fuß wärst du schneller gewesen.'], g: ['Dein Gaul hat Beine!', 'Das Pferd bekommt eine Möhre. Du bekommst den Rest.'] },
  wuerfel: { v: ['Knapp daneben ist auch gewürfelt.', 'Du hast das Risiko selbst eingestellt. Ich habe Zeugen.'], g: ['Gewürfelt wie gemalt.'] },
  muenze: { v: ['Zwei Seiten hatte sie. Zwei.', 'Doppelt oder nichts. Du mochtest schon immer nichts.', 'Die Münze lacht. Man hört es, wenn man genau hinhört.'], g: ['Aufgehört, solange es lief. Wer bist du und was hast du mit dem Spieler gemacht?'] },
  vulkan: { v: ['Der Berg schläft. Dein Geld jetzt auch.', 'Du hast ein Opfer gebracht. Der Vulkan wollte ein größeres.', 'Viel Rauch, kein Feuer.'], g: ['Heiß! Nicht anfassen, gleich weiterverspielen.', 'Der Berg hat gehustet. Direkt in deine Tasche.'] },
  huhn: { v: ['Heute gibt es Frikassee.', 'Warum ging das Huhn über die Straße? Weil du es gezwungen hast.', 'Der Laster hatte Vorfahrt.', 'Das Huhn hatte Familie, du Monster.', 'Platt wie dein Konto.'], g: ['Das Huhn lebt und du bist reicher. Es will Prozente.', 'Aufgehört, bevor es knallt. Das Huhn dankt.', 'Feiges Huhn. Und das Tier auch.'] },
  darts: { v: ['Der Wirt bittet dich, die Wand zu bezahlen.', 'Links neben der Scheibe hängt übrigens ein Bild. Hing.', 'Mit verbundenen Augen wäre das besser gelaufen.', 'Sechsundzwanzig. Der Klassiker unter den Enttäuschungen.', 'Trink noch eins, dann triffst du auch nicht, aber es ist dir egal.'], g: ['Onehundredandeighty! Na gut, fast. Aber bezahlt.', 'Ruhige Hand. Muss am fehlenden Gewissen liegen.', 'Der ganze Pub schaut dich an. Zum ersten Mal positiv.'] },
  angeln: { v: ['Petri Heil. Na ja, eher Petri Unheil.', 'Der Köder ist weg, der Fisch auch. Und dein Geld.', 'Die Fische lachen. Unter Wasser hört man es nur nicht.', 'Umweltschutz kannst du. Angeln nicht.', 'Der Verkäufer im Angelladen kennt dich schon.'], g: ['Petri Dank. Ich hätte wetten können, es wird ein Stiefel.', 'So ein Fang! Mach schnell ein Foto, bevor du es verspielst.', 'Der Fisch wollte freiwillig zu dir. Er kannte dich nicht.'] },
  duell: { v: ['Verloren gegen einen echten Menschen. Das tut extra weh.', 'Er hat nur Glück gehabt. Rede dir das ein.', 'Ehre weg, Geld weg. Aber die Münze war schön.'], g: ['Du hast jemandem wehgetan. Finanziell. Gut gemacht.', 'Jetzt nur nicht zu freundlich grinsen. Oder doch.', 'Freundschaft ist unbezahlbar. War sie zumindest.'] },
  elfer: { v: ['Ecke angeschaut, Ecke angesagt, Ecke gehalten.', 'Der Ball war gut. Der Schütze war das Problem.', 'Den hätte meine Oma gehalten. Mit dem Rollator.', 'Elfmeter verschießen ist auch eine Tradition.', 'Im Fernsehen würden sie jetzt in Zeitlupe lachen.'], g: ['Der Torwart fragt nach deiner Nummer.', 'Eiskalt verwandelt. Wie ein Tiefkühlhuhn.', 'Drin ist drin. Sagt sogar der Videobeweis.'] },
  megarad: { v: ['48 Mal am Feld vorbei. Und an der Vernunft.', 'Das Rad dreht sich weiter. Im Gegensatz zu deinem Glück.', 'Du hast auf alles gesetzt außer auf das Richtige.'], g: ['Der Zeiger war müde und ist bei dir liegen geblieben.', 'Rund läuft es ja selten bei dir. Heute schon.'] },
  battle: { v: ['Verloren gegen jemanden, den es gar nicht gibt.', 'Dein Gegner war ein Computer. Er hat trotzdem gegrinst.', 'Alles weg, und zugeschaut haben sie auch noch.'], g: ['Alles eingesackt. Die anderen weinen jetzt in ihre Tastaturen.', 'Kistenweise Beute. Räuber und Gendarm war gestern.'] },
  raum: { v: ['Der sitzt jetzt zu Hause und streichelt deine Skins.', 'Verloren gegen einen echten Menschen. Der erzählt das morgen allen.', 'Du hast ihm gerade sein Inventar bezahlt.', 'Revanche? Oder reicht dir einmal Blamage am Tag?'], g: ['Alles deins. Schick ihm wenigstens ein Taschentuch.', 'Deren Skins, dein Inventar. So geht Freundschaft.', 'Der andere behauptet gerade, das Internet hätte geruckelt.'] },
  upgrade: { v: ['Aus wenig mach viel. Aus viel mach nichts.', 'Verpufft. Man riecht es noch.', 'Die Nadel hat dich angeschaut und gelacht.', 'Upgrade fehlgeschlagen. Versuch es mal bei dir selbst.'], g: ['Aus Schrott wird Gold. Alchemisten hassen diesen Trick.', 'Das hätte nie klappen dürfen. Behalt es für dich.'] },
};
// Sprüche für zwischendurch
Object.assign(S, {
  stichda: ['Das hat gesessen. Ich hab das Zucken gesehen.', 'Zugestellt. Direkt ins Ego.', 'Autsch. Sogar ich hab kurz geschluckt.'],
  stichweg: ['Liegt im Briefkasten. Wird beim nächsten Besuch serviert.', 'Gerade nicht da. Trifft später, tut genauso weh.'],
  still: ['Bist du eingeschlafen? Der Tisch schon.', 'Denkst du nach? Das wäre ja mal was Neues.', 'Der Knopf beißt nicht. Meistens.', 'Ich werde pro Stunde bezahlt. Lass dir Zeit.', 'Angst? Verständlich, bei deiner Bilanz.', 'Der Einsatz setzt sich nicht von allein. Leider.', 'Hallo? Jemand zu Hause?', 'Du starrst schon wieder. Das ist ein Spiel, kein Aquarium.'],
  allin: ['Alles? Wirklich alles? Ich hole Popcorn.', 'All-in. Deine Mutter wäre stolz. Oder entsetzt.', 'Alles auf einmal. Pflaster zieht man auch so ab.', 'Mutig ist nur ein anderes Wort für bald pleite.', 'Sag deinem Geld noch schnell Tschüss.'],
  hallo: ['Schon wieder du? Das Geld hat dich vermisst. Ich nicht.', 'Willkommen zurück. Dein Stuhl ist noch warm.', 'Da bist du ja. Die Automaten haben schon nach dir gefragt.', 'Neuer Versuch, gleiches Ergebnis?', 'Schön, dich zu sehen. Hast du Geld dabei?'],
  nacht: ['Um diese Uhrzeit spielt nur, wer schon verloren hat.', 'Andere schlafen jetzt. Kluge andere.', 'Morgen früh wirst du das hier bereuen. Heute nicht.'],
  tschuess: ['Geh ruhig. Das Geld bleibt ja hier.', 'Du kommst wieder. Sie kommen alle wieder.', 'Endlich. Ich mach dann mal das Licht aus.'],
  auf: ['Level {s}. Vom Zocken wird man also doch besser. In irgendwas.', 'Level {s}. Dafür gibt es nichts außer Respekt. Wenig Respekt.', 'Level {s}. Deine Freizeit möchte ich haben.'],
  fertig: ['Hol dir die Belohnung in der Lobby. Bevor ich sie ausgebe.', 'Fleißig. Fast schon verdächtig. Das Geld liegt in der Lobby.', 'Abholen kannst du es in der Lobby. Verspielen auch gleich.'],
  lohn: ['Für ehrliche Arbeit bezahlt. Ein seltsames Gefühl, oder?', 'Hier, dein Lohn. Steuern zieht das Mega-Rad ab.', 'Gib nicht alles auf einmal aus. Ach, wem erzähl ich das.'],
  geschenk: ['Frohe Weihnachten. Ja, auch dir.', 'Oma hätte Socken geschenkt.', 'Der Weihnachtsmann hat kurz überlegt. Dann hat er doch was dagelassen.', 'Unterm Baum lag noch Bargeld. Verrat es keinem.'],
  pfand: ['Ehrliche Arbeit. Steht dir nicht.', 'Riecht nach Bier und Neuanfang.', 'Damit kommst du bestimmt wieder groß raus. Also klein.', 'Die Bank an der Ecke gibt Kredite. Diese Mülltonne gibt mehr.'],
});
let letzter = '';
/** Spruch passend zum Spiel, sonst ein allgemeiner. */
export function spielspruch(spiel, art, w) {
  const l = EIGEN[spiel]?.[{ verlust: 'v', gewinn: 'g' }[art]];
  if (!l || Math.random() < 0.45) return wahl(art, w);
  const m = l.filter((x) => x !== letzter);
  return (letzter = m[Math.floor(Math.random() * m.length)] || l[0]);
}
/** Erkennt besondere Lagen: vor = letzte Runde { netto, gesetzt, serie }, hab = Guthaben vor der Runde. */
export function lage({ netto, gesetzt }, vor, hab, stunde) {
  if (netto > 0) return gesetzt >= hab * 0.95 && gesetzt >= 100_00 ? 'allin' : vor?.serie >= 5 ? 'endlich' : null;
  if (netto === 0) return null;
  if (vor?.netto < 0 && gesetzt >= vor.gesetzt * 2 && gesetzt >= 100_00) return 'jagd';
  if (gesetzt <= 500 && hab >= 5_000_00) return 'geizig';
  return stunde < 5 && Math.random() < 0.3 ? 'nacht' : null;
}
export function wahl(art, w = {}) {
  let s;
  do s = S[art][Math.floor(Math.random() * S[art].length)]; while (s === letzter && S[art].length > 1);
  letzter = s;
  return s.replace(/\{(\w)\}/g, (_, k) => w[k] ?? '');
}

const SPIEL = { roulette: 'beim Roulette', slot: 'am Automaten', plinko: 'beim Plinko', baccarat: 'beim Baccarat', mines: 'im Minenfeld', crash: 'beim Crash', poker: 'beim Video Poker', blackjack: 'beim Blackjack', slot5: 'an Zero Deluxe', bus: 'im Bus', los: 'mit Rubbellosen', kiste: 'beim Kistenöffnen', rennen: 'beim Pferderennen', wuerfel: 'beim Würfeln', muenze: 'beim Münzwurf', holdem: 'beim Hold’em', sicbo: 'beim Sic Bo', craps: 'beim Craps', jackpot: 'am Jackpot-Topf', huetchen: 'beim Hütchenspiel', korb: 'beim Basketball', ballon: 'am Ballon', tresor: 'am Tresor', greifer: 'am Greifautomaten', murmel: 'beim Murmelrennen', bowling: 'beim Bowling', keno: 'beim Keno', turm: 'am Turm', hilo: 'bei Hi-Lo', duell: 'im Duell', angeln: 'beim Angeln', darts: 'beim Darts', vulkan: 'am Vulkan', huhn: 'mit dem Huhn', elfer: 'vom Elfmeterpunkt', megarad: 'am Mega-Rad', battle: 'im Kisten-Battle', upgrade: 'im Upgrader' };
/** Sticheleien für andere Spieler. Es wird nur die Nummer verschickt, deshalb neue immer hinten anfügen. */
/** Zurufe am gemeinsamen Tisch. Der Server kennt nur die Nummer, freie Texte gibt es bewusst nicht. */
export const ZURUFE = ['Haha!', 'Zu gierig!', 'Feigling!', 'Spring doch!', 'War klar.', 'Reines Glück!', 'Nochmal!', 'Tschüss, Geld!', 'Heul doch!', 'Respekt.', 'Mama, schau!', 'All-in, du Held!'];
export const STICHEL = [
  'Ich zähle gerade mein Geld. Was machst du so?', 'Dein Kontostand hat mich zum Lachen gebracht.', 'Soll ich dir was leihen? Haha, nein.', 'Schau mal nach oben in der Rangliste. Da bin ich.',
  'Spielst du noch oder spendest du schon?', 'Ich hab dich beim Verlieren beobachtet. Schön war das.', 'Trau dich mal ins Duell. Oder frag erst deine Mama.', 'Selbst das Huhn auf der Straße hat mehr Überblick als du.',
  'Dein Pech ist mein Lieblingsprogramm.', 'Komm, eine Runde noch. Du bist gleich ganz unten.', 'Ich hätte dich ja überholt, aber du fährst rückwärts.', 'Gute Besserung. Also deinem Konto.',
  'Respekt. Das meine ich ausnahmsweise ernst.', 'Revanche. Jetzt. Sofort.',
  'Ich hab deine Vitrine gesehen. Mein Beileid.', 'Deine Skins sehen aus wie vom Flohmarkt. Nach Ladenschluss.', 'Wirf ruhig was in den Topf. Ich hol es dann ab.', 'Du bist der Grund, warum es Spielgeld gibt.',
];
const F = {
  topf: ['{n} räumt den Topf mit {g} ab. Der Rest guckt in die Röhre.', '{g} im Topf, und {n} nimmt alles mit.', '{n} gewinnt {g}. Die anderen sagen, das sei nie passiert.'],
  duell: ['{n} nimmt {m} im Duell {g} ab.', '{m} fordert das Schicksal, {n} kassiert {g}.', '{g} wechseln den Besitzer. {n} grinst, {m} nicht.', '{n} gewinnt {g}. {m} sagt, die Münze war krumm.'],
  battle: ['{n} zieht {m} im Kisten-Battle ab. {g} futsch.', '{m} hatte die Kisten, {n} hat jetzt alles.', '{n} räumt gegen {m} ab. Alle Skins, alle {g}.', '{m} hat {g} in Schrott investiert. {n} sagt danke.'],
  verlust: ['{n} hat {g} {o} liegen gelassen.', '{n} verschenkt {g} {o}.', '{g} weg {o}. {n} sagt, das war Absicht.', '{n} hat {o} gelernt, wie sich {g} Verlust anfühlt.', 'Schweigeminute: {n}, {g}, {o}.', '{n} finanziert {o} die neue Kaffeemaschine. {g}.'],
  gewinn: ['{n} räumt {g} {o} ab.', '{n} holt {g} {o}. Unverschämt.', '{g} für {n} {o}. Verdächtig.', '{n} grinst {o}. {g} Gründe dafür.', 'Jemand soll {n} aufhalten. {g} {o}.'],
  pleite: ['{n} ist pleite. Bitte nicht füttern.', '{n} hat alles {o} verspielt. Schweigeminute.', '{n} steht bei null. Applaus.'],
  rad: ['{n} dreht {g} am Glücksrad.'],
  kampf: ['{n} besiegt {m} {o} und kassiert {g}.', '{m} wollte es wissen. {n} wusste es besser. {g}, {o}.', '{n} schickt {m} {o} nach Hause. {g}.'],
  turnier: ['{n} gewinnt das Turnier des Tages {o}. {g} und ewiger Ruhm.', 'Pokal für {n}! Turniersieg {o}, {g}.'], turnierhaus: ['{n} vom Haus gewinnt das Turnier des Tages. Peinlich für euch.'],
  spitze: ['{n} überholt {m} und führt die Woche mit {g} an.', '{m} ist nicht mehr Erster. {n} winkt von oben.'], spitzeneu: ['{n} führt die Woche mit {g} an.'],
  neu: ['{n} ist neu hier und hat noch Geld.', '{n} betritt das Casino. Noch lächelnd.'],
};
const ADMINTEXT = { da: 'Der Admin ist eingezogen. Benehmt euch.', gibt: '{n} gibt {w} {g}', nimmt: '{n} nimmt {w} {g} ab', passwort: '{n} setzt das Passwort von {w} zurück', loescht: '{n} löscht das Konto {w}', chef: '{n} hat das Haus neu geordnet' };
export function flurfunk(m, geld) {
  if (m.art === 'admin') return (ADMINTEXT[m.tun] || '{n} war da').replace('{g}', geld(m.cent || 0)).replace('{n}', m.name).replace('{w}', m.wen === m.name ? 'sich selbst' : m.wen);
  if (m.art === 'runde') return `${m.name} spielt ${SPIEL[m.spiel] || 'hier'}`;
  const l = F[m.art] || F.neu;
  return l[Math.floor(m.t / 1000) % l.length].replace('{n}', m.name).replace('{m}', m.gegen || '').replace('{g}', geld(m.cent || 0)).replace('{o}', SPIEL[m.spiel] || 'hier');
}

/** In diesen Spielen sitzen mehrere zusammen, dort darf man sich etwas zurufen. */
export const LAUT = ['crash', 'roulette', 'battle', 'jackpot', 'duell', 'rennen', 'murmel', 'megarad', 'baccarat', 'sicbo', 'keno'];
