export const markets = {
  FR: "France",
  "DE-LU": "Allemagne",
  CH: "Suisse",
  BE: "Belgique",
  NL: "Pays-Bas",
};
const zone = "Europe/Paris";
const calendar = new Intl.DateTimeFormat("sv-SE", { timeZone: zone });
const clock = new Intl.DateTimeFormat("fr-FR", {
  timeZone: zone,
  hour: "2-digit",
  minute: "2-digit",
});
export const today = () => calendar.format(new Date());
export const shift = (date, n) =>
  new Date(Date.parse(date) + 86400000 * n).toISOString().slice(0, 10);
export function slots(date) {
  const times = [];
  const midnight = Date.parse(date);
  for (let t = midnight - 7200000; t < midnight + 86400000; t += 900000) {
    if (calendar.format(t) === date) times.push(t / 1000);
  }
  return times;
}
export const hour = (t) => clock.format(t * 1000);
export function stats(values) {
  if (!values.length || !values.every(Number.isFinite)) return null;
  return {
    avg: values.reduce((a, b) => a + b, 0) / values.length,
    min: Math.min(...values),
    max: Math.max(...values),
  };
}
export function series(date, map) {
  const times = slots(date);
  const values = times.map((t) => map.get(t));
  // Refuse incomplete days and resolutions other than quarter-hour or hourly.
  if (stats(values)) return { values, step: 15 };
  if (times.some((t, i) => i % 4 && map.has(t))) return null;
  const hourly = values.filter((_, i) => i % 4 === 0);
  return stats(hourly)
    ? { values: hourly.flatMap((v) => Array(4).fill(v)), step: 60 }
    : null;
}
export function week(date, read) {
  return Array.from({ length: 7 }, (_, i) => {
    const day = shift(date, -i);
    const data = read(day);
    return {
      day,
      step: data?.step,
      summary: data ? stats(data.values) : null,
      values: i === 0 ? data?.values : undefined,
    };
  });
}
