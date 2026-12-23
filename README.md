# Casino Zero

Casino mit Spielgeld für mehrere Spieler: echte Wahrscheinlichkeiten, Hausvorteil 0. Läuft im Browser auf Windows und Handy, alle Geräte sind live synchron.

38 Spiele: Basketball, Ballon, Tresorknacker, Greifautomat, Murmelrennen, gemeinsamer Jackpot, Bowling, Hütchenspiel, Craps, Darts, Nachtangeln mit 20 Arten zum Sammeln, Duell gegen echte Spieler, Elfmeter, Vulkan, Hühnerstraße, Kisten-Battle, Mega-Rad, Upgrader, Roulette, Blackjack, Texas Hold’em, Baccarat, Sic Bo, Video Poker, Ride the Bus, Hi-Lo, zwei Automaten, Crash, Plinko, Mines, Turm, Keno, 12 Rubbellose von 2 € bis 100.000 €, 12 Kisten mit 132 Skins, Pferderennen, Würfel und Münzwurf. Dazu ein Lexikon mit Skins und Erfolgen und 14 Designs, die jeder Spieler für sich einstellt.

## Regeln

- Jeder startet mit 10.000 € und hat ein eigenes Konto mit Passwort.
- Glücksrad: 3 Drehungen pro Tag für jeden, bis zu 100.000 € pro Dreh, neu um 0 Uhr deutscher Zeit.
- Zwischenstand jeden Tag um Mitternacht, Wochenrangliste von Montag bis Sonntag.
- Die meisten Glücksspiele haben den Erwartungswert 0. Plinko, Rubbellose, Mega-Rad, Nachtangeln und die drei Automaten zahlen im Schnitt 3 bis 4,5 % mehr aus, als man setzt. `npm test` rechnet das exakt nach.
- Blackjack, Video Poker und Texas Hold’em hängen vom Können ab.
- Crash startet bei 0,5×. Jede fünfte Rakete kommt nicht bis 1,25×, ab da ist jeder Ausstieg genau fair.
- Beim Pferderennen für alle setzt jeder auf sein Pferd, dann sehen alle dasselbe Rennen. Die Pferde sind 3D-Formen aus `werkstatt/pferd` (`pferd.c` rendert, `farbe.py` färbt).
- Murmelrennen, Mega-Rad, Baccarat, Sic Bo und Keno haben einen Tisch für alle (`src/gemeinsam.js`, `public/spiele/gemeinsam.js`): Jeder setzt für sich, dann fällt ein Ergebnis für alle.
- Crash und Kisten-Battle gehen auch zusammen: In der Rakete für alle springt jeder selbst ab, beim Battle öffnen 2 bis 4 Spieler dieselben Kisten. Der Sieger bekommt alle Skins, drei Viertel aller Einsätze und ein Viertel vom Wert der Funde, liegt also immer im Plus.
- Jeder kann sein Konto unter Profil selbst löschen.

## Online stellen (Cloudflare, kostenlos)

1. Konto anlegen: https://dash.cloudflare.com/sign-up
2. [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) öffnen, **Create application**, **GitHub** wählen und verbinden.
3. Das Repository auswählen, den vorgeschlagenen Projektnamen **casino-1-0** lassen (steht so auch als `name` in `wrangler.jsonc`), **Save and Deploy**.
4. Die Adresse `casino-1-0.….workers.dev` öffnen und Konten anlegen. Verwalten kann nur das Konto „Admin“, siehe unten.

Jeder Push auf `main` geht danach automatisch live. Konten und Geld bleiben dabei erhalten.

Optional: Unter **Settings, Variables and Secrets** das Secret `EINLADUNGSCODE` setzen. Dann kann sich nur anmelden, wer den Code kennt.

## Entwickeln

```
npm install
npm run dev     # http://localhost:8787
npm test
```

| Pfad | Inhalt |
|---|---|
| `public/odds.js` | Quoten und Gewinnpläne, von Server und Oberfläche gemeinsam benutzt |
| `src/spiele.js` | Spielregeln |
| `src/casino.js` | Spieler, Tageswechsel, Ranglisten |
| `src/worker.js` | HTTP, Anmeldung, Datenbank, Live-Verbindung |
| `public/spiele/` | Oberfläche je Spiel |
| `public/design.js` | Wählbare Designs, Kontrast und Kartenrücken |
| `public/drei/` | 3D-Modelle und Bühne, `three.js` ist gebündelt |
| `werkstatt/` | Erzeugt alle Bilder in `public/bilder/` aus den 3D-Modellen |
| `probe/` | Testversion ohne Server (`sh probe/bauen.sh`) |

## Admin-Konto

Nur das Konto „Admin“ kann Spieler verwalten, kein anderes Konto kommt an diese Rechte. Angelegt wird es allein bei Cloudflare: im Projekt unter **Settings, Variables and Secrets** ein Secret `ADMIN_PASSWORT` mit mindestens 6 Zeichen setzen. Ein neuer Wert dort setzt das Passwort neu und meldet alle Geräte des Admins ab. Im Code steht kein Passwort. Der Admin steht in keiner Rangliste, alle seine Handlungen erscheinen rot im Flurfunk und im Protokoll.
