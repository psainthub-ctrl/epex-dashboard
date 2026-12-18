import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { createServer } from "node:http";
import { once } from "node:events";

const output = new URL("../.vercel/output/", import.meta.url);
const read = (path) => readFile(new URL(path, output), "utf8");
const config = JSON.parse(await read("config.json"));
assert.ok(!config.routes.some((route) => route.dest === "/"));
assert.deepEqual(await readdir(new URL("functions/", output)), ["api"]);
for (const file of ["index.html", "app.js", "model.js", "style.css"]) {
  assert.equal(await read("static/" + file), await readFile("public/" + file, "utf8"));
}

const dir = "functions/api/prices.func/";
const { handler, runtime } = JSON.parse(await read(dir + ".vc-config.json"));
assert.equal(runtime, "nodejs24.x");
const api = await import(new URL(dir + handler, output));
const server = createServer(api.default).listen(0, "127.0.0.1");
await once(server, "listening");
const url = "http://127.0.0.1:" + server.address().port + "/api/prices";
const request = globalThis.fetch;
try {
  assert.equal((await request(url)).status, 400);
  const query = url + "?market=FR&date=2026-03-02";
  globalThis.fetch = async () =>
    Response.json({
      unit: "EUR/MWh",
      unix_seconds: Array.from({ length: 96 }, (_, i) =>
        Date.parse("2026-03-02T00:00:00+01:00") / 1000 + i * 900),
      price: Array(96).fill(42),
    });
  const result = await request(query);
  assert.equal(result.status, 200);
  assert.equal((await result.json()).days[0].summary.avg, 42);
  globalThis.fetch = async () => new Response(null, { status: 429 });
  assert.equal((await request(query)).status, 502);
  console.log("Build Vercel vérifié : page statique, API 400/200/502.");
} finally {
  globalThis.fetch = request;
  server.close();
}
