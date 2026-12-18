import test from "node:test";
import assert from "node:assert/strict";
import { stats, slots, series, shift } from "./public/model.js";
import { prices } from "./api/prices.js";
const date = "2026-03-02",
  times = slots(date);
test("Changements d’heure et navigation", () => {
  assert.equal(times.length, 96);
  assert.equal(slots("2026-03-29").length, 92);
  assert.equal(slots("2026-10-25").length, 100);
  assert.equal(shift("2024-03-01", -1), "2024-02-29");
});
test("Prix négatifs et valeurs manquantes", () => {
  assert.deepEqual(stats([-12, 0, 6]), { avg: -2, min: -12, max: 6 });
  assert.equal(stats([null, 2]), null);
  const map = new Map(times.map((t) => [t, 2]));
  map.delete(times[1]);
  assert.equal(series(date, map), null);
});
test("Série horaire en paliers", () => {
  const map = new Map(times.filter((_, i) => !(i % 4)).map((t, i) => [t, i]));
  const day = series(date, map);
  assert.equal(day.step, 60);
  assert.deepEqual(day.values.slice(0, 5), [0, 0, 0, 0, 1]);
  assert.equal(stats(day.values).avg, 11.5);
});
test("Adaptateur Energy-Charts et historique sur sept jours", async () => {
  const unix_seconds = Array.from({ length: 7 }, (_, i) =>
    slots(shift(date, i - 6)),
  ).flat();
  const { days } = await prices("DE-LU", date, async (url) => {
    assert.match(url, /bzn=DE-LU&start=2026-02-24&end=2026-03-02/);
    return Response.json({
      unix_seconds,
      price: unix_seconds.map((_, i) => i),
      unit: "EUR/MWh",
    });
  });
  assert.equal(days.length, 7);
  assert.equal(days[0].step, 15);
  assert.equal(days[0].summary.max, 671);
  assert.equal(days[6].summary.avg, 47.5);
});
test("Erreur du fournisseur", async () => {
  await assert.rejects(
    prices("CH", date, async () => new Response(null, { status: 503 })),
    /503/,
  );
});
