import { Vector3 } from "three/src/math/Vector3.js";
import { CatmullRomCurve3 } from "three/src/extras/curves/CatmullRomCurve3.js";

// The third coordinate is the local width of the stream. The nearest section of
// the spline supplies flow direction and distance along the river to every texel.
// prettier-ignore
const waterways=[
 [[592,142,9],[628,186,13],[630,216,14],[611,252,16],[620,280,19],[652,319,25],[645,351,25],[650,375,48],[642,396,23]],
 [[928,154,9],[953,187,12],[959,213,14],[944,233,13],[918,255,12],[898,288,12],[896,313,17],[868,339,15],[847,357,24],[839,379,54],[881,410,38],[913,452,32],[948,484,36],[927,531,28],[879,588,15]],
 [[180,263,17],[157,333,30],[218,388,28],[278,429,27],[356,409,22],[428,441,24],[483,493,25],[549,543,26],[627,599,27],[686,644,26],[746,663,32],[788,701,46],[817,729,26]],
 [[1264,395,30],[1186,447,35],[1096,492,30],[1012,509,37],[973,498,31],[938,496,32],[911,544,31],[879,592,18]],
 [[840,600,12],[853,638,23],[852,676,33],[828,696,41],[813,754,27]],
 [[722,750,18],[682,799,39],[663,843,50],[664,923,62]],
 [[1082,636,18],[1130,669,25],[1171,702,30],[1160,728,47],[1122,772,72],[1116,839,80],[1104,929,76]],
 [[1444,288,20],[1458,343,18],[1419,387,21],[1383,440,32],[1338,496,36],[1379,544,41],[1422,584,40],[1370,647,42],[1429,722,47],[1444,799,63],[1484,905,91]],
 [[128,348,25],[83,403,40],[18,458,58],[56,554,71],[65,676,50],[6,795,88],[68,888,93]]
];
const width = 768,
  height = 512,
  TAU = Math.PI * 2;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const frac = (x: number) => x - Math.floor(x);
const noise = (a: number, b: number) =>
  frac(Math.sin(a * 78.233 + b * 19.831) * 8435.348);

// A single deadline spans the lookup table, channel rasterization and color mask.
function setupBudget(signal: AbortSignal) {
  let deadline = performance.now() + 6;
  async function pause() {
    signal.throwIfAborted();
    const { scheduler } = globalThis as typeof globalThis & {
      scheduler?: { yield?: () => Promise<void> };
    };
    if (scheduler?.yield) await scheduler.yield();
    else await new Promise<void>((resolve) => setTimeout(resolve, 0));
    signal.throwIfAborted();
    deadline = performance.now() + 6;
  }
  return { expired: () => performance.now() >= deadline, pause };
}

async function makeWaterLUT(budget: ReturnType<typeof setupBudget>) {
  const lut = new Uint8ClampedArray(256 * 128 * 4);
  for (let y = 0; y < 128; y++) {
    if ((y & 3) === 0 && budget.expired()) await budget.pause();
    for (let x = 0; x < 256; x++) {
      const u = (x / 256) * TAU,
        v = (y / 128) * TAU;
      const a = Math.sin(
        6 * u +
          1.37 * Math.sin(3 * v + 0.44 * Math.cos(u * 2)) +
          0.55 * Math.sin(7 * v + u * 3),
      );
      const b = Math.sin(11 * u + Math.sin(4 * v + u * 3) * 1.8 + v * 3);
      const gate =
        Math.sin(2 * u - 2 * v) +
        Math.sin(3 * u + 3 * v) +
        0.42 * Math.sin(7 * v + u);
      const shine = Math.pow(
        clamp(0.44 * a + 0.36 * b + 0.12 * gate + 0.09),
        5,
      );
      const sparkle = Math.pow(
        clamp(0.12 + a * 0.48 + b * 0.34 + 0.19 * Math.sin(9 * v - 2 * u)),
        9,
      );
      const dusk = a + b < -0.6;
      const i = (y * 256 + x) * 4;
      lut[i] = dusk ? 1 : 39 + 138 * shine + 63 * sparkle;
      lut[i + 1] = dusk ? 16 : 141 + 94 * shine + 53 * sparkle;
      lut[i + 2] = dusk ? 43 : 205 + 65 * shine;
      lut[i + 3] = dusk
        ? 22 * (-a - b)
        : 11 + 8 * a + 5 * b + 90 * shine + 75 * sparkle;
    }
  }
  return lut;
}

export async function createWater(
  ctxt: CanvasRenderingContext2D,
  art: HTMLImageElement,
  signal: AbortSignal,
) {
  const budget = setupBudget(signal);
  await budget.pause();
  const source = document.createElement("canvas");
  source.width = width;
  source.height = height;
  const reader = source.getContext("2d", { willReadFrequently: true });
  if (!reader) throw new Error("Water sampling unavailable");
  reader.drawImage(art, 0, 0, width, height);
  const data = reader.getImageData(0, 0, width, height).data;
  await budget.pause();
  const frame = ctxt.createImageData(width, height);
  const result = frame.data,
    tex = await makeWaterLUT(budget),
    s = width * height;
  const near = new Float32Array(s).fill(Infinity),
    along = new Float32Array(s),
    across = new Float32Array(s),
    stream = new Int8Array(s).fill(-1);
  await budget.pause();
  for (const [branch, coords] of waterways.entries()) {
    const river = new CatmullRomCurve3(
      coords.map(([x, y, w]) => new Vector3(x / 2, y / 2, w / 2)),
    );
    const steps = Math.ceil(river.getLength());
    const a = river.getPointAt(0),
      next = new Vector3();
    let dist = 0;
    for (let k = 1; k <= steps; k++) {
      if (budget.expired()) await budget.pause();
      const { x, y, z } = river.getPointAt(k / steps, next),
        dx = x - a.x,
        dy = y - a.y,
        step = Math.hypot(dx, dy);
      a.copy(next);
      if (!step) continue;
      dist += step;
      const rad = Math.ceil(z * 1.18 + 2);
      const lo = Math.max(0, Math.floor(x - rad)),
        hi = Math.min(width - 1, Math.floor(x + rad)),
        r2 = rad * rad,
        last = Math.min(height - 1, Math.floor(y + rad));
      for (let j = Math.max(0, Math.floor(y - rad)); j <= last; j++) {
        const start = j * width,
          distY = (j - y) * (j - y);
        for (let i = lo; i <= hi; i++) {
          const index = start + i,
            d = (i - x) * (i - x) + distY;
          if (d > r2 || d >= near[index]) continue;
          near[index] = d;
          stream[index] = branch;
          along[index] = dist;
          across[index] = ((j - y) * dx - (i - x) * dy) / step;
        }
      }
    }
  }
  // Only paint blue water inside a channel or the bay. Edges, roofs, stonework,
  // islands and the original boats keep their unmodified source pixels.
  // Compact forward in place. At pixel p we only write to slot n <= p,
  // after reading that pixel. The UV views use half the source element size.
  const slots = new Int32Array(near.buffer),
    U = new Int16Array(along.buffer),
    V = new Int16Array(across.buffer),
    rate = stream,
    gain = new Float32Array(s);
  let n = 0;
  for (let y = 70; y < height; y++) {
    if ((y & 7) === 0 && budget.expired()) await budget.pause();
    for (let x = 0; x < width; x++) {
      const p = y * width + x,
        i = p * 4,
        r = data[i],
        g = data[i + 1],
        b = data[i + 2];
      const harbor = y >= 427 || (y > 362 && x > 482) || (y > 376 && x < 126);
      if (
        (stream[p] < 0 && !harbor) ||
        b < 42 ||
        g < 21 ||
        b < g * 1.11 ||
        b - r < 26 ||
        g - r < 14 ||
        r > 106
      )
        continue;
      if (y >= 379 && y < 439 && x >= 394 && x < 418) continue;
      if (x >= 481 && x < 567 && y > 303 && y < 347) continue;
      const sea = stream[p] < 0 || y >= 442;
      const grain = noise(x, y),
        strength = clamp((g - r - 10) / 24);
      const normal = across[p],
        speed = sea ? 1 : branchSpeed(stream[p]);
      const u = sea
        ? y * 3.2 + Math.sin(x * 0.11) * 2 + x * 0.12
        : along[p] * 2.14 + normal * 0.26 + stream[p] * 28;
      const v = sea ? x * 0.91 : normal * 1.76 + stream[p] * 30;
      slots[n] = i;
      U[n] = Math.floor(u + grain * 2.1);
      V[n] = Math.floor(v + grain * 1.45);
      rate[n] = speed;
      gain[n++] = strength * (sea ? 0.58 : 0.89) * (0.64 + grain * 0.58);
    }
  }
  const indices = slots.subarray(0, n);
  await budget.pause();
  function branchSpeed(id: number) {
    return id === 0 || id === 1 || id === 4 ? 4 : id === 2 || id === 3 ? 3 : 2;
  }
  const drifts = new Int16Array(5),
    side = new Int16Array(5);
  const wavelets: { x: number; y: number; born: number | null }[] = [];
  function disturb(x: number, y: number) {
    x = Math.round(x / 2);
    y = Math.round(y / 2);
    if (
      x < 0 ||
      x >= width ||
      y < 0 ||
      y >= height ||
      result[(y * width + x) * 4 + 3] < 1
    )
      return;
    if (wavelets.length >= 4) wavelets.shift();
    wavelets.push({ x, y, born: null });
  }
  function rings(time: number) {
    if (!wavelets.length) return;
    ctxt.save();
    ctxt.globalCompositeOperation = "source-over";
    const waterBounds = new Path2D();
    for (const drop of wavelets) {
      for (
        let j = Math.max(0, drop.y - 25);
        j <= Math.min(height - 1, drop.y + 25);
        j++
      ) {
        let start = -1;
        const end = Math.min(width, drop.x + 47);
        for (let k = Math.max(0, drop.x - 47); k <= end; k++) {
          if (k < end && result[(j * width + k) * 4 + 3] > 0) {
            if (start < 0) start = k;
          } else if (start >= 0) {
            waterBounds.rect(start, j, k - start, 1);
            start = -1;
          }
        }
      }
    }
    ctxt.clip(waterBounds);
    for (let i = wavelets.length - 1; i >= 0; i--) {
      const drop = wavelets[i];
      if (drop.born === null) drop.born = time;
      const age = (time - drop.born) / 1.12;
      if (age > 1 || age < 0) {
        wavelets.splice(i, 1);
        continue;
      }
      for (let j = 0; j < 3; j++) {
        const k = age - j * 0.145;
        if (k < 0) break;
        const radius = 2 + Math.pow(k, 0.73) * 42;
        ctxt.beginPath();
        ctxt.ellipse(drop.x, drop.y, radius, radius * 0.52, 0, 0, TAU);
        ctxt.strokeStyle =
          "rgba(199,248,255," + Math.pow(1 - age, 1.3) * 0.96 + ")";
        ctxt.lineWidth = 1.8 - age;
        ctxt.stroke();
      }
    }
    ctxt.restore();
  }
  function draw(time: number) {
    for (let k = 1; k <= 4; k++) {
      drifts[k] = Math.floor(time * (k * 10 + 7)) & 255;
      side[k] = Math.floor(Math.sin(time * 0.64 + k) * 4 + time * 1.7) & 127;
    }
    for (let j = 0; j < indices.length; j++) {
      const i = indices[j],
        speed = rate[j],
        loc =
          (((V[j] + side[speed]) & 127) * 256 +
            ((U[j] - drifts[speed]) & 255)) *
          4;
      result[i] = tex[loc];
      result[i + 1] = tex[loc + 1];
      result[i + 2] = tex[loc + 2];
      result[i + 3] = tex[loc + 3] * gain[j];
    }
    ctxt.putImageData(frame, 0, 0);
    rings(time);
  }
  return { draw, disturb };
}
