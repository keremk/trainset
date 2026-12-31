import * as T from 'three';
import { PI, TAU, Batch, lettering, warm, metal, matte, satin, snowCap, Surface } from '../render/kit.ts';
import { type Snowfield, stationDeck, platformY } from './terrain.ts';

function flag(b: Batch, x: number, y: number, z: number) {
  b.cyl(0xa6a7a5, [x, y + 3.066, z], 0.05, 6.132, 'y', metal, 10, 0.033);
  b.ball(0xcfb168, [x, y + 6.151, z], [0.074, 0.074, 0.074], metal);
  const cloth = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide });
  const fields = [new Surface(), new Surface()];
  // A square flag with a folded fly and a cross on both faces.
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 16; j++) {
      const u = i * 0.5;
      const cross = (u >= 6.5 && u < 9.5 && j >= 3 && j < 13) || (u >= 3 && u < 13 && j >= 6 && j < 10);
      const g = fields[+cross],
        k = g.points.length / 3;
      for (const dx of [0, 0.5])
        for (const dy of [0, 1]) {
          const f = (u + dx) / 16,
            v = (j + dy) / 16;
          g.points.push(0.025 + f * 1.516, 5.998 - v * 1.659 - 0.333 * f + 0.058 * f * Math.sin(10 * f + v), 0.147 * Math.sin(f * 9 + v) * f);
          g.tints.push(1, 1, 1);
        }
      g.indexes.push(k, k + 1, k + 3, k, k + 3, k + 2);
    }
  b.stamp([x, y, z], 0, [1, 1, 1], () =>
    b.move({ does: 'sway', at: [0, 0, 0], axis: 'y', angle: 0.22, seconds: 6 }, () =>
      b.move({ does: 'wave', at: [0.025, 5.2, 0], along: [1, 0, 0], axis: 'z', angle: 0.3, wave: 1.15, seconds: 0.95 }, () =>
        fields.forEach((g, cross) => b.add(g.data(), cross ? 0xfaffff : 0xd41627, [0, 0, 0], [1, 1, 1], cloth)),
      ),
    ),
  );
}
function details(b: Batch, field: Snowfield) {
  const h = platformY;
  for (const x of [-27.565, -21.278, -5.124, 2.127]) {
    const z = 8.737;
    for (const s of [-1, 1]) {
      field.fixtures.push({ x: x + s * 0.526, z, r: 0.534 });
      b.box(0x293d41, [x + s * 0.764, h + 0.241, z], [0.071, 0.473, 0.431]);
      b.box(0x293d41, [x + s * 0.764, h + 0.62, z + 0.194], [0.064, 0.64, 0.082]);
    }
    for (let j = 0; j < 4; j++)
      b.box(0xab6438, [x, h + 0.471, z - 0.217 + 0.136 * j], [2.143, 0.058, 0.129]);
    for (let j = 0; j < 3; j++)
      b.box(0x995735, [x, h + 0.625 + j * 0.138, z + 0.124], [2.143, 0.128, 0.045]);
  }
  const x = -4.287,
    z = 10.88;
  field.fixtures.push({ x, z, r: 0.25 });
  b.cyl(0x62707b, [x, h + 1.822, z], 0.061, 3.644, 'y', metal);
  b.cyl(0x222934, [x, h + 3.5, z], 0.518, 0.224, 'x', satin, 36);
  for (const d of [-1, 1]) {
    b.stamp([x + d * 0.119, h + 3.5, z], (PI * d) / 2, [1, 1, 1], () => {
      b.cyl(0xfaf8ef, [0, 0, 0], 0.47, 0.026, 'z', matte, 48);
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * TAU,
          r = i % 5 === 0 ? 0.391 : 0.436;
        b.box(
          0x1a2328,
          [Math.cos(a) * r, Math.sin(a) * r, 0.016],
          [i % 5 === 0 ? 0.133 : 0.041, i % 5 === 0 ? 0.036 : 0.015, 0.008],
          matte,
          [0, 0, a],
        );
      }
      b.box(0x202431, [-0.121, 0.064, 0.027], [0.357, 0.042, 0.022], matte, [0, 0, -0.496]);
      b.box(0x202431, [0.157, 0.092, 0.032], [0.45, 0.033, 0.024], matte, [0, 0, 0.531]);
      b.rod(0xe22622, [0, 0, 0.052], [0.036, -0.372, 0.052], 0.011);
      b.cyl(0xe22622, [0.031, -0.316, 0.052], 0.044, 0.012, 'z');
    });
  }
  field.fixtures.push({ x: -6.061, z: 7.689, r: 0.159 });
  b.cyl(0x353942, [-6.061, h + 1.732, 7.689], 0.063, 3.464, 'y', metal, 8);
  b.box(0x202c38, [-6.061, h + 3.136, 7.689], [0.172, 0.768, 2.254]);
  for (const d of [-1, 1]) {
    b.plane(
      0xffffff,
      [-6.061 + 0.09 * d, h + 3.305, 7.689],
      1.979,
      0.286,
      lettering('Bernina Express', '#f1f1ea'),
      [0, (PI * d) / 2, 0],
    );
    b.plane(
      0xffffff,
      [-6.061 + 0.09 * d, h + 3.005, 7.689],
      1.979,
      0.297,
      lettering('10:15    Tirano', '#ffc159'),
      [0, (PI * d) / 2, 0],
    );
  }
}
export const lamps = [-27.46, -18.98, -10.16, -2.16, 4.27];

export function station(scene: T.Scene, ground: Snowfield) {
  const b = new Batch(),
    { x, z, w, d } = stationDeck,
    h = platformY;
  b.box(0x958176, [x, h - 0.649, z], [w, 1.235, d]);
  b.box(0xb8b4ac, [x, h - 0.077, z], [w, 0.146, d]);
  b.box(0xe4decb, [x, h - 0.051, z - d / 2], [w, 0.1, 0.572]);
  b.box(0xf6da96, [x, h, z - d / 2 + 0.563], [w, 0.01, 0.111]);
  b.box(0xe3e9ee, [x, h, z + d / 2 - 0.155], [w, 0.123, 0.458], snowCap);
  for (let j = 0; j < 36; j++)
    b.box(0x857a72, [x - w / 2 + 0.553 + j, h - 0.048, z - d / 2], [0.021, 0.105, 0.577]);
  for (const u of lamps) {
    const v = 6.688;
    ground.fixtures.push({ x: u, z: v, r: 0.2 });
    b.cyl(0x35414a, [u, h + 1.944, v], 0.056, 3.911, 'y', metal, 10, 0.041);
    b.cyl(0x424749, [u, h + 0.315, v], 0.096, 0.63, 'y', metal, 10);
    b.cyl(0x363840, [u, h + 3.717, v], 0.349, 0.227, 'y', metal, 16, 0.129);
    b.cyl(0xffedb5, [u, h + 3.588, v], 0.311, 0.092, 'y', warm);
    b.cyl(0xeaefff, [u, h + 3.817, v], 0.261, 0.116, 'y', snowCap, 16, 0.104);
  }
  for (const u of [-24.61, -1.43]) {
    b.box(0x192f4e, [u, h + 2.35, 7.931], [3.337, 0.722, 0.092]);
    b.plane(0xffffff, [u, h + 2.35, 7.991], 2.985, 0.577, lettering('Alp Grüm', '#f2f7ff'), [0, 0, 0]);
    b.plane(0xffffff, [u, h + 2.35, 7.875], 2.985, 0.577, lettering('Alp Grüm', '#f2f7ff'), [0, PI, 0]);
    for (const s of [-1, 1]) {
      b.cyl(0x30363c, [u + s * 1.564, h + 1.26, 7.927], 0.043, 2.52, 'y', metal, 8);
      ground.fixtures.push({ x: u + s * 1.564, z: 7.927, r: 0.11 });
    }
  }
  details(b, ground);
  ground.fixtures.push({ x: 4.867, z: 9.91, r: 0.208 });
  flag(b, 4.867, h, 9.91);
  return b.build(scene, 'Alp Grüm platform');
}
