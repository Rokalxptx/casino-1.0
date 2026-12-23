// Verbindung zum Server.
export class ApiFehler extends Error { constructor(t, status) { super(t); this.status = status; } }
async function ruf(pfad, daten, signal) {
  let r;
  try {
    r = await fetch('api/' + pfad, daten === undefined ? { signal } : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(daten), signal });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiFehler('Keine Verbindung zum Casino. Prüf dein Internet.', 0);
  }
  const j = await r.json().catch(() => ({ fehler: 'Der Server hat Unsinn geantwortet.' }));
  if (!r.ok) throw new ApiFehler(j.fehler, r.status);
  return j;
}
export const api = {
  ruf,
  /** Hält eine Live-Verbindung offen und meldet jede Änderung, auch von anderen Geräten. */
  live(beiNachricht, beiVerbindung) {
    let ws, zu = false, pause = 1000;
    const auf = () => {
      if (zu) return;
      ws = new WebSocket(new URL('api/live', location.href).href.replace(/^http/, 'ws'));
      ws.onopen = () => { pause = 1000; beiVerbindung(); };
      ws.onmessage = (e) => beiNachricht(JSON.parse(e.data));
      ws.onclose = (e) => { if (!zu) { if (e.code === 4001) return beiNachricht({ raus: true }); setTimeout(auf, pause); pause = Math.min(pause * 2, 30000); } };
    };
    auf();
    return () => { zu = true; ws?.close(); };
  },
};
