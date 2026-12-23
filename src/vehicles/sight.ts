// Where to put the eyes in Cab view. The author of an engine says where the driver sits, but from
// there a firebox, a wall or the inside of the nose can fill the picture. Then look along the
// boiler of a steam engine from beside its cab, or go to the windscreen of any other.
import * as T from 'three';
import { railTop } from '../railway/line.ts';

// Along the engine, up from the table, to the left of the driver, and the turn to the left
export type Seat = [number, number, number, number];

const down = Math.tan(-0.169);
export function clearSeat(root: T.Object3D, seat: Seat, length: number, steam: boolean): Seat {
  root.updateWorldMatrix(true, true);
  const turn = new T.Matrix3().setFromMatrix4(root.matrixWorld),
    caster = new T.Raycaster(),
    eye = new T.Vector3(),
    ray = new T.Vector3(),
    solid: T.Object3D[] = [];
  root.traverseVisible((o) => {
    if (o instanceof T.Mesh) solid.push(o);
  });
  // Three.js skips the faces that the page doesn't draw either, such as a shell seen from inside.
  function hit(x: number, y: number, z: number, u: number, v: number, w: number, far: number) {
    caster.set(eye.set(x, y, z).applyMatrix4(root.matrixWorld), ray.set(u, v, w).applyMatrix3(turn).normalize());
    caster.far = far;
    return caster.intersectObjects(solid, false).at(0)?.distance;
  }
  // The share of the picture that the engine itself takes up
  function hidden([x, y, left, yaw]: Seat) {
    let blocked = 0,
      rays = 0;
    for (let a = -0.9; a < 1; a += 0.3)
      for (let b = -0.5; b < 0.6; b += 0.25) {
        const u = Math.cos(yaw) + a * Math.sin(yaw),
          w = a * Math.cos(yaw) - Math.sin(yaw);
        rays++;
        if (hit(x, y - railTop, -left, u, b + down, w, length + 4) !== undefined) blocked++;
      }
    return blocked / rays;
  }
  // Beside a boiler some of the picture is always engine. That is what makes it a steam engine.
  const own = hidden(seat);
  if (own <= (steam ? 0.45 : 0.06)) return seat;
  const [x, up, left] = seat,
    y = up - railTop,
    others: Seat[] = [];
  if (steam)
    for (const side of left < 0 ? [-1, 1] : [1, -1]) {
      // The widest part at the driver's height: a wall of the cab or the edge of its roof
      const width = (x: number, heights: number[]) =>
        Math.max(...heights.map((h) => 6 - (hit(x, y + h, -side * 6, 0, 0, side, 6) ?? 6)));
      const wide = width(x, [-0.3, 0, 0.3, 0.6, 0.9]);
      if (!wide) continue;
      // The cab ends where only the boiler is left. From there you look along it.
      let front = x;
      while (front < x + 4 && width(front, [-0.3, 0, 0.3]) > wide * 0.75) front += 0.1;
      if (front < x + 4) others.push([front + 0.12, up + 0.45, side * wide * 0.92, side * 0.14]);
      others.push([x, up, side * (wide + 0.16), side * 0.16]);
    }
  else {
    const from = hit(length, y, 0, -1, 0, 0, length);
    if (from !== undefined) others.push([length - from + 0.12, up, 0, 0]);
  }
  const roof = hit(x, 12, 0, 0, -1, 0, 12);
  if (roof !== undefined) others.push([x, 12 - roof + 0.7 + railTop, 0, 0]);
  let best = seat,
    least = own;
  for (const other of others) {
    const share = hidden(other);
    if (share < least) [best, least] = [other, share];
    // They are in order of preference: the driver's own side, the other one, over the roof.
    // From outside, a nose that slopes away below the windscreen looks good too.
    if (least <= (steam ? 0.45 : 0.3)) break;
  }
  return best;
}
