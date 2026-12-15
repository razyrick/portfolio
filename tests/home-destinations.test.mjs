import assert from "node:assert/strict";
import test from "node:test";
import { isDestination, makeTrails, places } from "../app/home-destinations.ts";

const ids = ["home", "selected-work", "experience", "loadout", "about", "optional-quests", "party-invite"];

test("only the seven public fragments select destinations", () => {
  assert.deepEqual(Object.keys(places), ids);
  for (const id of ids) assert.equal(isDestination(id), true);
  for (const id of ["", "projects", "unknown", "#home", "__proto__", "constructor", "toString"]) {
    assert.equal(isDestination(id), false);
  }
});

function onTrail(point, coords) {
  // Project onto each visible SVG segment, including the rounded end caps.
  for (let i = 2; i < coords.length; i += 2) {
    const x = coords[i - 2], y = coords[i - 1];
    const dx = coords[i] - x, dy = coords[i + 1] - y;
    const projection = (point.x - x) * dx + (point.y - y) * dy;
    const t = Math.max(0, Math.min(1, projection / (dx * dx + dy * dy || 1)));
    if ((point.x - x - t * dx) ** 2 + (point.y - y - t * dy) ** 2 < 0.65 ** 2) return true;
  }
  return false;
}

function checkTrip(trip, start, goal) {
  const [, x, y] = places[goal];
  assert.ok(trip.position(0).point.distanceTo(start.point) < 1e-6);
  assert.deepEqual(trip.position(1).point.toArray(), [x, y, 0]);
  if (!trip.length) {
    assert.equal(start.id, goal);
    assert.equal(trip.path, "");
    return;
  }
  const coords = trip.path.match(/[-0-9.]+/g).map(Number);
  assert.deepEqual(coords.slice(-2), [x, y]);
  assert.ok(trip.duration >= 280 && trip.duration <= 1600);
  let previous = start.point;
  for (let step = 0; step <= 40; step++) {
    const { point } = trip.position(step / 40);
    assert.ok(onTrail(point, coords), `Off trail to ${goal} at step ${step}`);
    assert.ok(point.distanceTo(previous) < trip.length * 2.07 / 40 + 1, "Discontinuous step");
    previous = point;
  }
}

test("walks and mid-walk redirects follow the lit trail to the marker", () => {
  const trails = makeTrails();
  const rebuilt = makeTrails();
  for (const from of ids) {
    const start = trails.origin(from);
    for (const to of ids) {
      const walk = trails.trip(start, to);
      checkTrip(walk, start, to);
      if (from === to) continue;
      for (const t of [0.005, 0.153, 0.33, 0.5, 0.71, 0.995]) {
        const at = walk.position(t);
        for (const goal of ids) {
          const redirect = trails.trip(at, goal);
          checkTrip(redirect, at, goal);
          assert.equal(rebuilt.trip(at, goal).length, redirect.length);
        }
      }
    }
  }
});
