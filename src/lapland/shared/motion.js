import { folk } from './folk.js';
import { sledge } from './street.js';

// Everyone on the move is drawn into one batch, so all of them together take a few draw calls.
// A person who strolls along a path
export function stroller(kit, b, { path, speed, start, right = 0, look }) {
  b.move({ does: 'travel', path, speed, start, right }, () =>
    folk(kit, b, { walk: true, footL: [0.1, 0, 0.02], footR: [-0.1, 0, 0.02], handL: [0.3, 0.84, 0.05], handR: [-0.3, 0.84, 0.05], hem: 0.68, ...look }),
  );
}
// A skater on an ellipse, who leans into the curve and sways from one foot to the other
export function skater(kit, b, { x, z, y, rx, rz, start, speed, pose, look }) {
  const path = Array.from({ length: 72 }, (_, i) => [x + rx * Math.cos((i / 72) * kit.TAU), y, z + rz * Math.sin((i / 72) * kit.TAU)]);
  const { swing = 0, ...body } = POSES[pose], push = (angle, half) => ({ does: 'swing', angle, seconds: 2.4, start: start * 3 + half });
  b.move({ does: 'travel', path, closed: true, speed, start, lean: 0.8 }, () =>
    b.move({ does: 'sway', axis: 'z', angle: 0.085, seconds: 2.4, start: start * 3 }, () =>
      folk(kit, b, { skates: true, ...body, ...look, ...(swing ? { moves: { legL: push(swing, 0), legR: push(swing, 0.5), armL: push(swing, 0.5), armR: push(swing, 0) } } : {}) }),
    ),
  );
}
// Children sledge down one path and pull their sledges up another.
export function sledging(kit, b, { down, up, looks }) {
  const sitting = { at: [0, -0.2, -0.1], size: 0.62, hem: 0.72, footL: [0.13, 0.62, 0.62], footR: [-0.13, 0.62, 0.62] };
  looks.forEach((look, i) => {
    const start = i / looks.length;
    b.move({ does: 'travel', path: down[i % down.length], ends: 'again', speed: 4.6 - (i % 3) * 0.5, wait: 3 + (i % 3), start, tilt: true }, () => {
      sledge(kit, b);
      folk(kit, b, { ...sitting, handL: [0.4, 1.6, 0.1], handR: [-0.36, 1.5, 0.2], ...look });
    });
    const climb = { does: 'travel', path: up[i % up.length], ends: 'again', speed: 0.95, wait: 1 };
    b.move({ ...climb, start }, () => folk(kit, b, { walk: true, size: 0.64, lean: 0.2, hem: 0.72, footL: [0.1, 0, 0.02], footR: [-0.1, 0, 0.02], handR: [-0.24, 0.95, -0.2], ...look }));
    // The sledge follows on its line, and lies on the slope.
    const long = kit.path(up[i % up.length].map((p) => [p[0], p[2] ?? p[1]]), 1).length;
    b.move({ ...climb, start: start - 1.15 / long, tilt: true }, () => {
      sledge(kit, b);
      b.rod(0xd9cba8, [0, 0.24, 0.5], [-0.1, 0.62, 1.05], 0.01, kit.finish.matte, 4);
    });
  });
}
export const POSES = {
  glide: { lean: 0.42, tilt: 0.08, hem: 0.66, footL: [0.08, 0.04, 0.05], footR: [-0.14, 0.5, -0.72], handL: [0.72, 1.32, -0.02], handR: [-0.7, 1.4, 0.08] },
  push: { swing: 0.42, lean: 0.5, drop: 0.08, hem: 0.72, footL: [0.12, 0.04, 0.02], footR: [-0.12, 0.04, 0.02], handL: [0.34, 1.0, 0.05], handR: [-0.34, 1.0, 0.05] },
  easy: { swing: 0.2, lean: 0.14, hem: 0.5, footL: [0.1, 0.04, 0.02], footR: [-0.12, 0.04, 0.02], handL: [0.5, 1.05, 0.05], handR: [-0.5, 1.05, 0.1] },
  spin: { lean: 0.02, hem: 0.6, footL: [0.03, 0.04, 0], footR: [-0.1, 0.42, -0.3], handL: [0.2, 1.95, 0.02], handR: [-0.2, 1.95, 0.02] },
};
