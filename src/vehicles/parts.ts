import * as T from 'three';
import { Batch, PI, type Axis, type V } from '../render/kit.ts';
import {
  iron,
  steel,
  soot,
  casting,
  glazing,
  blued,
  bright,
  paint,
  sides,
  red,
  black,
  brass,
} from './finishes.ts';

// Turn a cross-section [axial position, radius] on a lathe, leaving the central bore open.
export function turned(
  b: Batch,
  c: number,
  at: V,
  profile: number[][],
  axis: Axis,
  mat: T.Material,
  count = 48,
) {
  const g = new T.LatheGeometry(
    profile.map(([z, r]) => new T.Vector2(r, z)),
    count,
  );
  b.add(
    g,
    c,
    at,
    [1, 1, 1],
    mat,
    axis === 'y' ? undefined : axis === 'z' ? [PI / 2, 0, 0] : [0, 0, -PI / 2],
  );
}

// A short row of domed rivet heads, aligned with the normal of a sheet.
const rivetCap = new T.SphereGeometry(1, 7, 3, 0, Math.PI * 2, 0, PI / 2);
export function rivets(
  b: Batch,
  at: V,
  step: V,
  n: number,
  axis: Axis,
  sign: number,
  color: number,
  r = 0.021,
  mat: T.Material = casting,
) {
  const tilt: V =
    axis === 'x'
      ? [0, 0, (-sign * PI) / 2]
      : axis === 'z'
        ? [(sign * PI) / 2, 0, 0]
        : [sign === -1 ? PI : 0, 0, 0];
  for (let i = 0; i < n; i++)
    b.add(
      rivetCap,
      color,
      [at[0] + step[0] * i, at[1] + step[1] * i, at[2] + step[2] * i],
      [r, r * 0.84, r],
      mat,
      tilt,
    );
}

export function buffers(b: Batch, end: number, y: number, color: number) {
  const front = color === red;
  for (const s of sides) {
    b.round(color, [end * s, y, 0], [0.197, 0.379, 2.788], 0.022, paint);
    for (const f of sides) {
      b.round(color, [(end + 0.024) * s, y + f * 0.177, 0], [0.24, 0.037, 2.807], 0.014, paint);
      rivets(b, [(end + 0.096) * s, y + f * 0.127, -0.677], [0, 0, 0.1354], 11, 'x', s, color, 0.022);
    }
    b.box(iron, [(end + 0.127) * s, y, 0], [0.078, 0.285, 0.359], blued);
    b.cyl(steel, [(end + 0.211) * s, y, 0], 0.081, 0.202, 'x', bright);
    b.box(soot, [(end + 0.292) * s, y, 0], [0.156, 0.116, 0.127], blued);
    b.cyl(steel, [(end + 0.332) * s, y, 0], 0.061, 0.188, 'z', bright, 10);
    // Hook and the screw adjuster hanging below the drawbar.
    for (const t of sides) {
      b.pipe(
        iron,
        [
          [s * (end + 0.33), y, t * 0.054],
          [s * (end + 0.424), y + 0.009, t * 0.064],
          [s * (end + 0.462), y + 0.097, t * 0.072],
          [s * (end + 0.433), y + 0.141, t * 0.072],
        ],
        0.036,
        blued,
      );
      b.rod(
        iron,
        [s * (end + 0.334), y, t * 0.075],
        [s * (end + 0.493), y - 0.338, t * 0.077],
        0.022,
        blued,
      );
    }
    b.cyl(0x675341, [s * (end + 0.493), y - 0.338, 0], 0.047, 0.195, 'z', bright);
    b.cyl(iron, [s * (end + 0.501), y - 0.405, 0], 0.037, 0.193, 'y', blued);
    b.ring(iron, [s * (end + 0.509), y - 0.572, 0], 0.088, 0.024, 'x', casting, 14);
    for (const t of sides) {
      const z = t * 0.877;
      b.round(color, [(end + 0.13) * s, y, z], [0.078, 0.333, 0.383], 0.023, paint);
      for (const f of sides)
        for (const d of sides)
          b.cyl(
            0x6e6257,
            [(end + 0.17) * s, y + f * 0.123, z + d * 0.132],
            0.028,
            0.028,
            'x',
            bright,
            6,
          );
      b.cyl(front ? red : iron, [(end + 0.231) * s, y, z], 0.142, 0.194, 'x', casting, 24);
      b.cyl(front ? red : iron, [(end + 0.32) * s, y, z], 0.164, 0.043, 'x', paint, 28);
      b.cyl(steel, [(end + 0.393) * s, y, z], 0.106, 0.108, 'x', bright, 24);
      b.cyl(iron, [(end + 0.446) * s, y, z], 0.214, 0.073, 'x', blued, 40);
      b.ring(0x766f64, [(end + 0.475) * s, y, z], 0.202, 0.013, 'x', bright, 40);
      b.cyl(0x4f4741, [(end + 0.483) * s, y, z], 0.192, 0.013, 'x', casting, 40);
      b.cyl(iron, [(end + 0.163) * s, y - 0.014, t * 0.442], 0.059, 0.135, 'x', blued, 10);
      b.cyl(brass, [(end + 0.235) * s, y - 0.014, t * 0.442], 0.062, 0.037, 'x', bright, 6);
      b.pipe(
        black,
        [
          [s * (end + 0.253), y - 0.014, t * 0.442],
          [s * (end + 0.333), y - 0.069, t * 0.443],
          [s * (end + 0.303), y - 0.354, t * 0.516],
          [s * (end + 0.198), y - 0.559, t * 0.47],
          [s * (end + 0.162), y - 0.571, t * 0.37],
          [s * (end + 0.16), y - 0.433, t * 0.303],
        ],
        0.032,
        casting,
      );
      b.cyl(steel, [s * (end + 0.16), y - 0.441, t * 0.303], 0.046, 0.097, 'y', bright, 8);
      b.cyl(iron, [s * (end + 0.16), y - 0.376, t * 0.303], 0.049, 0.057, 'y', blued, 6);
    }
  }
}

export function roof(b: Batch, x: number, y: number, l: number, width: number, rise: number, c: number) {
  const shape = new T.Shape(),
    w = width / 2;
  shape.moveTo(-w, 0);
  shape.lineTo(-w, 0.066);
  shape.quadraticCurveTo(0, 0.066 + rise * 2, w, 0.066);
  shape.lineTo(w, 0);
  shape.quadraticCurveTo(0, rise * 2, -w, 0);
  shape.closePath();
  const cover = new T.ExtrudeGeometry(shape, {
    depth: l,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.014,
    bevelThickness: 0.011,
    curveSegments: 26,
  });
  b.add(cover, c, [x - l / 2, y, 0], [1, 1, 1], casting, [0, PI / 2, 0]);
  for (const s of sides) b.round(iron, [x, y + 0.004, s * w], [l + 0.013, 0.083, 0.061], 0.017, blued);
}

// The frame, bevel and pane have the same silhouette. The inner path leaves a real aperture.
function rectangle<P extends T.Path>(p: P, x: number, y: number, w: number, h: number, r: number): P {
  const a = x - w / 2,
    d = x + w / 2,
    b = y - h / 2,
    t = y + h / 2;
  p.moveTo(a + r, b);
  p.lineTo(d - r, b);
  p.quadraticCurveTo(d, b, d, b + r);
  p.lineTo(d, t - r);
  p.quadraticCurveTo(d, t, d - r, t);
  p.lineTo(a + r, t);
  p.quadraticCurveTo(a, t, a, t - r);
  p.lineTo(a, b + r);
  p.quadraticCurveTo(a, b, a + r, b);
  p.closePath();
  return p;
}

export function windowPanel(
  b: Batch,
  at: V,
  angle: number,
  width: number,
  level: number,
  openings: number[],
  w: number,
  h: number,
  color: number,
  open = -1,
  trim = 0xc09760,
) {
  const turn: V = [0, angle, 0];
  const plate = rectangle(new T.Shape(), 0, 0, width, level, 0.029);
  const lip = rectangle(new T.Shape(), 0, 0, w + 0.047, h + 0.047, 0.101);
  lip.holes.push(rectangle(new T.Path(), 0, 0, w - 0.017, h - 0.017, 0.071));
  const options = {
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.007,
    bevelThickness: 0.006,
    curveSegments: 4,
  };
  const moulding = new T.ExtrudeGeometry(lip, { ...options, depth: 0.051 });
  const pane = new T.ShapeGeometry(rectangle(new T.Shape(), 0, 0, w, h, 0.069), 4);
  for (const [i, x] of openings.entries()) {
    plate.holes.push(rectangle(new T.Path(), x, 0, w, h, 0.08));
    const dx = Math.cos(angle) * x,
      dz = -Math.sin(angle) * x;
    const pos: V = [at[0] + dx, at[1], at[2] + dz];
    b.add(moulding, trim, pos, [1, 1, 1], bright, turn);
    if (i !== open) b.add(pane, 0xffffff, pos, [1, 1, 1], glazing, turn);
  }
  b.add(new T.ExtrudeGeometry(plate, { ...options, depth: 0.036 }), color, at, [1, 1, 1], paint, turn);
}

export function roofEnd(b: Batch, x: number, y: number, width: number, rise: number, c: number) {
  const end = new T.Shape();
  end.moveTo(-width / 2, -0.08);
  end.lineTo(-width / 2, 0);
  end.quadraticCurveTo(0, rise * 2, width / 2, 0);
  end.lineTo(width / 2, -0.08);
  end.closePath();
  const g = new T.ExtrudeGeometry(end, { depth: 0.052, curveSegments: 20, bevelEnabled: false });
  b.add(g, c, [x - 0.026, y, 0], [1, 1, 1], paint, [0, PI / 2, 0]);
}
