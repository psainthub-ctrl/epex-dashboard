import { markets, today, shift, slots, hour, week } from "./model.js";
const $ = (s) => document.querySelector(s);
const date = $("#date"),
  canvas = $("canvas"),
  ctx = canvas.getContext("2d");
const colors = {
  FR: "#087c71",
  "DE-LU": "#395ae0",
  CH: "#da4152",
  BE: "#b46603",
  NL: "#8c43c6",
};
const selected = new Set(["FR"]);
const fmt = (n) =>
  n == null
    ? "—"
    : n.toLocaleString("fr-FR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
const name = (m) => '<i style="--c:' + colors[m] + '"></i>' + markets[m];
let demo = false,
  revision = 0,
  lines = [],
  times = [],
  cursor = null;
date.value = today();
function go(d) {
  if (!d || d < date.min || d > date.max) return;
  date.value = d;
  refresh();
}
date.onchange = () => go((date.validity.valid && date.value) || today());
$("#prev").onclick = () => go(shift(date.value, -1));
$("#next").onclick = () => go(shift(date.value, 1));
$("#today").onclick = () => go(today());
$("#mode").onclick = () => {
  demo = !demo;
  refresh();
};
for (const m in markets) {
  const btn = document.createElement("button");
  btn.innerHTML = name(m);
  btn.style.setProperty("--c", colors[m]);
  btn.dataset.id = m;
  btn.onclick = () => {
    if (selected.has(m)) {
      if (selected.size === 1) return;
      selected.delete(m);
    } else selected.add(m);
    refresh();
  };
  $("#markets").append(btn);
}
function sample(m, d) {
  const k = Object.keys(markets).indexOf(m);
  return {
    days: week(d, (day) => ({
      step: 15,
      values: slots(day).map(
        (t, i) =>
          55 +
          6 * k +
          32 * Math.sin((i - 19) / 8) -
          24 * Math.cos(i / 7) +
          12 * Math.sin(t / 80000 + k) +
          5 * Math.cos(i / 2 + k),
      ),
    })),
  };
}
async function load(m, d) {
  if (demo) return sample(m, d);
  const response = await fetch("/api/prices?market=" + m + "&date=" + d);
  if (!response.ok) throw Error();
  return response.json();
}
async function refresh() {
  const ticket = ++revision,
    d = date.value,
    ids = [...selected];
  for (const b of $("#markets").children)
    b.setAttribute("aria-pressed", selected.has(b.dataset.id));
  $("#mode").textContent = demo ? "Quitter la démo" : "Mode démo";
  $("#status").textContent = "Chargement…";
  $("#summary").replaceChildren();
  $("table").replaceChildren();
  lines = [];
  cursor = null;
  times = slots(d);
  draw();
  const results = await Promise.all(
    ids.map((m) => load(m, d).catch(() => null)),
  );
  if (ticket !== revision) return;
  const errors = demo ? ["Démonstration · Données simulées"] : [];
  $("#license").textContent = results.find((r) => r?.license)?.license || "";
  ids.forEach((m, i) => {
    const day = results[i]?.days[0];
    if (!day?.summary) {
      errors.push(
        markets[m] +
          (day
            ? " · journée indisponible ou incomplète"
            : " · source inaccessible"),
      );
      return;
    }
    lines.push({ m, values: day.values });
    const { avg, min, max } = day.summary;
    $("#summary").innerHTML +=
      "<div><label>" +
      name(m) +
      "<span>" +
      day.step +
      " min</span></label>" +
      [
        ["Moyenne", avg],
        ["Minimum", min],
        ["Maximum", max],
      ]
        .map(
          ([label, v]) =>
            "<section><em><span>" +
            label +
            "</span>" +
            fmt(v) +
            "</em></section>",
        )
        .join("") +
      "</div>";
  });
  $("#status").textContent = errors.join("   /   ");
  $("table").innerHTML =
    "<thead><tr><th>Livraison</th>" +
    ids.map((m) => "<th>" + name(m) + "</th>").join("") +
    "</tr></thead><tbody>" +
    Array.from({ length: 7 }, (_, i) => {
      const day = shift(d, -i);
      return (
        '<tr><td><button data-day="' +
        day +
        '">' +
        day.split("-").reverse().join("/") +
        "</button></td>" +
        results
          .map((r) => "<td>" + fmt(r?.days[i].summary?.avg) + "</td>")
          .join("") +
        "</tr>"
      );
    }).join("") +
    "</tbody>";
  draw();
}
$("table").onclick = (e) => {
  if (e.target.dataset.day) go(e.target.dataset.day);
};
function draw() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    scale = devicePixelRatio;
  canvas.width = w * scale;
  canvas.height = h * scale;
  ctx.scale(scale, scale);
  ctx.fillStyle = "#526580";
  ctx.font = "12px system-ui";
  $("output").textContent = "";
  if (!lines.length) {
    ctx.textAlign = "center";
    ctx.fillText("Aucune série à afficher", w / 2, h / 2);
    return;
  }
  const values = lines.flatMap((l) => l.values);
  const low = Math.min(...values),
    high = Math.max(...values);
  const step = Math.max(1, Math.ceil((high - low) / 5));
  const bottom = Math.floor(low / step) * step;
  const x = (i) => 52 + ((w - 68) * i) / times.length,
    y = (v) => h - 32 - ((v - bottom) * (h - 52)) / (6 * step);
  ctx.textAlign = "right";
  for (let j = 0; j <= 6; j++) {
    const v = bottom + j * step;
    ctx.fillText(v, 46, y(v) + 4);
    ctx.fillStyle = v ? "#e7edf5" : "#8291a3";
    ctx.fillRect(52, y(v), w - 68, 1);
    ctx.fillStyle = "#526580";
  }
  ctx.textAlign = "center";
  times.forEach((t, i) => {
    if (i % (w < 500 ? 24 : 12) === 0) ctx.fillText(hour(t), x(i), h - 8);
  });
  for (const { m, values } of lines) {
    ctx.beginPath();
    values.forEach((v, i) => {
      ctx.lineTo(x(i), y(v));
      ctx.lineTo(x(i + 1), y(v));
    });
    ctx.strokeStyle = colors[m];
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (cursor !== null) {
    ctx.fillRect(x(cursor), 12, 1, h - 44);
    const time = new Intl.DateTimeFormat("fr-FR", {
      timeZone: "Europe/Paris",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "shortOffset",
    }).format(times[cursor] * 1000);
    $("output").textContent =
      time +
      " · " +
      lines.map((l) => markets[l.m] + " " + fmt(l.values[cursor])).join(" · ") +
      " €/MWh";
  } else
    $("output").textContent =
      "Touchez ou survolez la courbe pour lire les prix";
}
function select(i) {
  cursor = Math.max(0, Math.min(times.length - 1, i));
  draw();
}
canvas.onpointerdown = canvas.onpointermove = (e) =>
  select(
    Math.floor(((e.offsetX - 52) * times.length) / (canvas.clientWidth - 68)),
  );
canvas.onkeydown = (e) => {
  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    select(cursor === null ? 0 : cursor + (e.key === "ArrowRight" ? 1 : -1));
  }
};
new ResizeObserver(draw).observe(canvas);
refresh();
setInterval(() => {
  if (!demo && !document.hidden) refresh();
}, 900000);
