// Rendert die Bilder in public/bilder/. Aufruf: node werkstatt/rendern.cjs [Namensteil ...]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path');
const W = path.join(__dirname, '..'), typ = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2' };
(async () => {
  const s = http.createServer((q, a) => { const u = q.url.split('?')[0], f = path.join(W, u.startsWith('/werkstatt') ? '' : 'public', u); fs.readFile(f, (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': typ[path.extname(f)] || 'application/octet-stream' }); a.end(d); }); }).listen(0);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage(); p.on('console', (m) => m.type() === 'error' && console.log(m.text())); p.on('pageerror', (e) => console.log('FEHLER', e.message));
  await p.goto(`http://localhost:${s.address().port}/werkstatt/seite.html`); await p.waitForFunction('window.fertig', null, { timeout: 60000 });
  const teil = process.argv.slice(2), nr = +(process.env.TEIL || 0), von = +(process.env.VON || 1);
  const liste = Object.entries(require('./liste.cjs')).filter(([n]) => !teil.length || teil.some((t) => n.includes(t))).filter((_, i) => i % von === nr);
  // PROBE=1: schnelle Vorschau in kleiner Auflösung
  if (process.env.PROBE) for (const q of liste) if (q[1][1]?.foto) q[1] = [q[1][0].replace(', 4096)', ', 2048)'), { ...q[1][1], w: 840, h: 560, klein: 0, n: 10 }];
  const sichere = (n, u) => { const z = path.join(process.env.ZIEL || path.join(W, 'public/bilder'), n + '.webp'); fs.mkdirSync(path.dirname(z), { recursive: true }); fs.writeFileSync(z, Buffer.from(u.split(',')[1], 'base64')); return fs.statSync(z).size >> 10; };
  for (const [n, [f, o]] of liste) {
    if (process.env.FEHLT && fs.existsSync(path.join(process.env.ZIEL || path.join(W, 'public/bilder'), n.replace('ding/', 'gross/') + '.webp'))) continue;
    const t = Date.now(); let kb;
    if (o?.foto) { const [g, k] = await p.evaluate(`fotografiere(${f}, ${JSON.stringify(o)})`); kb = k ? [sichere(n, k), sichere(n.replace('ding/', 'gross/'), g)] : sichere(n, g); } else kb = sichere(n, await p.evaluate(`rendere(${f}, ${JSON.stringify(o || {})})`));
    console.log(n, Date.now() - t, 'ms', kb, 'kB');
  }
  await b.close(); s.close();
})();
