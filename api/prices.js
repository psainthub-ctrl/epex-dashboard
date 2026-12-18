import { markets, series, shift, week } from "../public/model.js";

export async function prices(market, date, request = fetch) {
  const params = new URLSearchParams({
    bzn: market,
    start: shift(date, -6),
    end: date,
  });
  const response = await request(
    "https://api.energy-charts.info/price?" + params,
    { signal: AbortSignal.timeout(9000) },
  );
  if (!response.ok) throw Error("HTTP " + response.status);
  const { unix_seconds, price, unit, license } = await response.json();
  if (
    !Array.isArray(unix_seconds) ||
    !Array.isArray(price) ||
    unix_seconds.length !== price.length ||
    !["EUR/MWh", "€/MWh"].includes(String(unit).replaceAll(" ", ""))
  )
    throw Error("Format inattendu");
  const map = new Map(unix_seconds.map((t, i) => [t, price[i]]));
  return { license, days: week(date, (day) => series(day, map)) };
}

export default async function handler(req, res) {
  const params = new URL(req.url, "http://localhost").searchParams;
  const market = params.get("market"),
    date = params.get("date");
  if (
    !Object.hasOwn(markets, market) ||
    !/^20\d\d-\d\d-\d\d$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    shift(date, 0) !== date
  ) {
    res.writeHead(400).end();
    return;
  }
  try {
    const data = await prices(market, date);
    res.writeHead(200, {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=60, s-maxage=900",
    });
    res.end(JSON.stringify(data));
  } catch (error) {
    console.error(market, error.message);
    res.writeHead(502).end();
  }
}
