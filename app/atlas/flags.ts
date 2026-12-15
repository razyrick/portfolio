import { PlaneGeometry } from "three/src/geometries/PlaneGeometry.js";
import { OrthographicCamera } from "three/src/cameras/OrthographicCamera.js";
import { Vector3 } from "three/src/math/Vector3.js";

// Hand-picked pole locations on the supplied artwork. The masts stay stationary.
const masts = [
  [772, 29, 35, 15],
  [721, 65, 29, 13],
  [826, 65, 30, 13],
  [1052, 143, 35, 16],
  [1109, 182, 28, 13],
];
const view = new OrthographicCamera(0, 1536, 1024, 0, 1, 1000);
view.position.set(0, 0, 400);
view.updateMatrixWorld();
const sun = new Vector3(0.66, 0.73, 0.59).normalize();
const cols = 14,
  rows = 5,
  stride = cols + 1;

export function maskFlags(
  back: CanvasRenderingContext2D,
  art: HTMLImageElement,
) {
  const swatch = document.createElement("canvas");
  swatch.width = 30;
  swatch.height = 22;
  const sample = swatch.getContext("2d", { willReadFrequently: true });
  if (!sample) throw new Error("Flag sampling unavailable");
  // Cover painted fabric with nearby sky, leaving each pole intact.
  for (const [x, y] of masts) {
    sample.drawImage(art, x, y - 4, 30, 22, 0, 0, 30, 22);
    const key = sample.getImageData(0, 0, 30, 22).data;
    for (let j = 1; j < 21; j++)
      for (let i = 1; i < 29; i++) {
        const n = (30 * j + i) * 4;
        if (
          key[n] > 54 &&
          key[n] > key[n + 1] * 1.08 &&
          key[n + 1] > key[n + 2] * 1.2
        ) {
          back.drawImage(
            art,
            x + i,
            y - 8 + j * 0.16,
            1,
            1,
            x + i,
            y - 4 + j,
            1.25,
            1.25,
          );
        }
      }
  }
}

export function createFlags() {
  const flagSet = masts.map(([x, y, w, h], index) => {
    const mesh = new PlaneGeometry(w, h, cols, rows);
    const vertex = mesh.getAttribute("position");
    const projected = Array.from({ length: vertex.count }, () => new Vector3());
    return { mesh, vertex, projected, x, y, w, h, index };
  });
  const v = new Vector3();
  const colors = [
    [78, 39, 8],
    [120, 55, 10],
    [157, 75, 8],
    [187, 100, 11],
    [213, 137, 22],
    [238, 164, 41],
    [255, 187, 51],
    [255, 211, 98],
    [255, 233, 147],
    [255, 243, 179],
  ];
  const rust = [
    [77, 27, 10],
    [107, 32, 8],
    [144, 43, 6],
    [169, 52, 14],
    [192, 61, 11],
    [213, 80, 15],
    [239, 104, 23],
    [255, 142, 42],
    [255, 174, 73],
    [255, 197, 102],
  ];
  const palette = [colors, rust].map((list) =>
    list.map((rgb) => "rgb(" + rgb.join(",") + ")"),
  );
  function draw(ctx: CanvasRenderingContext2D, t: number) {
    const gust = 0.75 + 0.14 * Math.sin(t * 1.92) + 0.12 * Math.sin(t * 3.79);
    for (const { mesh, vertex, projected, x, y, w, h, index } of flagSet) {
      const phase =
        t * 5.1 + index * 0.79 + x * 0.003 + Math.sin(t * 1.45) * 0.5;
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          const u = i / cols,
            r = j / rows,
            k = j * stride + i;
          const wave = u * 7.97 - phase + r * 0.59,
            fold = Math.sin(wave),
            lift = Math.sin(u * 5.72 - phase * 0.98 + r * 0.54);
          const tail = u * u * u * (1 - Math.abs(2 * r - 1));
          const depth =
            u * gust * (fold * 6.2 + Math.sin(u * 10.2 - phase * 1.4) * 2.3);
          const dx =
            w * u * (0.94 - 0.078 * gust * (0.46 + 0.53 * Math.cos(wave))) -
            tail * 5.8;
          const dy =
            h * r * (1 - 0.09 * u) +
            u * (2.4 + gust * (lift * 5 + 1.6 * Math.cos(phase * 0.49))) +
            depth * 0.28;
          vertex.setXYZ(k, x + dx, 1024 - y - dy, depth);
          const p = projected[k].fromBufferAttribute(vertex, k).project(view);
          p.x = Math.round((p.x + 1) * 768);
          p.y = Math.round((1 - p.y) * 512);
        }
      mesh.computeVertexNormals();
      const normals = mesh.getAttribute("normal"),
        tone = palette[Number(index >= 3)];
      ctx.lineJoin = "bevel";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(projected[0].x, projected[0].y);
      for (let i = 1; i <= cols; i++)
        ctx.lineTo(projected[i].x, projected[i].y);
      for (let j = 1; j <= rows; j++)
        ctx.lineTo(
          projected[j * stride + cols].x,
          projected[j * stride + cols].y,
        );
      for (let i = cols - 1; i >= 0; i--)
        ctx.lineTo(
          projected[rows * stride + i].x,
          projected[rows * stride + i].y,
        );
      ctx.closePath();
      ctx.fillStyle = "#97511c";
      ctx.fill();
      ctx.strokeStyle = "#281727";
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.lineWidth = 0.85;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const q = j * stride + i,
            p = projected[q],
            a = projected[q + 1],
            b = projected[q + 1 + stride],
            c = projected[q + stride];
          const lambert = v.fromBufferAttribute(normals, q).dot(sun);
          const trim = j === 0 || j === rows - 1 || i === 0 ? 1.65 : 0;
          const accent =
            ((i === 4 || i === 6) && j === 2) ||
            (i === 5 && (j === 1 || j === 3))
              ? 3.2
              : 0;
          const shade = Math.min(
            9,
            Math.max(
              1,
              Math.round(3.8 + lambert * 3.25 + trim + accent - j * 0.22),
            ),
          );
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.lineTo(c.x, c.y);
          ctx.closePath();
          ctx.fillStyle = ctx.strokeStyle = tone[shade];
          ctx.fill();
          ctx.stroke();
        }
      ctx.fillStyle = "#885727";
      ctx.fillRect(x - 2, y - 3, 2, 20);
      ctx.fillStyle = "#ffce69";
      ctx.fillRect(x - 1, y - 4, 2, 18);
      ctx.fillRect(x - 2, y - 4, 4, 3);
      ctx.fillStyle = "#fff0ac";
      ctx.fillRect(x - 1, y - 5, 2, 2);
    }
  }

  return {
    draw,
    dispose() {
      for (const flag of flagSet) flag.mesh.dispose();
    },
  };
}
