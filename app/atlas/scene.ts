import { Vector3 } from "three/src/math/Vector3.js";
import { createFlags, maskFlags } from "./flags";
import { createWater } from "./water";

const tau = Math.PI * 2;
const fract = (x: number) => x - Math.floor(x);
const lamps: [string, number, number, number, number][] = [
  ["selected-work", 773, 197, 6, 12],
  ["selected-work", 719, 158, 3, 5],
  ["selected-work", 824, 158, 3, 5],
  ["selected-work", 771, 120, 3, 6],
  ["experience", 1055, 291, 6, 12],
  ["experience", 1005, 257, 3, 4],
  ["experience", 1108, 251, 3, 5],
  ["loadout", 491, 714, 4, 8],
  ["about", 512, 276, 3, 5],
  ["about", 530, 269, 2, 4],
  ["about", 456, 281, 3, 5],
  ["optional-quests", 1015, 680, 4, 8],
  ["optional-quests", 1095, 679, 3, 5],
  ["optional-quests", 1039, 608, 2, 4],
  ["party-invite", 1023, 867, 2, 6],
  ["party-invite", 986, 791, 2, 5],
];

function plankwalk(
  c: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  width: number,
) {
  const len = Math.hypot(bx - ax, by - ay),
    x = (bx - ax) / len,
    y = (by - ay) / len;
  const perspective = Math.abs(x) > 0.5 ? 0.68 : 0.93;
  const v = (i: number, t: number, z = 0): [number, number] => [
    Math.round(ax + x * i - y * t),
    Math.round(ay + y * i + x * t * perspective - z),
  ];
  function line(
    a: [number, number],
    b: [number, number],
    color: string,
    size: number,
  ) {
    c.strokeStyle = color;
    c.lineWidth = size;
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(...b);
    c.stroke();
  }
  for (const side of [-1, 1]) {
    const n = side * width * 0.42;
    line(v(1, n, -4), v(len, n, -4), "#07121a", 6);
    line(v(1, n, -2), v(len, n, -2), "#472b19", 4);
  }
  let j = 0;
  for (let p = 1; p < len; p += 6) {
    const d = width / 2 + (j++ % 3) - 1,
      h = Math.sin((p / len) * Math.PI) * 2;
    line(v(p, -d, h - 1), v(p, d, h - 1), "#211619", 6);
    line(v(p, -d + 1, h), v(p, d - 1, h), j % 3 ? "#794a27" : "#906032", 4.5);
    line(v(p - 1, -d + 2, h), v(p - 1, d - 1, h), "#c18c49", 1.8);
    line(v(p + 1, -d + 4, h), v(p + 1, d - 4, h), "#9e6c3a", 1);
  }
  for (const sign of [-1, 1])
    for (const d of [3, len - 4]) {
      const [px, py] = v(d, sign * width * 0.43);
      c.fillStyle = "#21151a";
      c.fillRect(px - 3, py - 12, 7, 15);
      c.fillStyle = "#86542b";
      c.fillRect(px - 2, py - 11, 4, 13);
      c.fillStyle = "#ddac5b";
      c.fillRect(px - 2, py - 11, 4, 2);
      c.fillRect(px - 2, py - 8, 1.5, 6);
    }
}

function light(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rgb: string,
  gain: number,
) {
  const g = c.createRadialGradient(x, y, 0, x, y, size);
  g.addColorStop(0, "rgba(" + rgb + "," + gain + ")");
  g.addColorStop(0.26, "rgba(" + rgb + "," + gain * 0.45 + ")");
  g.addColorStop(1, "rgba(" + rgb + ",0)");
  c.fillStyle = g;
  c.fillRect(x - size, y - size, size * 2, size * 2);
}

function cascade(c: CanvasRenderingContext2D, s: number) {
  c.save();
  c.globalCompositeOperation = "lighter";
  // Parallel curtains accelerate towards the basin and meet at a spray line.
  for (let i = 0; i < 16; i++) {
    const x = 795 + i * 2.34,
      run = fract(i * 0.6281);
    const glint = 0.48 + 0.31 * Math.sin(i * 1.2 + s * 3.4);
    c.fillStyle = "rgba(36,138,192," + (0.09 + 0.13 * glint) + ")";
    c.fillRect(x, 767, 2.55, 108);
    for (let j = 0; j < 3; j++) {
      const a = fract(s * (0.85 + 0.13 * run) + run + j * 0.34);
      const curve = 0.32 * a + 0.68 * a * a,
        y = 768 + curve * 106;
      const strength = (0.16 + glint * 0.65) * Math.sin(a * Math.PI);
      c.fillStyle = "rgba(144,238,255," + strength + ")";
      c.fillRect(
        Math.round(x),
        Math.round(y),
        2,
        Math.min(5 + 14 * a, 876 - y),
      );
      c.fillStyle = "rgba(225,251,255," + strength * 0.63 + ")";
      c.fillRect(
        Math.round(x) + 0.4,
        Math.round(y + 2),
        1,
        Math.min(3 + 5 * a, 876 - y),
      );
    }
  }
  light(c, 813, 876, 44, "86,212,255", 0.41);
  for (let i = 0; i < 52; i++) {
    const u = fract(s * (0.93 + fract(i * 0.449) * 1.32) + i * 0.613);
    const vx = (fract(i * 0.698) - 0.5) * 55,
      vz = 9 + fract(i * 0.412) * 28;
    const x = 813 + (fract(i * 0.223) - 0.5) * 43 + u * vx,
      y = 876 + (fract(i * 0.733) - 0.5) * 11,
      z = 4 * u * (1 - u) * vz;
    c.fillStyle = "rgba(203,247,255," + (1 - u) * 0.76 + ")";
    c.fillRect(Math.round(x), Math.round(y - z * 0.79), i % 4 === 0 ? 3 : 2, 2);
  }
  for (let j = 0; j < 4; j++) {
    const u = fract(s * 0.76 + j * 0.25);
    c.beginPath();
    c.ellipse(813, 878 + u * 4, 23 + u * 42, 5 + u * 16, 0, 0.04, tau * 0.48);
    c.strokeStyle = "rgba(139,231,255," + (1 - u) * 0.72 + ")";
    c.lineWidth = 2.8 - u * 1.5;
    c.stroke();
  }
  c.restore();
}

type Firefly = [Vector3, number, number];

function fireflies(c: CanvasRenderingContext2D, t: number, spots: Firefly[]) {
  for (const [p, rate, offset] of spots) {
    const a = rate * t + offset,
      pulse = Math.pow((Math.sin(a) + 1) / 2, 2);
    if (pulse < 0.06) continue;
    const x = p.x + Math.cos(a * 0.74) * 8,
      y = p.y + Math.sin(a * 0.68) * 7 - p.z;
    light(c, x, y, 10, "255,202,63", pulse * 0.64);
    c.fillStyle = "rgba(255,239,145," + pulse + ")";
    c.fillRect(Math.floor(x), Math.floor(y), 2.5, 2.5);
  }
}

function layer(world: HTMLElement, name: string) {
  const context = world
    .querySelector<HTMLCanvasElement>(".art canvas." + name)
    ?.getContext("2d");
  if (!context) throw new Error("Atlas canvas unavailable");
  return context;
}

export async function createScene(world: HTMLElement, signal: AbortSignal) {
  signal.throwIfAborted();
  if (typeof Path2D === "undefined") throw new Error("Atlas paths unavailable");
  const rivers = layer(world, "rivers"),
    back = layer(world, "details"),
    sky = layer(world, "weather");
  const image = new Image();
  image.src = "/images/portfolio-world-map.webp";
  const cancelDecode = () => image.removeAttribute("src");
  signal.addEventListener("abort", cancelDecode, { once: true });
  try {
    await image.decode();
  } finally {
    signal.removeEventListener("abort", cancelDecode);
  }
  signal.throwIfAborted();
  const water = await createWater(rivers, image, signal);
  signal.throwIfAborted();
  const wind = createFlags();
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    signal.removeEventListener("abort", dispose);
    wind.dispose();
    for (const layer of [rivers, back, sky])
      layer.clearRect(0, 0, layer.canvas.width, layer.canvas.height);
  }
  signal.addEventListener("abort", dispose, { once: true });
  try {
    maskFlags(back, image);
    plankwalk(back, 614, 394, 695, 396, 23);
    plankwalk(back, 835, 416, 917, 353, 24);
    plankwalk(back, 977, 778, 1012, 884, 32);
  } catch (error) {
    dispose();
    throw error;
  }
  let r = 34891;
  const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const spots: Firefly[] = Array.from({ length: 45 }, () => [
    new Vector3(
      385 + rand() * 846,
      225 + rand() * 533,
      Math.floor(rand() * 19),
    ),
    0.92 + rand() * 1.9,
    rand() * tau,
  ]);
  return {
    dispose,
    disturb(x: number, y: number) {
      if (!disposed) water.disturb(x, y);
    },
    paint(
      time: number,
      selected: string,
      hover: string | null,
      point: { x: number; y: number },
      walking: boolean,
    ) {
      if (disposed) return;
      water.draw(time);
      sky.clearRect(0, 0, 1536, 1024);
      wind.draw(sky, time);
      cascade(sky, time);
      sky.save();
      sky.globalCompositeOperation = "lighter";
      for (const [id, x, y, w, h] of lamps) {
        const active = selected === id || id === hover;
        const sign =
          0.85 + 0.1 * Math.sin(time * 3 + x) + 0.04 * Math.sin(time * 6 + y);
        light(
          sky,
          x,
          y,
          (active ? 31 : 15) + w * 1.8,
          "255,158,49",
          (active ? 0.6 : 0.27) * sign,
        );
        sky.fillStyle =
          "rgba(255,168,62," + (active ? 0.88 : 0.51) * sign + ")";
        sky.fillRect(x - w / 2, y - h / 2, w, h);
        sky.fillRect(x - 1, y - h / 2, 1.5, h * 0.9);
      }
      fireflies(sky, time, spots);
      if (walking) light(sky, point.x, point.y, 42, "255,203,63", 0.55);
      sky.restore();
    },
  };
}
