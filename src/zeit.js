// Kalender in deutscher Zeit. Tage sind Strings 'JJJJ-MM-TT'.
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' });
export function tag(ts) {
  const p = Object.fromEntries(fmt.formatToParts(ts).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
export function plusTage(t, n) {
  const d = new Date(t + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** Montag der Woche, in der dieser Tag liegt. */
export function montag(t) {
  const wd = (new Date(t + 'T12:00:00Z').getUTCDay() + 6) % 7;
  return plusTage(t, -wd);
}
/** Zeitstempel von 0:00 Uhr deutscher Zeit am angegebenen Tag (Sommer- und Winterzeit). */
export function mitternacht(t) {
  const utc = Date.parse(t + 'T00:00:00Z');
  for (const h of [2, 1]) {
    const ts = utc - h * 3600e3;
    if (tag(ts) === t && tag(ts - 1) !== t) return ts;
  }
  return utc - 3600e3;
}
