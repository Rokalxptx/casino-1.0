// Cloudflare-Hülle: HTTP, Anmeldung, Live-Verbindungen, Datenbank.
import { DurableObject } from 'cloudflare:workers';
import { ADMIN, Casino, Fehler, crashEnde } from './casino.js';

const TAGE_30 = 30 * 86400;
const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const zufall = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));

async function pwHash(pw, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100_000 }, key, 256));
}
function gleich(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const SICHER = {
  'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin',
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      return env.CASINO.get(env.CASINO.idFromName('haus')).fetch(req);
    }
    const res = await env.ASSETS.fetch(req);
    const neu = new Response(res.body, res);
    for (const [k, v] of Object.entries(SICHER)) neu.headers.set(k, v);
    // Bilder, Schrift und three.js ändern sich selten: Der Browser darf sie einen Tag behalten und danach im Hintergrund prüfen.
    if (res.ok && /^\/(bilder\/|fonts\/|drei\/three\.js$)/.test(url.pathname)) neu.headers.set('cache-control', 'public, max-age=86400, stale-while-revalidate=604800');
    return neu;
  },
};

export class CasinoServer extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const sql = ctx.storage.sql;
    sql.exec(`CREATE TABLE IF NOT EXISTS spieler (id TEXT PRIMARY KEY, doc TEXT NOT NULL) WITHOUT ROWID`);
    sql.exec(`CREATE TABLE IF NOT EXISTS sitzung (hash TEXT PRIMARY KEY, spieler TEXT NOT NULL, bis INTEGER NOT NULL) WITHOUT ROWID`);
    sql.exec(`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID`);
    sql.exec(`DELETE FROM sitzung WHERE bis < ?`, Date.now());
    this.sql = sql;
    this.casino = new Casino({
      players: () => sql.exec(`SELECT doc FROM spieler`).toArray().map((r) => JSON.parse(r.doc)),
      save: (p) => sql.exec(`INSERT OR REPLACE INTO spieler VALUES (?, ?)`, p.id, JSON.stringify(p)),
      remove: (id) => sql.exec(`DELETE FROM spieler WHERE id = ?`, id),
      get: (k) => { const r = sql.exec(`SELECT v FROM meta WHERE k = ?`, k).toArray()[0]; return r && JSON.parse(r.v); },
      set: (k, v) => sql.exec(`INSERT OR REPLACE INTO meta VALUES (?, ?)`, k, JSON.stringify(v)),
    });
    this.versuche = new Map();
    // Zweiter Weg zum Admin-Konto: ein Geheimnis namens ADMIN_PASSWORT bei Cloudflare. Im Code steht nie ein Passwort.
    if (env.ADMIN_PASSWORT && !this.casino.admin()) ctx.blockConcurrencyWhile(async () => { try { await this.legeAdminAn(String(env.ADMIN_PASSWORT)); } catch (e) { console.error(e); } });
  }

  async legeAdminAn(pw) {
    pruefePw(pw);
    const salt = zufall(16), hash = await pwHash(pw, salt), p = this.casino.legeAdminAn(zufall(8), { salt, hash }, Date.now());
    this.sql.exec(`DELETE FROM sitzung WHERE spieler = ?`, p.id); this.trenne(p.id);
  }

  /** Bremse: höchstens max Versuche je Schlüssel im Zeitfenster. */
  bremse(schluessel, max, minuten) {
    const now = Date.now();
    if (this.versuche.size > 5000) this.versuche.clear();
    const v = this.versuche.get(schluessel);
    if (!v || v.bis < now) { this.versuche.set(schluessel, { n: 1, bis: now + minuten * 60e3 }); return; }
    if (++v.n > max) throw new Fehler(`Zu viele Versuche. Warte ${Math.ceil((v.bis - now) / 60e3)} Minuten.`);
  }

  async fetch(req) {
    try {
      return await this.route(req);
    } catch (e) {
      if (e instanceof Fehler) return antwort({ fehler: e.message }, e.status || 400);
      console.error(e);
      return antwort({ fehler: 'Da ist auf dem Server etwas schiefgelaufen. Versuch es nochmal.' }, 500);
    }
  }

  async route(req) {
    const url = new URL(req.url), pfad = url.pathname.slice(5);
    this.casino.pruefe(Date.now()); this.verschickeRunden();
    const ip = req.headers.get('cf-connecting-ip') || 'lokal';
    const origin = req.headers.get('origin');
    if (origin && new URL(origin).host !== url.host) return antwort({ fehler: 'Fremde Herkunft.' }, 403);

    const token = /(?:^|;\s*)zero=([0-9a-f]{64})/.exec(req.headers.get('cookie') || '')?.[1];
    const sitzung = token ? await sha(token) : null;
    const zeile = sitzung && this.sql.exec(`SELECT spieler, bis FROM sitzung WHERE hash = ?`, sitzung).toArray()[0];
    const ich = zeile && zeile.bis > Date.now() ? this.casino.players.get(zeile.spieler) : null;

    if (req.method === 'GET') {
      if (pfad === 'ich') return antwort({ ich: ich ? this.casino.sicht(ich, Date.now()) : null, code: !!this.env.EINLADUNGSCODE });
      if (!ich) return antwort({ fehler: 'Bitte melde dich an.' }, 401);
      if (pfad === 'tafel') return antwort({ ...this.casino.tafel(Date.now()), da: this.online() });
      if (pfad === 'admin') {
        if (!ich.admin) return antwort({ fehler: 'Das darf nur der Admin.' }, 403);
        return antwort({ ...this.casino.adminSicht(Date.now()), da: this.online() });
      }
      if (pfad === 'spieler') { const v = this.casino.vitrine(url.searchParams.get('id'), ich); return v ? antwort(v) : antwort({ fehler: 'Den gibt es nicht mehr.' }, 404); }
      if (pfad === 'live') {
        if (req.headers.get('upgrade') !== 'websocket') return antwort({ fehler: 'WebSocket erwartet.' }, 426);
        const [client, server] = Object.values(new WebSocketPair());
        this.ctx.acceptWebSocket(server, [ich.id]);
        return new Response(null, { status: 101, webSocket: client });
      }
      return antwort({ fehler: 'Nicht gefunden.' }, 404);
    }
    if (req.method !== 'POST' || !req.headers.get('content-type')?.startsWith('application/json')) return antwort({ fehler: 'Nicht erlaubt.' }, 405);
    const text = await req.text();
    if (text.length > 8000) throw new Fehler('Anfrage zu groß.');
    let d;
    try { d = JSON.parse(text); } catch { throw new Fehler('Ungültige Anfrage.'); }
    if (!d || typeof d !== 'object') throw new Fehler('Ungültige Anfrage.');

    if (pfad === 'neu') {
      const name = String(d.name || '').trim(), pw = String(d.pw || '');
      if (!/^[\p{L}\p{N}_.-]{3,16}$/u.test(name)) throw new Fehler('Der Name braucht 3 bis 16 Zeichen: Buchstaben, Zahlen, Punkt, Strich.');
      if (name.toLowerCase() === ADMIN.toLowerCase()) throw new Fehler('Netter Versuch. Der Name ist vergeben.');
      pruefePw(pw);
      this.bremse('neu:' + ip, 10, 60);
      if (this.env.EINLADUNGSCODE && String(d.code || '').trim() !== this.env.EINLADUNGSCODE) throw new Fehler('Der Einladungscode stimmt nicht.');
      const salt = zufall(16), hash = await pwHash(pw, salt);
      if (this.casino.finde(name)) throw new Fehler('Den Namen hat schon jemand.');
      const p = this.casino.neu(zufall(8), name, { salt, hash }, Date.now());
      this.anAlle();
      return this.anmelden(p, url);
    }
    if (pfad === 'login') {
      const name = String(d.name || '').trim(), pw = String(d.pw || '');
      if (pw.length > 200) throw new Fehler('Name oder Passwort stimmt nicht.');
      this.bremse(`login:${ip}`, 40, 15);
      this.bremse(`login:${ip}:${name.toLowerCase()}`, 8, 15);
      const p = this.casino.finde(name);
      const hash = await pwHash(pw, p?.salt || 'niemand');
      if (!p || !gleich(hash, p.hash)) throw new Fehler('Name oder Passwort stimmt nicht.');
      this.versuche.delete(`login:${ip}:${name.toLowerCase()}`);
      return this.anmelden(p, url);
    }
    if (!ich) return antwort({ fehler: 'Bitte melde dich an.' }, 401);

    if (pfad === 'spiel') {
      const now = Date.now();
      const { result, laut, auch, tisch, ruf } = this.casino.spiele(ich, String(d.aktion), d.daten, now);
      this.verschickeRunden();
      this.stelleWecker();
      const sicht = this.casino.sicht(ich, now);
      this.anSpieler(ich.id, sicht);
      if (auch) for (const ws of this.ctx.getWebSockets(auch.id)) this.sende(ws, { ich: this.casino.sicht(this.casino.players.get(auch.id), now), duell: auch.duell });
      if (ruf) for (const ws of this.ctx.getWebSockets()) this.sende(ws, { zuruf: ruf });
      if (tisch) this.anTisch();
      if (laut) this.anAlle();
      return antwort({ result, ich: sicht });
    }
    if (pfad === 'crash') {
      // Antwortet erst, wenn die laufende Runde zu Ende ist.
      const t0 = ich.crash?.t0;
      if (ich.crash) await new Promise((r) => setTimeout(r, Math.max(0, crashEnde(ich.crash) - Date.now()) + 5));
      const now = Date.now(), vorher = this.casino.feed[0];
      const sicht = this.casino.sicht(ich, now);
      if (this.casino.feed[0] !== vorher) this.anAlle();
      this.anSpieler(ich.id, sicht);
      return antwort({ result: t0 && ich.crashLetzte?.t0 === t0 ? ich.crashLetzte : null, ich: sicht });
    }
    if (pfad === 'logout') {
      this.sql.exec(`DELETE FROM sitzung WHERE hash = ?`, sitzung);
      return antwort({ ok: true }, 200, cookie('', url, 0));
    }
    if (pfad === 'passwort') {
      pruefePw(String(d.neu || ''));
      this.bremse('pw:' + ich.id, 8, 15);
      if (!gleich(await pwHash(String(d.alt || '').slice(0, 200), ich.salt), ich.hash)) throw new Fehler('Das alte Passwort stimmt nicht.');
      await this.setzePw(ich, String(d.neu));
      return this.anmelden(ich, url);
    }
    if (pfad === 'design') {
      this.casino.design(ich, d);
      this.anSpieler(ich.id, this.casino.sicht(ich, Date.now()));
      return antwort({ ok: true });
    }
    if (pfad === 'loeschen') {
      this.bremse('pw:' + ich.id, 8, 15);
      if (!gleich(await pwHash(String(d.pw || '').slice(0, 200), ich.salt), ich.hash)) throw new Fehler('Das Passwort stimmt nicht.');
      if (!this.casino.players.has(ich.id)) throw new Fehler('Dieses Konto gibt es nicht mehr.');
      this.casino.loescheSelbst(ich);
      this.raus(ich.id);
      return antwort({ ok: true }, 200, cookie('', url, 0));
    }
    if (pfad === 'chef') {
      if (!ich.chef) return antwort({ fehler: 'Das darf nur der Chef.' }, 403);
      if (d.tun === 'admin') {
        this.bremse('pw:' + ich.id, 8, 15);
        await this.legeAdminAn(String(d.pw || ''));
        this.anSpieler(ich.id, this.casino.sicht(ich, Date.now())); this.anAlle();
        return antwort({ ok: true });
      }
      const p = this.casino.players.get(String(d.id));
      if (!p || p.id === ich.id || p.admin) throw new Fehler('Diesen Spieler gibt es nicht.');
      if (d.tun === 'passwort') {
        const neu = zufall(4);
        await this.setzePw(p, neu);
        return antwort({ neu });
      }
      if (d.tun === 'loeschen') {
        this.casino.entferne(p.id);
        this.raus(p.id);
        return antwort({ ok: true });
      }
      if (d.tun === 'chef') {
        this.casino.chefWechsel(ich, p);
        for (const x of [ich, p]) this.anSpieler(x.id, this.casino.sicht(x, Date.now()));
        return antwort({ ok: true });
      }
    }
    if (pfad === 'admin') {
      if (!ich.admin) return antwort({ fehler: 'Das darf nur der Admin.' }, 403);
      const p = this.casino.players.get(String(d.id)), now = Date.now();
      if (!p || (p.admin && d.tun !== 'geld')) throw new Fehler('Diesen Spieler gibt es nicht.');
      if (d.tun === 'geld') {
        const cent = this.casino.adminGeld(p, d.cent, now), sicht = this.casino.sicht(p, now);
        for (const ws of this.ctx.getWebSockets(p.id)) this.sende(ws, { ich: sicht, ...(p === ich ? {} : { adminGeld: cent }) });
        this.anAlle();
        return antwort({ cent });
      }
      if (d.tun === 'passwort') {
        const neu = zufall(4);
        await this.setzePw(p, neu); this.casino.adminLog({ tun: 'passwort', wen: p.name }, now); this.anAlle();
        return antwort({ neu });
      }
      if (d.tun === 'loeschen') {
        if (p.chef && this.casino.leute().length > 1) throw new Fehler('Der Chef lässt sich nicht löschen. Mach erst jemand anderen zum Chef.');
        this.casino.entferne(p.id); this.casino.adminLog({ tun: 'loescht', wen: p.name }, now); this.raus(p.id);
        return antwort({ ok: true });
      }
      if (d.tun === 'chef') {
        const alt = this.casino.leute().find((x) => x.chef);
        if (alt === p) throw new Fehler(`${p.name} ist schon der Chef.`);
        if (alt) this.casino.chefWechsel(alt, p); else { p.chef = true; this.casino.store.save(p); }
        this.casino.adminLog({ tun: 'chef', wen: p.name }, now);
        for (const x of [alt, p]) if (x) this.anSpieler(x.id, this.casino.sicht(x, now));
        this.anAlle();
        return antwort({ ok: true });
      }
    }
    return antwort({ fehler: 'Nicht gefunden.' }, 404);
  }

  /** Meldet einen gelöschten Spieler überall ab und sagt es allen anderen. */
  raus(id) {
    this.sql.exec(`DELETE FROM sitzung WHERE spieler = ?`, id);
    this.trenne(id);
    this.verschickeRunden(); this.anTisch(); this.anAlle();
  }
  async setzePw(p, pw) {
    const salt = zufall(16), hash = await pwHash(pw, salt);
    p.salt = salt; p.hash = hash;
    this.casino.store.save(p);
    // Neues Passwort meldet alle Geräte ab.
    this.sql.exec(`DELETE FROM sitzung WHERE spieler = ?`, p.id);
    this.trenne(p.id);
  }
  async anmelden(p, url) {
    const token = zufall(32);
    this.sql.exec(`INSERT INTO sitzung VALUES (?, ?, ?)`, await sha(token), p.id, Date.now() + TAGE_30 * 1000);
    return antwort({ ich: this.casino.sicht(p, Date.now()) }, 200, cookie(token, url, TAGE_30));
  }

  online() { return [...new Set(this.ctx.getWebSockets().filter((ws) => ws.readyState === 1).map((ws) => this.ctx.getTags(ws)[0]))]; }
  sende(ws, msg) { try { ws.send(JSON.stringify(msg)); } catch { /* Verbindung ist schon zu */ } }
  anSpieler(id, ich) { for (const ws of this.ctx.getWebSockets(id)) this.sende(ws, { ich }); }
  anAlle() { const raeume = this.casino.raum.sicht(); for (const ws of this.ctx.getWebSockets()) this.sende(ws, { feed: this.casino.feed, duelle: this.casino.duelle(this.ctx.getTags(ws)[0]), raeume, arena: this.casino.arena.sicht(this.ctx.getTags(ws)[0]), topf: this.casino.topfSicht(Date.now()) }); }
  /** Zeigt allen die gezogene Runde und jedem Mitspieler seinen neuen Stand. */
  verschickeRunden() {
    const l = this.casino.runden.splice(0), now = Date.now();
    for (const { art = 'topfRunde', runde, mein } of l) for (const ws of this.ctx.getWebSockets()) {
      const id = this.ctx.getTags(ws)[0], p = mein[id] && this.casino.players.get(id);
      this.sende(ws, { [art]: { ...runde, mein: mein[id] }, ...(p ? { ich: this.casino.sicht(p, now) } : {}) });
    }
    if (l.length) { this.anTisch(); this.anAlle(); }
    // Gegner und Turnierteilnehmer sehen jede gewertete Runde sofort.
    const { anstoss } = this.casino.arena;
    for (const [id, was] of anstoss) { const p = this.casino.players.get(id); if (p) for (const ws of this.ctx.getWebSockets(id)) this.sende(ws, was === 'ich' ? { ich: this.casino.sicht(p, now) } : { arena: this.casino.arena.sicht(id) }); }
    anstoss.clear();
  }
  /** Zeigt allen, was gerade auf dem gemeinsamen Roulettetisch liegt und wer in der Rakete sitzt. */
  anTisch() { const now = Date.now(), tisch = this.casino.tischSicht(now), flug = this.casino.flug.sicht(now), derby = this.casino.derby.sicht(now); for (const ws of this.ctx.getWebSockets()) this.sende(ws, { tisch, flug, derby }); }
  stelleWecker() {
    const t = this.casino.naechste(); if (t === Infinity) return;
    // Solange die Rakete fliegt, zählt jede Zehntelsekunde: zusätzlich zum Wecker eine genaue Uhr im Speicher.
    clearTimeout(this.uhr); if (this.casino.flug.f.t0) this.uhr = setTimeout(() => this.alarm(), Math.max(0, t - Date.now()) + 5);
    return this.ctx.storage.setAlarm(t + 20);
  }
  async alarm() {
    this.casino.pruefe(Date.now()); this.verschickeRunden();
    await this.stelleWecker();
  }
  trenne(id) { for (const ws of this.ctx.getWebSockets(id)) { this.sende(ws, { raus: true }); try { ws.close(4001, 'abgemeldet'); } catch { /* egal */ } } }
  webSocketMessage() { /* Der Client sendet nichts, er hört nur zu. */ }
  webSocketClose(ws) { try { ws.close(); } catch { /* schon zu */ } }
}

function pruefePw(pw) {
  if (pw.length < 6 || pw.length > 200) throw new Fehler('Das Passwort braucht mindestens 6 Zeichen.');
}
function cookie(token, url, alter) {
  return { 'set-cookie': `zero=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${alter}${url.protocol === 'https:' ? '; Secure' : ''}` };
}
function antwort(daten, status = 200, kopf = {}) {
  return new Response(JSON.stringify(daten), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...kopf } });
}
