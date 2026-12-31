import * as T from 'three';
import { catalog } from '../railway/catalog.ts';
import { Batch, PI, TAU, lettering, matte, metal, random, snowCap, warm } from '../render/kit.ts';
import { brick, plaster, limestone } from '../world/buildings.ts';
import { sillWood, upright, curtains, pane } from '../world/joinery.ts';
import { patch } from '../world/sculpt.ts';
import type { Vent } from '../motion/drift.ts';

const both = [-1, 1],
  beam = 0x593320,
  shutter = 0x63302a,
  snow = 0xf0f6ff,
  stone = 0x968579,
  cream = 0xffeed1;
function casement(b: Batch, x: number, y: number, z: number, shade: boolean, lit: boolean) {
  b.box(beam, [x, y, z], [1.365, 1.547, 0.184], upright);
  b.box(cream, [x, y, z + 0.082], [1.221, 1.391, 0.099]);
  b.box(0xffffff, [x, y, z + 0.127], [1.092, 1.25, 0.04], lit ? curtains : pane);
  b.box(cream, [x, y, z + 0.156], [0.057, 1.287, 0.048]);
  for (const s of both) {
    b.box(cream, [x, y + s * 0.211, z + 0.156], [1.138, 0.052, 0.045]);
    if (shade) {
      const u = x + s * 0.923;
      b.box(shutter, [u, y, z + 0.064], [0.541, 1.516, 0.093], upright);
      for (let j = 0; j < 12; j++)
        b.box(
          shutter,
          [u, y - 0.594 + j * 0.107, z + 0.122],
          [0.446, 0.078, 0.056],
          sillWood,
          [0.217, 0, 0],
        );
      for (const h of [-0.54, 0.54])
        b.box(0x382e2a, [u - s * 0.127, y + h, z + 0.151], [0.247, 0.037, 0.046], metal);
    }
  }
  b.box(beam, [x, y - 0.78, z + 0.09], [1.531, 0.142, 0.358], sillWood);
  b.round(0xdfe7ee, [x, y - 0.685, z + 0.217], [1.468, 0.093, 0.198], 0.043, snowCap);
}

function balcony(b: Batch, w: number, z: number, y: number) {
  b.box(beam, [0, y, z + 0.516], [w, 0.214, 1.161], sillWood);
  for (let i = 0; i < 2; i++)
    b.box(beam, [0, y + 0.34 + i * 0.761, z + 1.072], [w, 0.126, 0.112], sillWood);
  const n = Math.floor(w / 0.239);
  for (let j = 0; j < n; j++) {
    const x = ((j - (n - 1) / 2) * w) / n;
    b.box(beam, [x, y + 0.642, z + 1.067], [0.147, 0.932, 0.072], upright);
    b.box(0x864723, [x, y + 0.661, z + 1.09], [0.206, 0.252, 0.093], upright, [0, 0, 0.068]);
  }
  b.round(snow, [0, y + 1.204, z + 1.072], [w + 0.025, 0.115, 0.213], 0.056, snowCap);
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * (w - 0.27) * 0.25;
    b.box(beam, [x, y + 0.613, z + 1.069], [0.219, 1.119, 0.217], upright);
    b.box(beam, [x, y - 0.151, z + 0.55], [0.231, 0.241, 1.492], sillWood);
    b.rod(beam, [x, y - 0.954, z + 0.025], [x, y - 0.225, z + 0.959], 0.106, sillWood, 6);
  }
  for (const s of both) {
    b.box(beam, [s * (w * 0.5 - 0.059), y + 1.102, z + 0.534], [0.114, 0.131, 1.152], sillWood);
    for (let j = 0; j < 5; j++)
      b.box(
        beam,
        [s * (w * 0.5 - 0.059), y + 0.622, z + 0.074 + j * 0.214],
        [0.103, 0.867, 0.107],
        upright,
      );
  }
}

export function stationClock(b: Batch, x: number, y: number, z: number) {
  b.cyl(0x24282b, [x, y, z], 0.508, 0.197, 'z', metal, 40);
  b.cyl(0xfffdf3, [x, y, z + 0.102], 0.468, 0.018, 'z', matte, 40);
  for (let i = 0; i < 60; i++) {
    const a = (TAU * i) / 60;
    b.box(
      0x202023,
      [x + Math.sin(a) * 0.394, y + Math.cos(a) * 0.394, z + 0.121],
      [i % 5 ? 0.011 : 0.031, i % 5 ? 0.057 : 0.116, 0.013],
      matte,
      [0, 0, -a],
    );
  }
  for (const [a, d] of [
    [-0.83, 0.143],
    [0.979, 0.182],
    [2.98, 0.202],
  ])
    b.box(
      a > 2 ? 0xce161f : 0x151719,
      [x + Math.sin(a) * d, y + Math.cos(a) * d, z + 0.14],
      [a > 2 ? 0.015 : 0.049, d * 2.15, 0.016],
      matte,
      [0, 0, -a],
    );
  b.cyl(0xd11723, [x + 0.05, y - 0.303, z + 0.151], 0.036, 0.025, 'z', matte, 12);
}

function lodge(station: boolean) {
  const b = new Batch(),
    w = station ? 5.91 : 4.19,
    d = station ? 2.978 : 3.132,
    h = station ? 6.13 : 5.63;
  const color = station ? catalog.alpineStation.color : catalog.chalet.color;
  const dice = random(station ? 117 : 382);
  b.box(stone, [0, 0.349, 0], [2 * w + 0.104, 0.988, 2 * d + 0.088], brick);
  b.box(station ? color : 0xedd7b2, [0, 1.703, 0], [w * 2, 2.526, d * 2], plaster);
  b.box(color, [0, (h + 2.807) / 2, 0], [w * 2, h - 2.807, d * 2], station ? plaster : sillWood);
  if (!station)
    for (let i = 0; i < 14; i++) {
      b.box(color, [0, 2.914 + i * 0.204, 0], [w * 2 + 0.054, 0.187, d * 2 + 0.069], sillWood);
    }
  for (const s of both) {
    b.box(beam, [w * s, 2.929, 0], [0.159, 0.27, 2 * d + 0.318], sillWood);
    for (const f of both)
      b.box(beam, [w * s, (h + 2.845) * 0.5, f * d], [0.195, h - 2.744, 0.198], upright);
    b.stamp([0, 0, 0], s < 0 ? PI : 0, [1, 1, 1], () => {
      for (const x of station ? [-4.614, -2.414, 2.414, 4.614] : [-2.506, 2.506]) {
        casement(b, x, 1.628, d, !station, dice() < 0.7);
      }
      b.box(beam, [0, 1.259, d + 0.039], [1.675, 2.41, 0.185], upright);
      b.box(0x352a25, [0, 1.211, d + 0.158], [1.372, 2.31, 0.085], upright);
      b.box(0xe4c091, [0, 1.479, d + 0.208], [1.081, 1.312, 0.058], pane);
      b.box(beam, [0, 1.479, d + 0.258], [0.068, 1.38, 0.059], upright);
      b.box(0xb59058, [0.496, 1.009, d + 0.26], [0.247, 0.049, 0.107], metal);
      for (const f of both) {
        b.box(beam, [1.002 * f, 2.069, d + 0.161], [0.16, 0.411, 0.22], metal);
        b.box(0xffdf99, [1.002 * f, 2.041, d + 0.185], [0.193, 0.265, 0.215], warm);
      }
      b.box(0x9c9385, [0, 0.057, d + 0.286], [2.017, 0.139, 0.652], limestone);
      for (const x of station ? [-4.35, -1.45, 1.45, 4.35] : [-2.503, 0, 2.503])
        casement(b, x, station ? 4.65 : 4.27, d, true, dice() < 0.65);
      if (!station) balcony(b, 7.592, d, 2.921);
      else {
        b.box(0x1e344e, [0, 2.976, d + 0.143], [4.494, 0.773, 0.21]);
        b.plane(0xffffff, [0, 2.977, d + 0.261], 3.776, 0.63, lettering('Alp Grüm', '#fff'), [0, 0, 0]);
        b.box(beam, [0, 3.456, d + 1.034], [11.68, 0.176, 2.133], sillWood, [0.092, 0, 0]);
        b.round(0xedf2ff, [0, 3.602, d + 1.034], [11.756, 0.208, 2.232], 0.084, snowCap, [0.092, 0, 0]);
        for (const x of [-5.48, -1.36, 1.36, 5.48])
          b.rod(beam, [x, 2.448, d + 0.016], [x, 3.373, d + 1.377], 0.086, sillWood, 8);
      }
    });
    b.stamp([0, 0, 0], (s * PI) / 2, [1, 1, 1], () => {
      for (const x of [-1.471, 1.471]) {
        casement(b, x, 1.677, w, true, dice() < 0.46);
        casement(b, x, 4.333, w, true, dice() < 0.57);
      }
    });
  }
  const angle = station ? 0.328 : 0.431,
    peak = h + Math.tan(angle) * w;
  for (const f of both) {
    b.stamp([0, 0, 0], f > 0 ? 0 : PI, [1, 1, 1], () => {
      patch(b, station ? color : 0x864324, [
        [-w, h - 0.06, d],
        [w, h - 0.06, d],
        [0, peak + 0.036, d],
      ]);
      for (let i = 0; i < 9; i++) {
        const t = i / 10;
        b.box(
          beam,
          [0, h + 0.036 + t * (peak - h), d + 0.035],
          [w * 2 * (1 - t), 0.047, 0.07],
          sillWood,
        );
      }
      if (station) stationClock(b, 0, h + 0.728, d + 0.159);
      else casement(b, 0, h + 0.554, d + 0.104, false, true);
    });
    const e = w + 1.031,
      l = e / Math.cos(angle);
    b.stamp([(f * e) / 2, peak - (e * Math.tan(angle)) / 2, 0], [0, 0, -f * angle], [1, 1, 1], () => {
      b.box(beam, [0, 0.035, 0], [l + 0.101, 0.241, d * 2 + 2.423], sillWood);
      b.round(snow, [0, 0.311, 0], [l + 0.289, 0.418, d * 2 + 2.577], 0.19, snowCap);
      for (const k of both)
        b.box(0x85482a, [0, -0.116, k * (d + 1.071)], [l + 0.042, 0.27, 0.198], sillWood);
      for (let j = 0; j < 11; j++) {
        const z = ((j - 5) * (d + 1.125)) / 5;
        b.box(beam, [f * (l / 2 - 0.712), -0.153, z], [1.392, 0.23, 0.148], sillWood);
        if (dice() < 0.64)
          b.cyl(
            0xc9d9e3,
            [f * (l / 2 - 0.053), -0.156, z + 0.185],
            0.011,
            0.21 + dice() * 0.53,
            'y',
            snowCap,
            6,
            0.037,
          );
      }
    });
    b.cyl(0x47473e, [f * (e - 0.02), h - 0.378, 0], 0.078, 2 * d + 2.376, 'z', metal, 10);
    b.cyl(0x444349, [f * (w + 0.118), h * 0.5, d - 0.346], 0.079, h, 'y', metal, 10);
  }
  b.round(snow, [0, peak + 0.287, 0], [0.526, 0.394, d * 2 + 2.513], 0.16, snowCap);
  const stack = peak + 0.967;
  b.box(0x927966, [-1.923, stack - 1.153, -1.035], [0.721, 2.325, 0.974], brick);
  b.box(0x463c36, [-1.923, stack, -1.035], [0.975, 0.136, 1.171], metal);
  b.round(snow, [-1.923, stack + 0.131, -1.035], [1.005, 0.173, 1.211], 0.084, snowCap);
  for (const s of both)
    b.cyl(0x53463f, [-1.923, stack + 0.23, -1.035 + s * 0.242], 0.142, 0.492, 'y', metal, 14);
  const group = b.build(new T.Group(), station ? 'Alp Grüm station' : 'Engadin chalet');
  // Smoke from one of the two pots, and loose snow that gusts take off the ridge
  const ridge = Array.from({ length: 90 }, (_, i) => [(dice() - 0.35) * w * 0.9, peak + 0.45 - dice() * 0.25, ((i + dice()) / 90 - 0.5) * (d * 2 + 2.4), 2.5 + dice() * 4]);
  for (const p of ridge) p[1] -= Math.abs(p[0]) * Math.tan(angle);
  group.userData.vents = [
    { smoke: [-1.923, stack + 0.5, -0.793], size: 0.62, height: 5.4, drift: 3.4, seconds: 8 },
    { falling: ridge, name: 'Loose snow', size: 0.11, seconds: 5, drift: 8.5, gusts: 1, color: 0xffffff },
  ] satisfies Vent[];
  return group;
}
export const chalet = () => lodge(false);
export const alpineStation = () => lodge(true);
