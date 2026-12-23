#!/bin/sh
# Baut die Testversion ohne Server nach dist/
cd "$(dirname "$0")/.." && rm -rf dist && mkdir -p dist
cp -r public src dist/ && rm dist/src/worker.js dist/public/index.html dist/public/manifest.webmanifest dist/public/icon-512.png dist/public/api.js
printf 'export const api = null;\n' > dist/public/api.js
mv dist/public/bilder dist/bilder
sed -i 's#url(bilder/#url(../bilder/#g' dist/public/style.css
# Ohne die ganz großen Skinbilder, die 3D-Ansicht rechnet ohnehin selbst
rm -rf dist/bilder/gross && sed -i 's#gross/#ding/#g' dist/public/app.js dist/public/lupe.js dist/public/spiele/kisten.js
cp probe/probe.js dist/
cat > dist/index.html <<'H'
<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Casino Zero Testversion</title>
<meta name="claude:search" content="Casino-Spiel mit Spielgeld auf Deutsch: 38 Spiele wie Roulette, Blackjack, Crash, Plinko, Vulkan-Slot, Hühnerstraße, Kisten-Battles mit Skins, Duelle und Automaten, dazu Glücksrad, Lexikon mit Erfolgen und 14 wählbare Designs. Schwarz, 3D-Grafiken, leuchtende Farben, freche Sprüche, ohne Hausvorteil. Testversion für einen Spieler.">
<link rel="stylesheet" href="public/style.css">
<style>.probe{background:#16161a;color:#c9c9d2;text-align:center;padding:7px 14px;font-size:15px}</style>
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
