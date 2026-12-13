"use strict";
const $ = (selector) => document.querySelector(selector);
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const compact = matchMedia("(max-width: 760px)");
const menu = $("#menu");
function showMenu(open) {
  menu.hidden = !compact.matches;
  $("#links").hidden = compact.matches && !open;
  menu.setAttribute("aria-expanded", String(open));
  if (open) $("#links a").focus();
}
showMenu(false);
compact.addEventListener("change", () => showMenu(false));
menu.onclick = () => showMenu($("#links").hidden);
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target) && menu.getAttribute("aria-expanded") === "true")
    showMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    showMenu(false);
    menu.focus();
  }
});
const clock = new Intl.DateTimeFormat("en-CA", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
  timeZone: "America/Toronto",
  timeZoneName: "short",
});
function tick() {
  $("time").textContent = clock.format(new Date());
}
tick();
setInterval(tick, 1000);
const copy = $("#copy");
if (navigator.clipboard) {
  copy.hidden = false;
  copy.setAttribute("aria-live", "polite");
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText($(".contact-row a").textContent);
      copy.textContent = "Copied!";
    } catch {
      const range = document.createRange();
      range.selectNodeContents($(".contact-row a"));
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      copy.textContent = "Email selected";
    }
    setTimeout(() => (copy.textContent = "Copy email"), 2200);
  };
}

// Sample the local portrait once and use luminance to pick each glyph.
const portrait = $(".photo img"),
  ascii = $("#ascii"),
  output = $(".photo canvas");
function preparePortrait() {
  const sample = document.createElement("canvas");
  sample.width = 240;
  sample.height = 100;
  const src = sample.getContext("2d");
  if (!src) return;
  src.drawImage(portrait, 0, 0, 240, 100);
  const pixels = src.getImageData(0, 0, 240, 100).data;
  output.width = 2880;
  output.height = 1920;
  const pen = output.getContext("2d");
  if (!pen) return;
  const ramp = "@#8&WX%Oxc+;:,.";
  pen.font = "bold 20px monospace";
  pen.textBaseline = "top";
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 110) continue;
    const x = ((i / 4) % 240) * 12,
      y = Math.floor(i / 960) * 19.2;
    const light =
      (pixels[i] * 0.3 + pixels[i + 1] * 0.59 + pixels[i + 2] * 0.11) / 256;
    pen.fillStyle =
      "rgb(" +
      [1, 1, 1]
        .map(() => Math.round(35 + 214 * Math.pow(light, 0.7)))
        .join(",") +
      ")";
    pen.fillRect(x, y, 12, 21);
    pen.fillStyle =
      "rgb(" +
      [1, 1, 1].map(() => Math.round(205 * Math.pow(light, 1.6))).join(",") +
      ")";
    pen.fillText(ramp[Math.floor(light * ramp.length)], x, y);
  }
  ascii.hidden = false;
  ascii.onclick = () => {
    output.hidden = !output.hidden;
    portrait.style.opacity = output.hidden ? "1" : "0";
    ascii.setAttribute("aria-pressed", String(!output.hidden));
  };
}
if (portrait.complete && portrait.naturalWidth) preparePortrait();
else portrait.addEventListener("load", preparePortrait);
const art = $(".art");
art.addEventListener("pointermove", (e) => {
  if (motion.matches || e.pointerType !== "mouse") return;
  const r = art.getBoundingClientRect();
  $(".orbit").style.transform =
    "rotate(" + ((e.clientX - r.left) / r.width - 0.5) * 11 + "deg)";
});
art.onpointerleave = () => ($(".orbit").style.transform = "");

// One isolated spike and a lasting shift. Mark the first qualifying sample of each run.
const points = Array.from($("#change polyline").points);
$("fieldset").hidden = false;
for (const button of document.querySelectorAll(".choices button")) {
  button.onclick = () => {
    for (const choice of button.parentNode.children)
      choice.setAttribute("aria-pressed", String(choice === button));
    const required = Number(button.textContent);
    let consecutive = 0;
    const hits = [];
    $(".markers").replaceChildren();
    points.forEach(({ x, y }, i) => {
      consecutive = y < 155 ? consecutive + 1 : 0;
      if (consecutive !== required) return;
      const marker = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "circle",
      );
      marker.setAttribute("cx", x);
      marker.setAttribute("cy", y);
      marker.setAttribute("r", 8);
      $(".markers").append(marker);
      hits.push(i + 1);
    });
    $("#change .readout").textContent =
      hits.length === 1
        ? "Shift flagged at sample " + hits[0]
        : "Spike at " + hits[0] + " / shift at " + hits[1];
  };
}

// A small particle swarm optimizer. Render a fixed topographic map once.
function createSwarm() {
  const canvas = $("#swarm canvas"),
    ctx = canvas.getContext("2d");
  if (!ctx) return;
  const play = $("#swarm button"),
    label = $("#swarm .readout");
  const W = canvas.width,
    H = canvas.height;
  const map = document.createElement("canvas");
  map.width = W;
  map.height = H;
  const bg = map.getContext("2d");
  function cost(x, y) {
    return (
      20 +
      x * x +
      y * y -
      10 * (Math.cos(2 * Math.PI * x) + Math.cos(2 * Math.PI * y))
    );
  }
  const field = bg.createImageData(W, H);
  const bands = new Int16Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const z = cost((x - W / 2) / 132, (y - H / 2) / 132);
      bands[i] = Math.floor(z / 6);
      if (
        (x && bands[i - 1] !== bands[i]) ||
        (y && bands[i - W] !== bands[i])
      ) {
        field.data[i * 4 + 3] = 120;
      }
    }
  bg.putImageData(field, 0, 0);
  let best, particles, step, animation;
  function score(p) {
    const value = cost(p.x, p.y);
    if (!p.best || value < p.best.value) p.best = { x: p.x, y: p.y, value };
    if (!best || value < best.value) best = p.best;
  }
  function reset() {
    step = 0;
    best = null;
    particles = Array.from({ length: 42 }, () => {
      const p = {
        x: Math.random() * 8 - 4,
        y: Math.random() * 4 - 2,
        vx: 0,
        vy: 0,
      };
      score(p);
      return p;
    });
  }
  function advance() {
    for (const p of particles) {
      for (const axis of ["x", "y"]) {
        const v = "v" + axis,
          limit = axis === "x" ? 4 : 2;
        const velocity =
          p[v] * 0.69 +
          1.5 * Math.random() * (p.best[axis] - p[axis]) +
          1.5 * Math.random() * (best[axis] - p[axis]);
        p[v] = Math.max(-0.48, Math.min(0.48, velocity));
        p[axis] = Math.max(-limit, Math.min(limit, p[axis] + p[v]));
      }
      score(p);
    }
    step++;
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(map, 0, 0);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    for (const p of particles) {
      ctx.fillStyle = "#161616";
      ctx.beginPath();
      ctx.arc(p.x * 132, p.y * 132, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(best.x * 132, best.y * 132, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  function frame() {
    advance();
    draw();
    if (step < 60) animation = setTimeout(frame, 65);
    else finish();
  }
  function finish() {
    play.firstChild.textContent = "Run again ";
    label.textContent = "Best value " + best.value.toFixed(4) + " / Target 0";
    play.disabled = false;
  }
  reset();
  draw();
  play.hidden = false;
  play.onclick = () => {
    clearTimeout(animation);
    reset();
    play.disabled = true;
    play.firstChild.textContent = "Running ";
    label.textContent = "Searching for minimum…";
    if (motion.matches) {
      while (step < 60) advance();
      draw();
      finish();
    } else frame();
  };
}
createSwarm();
