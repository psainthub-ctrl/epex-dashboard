import { markets } from "./public/model.js";
import { prices } from "./api/prices.js";
for (const market in markets) {
  try {
    const { days } = await prices(market, "2026-03-02");
    if (!days.every((day) => day.summary)) throw Error("Semaine incomplète");
    console.log(market, days[0].step, "min", days[0].summary);
  } catch (error) {
    console.error(market, error.cause?.cause?.message || error.message);
    process.exitCode = 1;
  }
}
