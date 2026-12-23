# Casino Zero

Casino mit Spielgeld für mehrere Spieler: echte Wahrscheinlichkeiten, Hausvorteil 0. Läuft im Browser auf Windows und Handy, alle Geräte sind live synchron.

## Regeln

- Jeder startet mit 10.000 € und hat ein eigenes Konto mit Passwort.
- Glücksrad: 3 Drehungen pro Tag für jeden, neu um 0 Uhr deutscher Zeit.
- Zwischenstand jeden Tag um Mitternacht, Wochenrangliste von Montag bis Sonntag.
- Jedes reine Glücksspiel hat den Erwartungswert 0. `npm test` rechnet das exakt nach.
- Blackjack und Video Poker hängen vom Können ab.

## Online stellen (Cloudflare, kostenlos)

1. Konto anlegen: https://dash.cloudflare.com/sign-up
2. **Workers & Pages** öffnen, **Create**, dann **Import a repository** und GitHub verbinden.
3. `casino-zero` auswählen, alle Einstellungen lassen, **Deploy**.
4. Die Adresse `casino-zero.….workers.dev` öffnen und **sofort das erste Konto anlegen**. Das erste Konto ist der Chef und kann Passwörter zurücksetzen und Spieler löschen.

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
| `probe/` | Testversion ohne Server (`sh probe/bauen.sh`) |
