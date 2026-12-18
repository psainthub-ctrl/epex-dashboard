import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import handler from "../api/prices.js";
const files = {
  "/": "index.html",
  "/style.css": "style.css",
  "/app.js": "app.js",
  "/model.js": "model.js",
};
createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  if (path === "/api/prices") return handler(req, res);
  if (!Object.hasOwn(files, path)) return res.writeHead(404).end();
  const file = files[path];
  res.setHeader(
    "Content-Type",
    { html: "text/html", css: "text/css", js: "text/javascript" }[
      file.split(".")[1]
    ] + "; charset=utf-8",
  );
  res.end(await readFile("public/" + file));
}).listen(3000);
