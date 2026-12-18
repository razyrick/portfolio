import { CatmullRomCurve3 } from "three/src/extras/curves/CatmullRomCurve3.js";
import { Vector3 } from "three/src/math/Vector3.js";

export const RESUME_PATH = "/john-charlie-catedrilla-resume.pdf";

// Labels, feet and landing rings share coordinates in the 1536 × 1024 artwork.
export const places = {
  home: ["Home", 768, 510],
  "selected-work": ["Work", 773, 253],
  experience: ["Experience", 1054, 353],
  loadout: ["Skills", 502, 743],
  about: ["About", 492, 339],
  "optional-quests": ["Side quests", 1042, 732],
  "party-invite": ["Contact", 1009, 875],
} as const;

export type DestinationKey = keyof typeof places;

export function isDestination(id: string): id is DestinationKey {
  return Object.hasOwn(places, id);
}

const junctions = {
  ...places,
  north: ["", 741, 408],
  ford: ["", 880, 565],
  bridge: ["", 900, 692],
} as const;

type Junction = keyof typeof junctions;
type Control = [x: number, y: number, height?: number];

const paths: [Junction, Junction, ...Control[]][] = [
  ["home", "north", [727, 471], [716, 446]],
  ["north", "selected-work", [745, 367], [775, 314]],
  ["north", "about", [699, 431], [679, 458], [634, 466], [598, 441], [571, 388], [536, 351]],
  ["home", "experience", [810, 473], [835, 416], [877, 381, 9], [916, 353], [981, 365]],
  ["home", "ford", [820, 528], [846, 554]],
  ["ford", "bridge", [914, 593], [932, 629]],
  ["bridge", "loadout", [858, 723], [826, 746], [790, 746], [748, 712], [705, 709], [637, 732], [586, 752]],
  ["bridge", "optional-quests", [944, 682], [981, 707]],
  ["bridge", "party-invite", [918, 734], [970, 767], [985, 796]],
];

function sitePoint(id: Junction) {
  const [, x, y] = junctions[id];
  return new Vector3(x, y);
}

type Edge = { a: Junction; b: Junction; points: Vector3[]; length: number };
type Leg = { edge: Edge; from: number; to: number };
export type Position =
  | { id: DestinationKey; point: Vector3 }
  | { edge: Edge; i: number; point: Vector3 };

export function dots(points: readonly Vector3[]) {
  return points.map(({ x, y }, i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join("");
}

export function makeTrails() {
  const edges = paths.map(([a, b, ...controls]) => {
    const spline = new CatmullRomCurve3([
      sitePoint(a),
      ...controls.map((point) => new Vector3(...point)),
      sitePoint(b),
    ]);
    // One unit of travel spans at most two illustration pixels.
    const length = Math.ceil(spline.getLength() / 2);
    return { a, b, length, points: spline.getSpacedPoints(length) };
  });

  // The trails form a tree. Excluding the incoming edge leaves one route to the goal.
  function legs(start: Junction, end: DestinationKey, previous?: Junction): Leg[] | undefined {
    if (start === end) return [];
    for (const edge of edges) {
      if (start !== edge.a && start !== edge.b) continue;
      const forward = start === edge.a;
      const next = forward ? edge.b : edge.a;
      if (next === previous) continue;
      const tail = legs(next, end, start);
      if (tail) {
        const from = forward ? 0 : edge.length;
        return [{ edge, from, to: edge.length - from }, ...tail];
      }
    }
  }

  function route(at: Position, end: DestinationKey): Leg[] {
    if ("id" in at) {
      const path = legs(at.id, end);
      if (path) return path;
    } else {
      // Keep the fractional sample index even when turning back mid-step.
      const { edge, i } = at;
      const backward = legs(edge.a, end, edge.b);
      if (backward) return [{ edge, from: i, to: 0 }, ...backward];
      const forward = legs(edge.b, end, edge.a);
      if (forward) return [{ edge, from: i, to: edge.length }, ...forward];
    }
    throw new Error(`No trail to ${end}`);
  }

  function origin(id: DestinationKey) {
    return { id, point: sitePoint(id) };
  }

  function trip(at: Position, end: DestinationKey) {
    const routeLegs = route(at, end);
    const length = routeLegs.reduce((sum, leg) => sum + Math.abs(leg.from - leg.to), 0);
    const duration = Math.min(1600, Math.max(280, 290 + length * 3.25));

    function position(t: number): Position {
      if (t >= 1 || !length) return origin(end);
      if (t <= 0) return at;
      let remaining = length * t;
      for (const { edge, from, to } of routeLegs) {
        const span = Math.abs(to - from);
        if (remaining > span) {
          remaining -= span;
          continue;
        }
        const i = from + Math.sign(to - from) * remaining;
        const lower = Math.floor(i);
        const next = edge.points[Math.min(lower + 1, edge.length)];
        const point = edge.points[lower].clone().lerp(next, i - lower);
        return { edge, i, point };
      }
      return origin(end);
    }

    const polyline: Vector3[] = [];
    for (const { edge, from, to } of routeLegs) {
      const step = from > to ? -3 : 3;
      for (let i = from; (to - i) * step > 0; i += step) {
        polyline.push(edge.points[Math.round(i)]);
      }
      polyline.push(edge.points[to]);
    }
    if (polyline.length) polyline[0] = at.point;
    return { duration, position, length, path: dots(polyline) };
  }

  return { origin, trip, edges };
}
