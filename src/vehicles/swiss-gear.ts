import * as T from 'three';
import { swiss, type SwissId } from '../railway/catalog.ts';
import { truckPose, type Frame } from '../railway/line.ts';
import { Batch, type V } from '../render/kit.ts';
import { blued, bright, iron, nickel, steel, sides, casting, paint } from './finishes.ts';

// Each four-wheel truck is its own pivot. The motor and trailer variants
// share the pressed frames, axle boxes, brake discs and secondary suspension.
export interface Gear {
  wheelRadius: number;
  truckSpan: number;
  wheelbase: number;
}
export function trucks(root: T.Group, { wheelRadius: r, truckSpan: span, wheelbase: base }: Gear) {
  const b = new Batch();
  b.box(iron, [0, r + 0.12, 0], [span + 0.79, 0.22, 1.93], casting);
  for (const s of sides) {
    b.box(0x36393b, [0, r + 0.28, s * 0.99], [span + 0.59, 0.21, 0.21], casting);
    b.box(0x171719, [0, r - 0.052, s * 1.04], [span - 0.12, 0.13, 0.12], casting);
    b.box(0x3c4041, [0, r + 0.09, s * 1.08], [0.63, 0.32, 0.16], casting);
    for (const f of sides) {
      const x = (f * span) / 2;
      b.cyl(iron, [x, r, s * 1.02], 0.217, 0.27, 'z', casting, 16);
      b.cyl(0x615e59, [x, r, s * 1.162], 0.127, 0.036, 'z', casting, 12);
      b.cyl(0xa6a7a5, [x, r, s * 1.182], 0.048, 0.026, 'z', casting, 6);
      b.rod(0x787777, [0.26 * f, r + 0.04, 1.17 * s], [x, r + 0.22, 1.145 * s], 0.037, casting);
      b.rod(0x25292c, [0.56 * f, r + 0.49, 0.962 * s], [0.25 * f, r + 0.13, 1.064 * s], 0.052, casting);
      for (let j = 0; j < 5; j++)
        b.cyl(
          j % 2 ? 0x101417 : 0x55595b,
          [x - f * 0.36, r + 0.015 + j * 0.058, s * 1.048],
          0.142,
          0.052,
          'y',
          casting,
          10,
        );
      b.box(0x363538, [x + 0.28 * f, r - 0.075, 1.025 * s], [0.109, 0.337, 0.13], casting);
    }
  }
  const truck = b.build(root, 'Swing bolster');
  truck.userData.truck = 1;
  truck.position.x = base / 2;
  for (const f of sides) {
    const axle = new Batch();
    axle.cyl(iron, [0, 0, 0], 0.086, 1.93, 'z', blued, 10);
    for (const s of sides) {
      axle.cyl(0x9ca5a5, [0, 0, 0.775 * s], r, 0.138, 'z', blued, 28);
      axle.cyl(0x6a6f72, [0, 0, 0.703 * s], r + 0.032, 0.031, 'z', blued, 28);
      axle.cyl(0x252629, [0, 0, 0.856 * s], r - 0.048, 0.033, 'z', blued, 24);
      axle.cyl(0x777470, [0, 0, 0.884 * s], r * 0.72, 0.033, 'z', blued, 24);
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4;
        axle.cyl(
          iron,
          [Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 0.907 * s],
          0.032,
          0.023,
          'z',
          blued,
          6,
        );
      }
    }
    const a = axle.build(truck, 'Wheelset');
    a.position.set((span * f) / 2, r, 0);
    a.userData.axle = true;
  }
  const rear = truck.clone();
  rear.userData.truck = -1;
  rear.position.x = -base / 2;
  root.add(rear);
}

// Bind after cloning. Repeated coaches pivot independently around their own
// two contact chords, including where the grade changes under a long coach.
export function rollTrucks(root: T.Group, spec: Gear) {
  const pivots = root.children
    .filter((t) => t.userData.truck)
    .map((t) => ({
      t,
      offset: (t.userData.truck * spec.wheelbase) / 2,
      wheels: t.children.filter((n) => n.userData.axle),
    }));
  return (s: number, f: Frame) => {
    for (const { t, offset, wheels } of pivots) {
      const p = truckPose(s, f, offset, spec.truckSpan);
      t.position.set(p.x, p.y, p.z);
      t.rotation.set(0, p.yaw, p.pitch, 'YXZ');
      for (const wheel of wheels) wheel.rotation.z = -s / spec.wheelRadius;
    }
  };
}

export function runningBoard(b: Batch, id: SwissId) {
  const spec = swiss[id],
    end = spec.length / 2,
    extended = id === 'intercity',
    power = spec.kind === 'Locomotives';
  b.box(iron, [0, 1.033, 0], [spec.length - 0.88, 0.274, 2.4], casting);
  const bay = spec.wheelbase - spec.truckSpan - 1.6;
  b.round(0x33373b, [0, 0.77, 0], [bay, 0.71, 2.18], 0.081, casting);
  for (const s of sides) {
    if (!extended) {
      b.box(0x686865, [0, 1.02, 1.235 * s], [spec.length - 1.42, 0.057, 0.032], bright);
      for (let i = 0; i < 5; i++) {
        const w = bay / 5,
          x = (i - 2) * w;
        b.box(i % 2 ? 0x44484a : 0x575958, [x, 0.73, s * 1.122], [w - 0.045, 0.566, 0.097], casting);
        if (i === 2 || (power && i === 0))
          for (let j = 0; j < 6; j++)
            b.box(iron, [x, 0.556 + 0.064 * j, s * 1.177], [w - 0.185, 0.03, 0.021], casting);
        else b.box(steel, [x + 0.28 * w, 0.86, s * 1.185], [0.13, 0.048, 0.019], casting);
      }
    }
    b.box(iron, [s * (end - 0.25), 0.962, 0], [0.32, 0.19, 1.8], blued);
    b.cyl(0x232526, [s * (end - 0.145), 1.054, 0], 0.094, 0.25, 'x', blued, 12);
    b.box(0x404042, [s * (end - 0.08), 1.046, 0], [0.155, 0.157, 0.194], blued);
    for (const f of sides) {
      b.cyl(iron, [s * (end - 0.29), 1.084, f * 0.89], 0.064, 0.362, 'x', blued, 10);
      b.box(0x2d3034, [s * (end - 0.124), 1.084, f * 0.89], [0.073, 0.223, 0.326], blued);
      b.pipe(
        0x16171a,
        [
          [s * (end - 0.46), 1.12, f * 0.55],
          [s * (end - 0.2), 0.9, f * 0.52],
          [s * (end - 0.32), 0.646, f * 0.41],
          [s * (end - 0.401), 0.639, f * 0.32],
        ],
        0.036,
        blued,
      );
      b.box(0xae3522, [s * (end - 0.38), 0.64, f * 0.34], [0.11, 0.076, 0.085], paint);
    }
  }
}

export function collector(b: Batch, x: number, y: number, d: number, up: boolean) {
  // Single-arm current collector, one folded shoe and one raised.
  const arm = 0x5b3931;
  for (const s of sides) {
    for (const f of sides) {
      const a = x + 0.71 * f;
      for (let i = 0; i < 4; i++)
        b.cyl(
          i % 2 ? 0x75554c : 0x462e27,
          [a, y + 0.045 + i * 0.058, s * 0.52],
          0.093,
          0.055,
          'y',
          casting,
          10,
        );
    }
    b.box(0x434a4d, [x, y + 0.248, s * 0.511], [1.77, 0.061, 0.084], blued);
  }
  for (const f of sides) b.box(iron, [x + 0.67 * f, y + 0.248, 0], [0.099, 0.062, 1.16], blued);
  const A: V = [x - d * 0.64, y + 0.324, 0],
    E: V = [x + d * (up ? 0.64 : 0.91), y + (up ? 0.964 : 0.45), 0],
    C: V = [x - d * 0.56, y + (up ? 1.69 : 0.579), 0];
  b.rod(arm, A, E, 0.065, paint);
  b.rod(nickel, [A[0] - 0.135 * d, A[1], 0.156], [E[0] - 0.14 * d, E[1], 0.136], 0.021, bright);
  b.cyl(iron, E, 0.066, 0.712, 'z', casting);
  for (const s of sides) {
    b.rod(arm, [E[0], E[1], s * 0.34], [C[0], C[1], s * 0.195], 0.036, paint);
    b.rod(
      0x696054,
      [E[0] - 0.14 * d, E[1] - 0.035, 0.095 * s],
      [C[0] + d * 0.14, C[1] - 0.053, 0.175 * s],
      0.018,
      blued,
    );
    b.cyl(iron, [C[0] + s * 0.142, C[1] + 0.034, 0], 0.027, 1.66, 'z', blued);
    b.box(0x252934, [C[0] + s * 0.142, C[1] + 0.076, 0], [0.077, 0.033, 1.56], blued);
    for (const f of sides)
      b.rod(
        0x8c7557,
        [C[0] + s * 0.142, C[1] + 0.039, f * 0.799],
        [C[0] + s * 0.142, C[1] - 0.082, f * 1.013],
        0.023,
        bright,
      );
  }
  b.cyl(iron, C, 0.048, 0.54, 'z', casting);
  b.rod(iron, [C[0] - 0.19, C[1], 0], [C[0] + 0.19, C[1], 0], 0.04, casting);
}
