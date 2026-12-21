import * as T from 'three';
import { Batch, Surface, matte, metal, satin, warm, texture, random, type V } from '../render/kit.ts';

// A single folded sheet. Draw the printing at texture resolution so the
// columns fade into the paper at platform distance rather than sparkling.
function newsprint() {
  const map = texture(320, 448, (c) => {
    const r = random(513);
    c.fillStyle = '#efe5ca';
    c.fillRect(0, 0, 320, 448);
    c.fillStyle = '#423b32';
    c.textAlign = 'center';
    c.font = 'bold 26px Georgia, serif';
    c.fillText('Falkenrieder Zeitung', 160, 31, 291);
    c.fillRect(10, 36, 300, 3);
    c.fillRect(10, 42, 300, 1);
    c.font = 'bold 15px Georgia, serif';
    c.fillText('Der neue Fahrplan', 84, 60, 146);
    c.fillText('Aus der Region', 160, 249, 230);
    c.fillRect(10, 255, 300, 1);
    for (let i = 0; i < 6; i++) {
      const x = 11 + i * 50;
      for (let y = 264; y < 440; y += 4) {
        c.fillStyle = r() < 0.5 ? '#716554' : '#988a76';
        c.fillRect(x, y, 44 * r() ** 0.13, 1.9);
      }
      for (let y = i < 3 ? 66 : 48; y < 214; y += 4) {
        if (i === 1 && y > 128 && y < 181) continue;
        c.fillStyle = r() < 0.5 ? '#716554' : '#988a76';
        c.fillRect(x, y, 44 * r() ** 0.13, 1.9);
      }
    }
    c.fillStyle = '#635845';
    c.fillRect(60, 129, 46, 50);
    c.fillStyle = '#ad9e7f';
    c.fillRect(64, 132, 38, 19);
    c.fillRect(136, 0, 3, 224);
    c.fillStyle = '#fbf4df';
    c.fillRect(139, 0, 5, 224);
  });
  return new T.MeshStandardMaterial({ map, roughness: 0.98 });
}
let ink: T.MeshStandardMaterial | undefined;
export function newspaper(b: Batch, skin: number) {
  const sheet = new Surface();
  const folds = [
    [-0.199, 0.295],
    [-0.162, 0.302],
    [-0.026, 0.336],
    [-0.018, 0.334],
    [0.148, 0.3],
    [0.204, 0.294],
  ];
  // Wind the inside outwards and give it a separate, readable back page.
  for (const back of [false, true])
    for (let i = 0; i < folds.length; i++) {
      const [x, z] = folds[back ? folds.length - 1 - i : i];
      for (let j = 0; j < 3; j++) {
        const v = j * 0.5;
        sheet.points.push(x, 1.046 + v * 0.283 + x * 0.035, z + v * 0.151 - 0.039 + 0.018 * v ** 2);
        const u = (x + 0.199) / 0.403;
        sheet.uv.push(back ? 1 - u : u, (v + (back ? 0 : 1)) * 0.5);
        const n = (i + (back ? folds.length : 0)) * 3 + j;
        if (j < 2 && i < folds.length - 1) sheet.indexes.push(n, n + 3, n + 1, n + 1, n + 3, n + 4);
      }
    }
  b.add(sheet.data(), 0xffffff, [0, 0, 0], [1, 1, 1], (ink ??= newsprint()));
  for (const s of [-1, 1]) {
    b.ball(skin, [s * 0.18, 1.126, 0.285], [0.039, 0.044, 0.036], matte, [0, 0.15, 0.12 * s]);
    for (let i = 0; i < 4; i++) {
      const h = 1.145 - 0.014 * i;
      b.ball(
        skin,
        [s * (0.169 + 0.004 * i), h + s * 0.006, 0.321 - 0.008 * i],
        [0.037 - i * 0.002, 0.012, 0.014],
        matte,
        [0.36, 0.1 * s, -0.17 * s],
      );
    }
    b.ball(skin, [s * 0.155, 1.158, 0.297], [0.026, 0.041, 0.013], matte, [0.33, 0, 0.53 * s]);
  }
}

export function walkingStick(b: Batch, [x, y, z]: V) {
  const wood = 0x61351b;
  b.rod(wood, [x, y - 0.08, z + 0.012], [x - 0.027, 0.03, z + 0.141], 0.014, satin, 12);
  b.pipe(
    wood,
    [
      [x, y - 0.11, z + 0.017],
      [x, y - 0.067, z + 0.014],
      [x, y - 0.065, z - 0.034],
      [x, y - 0.081, z - 0.086],
      [x, y - 0.122, z - 0.068],
    ],
    0.015,
    satin,
  );
  b.cyl(0xb28949, [x, y - 0.126, z + 0.019], 0.016, 0.031, 'y', metal);
  b.cyl(0x291e1a, [x - 0.027, 0.022, z + 0.141], 0.016, 0.041);
}

export function handLamp(b: Batch, [x, y, z]: V) {
  const red = 0x9d2215,
    black = 0x222326;
  b.stamp([x, y - 0.262, z + 0.01], 0.34, [1, 1, 1], () => {
    b.pipe(
      black,
      [
        [0, 0.054, -0.081],
        [0, 0.163, -0.076],
        [0, 0.195, -0.031],
        [0, 0.195, 0.031],
        [0, 0.163, 0.076],
        [0, 0.054, 0.081],
      ],
      0.006,
      satin,
    );
    b.cyl(red, [0, -0.077, 0], 0.085, 0.057, 'y', satin, 18, 0.068);
    b.cyl(black, [0, -0.108, 0], 0.087, 0.012, 'y', satin);
    b.cyl(0xffcc66, [0, 0.004, 0], 0.052, 0.101, 'y', warm);
    b.cyl(red, [0, 0.066, 0], 0.082, 0.04, 'y', satin, 18, 0.047);
    b.cyl(black, [0, 0.089, 0], 0.041, 0.033, 'y', satin);
    for (const dy of [-0.045, 0.025, 0.048]) b.ring(black, [0, dy, 0], 0.065, 0.0035, 'y', satin, 16);
    for (const side of [-1, 1]) {
      b.rod(red, [0, -0.072, 0.075 * side], [0, 0.064, 0.082 * side], 0.012, satin);
      for (const front of [-1, 1])
        b.rod(
          black,
          [0.046 * front, -0.054, 0.046 * side],
          [0.046 * front, 0.052, 0.046 * side],
          0.0035,
          satin,
        );
    }
  });
}
