#!/bin/sh
# Baut die Testversion ohne Server nach dist/
cd "$(dirname "$0")/.." && rm -rf dist && mkdir -p dist
cp -r public src dist/ && rm dist/src/worker.js dist/public/index.html dist/public/manifest.webmanifest dist/public/icon-512.png dist/public/api.js
printf 'export const api = null;\n' > dist/public/api.js
cp probe/probe.js dist/
cat > dist/index.html <<'H'
<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Casino Zero Testversion</title>
<meta name="claude:search" content="Casino-Spiel mit Spielgeld auf Deutsch: Glücksrad, Roulette, Blackjack, Spielautomat, Crash, Video Poker, Mines, Plinko und Baccarat mit echten Wahrscheinlichkeiten und ohne Hausvorteil. Dazu Ride the Bus, Rubbellose, Kisten, Pferderennen, Würfel und Münzwurf. Weinroter Teppich, bunte Spieltische, freche Croupier-Sprüche. Testversion für einen Spieler.">
<link rel="stylesheet" href="public/style.css">
<style>.probe{background:#f8eed9;color:#2b0c18;text-align:center;padding:7px 14px;font-size:15px}</style>
</head>
<body>
<p class="probe">Testversion für dich allein. Dein Stand bleibt nur in diesem Browser.</p>
<header id="kopf" hidden></header>
<main id="haupt"></main>
<div id="croupier" role="status" aria-live="polite"></div>
<script type="module" src="probe.js"></script>
</body>
</html>
H
