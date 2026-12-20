import * as T from 'three';
import { catalog } from '../railway/catalog.ts';
import { Batch, PI, lettering, numberPlate, random, texture, type V } from '../render/kit.ts';
import { roof, roofEnd, rivets } from './parts.ts';
import { brass, black, blued, bright, casting, iron, sides, steel } from './finishes.ts';

// Grain is generated once. Long grain follows each plank's local UVs.
function planks() {
  const rn = random(426);
  const wood = texture(512, 128, (c) => {
    c.fillStyle = '#eddac4';
    c.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 491; i++) {
      const y = rn() * 128,
        x = rn() * 530 - 156;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + rn() * 47, y + 5 - rn() * 10, x + rn() * 320, y + rn() * 5);
      c.lineWidth = 0.2 + rn() * 1.27;
      c.strokeStyle = rn() > 0.32 ? 'rgba(75,41,12,.23)' : 'rgba(255,255,255,.55)';
      c.stroke();
    }
    const edge = c.createLinearGradient(0, 0, 0, 128);
    edge.addColorStop(0, 'rgba(23,9,3,.57)');
    edge.addColorStop(0.14, 'rgba(53,25,11,.17)');
    edge.addColorStop(0.86, 'rgba(255,214,162,.15)');
    edge.addColorStop(0.97, 'rgba(255,214,162,.45)');
    edge.addColorStop(1, 'rgba(23,9,3,.59)');
    c.fillStyle = edge;
    c.fillRect(0, 0, 512, 128);
  });
  return new T.MeshStandardMaterial({
    map: wood,
    bumpMap: wood,
    bumpScale: 0.073,
    roughness: 0.71,
    vertexColors: true,
  });
}

export function boxcar(b: Batch) {
  const boards = [0x94492f, 0x964b31, catalog.van.color, 0x87432c, 0x82412c],
    rib = 0x43312b;
  b.box(0x261d17, [0, 2.597, 0], [8.216, 2.574, 2.603], casting);
  const rng = random(803),
    wood = planks();
  const plank = () => boards[Math.floor(rng() * boards.length)];
  for (const s of sides) {
    for (let i = 0; i < 16; i++) {
      const y = 1.392 + i * 0.164;
      b.box(plank(), [0, y, s * 1.319], [8.235, 0.156, 0.064], wood);
      b.box(plank(), [s * 4.12, y, 0], [0.073, 0.156, 2.626], wood);
      b.box(plank(), [0, y, s * 1.4], [2.726, 0.156, 0.123], wood);
    }
    for (const x of [-4.071, -2.678, -1.333, 1.333, 2.678, 4.071]) {
      b.box(rib, [x, 2.61, s * 1.406], [0.143, 2.629, 0.061], casting);
      b.box(0x554038, [x, 2.61, s * 1.473], [0.046, 2.629, 0.108], blued);
      rivets(b, [x - 0.052, 1.419, s * 1.441], [0, 0.278, 0], 9, 'z', s, 0x8c7c69, 0.018, bright);
      for (const y of [1.451, 3.737]) {
        b.box(rib, [x, y, s * 1.531], [0.204, 0.223, 0.026], blued);
        for (const k of sides)
          rivets(
            b,
            [x - 0.062, y + 0.059 * k, s * 1.546],
            [0.124, 0, 0],
            2,
            'z',
            s,
            0x8d765b,
            0.023,
            bright,
          );
      }
    }
    for (const f of sides) {
      const x = f * 3.366;
      b.box(rib, [x, 2.598, s * 1.381], [0.118, 2.807, 0.052], casting, [0, 0, f * -0.496]);
      rivets(b, [x - f * 0.59, 1.487, s * 1.415], [f * 0.118, 0.221, 0], 11, 'z', s, 0x745a4b, 0.021);
      b.box(rib, [s * 4.177, 2.619, f * 1.254], [0.097, 2.64, 0.132], blued);
      b.box(rib, [s * 4.181, 2.619, f * 0.503], [0.078, 2.64, 0.091], blued);
      b.box(rib, [0, f > 0 ? 3.856 : 1.381, s * 1.496], [5.876, 0.107, 0.079], blued);
      // Adjustable vents on both sides, with louvers and a rain hood.
      b.box(0x33231b, [f * 2.013, 3.455, s * 1.383], [0.914, 0.526, 0.052], casting);
      b.box(0x231813, [f * 2.013, 3.455, s * 1.418], [0.742, 0.416, 0.042], blued);
      for (let j = 0; j < 5; j++)
        b.box(0x794832, [f * 2.013, 3.293 + j * 0.084, s * 1.469], [0.751, 0.038, 0.129], wood, [
          s * 0.37,
          0,
          0,
        ]);
      b.box(rib, [f * 2.013, 3.762, s * 1.451], [1.062, 0.056, 0.241], blued, [-0.14 * s, 0, 0]);
      b.box(iron, [f * 1.132, 3.826, s * 1.562], [0.19, 0.233, 0.038], blued);
      b.cyl(0x776b59, [f * 1.132, 3.854, s * 1.59], 0.064, 0.049, 'z', bright, 16);
      b.rod(iron, [f * 4.017, 1.196, s * 1.36], [f * 4.017, 0.666, s * 1.443], 0.031, blued);
      b.rod(iron, [f * 3.58, 1.196, s * 1.36], [f * 3.58, 0.666, s * 1.443], 0.031, blued);
      b.box(iron, [f * 3.797, 0.671, s * 1.463], [0.573, 0.054, 0.184], casting);
      b.pipe(
        0x908168,
        [
          [f * 3.879, 1.533, s * 1.415],
          [f * 3.879, 1.546, s * 1.501],
          [f * 3.879, 2.124, s * 1.501],
          [f * 3.879, 2.137, s * 1.415],
        ],
        0.02,
        bright,
      );
    }
    b.box(0x453531, [0, 2.599, s * 1.48], [0.096, 2.43, 0.05], casting);
    b.box(iron, [0.895, 2.223, s * 1.49], [0.221, 0.393, 0.068], blued);
    b.cyl(steel, [0.914, 2.37, s * 1.543], 0.028, 0.535, 'y', bright);
    b.box(steel, [1.112, 2.098, s * 1.57], [0.541, 0.056, 0.045], bright);
    b.cyl(brass, [0.914, 2.09, s * 1.592], 0.052, 0.049, 'z', bright, 8);
    b.pipe(
      iron,
      [
        [-1.059, 2.068, s * 1.455],
        [-1.056, 2.082, s * 1.535],
        [-1.056, 2.433, s * 1.535],
        [-1.059, 2.452, s * 1.455],
      ],
      0.029,
      blued,
    );
    const turn: V = [0, s < 0 ? PI : 0, 0];
    for (const [text, x, y, w, h] of [
      ['MÜNCHEN', -2, 2.738, 0.952, 0.198],
      [catalog.van.number, -2, 2.417, 0.79, 0.263],
      ['K.Bay.Sts.B.', -2, 2.138, 0.855, 0.147],
      ['Ladegew.  15 000 kg', 2, 2.201, 1.029, 0.132],
      ['Bodenfl.   21,3 m²', 2, 1.976, 0.934, 0.131],
      ['Tara    8 930 kg', 2, 1.767, 0.869, 0.126],
    ] as const)
      b.plane(
        0xffffff,
        [x, y, s * 1.361],
        w,
        h,
        text === catalog.van.number ? numberPlate(text, '#fae2ba') : lettering(text, '#fae2ba'),
        turn,
      );
    b.box(black, [-1.98, 1.699, s * 1.37], [0.732, 0.385, 0.039], casting);
    b.plane(
      0xffffff,
      [-1.98, 1.702, s * 1.396],
      0.662,
      0.326,
      lettering('G 10', '#e6d3ac', '#332f26'),
      turn,
    );
    roofEnd(b, 4.095 * s, 3.922, 2.722, 0.269, 0x553a2a);
  }
  roof(b, 0, 3.893, 8.643, 3.118, 0.301, 0x756859);
  for (let i = -3; i <= 3; i++) {
    const path: V[] = [];
    for (let j = -10; j <= 10; j++)
      path.push([i * 1.052, 3.975 + 0.301 * (1 - (j / 10) ** 2), j * 0.155]);
    b.pipe(0x766751, path, 0.015, casting);
  }
}
