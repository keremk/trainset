import { catalog } from '../railway/catalog.ts';
import { Batch, PI, TAU, lettering, numberPlate, type V } from '../render/kit.ts';
import {
  brass,
  black,
  blued,
  bright,
  casting,
  copper,
  iron,
  lining,
  nickel,
  paint,
  sides,
  soot,
  steel,
} from './finishes.ts';
import { turned, rivets } from './parts.ts';

const vermilion = catalog.tank.color,
  straps = 0x43332a,
  cap = 0x8c321f,
  axis = 2.649,
  R = 1.264;

// Model the dished ends and straight shell as one turned piece for an unbroken highlight.
function shell(b: Batch) {
  const end: number[][] = [];
  for (let i = 0; i < 14; i++) {
    const a = (PI * 0.5 * i) / 13;
    end.push([3.418 + 0.52 * Math.sin(a), R * Math.cos(a)]);
  }
  turned(
    b,
    vermilion,
    [0, axis, 0],
    [...end.map(([x, r]) => [-x, r]).reverse(), ...end],
    'x',
    paint,
    72,
  );
  for (const s of sides) {
    const seam = s * 3.426;
    b.ring(cap, [seam, axis, 0], R, 0.019, 'x', lining, 64);
    b.ring(0xb5522d, [seam - 0.071 * s, axis, 0], R, 0.008, 'x', paint, 64);
    b.cyl(cap, [s * 1.287, axis, 0], R + 0.008, 0.051, 'x', paint, 72);
    b.ring(0x753120, [s * 1.287, axis, 0], R + 0.007, 0.011, 'x', casting, 72);
    for (let i = 0; i < 52; i++) {
      const a = (i * TAU) / 52;
      b.stone(
        0x99381f,
        [s * 3.385, axis + Math.sin(a) * R, Math.cos(a) * R],
        [0.016, 0.016, 0.016],
        lining,
      );
    }
    // Cradles, tension straps, tensioning nuts and clamps.
    const x = s * 2.451;
    b.round(iron, [x, 1.426, 0], [0.672, 0.276, 2.127], 0.047, casting);
    b.cyl(straps, [x, axis, 0], R + 0.021, 0.072, 'x', blued, 72);
    for (const f of sides) {
      b.ring(0x886553, [x + 0.033 * f, axis, 0], R + 0.019, 0.006, 'x', bright, 60);
      b.box(soot, [x, 1.636, f * 0.787], [0.615, 0.229, 0.77], casting, [-0.62 * f, 0, 0]);
      b.box(iron, [x, 1.439, f * 1.166], [0.37, 0.158, 0.281], casting);
      b.cyl(steel, [x, 1.828, f * 1.207], 0.026, 0.939, 'y', bright, 10);
      b.cyl(iron, [x, 2.211, f * 1.207], 0.066, 0.111, 'y', blued, 8);
      for (const h of [1.525, 1.593]) b.cyl(0x887d63, [x, h, f * 1.207], 0.057, 0.069, 'y', bright, 6);
      b.cyl(0x685748, [x, 1.454, f * 1.312], 0.047, 0.042, 'z', bright, 6);
    }
  }
}

function catwalk(b: Batch) {
  for (const s of sides) {
    for (let i = -2; i <= 2; i++) {
      const x = 0.841 * i;
      b.box(iron, [x, 3.966, s * 0.597], [0.067, 0.064, 0.827], blued);
      b.rod(iron, [x, 3.999, s * 0.914], [x, 3.664, s * 0.58], 0.031, blued, 8);
      b.cyl(iron, [x, 4.307, s * 0.923], 0.022, 0.706, 'y', blued, 10);
      b.cyl(0x746352, [x, 4.061, s * 0.923], 0.038, 0.106, 'y', bright, 8);
      b.cyl(iron, [x, 4.648, s * 0.923], 0.034, 0.046, 'y', blued, 10);
    }
    for (let j = 0; j < 4; j++)
      b.round(
        j % 2 ? 0x5c4c3b : 0x705644,
        [0, 4.025, s * (0.528 + j * 0.103)],
        [3.607, 0.039, 0.096],
        0.007,
        casting,
      );
    for (const h of [4.354, 4.65]) {
      b.cyl(0x382f28, [0, h, s * 0.923], h > 4.5 ? 0.025 : 0.017, 3.442, 'x', blued, 10);
      b.cyl(iron, [s * 1.684, h, 0], 0.021, 1.858, 'z', blued, 10);
    }
    const ladderX = 1.126;
    for (const t of sides) {
      const x = ladderX + t * 0.255;
      const path: V[] = [
        [x, 0.856, s * 1.388],
        [x, 1.268, s * 1.435],
        [x, 2.747, s * 1.443],
        [x, 3.284, s * 1.364],
        [x, 3.698, s * 1.155],
        [x, 4.011, s * 0.974],
        [x, 4.36, s * 0.924],
      ];
      b.pipe(0x332a24, path, 0.027, blued);
      for (const y of [1.182, 2.384, 2.937]) {
        b.cyl(iron, [x, y, s * 1.346], 0.023, 0.196, 'z', blued, 8);
        b.cyl(0x877466, [x, y, s * 1.452], 0.027, 0.049, 'z', bright, 6);
      }
    }
    for (let j = 0; j < 13; j++) {
      const y = 1.018 + j * 0.257;
      const z = 1.437 - 0.456 * Math.min(1, Math.max(0, (y - 2.798) / 1.175) ** 1.72);
      b.cyl(0x564f45, [ladderX, y, s * z], 0.021, 0.535, 'x', bright, 8);
    }
  }
  turned(
    b,
    cap,
    [0, 3.859, 0],
    [
      [0, 0.61],
      [0.076, 0.563],
      [0.123, 0.443],
      [0.423, 0.443],
      [0.442, 0.52],
      [0.487, 0.524],
      [0.516, 0.466],
      [0.534, 0],
    ],
    'y',
    paint,
    44,
  );
  b.ring(iron, [0, 4.297, 0], 0.49, 0.029, 'y', blued, 40);
  b.cyl(0xa84626, [0, 4.38, 0], 0.462, 0.063, 'y', paint, 36);
  b.cyl(0x732f1e, [0, 4.426, 0], 0.121, 0.048, 'y', casting);
  b.pipe(
    iron,
    [
      [-0.161, 4.412, 0],
      [-0.141, 4.514, 0],
      [0.141, 4.514, 0],
      [0.161, 4.412, 0],
    ],
    0.023,
    blued,
  );
  for (let i = 0; i < 12; i++) {
    const x = 0.478 * Math.cos((i * PI) / 6),
      z = 0.478 * Math.sin((i * PI) / 6);
    b.cyl(steel, [x, 4.351, z], 0.031, 0.066, 'y', bright, 6);
  }
  b.cyl(soot, [-0.818, 4.068, 0], 0.091, 0.393, 'y', blued);
  b.cyl(brass, [-0.818, 4.283, 0], 0.146, 0.092, 'y', bright);
}

function discharge(b: Batch) {
  for (const s of sides) {
    const z = 1.371 * s;
    b.cyl(0x3e322c, [-0.291, 0.772, 0.675 * s], 0.074, 1.398, 'z', blued, 16);
    for (const f of [1.083, 1.297]) {
      b.cyl(iron, [-0.291, 0.772, f * s], 0.135, 0.069, 'z', casting, 16);
      for (let j = 0; j < 6; j++) {
        const a = (TAU * j) / 6;
        b.cyl(
          steel,
          [-0.291 + Math.sin(a) * 0.108, 0.772 + Math.cos(a) * 0.108, (f + 0.04) * s],
          0.014,
          0.042,
          'z',
          bright,
          6,
        );
      }
    }
    b.cyl(0x74604b, [-0.291, 0.772, z], 0.089, 0.061, 'z', bright, 12);
    b.cyl(iron, [-0.291, 0.882, 1.14 * s], 0.039, 0.241, 'y', blued, 8);
    b.box(cap, [-0.173, 1.008, 1.14 * s], [0.307, 0.043, 0.037], paint);
    b.box(soot, [-3.453, 1.797, z], [1.113, 0.705, 0.067], casting);
    b.box(0x312c29, [-3.457, 1.797, 1.413 * s], [1.047, 0.68, 0.027], blued);
    const turn: V = [0, s < 0 ? PI : 0, 0];
    b.plane(
      0xffffff,
      [-3.453, 1.797, 1.432 * s],
      1.006,
      0.637,
      numberPlate(catalog.tank.number, '#efddba', '#211f1a'),
      turn,
    );
    b.plane(
      0xffffff,
      [-3.445, 1.547, 1.441 * s],
      0.75,
      0.095,
      lettering('18,6 t     22 000 l', '#eadbbd'),
      turn,
    );
    b.plane(
      0xffffff,
      [-2.971, 2.488, 1.266 * s],
      0.718,
      0.114,
      lettering('K.Bay.Sts.B.', '#f2d9a1', '', 'bold', true),
      turn,
    );
    b.plane(0xffffff, [-2.971, 2.359, 1.241 * s], 0.611, 0.094, lettering('NÜRNBERG', '#f2d9a1'), turn);
    rivets(b, [-3.959, 1.468, s * 1.407], [0.168, 0, 0], 7, 'z', s, nickel, 0.013);
    b.cyl(iron, [3.931, 1.721, s * 1.083], 0.029, 0.882, 'y', blued);
    b.cyl(iron, [4.098, 1.778, s * 1.086], 0.026, 1.061, 'y', blued);
    if (s > 0) b.cyl(iron, [4.1, 2.308, 0], 0.026, 2.232, 'z', blued);
    if (s > 0) b.cyl(iron, [4.1, 1.951, 0], 0.019, 2.232, 'z', blued);
    b.rod(black, [3.925, 2.179, s * 1.083], [4.098, 2.295, s * 1.083], 0.028, blued);
    b.cyl(copper, [3.892, 2.65, s * 0.174], 0.026, 0.134, 'x', bright, 8);
  }
}

export function tanker(b: Batch) {
  shell(b);
  catwalk(b);
  discharge(b);
}
