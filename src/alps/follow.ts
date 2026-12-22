import { PI, smooth } from '../math.ts';
import { bridge, makeRoute, runs, type Route } from '../track/plan.ts';
import { unit } from '../track/running.ts';

// Follow the selected vehicle's position in scene metres. The same move
// plays backwards on the return trip and freezes the instant the train stops.
const viaduct = ((bridge.start + bridge.end) * unit) / 2 + 5;
const junction = runs.pass.length * unit;
const radians = PI / 180;
const stationLine = makeRoute('station');
const radius = 26;
const westApproach = 46;

function rise(route: Route, s: number) {
  if (s < 31) return 0.14 + 0.73 * smooth(-westApproach, 31, s);
  if (s < viaduct) return 0.87 * (1 - smooth(31, viaduct, s));

  // Hold the pitch steady through the long rock cut. Individual trees,
  // rooftops and the overhead crossing can pass briefly across the shot.
  if (s < 205) return smooth(viaduct, 205, s);
  if (s < 490) return 1;
  if (s < 593) return 1 - 0.93 * smooth(490, 593, s);

  // The station and sidings share the same approach until the points.
  const station = 0.07 + 0.61 * smooth(593, 692, s);
  if (!route.closed) return station + 0.2 * smooth(junction, 696, s);
  return station - 0.54 * smooth(774, route.length * unit - westApproach, s);
}

// Blend chords centred on the car. A turn enters and leaves the window
// gradually, even where straight rails meet a tight curve at a turnout.
function railHeading(route: Route, distance: number) {
  let x = 0,
    z = 0;
  for (let d = 2; d < radius; d += 2) {
    const a = route.at((distance + d) / unit),
      b = route.at((distance - d) / unit);
    const weight = d * (1 - (d / radius) ** 2) ** 2;
    x += (a.x - b.x) * weight;
    z += (a.z - b.z) * weight;
  }
  return -Math.atan2(z, x);
}

// The train can take a queued route as soon as every car is on the
// shared line. Keep the camera identical there, including its look-ahead
// past each turnout. Ease into the branch only once the car is on it.
function heading(route: Route, s: number) {
  const outside = Math.max(-s, s - junction);
  if (route.name === 'station' || outside >= radius) return railHeading(route, s);
  const shared = railHeading(stationLine, s);
  if (outside <= 0) return shared;
  const delta = railHeading(route, s) - shared;
  return shared + Math.atan2(Math.sin(delta), Math.cos(delta)) * smooth(0, radius, outside);
}

export function followShot(route: Route, distance: number, lead: boolean, portrait = false) {
  // Start the west climb before the lap boundary. A trailing coach can
  // still have a negative distance after the engine wraps.
  const length = route.length * unit;
  const s = route.closed
    ? ((((distance + westApproach) % length) + length) % length) - westApproach
    : distance;
  const t = rise(route, s);
  // Turn along the valley as we climb, so the lens can clear the ridge
  // while keeping the train in a three-quarter view.
  return {
    heading: heading(route, s),
    bearing: (lead ? 44 - 19 * t : 58 - 27 * t) * radians,
    tilt: (lead ? 12 + 25 * t : 14 + 28 * t) * radians,
    range: lead ? 41.1 : 33.8,
    // Bring the nose back into frame as the camera rises.
    trail: lead ? (portrait ? 1.18 : 3.94) - 3.1 * t : 0.481,
  };
}
