import * as T from 'three';
import {
  Batch,
  PI,
  clamp,
  matte,
  metal,
  satin,
  shadow,
  texture,
  random,
  type V,
} from '../render/kit.ts';
import type { Figure } from '../railway/figures.ts';
import { facing, loft, patch, type Section } from './sculpt.ts';
import { frontOf, shirtFront } from './tailoring.ts';
import { armPose, legPose, type Arm } from './poses.ts';
import { head } from './faces.ts';
import { handLamp, newspaper, walkingStick } from './props.ts';

const leather = 0x39271e,
  sole = 0x221b18,
  ivory = 0xf9eed6,
  gilt = 0xe0aa51;
// Low-contrast broadcloth gathers. Model the silhouette, let one small
// mipmapped cloth map carry the weave, centre seam and softer folds.
const broadcloth = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.92,
  map: texture(512, 320, (c) => {
    const r = random(938);
    c.fillStyle = '#f7f6f2';
    c.fillRect(0, 0, 512, 320);
    for (let i = 0; i < 320; i++) {
      c.fillStyle = 'rgba(65,49,32,' + (0.008 + r() * 0.046) + ')';
      c.fillRect(0, i, 512, 0.85);
    }
    for (const x of [1, 135, 253, 377, 511]) {
      c.fillStyle = '#251c163a';
      c.fillRect(x - 1, 0, 2, 320);
      c.fillStyle = '#ffffff';
      c.fillRect(x + 1, 0, 1.5, 320);
    }
    for (let i = 0; i < 60; i++) {
      const side = i % 2 ? 1 : -1;
      const x = r() < 0.5 ? 128 : 384,
        y = 57 + r() * 201;
      c.save();
      c.translate(x + side * r() * 19, y);
      c.rotate(side * (r() - 0.53) * 0.92);
      c.scale(14 + r() * 56, 1 + r() * 6);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, '#2d1f1641');
      g.addColorStop(1, '#2d1f1600');
      c.fillStyle = g;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    c.fillStyle = '#412d254a';
    for (let i = 0; i < 256; i++) c.fillRect(i * 2, 316, 1, 0.96);
  }),
});
// Legs and arms that swing when the figure walks
type Limb = (joint: 'hip' | 'arm', side: number, at: V, draw: () => void) => void;
const standing: Limb = (_joint, _side, _at, draw) => draw();
export function legs(b: Batch, figure: Figure, limb = standing) {
  const { trousers, skin, skirt } = figure;
  for (const s of [-1, 1]) limb('hip', s, [0.06 * s, 0.9, 0], () => leg(s));
  function leg(s: number) {
    const { x, z, knee, bend, toe } = legPose(figure, s);
    const foot: Section[] = [
      [0.004, 0.01, 0.03, x, z + 0.032],
      [0.005, 0.064, 0.143, x, z + 0.056],
      [0.024, 0.068, 0.146, x, z + 0.058],
      [0.036, 0.067, 0.145, x, z + 0.059],
      [0.062, 0.065, 0.132, x, z + 0.053],
      [0.076, 0.063, 0.099, x, z + 0.029],
      [0.102, 0.056, 0.073, x, z],
      [0.145, 0.052, 0.059, x, z - 0.006],
      [0.15, 0.016, 0.026, x, z],
    ];
    const toeOut = (p: T.Vector3) => {
      p.x += toe * (p.z - z);
      p.y += 0.008 * Math.max((p.z - z - 0.108) * 12, 0) ** 2;
    };
    loft(b, sole, foot.slice(0, 4), 16, matte, toeOut);
    loft(b, leather, foot.slice(3), 16, satin, toeOut);
    for (let i = 0; i < 3; i++)
      b.rod(
        0x281a16,
        [x - 0.022 + toe * (0.112 - i * 0.019), 0.073 + i * 0.01, z + 0.112 - i * 0.019],
        [x + 0.022 + toe * (0.112 - i * 0.019), 0.073 + i * 0.01, z + 0.112 - i * 0.019],
        0.003,
        matte,
        5,
      );
    if (skirt) {
      loft(
        b,
        skin,
        [
          [0.089, 0.035, 0.04, x, z],
          [0.206, 0.039, 0.043, x, z],
          [0.359, 0.056, 0.066, (x + knee) / 2, z * 0.8 - 0.022 + bend * 0.6],
          [0.55, 0.059, 0.067, knee, z * 0.55 + bend],
        ],
        12,
      );
      return;
    }
    loft(
      b,
      trousers,
      [
        [0.098, 0.046, 0.048, x, z],
        [0.096, 0.076, 0.083, x, z],
        [0.117, 0.077, 0.085, x, z],
        [0.139, 0.073, 0.082, x, z - 0.005],
        [0.159, 0.078, 0.091, x, z],
        [0.19, 0.071, 0.074, x, z - 0.006],
        [0.253, 0.072, 0.077, x * 0.8 + knee * 0.2, z * 0.84],
        [0.364, 0.075, 0.087, x * 0.44 + knee * 0.56, z * 0.73 - 0.011],
        [0.443, 0.078, 0.086, x * 0.14 + knee * 0.86, z * 0.59 + 0.008],
        [0.47, 0.077, 0.089, knee, z * 0.56 + 0.012],
        [0.494, 0.081, 0.094, knee, z * 0.51 + 0.015],
        [0.536, 0.081, 0.093, knee, z * 0.45 + 0.018],
        [0.627, 0.087, 0.096, knee * 0.63 + 0.031 * s, z * 0.29 + 0.006],
        [0.721, 0.083, 0.092, 0.084 * s, z * 0.11],
        [0.802, 0.078, 0.093, 0.074 * s, z * 0.041],
        [0.914, 0.071, 0.085, 0.062 * s, 0],
        [0.946, 0.062, 0.069, 0.053 * s, 0],
      ],
      16,
      matte,
      (p, a, i) => {
        const fold = i < 6 ? 0.009 : i > 7 && i < 12 ? 0.006 : 0.001;
        p.z += bend * Math.max(0, 1 - Math.abs(p.y - 0.49) / 0.369);
        p.y += fold * Math.sin(2 * a + 0.41 * i + s);
        p.z += 0.008 * Math.cos(a) ** 13 + 0.003 * Math.cos(4 * a + 0.24 * i);
        p.x += 0.004 * Math.sin(5 * a - 0.31 * i);
      },
    );
  }
  if (skirt)
    loft(
      b,
      trousers,
      [
        [0.328, 0.02, 0.02],
        [0.323, 0.261, 0.203],
        [0.35, 0.258, 0.2],
        [0.548, 0.222, 0.177],
        [0.774, 0.178, 0.134],
        [0.891, 0.152, 0.117],
        [0.962, 0.126, 0.103],
      ],
      40,
      matte,
      (p, a, i) => {
        const gather = Math.cos(14 * a) * Math.max(0, 1 - i * 0.15);
        p.x *= 1 + 0.066 * gather;
        p.z *= 1 + 0.073 * gather;
        p.y += 0.009 * Math.sin(a * 3);
      },
    );
}

function jacket(b: Batch, { model, coat, skirt: woman }: Figure) {
  const formal = model === 'master',
    porter = model === 'porter';
  const edge = formal ? 0x162944 : porter ? 0x253448 : woman ? 0x952615 : 0x63391f;
  const hem = porter ? 0.852 : woman ? 0.846 : formal ? 0.795 : 0.732;
  const placket: V[] = [];
  const torso = loft(
    b,
    coat,
    [
      [hem + 0.004, 0.07, 0.07],
      [hem, 0.206, 0.158],
      [hem + 0.021, 0.205, 0.157],
      [0.939, 0.19, 0.139],
      [1.026, 0.167, 0.122],
      [1.087, 0.164, 0.123],
      [1.132, 0.17, 0.13],
      [1.223, 0.178, 0.135, 0, 0.005],
      [1.322, 0.182, 0.137, 0, 0.008],
      [1.398, 0.182, 0.125, 0, 0.011],
      [1.439, 0.187, 0.109, 0, 0.009],
      [1.471, 0.134, 0.09, 0, 0.008],
      [1.486, 0.094, 0.083, 0, 0.012],
      [1.498, 0.087, 0.085, 0, 0.013],
      [1.501, 0.083, 0.082, 0, 0.013],
      [1.5, 0.068, 0.069, 0, 0.013],
      [1.499, 0, 0, 0, 0.014],
    ],
    32,
    broadcloth,
    (p, a, i) => {
      // The pressed stand around the back of the neck holds its shape.
      // Fade the loose folds out across the shoulders and open the front.
      const loose = clamp((12 - i) / 3);
      const tuck = loose * (0.005 * Math.sin(a * 9 + i * 0.346) + 0.002 * Math.cos(5 * a - i * 0.6));
      p.x += Math.sin(a) * (tuck + (i < 4 ? 0.009 : 0));
      p.z += Math.cos(a) * (tuck + (i < 4 ? 0.006 : 0));
      p.y += loose * (0.008 * Math.sin(a * 3) + 0.004 * Math.sin(a * 6 + i * 0.26));
      if (i >= 12) {
        const opening = Math.exp(-2 * a * a);
        p.y -= (i === 12 ? 0.006 : 0.016) * opening;
        p.z -= 0.01 * opening;
      }
      if (i < 3) p.y += 0.036 * Math.exp(-32 * a * a);
      if (woman) {
        p.x *= 1 - 0.075 * loose;
        p.z += 0.02 * Math.exp(-((p.y - 1.25) ** 2) / 0.013) * Math.cos(a);
      }
      if (a === 0 && i >= 2 && i <= 8) placket.push([-0.011, p.y, p.z + 0.001]);
    },
  );
  // The head and neck share one surface that runs inside this band.
  const neckband = loft(
    b,
    ivory,
    [
      [1.44, 0.092, 0.098, 0, 0.014],
      [1.485, 0.081, 0.083, 0, 0.013],
      [1.514, 0.071, 0.074, 0, 0.013],
      [1.518, 0.068, 0.071, 0, 0.013],
      [1.518, 0.05, 0.05, 0, 0.018],
    ],
    24,
    matte,
    (p, a, i) => {
      if (i >= 2) p.y -= 0.021 * Math.exp(-4 * a * a);
    },
  );
  const tie = porter ? 0xb1311d : woman ? 0xf9e4b7 : formal ? 0x211c22 : 0x763222;
  const depthAt = frontOf(torso, neckband);
  const { opening, shirt, lapels, collars, blade, knot } = shirtFront(depthAt, woman);
  facing(b, 0xe9dbc2, shirt);
  for (const lapel of lapels) {
    facing(b, coat, lapel);
    for (let i = 1; i < lapel.edge.length; i++)
      b.rod(edge, lapel.edge[i - 1], lapel.edge[i], 0.003, matte, 5);
  }
  for (const collar of collars) facing(b, ivory, collar);
  facing(b, tie, blade);
  facing(b, tie, knot);
  for (const s of [-1, 1]) {
    if (formal || porter) {
      const height = porter && s < 0 ? 1.462 : 1.466;
      b.box(edge, [s * 0.156, height, 0.009], [0.105, 0.019, 0.071], matte, [0, 0, -s * 0.369]);
      if (formal)
        for (const z of [-0.027, 0.041])
          b.rod(gilt, [s * 0.106, 1.494, z], [s * 0.207, 1.456, z], 0.005, metal);
    }
    // Shaped pocket welts on both sides of the jacket.
    patch(b, coat, [
      [s * 0.059, 1.01, 0.134],
      [s * 0.105, 1, 0.119],
      [s * 0.11, 0.959, 0.131],
      [s * 0.06, 0.97, 0.149],
    ]);
    patch(b, coat, [
      [s * 0.105, 1, 0.119],
      [s * 0.153, 0.986, 0.088],
      [s * 0.158, 0.945, 0.099],
      [s * 0.11, 0.959, 0.131],
    ]);
    b.pipe(
      edge,
      [
        [s * 0.06, 0.97, 0.149],
        [s * 0.11, 0.959, 0.131],
        [s * 0.158, 0.945, 0.099],
      ],
      0.003,
    );
  }
  const seam = placket.filter((p) => p[1] < opening);
  seam.push([-0.011, opening, depthAt(-0.011, opening) + 0.001]);
  b.pipe(edge, seam, 0.0025);
  for (const s of formal ? [-1, 1] : [0]) {
    for (const y of [1.207, 1.127, 1.047, 0.967]) {
      const x = s ? 0.048 * s : 0.006;
      const z = depthAt(x, y) + 0.001;
      b.ball(formal || porter ? gilt : leather, [x, y, z], [0.01, 0.01, 0.009], satin);
    }
  }
  if (formal) {
    // Pin the badge to the coat and align its long edge to the local slope.
    const x = -0.109,
      y = 1.28;
    const angle = Math.atan2(depthAt(x - 0.02, y) - depthAt(x + 0.02, y), 0.04);
    b.stamp([x, y, depthAt(x, y) + 0.003], angle, [1, 1, 1], () => {
      b.box(0x1d1b20, [0, 0, 0], [0.064, 0.024, 0.009]);
      b.rod(gilt, [-0.024, 0, 0.005], [0.024, 0, 0.005], 0.0036, metal);
    });
  }
}

// Build each sleeve along its own pose. The last rows sit level so the
// sleeve head runs into the sloped shoulder seam without a ball joint.
function sleeve(b: Batch, figure: Figure, { shoulder: high, elbow, wrist }: Arm) {
  const tailored = figure.skirt,
    formal = figure.model === 'master';
  const factor = tailored ? 0.885 : figure.model === 'porter' ? 1.035 : 0.982;
  const drop = 1.36 - high[1],
    shoulder = high[0];
  const section = (a: V, t: number, target: V, rx: number, rz = rx): Section => [
    a[1] + (target[1] - a[1]) * t,
    rx * factor,
    rz * factor,
    a[0] + (target[0] - a[0]) * t,
    a[2] + (target[2] - a[2]) * t,
  ];
  const cuff = (t: number, r: number) => section(wrist, t, elbow, r);
  const upper = (t: number, r: number, side = r) => section(elbow, t, high, r, side);
  loft(
    b,
    figure.coat,
    [
      cuff(0.026, 0.037),
      cuff(0.032, 0.048),
      cuff(0.09, 0.048),
      cuff(0.23, 0.047),
      cuff(0.47, 0.051),
      cuff(0.64, 0.054),
      cuff(0.7, 0.051),
      cuff(0.81, 0.057),
      cuff(0.9, 0.057),
      upper(0, 0.054),
      upper(0.13, 0.058, 0.06),
      upper(0.2, 0.055),
      upper(0.26, 0.056),
      upper(0.58, 0.056, 0.065),
      upper(0.94, 0.057, 0.073),
      [1.377 - drop, 0.055 * factor, 0.073 * factor, shoulder, 0.004],
      [1.404 - drop, 0.048 * factor, 0.065 * factor, shoulder * 0.963, 0.006],
      [1.421 - drop, 0.038 * factor, 0.052 * factor, shoulder * 0.903, 0.008],
      [1.433 - drop, 0.021 * factor, 0.037 * factor, shoulder * 0.824, 0.009],
      [1.437 - drop, 0, 0, shoulder * 0.74, 0.009],
    ],
    16,
    matte,
    (p, a, i) => {
      const wrinkle = i > 4 && i < 13 ? 0.004 : 0.0007;
      p.y += wrinkle * Math.cos(a * 2 + i * 0.57);
      p.x += wrinkle * Math.sin(3 * a + i * 0.45);
    },
    13,
  );
  loft(
    b,
    ivory,
    [cuff(-0.055, 0.031), cuff(-0.026, 0.041), cuff(0.075, 0.042)],
    14,
    matte,
    undefined,
    2,
  );
  if (formal)
    for (const t of [0.165, 0.22])
      loft(b, gilt, [cuff(t, 0.049), cuff(t + 0.026, 0.049)], 14, satin, undefined, 1);
}

function relaxedHand(b: Batch, skin: number, s: number, [x, y, z]: V, grip: boolean) {
  b.ball(skin, [x, y - 0.039, z + 0.009], [0.034, 0.063, 0.043], matte, [-0.14, 0, 0.13 * s]);
  for (let i = 0; i < 4; i++) {
    const q = z + 0.036 - 0.021 * i;
    const dy = 0.094 - Math.max(i - 1, 0) * 0.009;
    b.rod(skin, [x + s * 0.015, y - 0.051, q], [x + s * 0.009, y - dy, q + 0.01], 0.012, matte, 6);
    b.ball(skin, [x - s * 0.004, y - dy, q + 0.011], [grip ? 0.033 : 0.022, 0.013, 0.012], matte, [
      0,
      0,
      s * 0.23,
    ]);
  }
  b.ball(skin, [x - s * 0.022, y - 0.042, z + 0.037], [0.016, 0.036, 0.018], matte, [
    -0.34,
    0,
    -s * 0.39,
  ]);
}

function caseWithStraps(b: Batch, x: number, y: number, z: number, porter: boolean) {
  const color = porter ? 0x834326 : 0x67341c,
    r = porter ? 0.31 : 0.247;
  b.round(color, [x, y - 0.231, z], [0.221, 0.317, r * 2], 0.03, satin);
  b.round(0x482716, [x, y - 0.221, z], [0.229, 0.321, r * 2 + 0.004], 0.031);
  b.round(color, [x, y - 0.219, z], [0.235, 0.304, r * 2 + 0.003], 0.035);
  for (const s of [-1, 1]) {
    const f = z + s * r * 0.645;
    b.round(0x3e2418, [x, y - 0.225, f], [0.245, 0.329, 0.033], 0.014);
    b.box(gilt, [x, y - 0.061, f], [0.054, 0.015, 0.039], satin);
    b.box(0x3a2117, [x, y - 0.052, f], [0.039, 0.007, 0.022]);
    for (const dy of [-0.362, -0.092])
      b.round(0xb5803c, [x, y + dy, z + s * (r - 0.028)], [0.236, 0.05, 0.054], 0.017, satin);
  }
  b.pipe(
    leather,
    [
      [x, y - 0.085, z - 0.089],
      [x, y - 0.02, z - 0.066],
      [x, y - 0.014, z],
      [x, y - 0.02, z + 0.066],
      [x, y - 0.085, z + 0.089],
    ],
    0.012,
  );
}

function watch(b: Batch, skin: number) {
  // The Stationmaster reads the dial, with his fingers under the case and
  // the crown at twelve o'clock pointing away from his chest.
  b.ball(skin, [0.158, 1.204, 0.265], [0.045, 0.046, 0.046]);
  b.rod(skin, [0.186, 1.193, 0.251], [0.149, 1.219, 0.296], 0.024);
  for (let i = 0; i < 4; i++)
    b.ball(
      skin,
      [0.105 + i * 0.012, 1.232 - i * 0.006, 0.293 + i * 0.004],
      [0.013, 0.013, 0.023],
      matte,
      [-0.38, 0, 0],
    );
  b.ball(skin, [0.173, 1.24, 0.287], [0.013, 0.023, 0.016], matte, [0.28, 0, 0.39]);
  b.stamp([0.133, 1.247, 0.289], [1.029, PI, 0.156], [1, 1, 1], () => {
    b.cyl(0xb17729, [0, 0, 0], 0.039, 0.018, 'z', metal, 24);
    b.ring(gilt, [0, 0, 0.008], 0.035, 0.0038, 'z', metal, 24);
    b.ring(gilt, [0, 0, -0.009], 0.031, 0.0026, 'z', metal, 24);
    b.cyl(ivory, [0, 0, 0.009], 0.032, 0.004, 'z', satin, 24);
    for (let i = 0; i < 12; i++)
      b.cyl(
        0x362119,
        [0.026 * Math.sin((i * PI) / 6), 0.026 * Math.cos((i * PI) / 6), 0.012],
        0.002,
        0.002,
        'z',
        matte,
        5,
      );
    for (const point of [
      [-0.014, 0.012, 0.012],
      [0.009, 0.02, 0.012],
    ] as V[])
      b.rod(0x251a15, [0, 0, 0.012], point, 0.002);
    b.cyl(gilt, [0, 0.04, 0], 0.005, 0.009, 'y', metal, 8);
    b.ring(gilt, [0, 0.048, 0], 0.009, 0.0025, 'z', metal, 12);
  });
  b.pipe(
    gilt,
    [
      [-0.091, 1.002, 0.106],
      [-0.067, 0.928, 0.168],
      [-0.008, 0.919, 0.224],
      [0.081, 1.038, 0.305],
      [0.124, 1.216, 0.345],
      [0.14, 1.267, 0.334],
    ],
    0.0029,
    metal,
  );
}

// The disc on a stick that a guard raises: white, with a green rim
function baton(b: Batch, [x, y, z]: V) {
  const tip: V = [x, y - 0.4, z + 0.13];
  b.rod(0xf3efe4, [x, y - 0.02, z], tip, 0.0105, satin);
  // Halfway between the driver and the platform
  b.stamp([x, y - 0.47, z + 0.153], [0.32, 0.85, 0], [1, 1, 1], () => {
    b.cyl(0x1f7a3f, [0, 0, 0], 0.095, 0.014, 'x', satin, 28);
    b.cyl(0xfbfaf4, [0, 0, 0], 0.068, 0.019, 'x', satin, 28);
  });
}

// Each pose uses a continuous sleeve with the fabric spanning the elbow.
// Keep props in the same static batches so a suitcase adds no draw calls.
function arms(b: Batch, figure: Figure, limb = standing) {
  const { skin, model, skirt: woman, prop } = figure;
  const porter = model === 'porter';
  for (const s of [-1, 1]) {
    const pose = armPose(figure, s);
    // The Stationmaster gives every train the signal to leave.
    if (model === 'master' && s < 0)
      b.move({ does: 'pose', when: 'train', reach: 24, at: pose.shoulder, axis: 'x', angle: -2.62, seconds: 0.8, shadow: true }, () => {
        arm(s, pose);
        baton(b, pose.wrist);
      });
    // An arm that holds something stays where it is.
    else if (pose.action === 'relaxed') limb('arm', s, pose.shoulder, () => arm(s, pose));
    else arm(s, pose);
  }
  function arm(s: number, pose: Arm) {
    const { wrist, action } = pose;
    sleeve(b, figure, pose);
    if (action === 'newspaper') return;
    if (action === 'watch') {
      watch(b, skin);
    } else if (action === 'strap' || action === 'handbag') {
      const y = wrist[1] + 0.031;
      b.ball(skin, [s * 0.107, y, 0.212], [0.059, 0.041, 0.039], matte, [0.05, 0, -s * 0.45]);
      for (let i = 0; i < 4; i++)
        b.ball(skin, [s * (0.071 + 0.009 * i), y + 0.025 - 0.016 * i, 0.224], [0.033, 0.013, 0.021]);
      b.ball(skin, [s * 0.114, y + 0.029, 0.234], [0.039, 0.013, 0.016], matte, [0, 0, s * 0.27]);
    } else {
      relaxedHand(b, skin, s, wrist, action !== 'relaxed');
      if (action === 'cane') walkingStick(b, wrist);
      if (action === 'lantern') handLamp(b, wrist);
      if (action === 'case')
        b.stamp(wrist, 0, [0.795, 1, 1], () => caseWithStraps(b, 0, -0.06, 0.01, porter));
    }
  }
  if (prop === 'newspaper') newspaper(b, skin);
  if (porter) {
    // Woven shoulder strap and leather mail satchel.
    const strap: V[] = [
      [0.192, 0.827, -0.106],
      [0.15, 1.055, -0.088],
      [0.124, 1.348, -0.086],
      [0.118, 1.455, 0.002],
      [0.119, 1.388, 0.114],
      [0.109, 1.239, 0.2],
      [0.138, 1.004, 0.145],
      [0.205, 0.803, 0.05],
    ];
    for (const dx of [-0.011, 0, 0.011])
      b.pipe(
        dx ? 0x704128 : 0x4d301c,
        strap.map(([x, y, z]) => [x + dx, y, z]),
        0.009,
      );
    b.round(leather, [0.215, 0.737, -0.054], [0.118, 0.238, 0.322], 0.03);
    b.round(0x754327, [0.242, 0.799, -0.054], [0.091, 0.129, 0.333], 0.021, satin);
    b.box(gilt, [0.292, 0.744, -0.054], [0.012, 0.045, 0.051], satin);
  } else if (woman) {
    b.pipe(
      leather,
      [
        [-0.097, 0.919, 0.188],
        [-0.068, 1.026, 0.206],
        [0, 1.04, 0.205],
        [0.068, 1.026, 0.206],
        [0.097, 0.919, 0.188],
      ],
      0.01,
    );
    b.round(0x4b2b1d, [0, 0.855, 0.209], [0.297, 0.172, 0.105], 0.032, satin);
    b.box(gilt, [0, 0.929, 0.264], [0.067, 0.036, 0.018], metal);
  }
}

export function person(scene: T.Scene, x: number, z: number, yaw: number, y: number, figure: Figure, walks?: Batch) {
  const b = walks ?? new Batch();
  const limb: Limb | undefined = walks && ((joint, side, at, draw) => b.move({ does: 'step', joint, side, at, angle: joint === 'hip' ? 0.4 : 0.3 }, draw));
  b.plane(0x000000, [0, 0.007, 0], 0.801, 0.609, shadow, [-PI / 2, 0, 0]);
  legs(b, figure, limb);
  // Bring the collar down from the jaw and taper from the hips to the shoulders.
  b.stamp([0, 0.086, 0], 0, [0.882, 0.914, 0.925], () => jacket(b, figure));
  arms(b, figure, limb);
  const g = b.build(scene, 'Painted figure');
  head(g, figure);
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  g.scale.setScalar(figure.height);
  return g;
}

export const rider: Figure = {
  model: 'passenger',
  coat: 0x4f6f52,
  trousers: 0x4a3c2f,
  hat: 0x8a6a45,
  skin: 0xd6a07a,
  hair: 0x5d3b22,
  height: 1,
  stance: [0.1, 0, 0],
  headYaw: 0.1,
  jaw: 0,
  nose: 1,
};
// Someone on a bicycle, drawn on the move. The feet go round with the cranks.
export function cyclist(parent: T.Object3D, figure: Figure) {
  const b = new Batch(),
    frame = 0x2f5d4a,
    chrome = 0xb9bcbc,
    hip: V = [0, 1.02, -0.2],
    crank: V = [0, 0.29, 0.06],
    // Metres for one turn of the pedals
    gear = 4.6;
  b.joins = true;
  b.plane(0x000000, [0, 0.01, 0], 0.7, 1.9, shadow, [-PI / 2, 0, 0]);
  for (const z of [-0.53, 0.53])
    b.move({ does: 'step', joint: 'wheel', at: [0, 0.34, z] }, () => {
      b.ring(0x24211f, [0, 0.34, z], 0.325, 0.017, 'x', matte);
      b.ring(chrome, [0, 0.34, z], 0.302, 0.009, 'x', metal);
      b.cyl(chrome, [0, 0.34, z], 0.022, 0.075, 'x', metal, 8);
      for (let i = 0; i < 14; i++) {
        const a = (i * PI) / 7;
        b.rod(chrome, [0, 0.34, z], [0, 0.34 + Math.cos(a) * 0.3, z + Math.sin(a) * 0.3], 0.0028, metal, 4);
      }
    });
  const tube = (a: V, c: V, r = 0.016) => b.rod(frame, a, c, r, satin, 8);
  tube(crank, [0, 0.92, -0.17]);
  tube([0, 0.82, -0.135], [0, 0.85, 0.37]);
  tube([0, 0.78, 0.385], crank);
  tube([0, 0.94, 0.355], [0, 0.66, 0.415], 0.018);
  for (const s of [-0.05, 0.05]) {
    tube([s * 0.7, crank[1], crank[2]], [s, 0.34, -0.53], 0.01);
    tube([s * 0.5, 0.82, -0.135], [s, 0.34, -0.53], 0.009);
    tube([s * 0.7, 0.67, 0.414], [s, 0.34, 0.53], 0.011);
  }
  // Mudguards, saddle, carrier, lamp and the basket in front
  for (const [z, from, to] of [[-0.53, -0.5, 1.9], [0.53, -1.0, 0.75]])
    b.pipe(frame, Array.from({ length: 9 }, (_, i): V => {
      const a = from + ((to - from) * i) / 8;
      return [0, 0.34 + Math.cos(a) * 0.365, z - Math.sin(a) * 0.365];
    }), 0.018, satin);
  b.round(0x4a2c1a, [0, 0.945, -0.19], [0.16, 0.055, 0.25], 0.025, satin);
  b.round(0x3b3b39, [0, 0.76, -0.53], [0.15, 0.02, 0.34], 0.008, metal);
  b.round(0x7a4526, [0, 0.86, -0.54], [0.22, 0.17, 0.29], 0.03, satin);
  b.pipe(chrome, [[-0.25, 1.03, 0.24], [-0.21, 1.05, 0.33], [0, 1.0, 0.35], [0.21, 1.05, 0.33], [0.25, 1.03, 0.24]], 0.012, metal);
  b.cyl(chrome, [0, 0.86, 0.45], 0.045, 0.08, 'z', metal, 14);
  b.cyl(0xfff0c4, [0, 0.86, 0.492], 0.038, 0.006, 'z', matte, 14);
  loft(b, 0xb98d52, [[0.9, 0.12, 0.09, 0, 0.56], [1.08, 0.17, 0.13, 0, 0.57], [1.1, 0.175, 0.135, 0, 0.57], [1.08, 0.14, 0.1, 0, 0.57], [1.0, 0.01, 0.01, 0, 0.57]], 14, matte);
  for (const [x, z, a] of [[-0.05, 0.56, 0.25], [0.05, 0.58, -0.2]]) b.rod(0xc88a45, [x, 0.97, z], [x + a * 0.5, 1.28, z - 0.02], 0.03, matte, 8);
  // The cranks and what stands on the pedals
  b.move({ does: 'step', joint: 'wheel', at: crank, stride: gear }, () => {
    b.cyl(chrome, [0.045, crank[1], crank[2]], 0.09, 0.008, 'x', metal, 24);
    for (const s of [-1, 1]) {
      const y = crank[1] - s * -0.165;
      b.rod(chrome, [s * 0.065, crank[1], crank[2]], [s * 0.085, y, crank[2]], 0.011, metal, 6);
    }
  });
  const [thigh, shin] = [0.45, 0.47],
    up = 0.928,
    down = up - 1.115;
  for (const s of [1, -1]) {
    const from: V = [s * 0.085, hip[1], hip[2]],
      knee: V = [s * 0.11, hip[1] - thigh * Math.cos(up), hip[2] + thigh * Math.sin(up)],
      foot: V = [s * 0.12, knee[1] - shin * Math.cos(down), knee[2] + shin * Math.sin(down)];
    b.move({ does: 'step', joint: 'hip', side: s, at: from, angle: 0.427, start: 0.22, stride: gear }, () => {
      b.pipe(figure.trousers, [from, [s * 0.1, (from[1] + knee[1]) / 2, (from[2] + knee[2]) / 2], knee], 0.082, matte);
      b.ball(figure.trousers, from, [0.092, 0.092, 0.092], matte);
      b.ball(figure.trousers, knee, [0.081, 0.081, 0.081], matte);
      b.move({ does: 'step', joint: 'hip', side: s, at: knee, angle: 0.708, start: 0.807, stride: gear }, () => {
        b.pipe(figure.trousers, [knee, [s * 0.116, (knee[1] + foot[1]) / 2 + 0.02, (knee[2] + foot[2]) / 2], [foot[0], foot[1] + 0.09, foot[2]]], 0.062, matte);
        b.rod(0xe8e0cf, [foot[0], foot[1] + 0.1, foot[2]], [foot[0], foot[1] + 0.04, foot[2]], 0.045, matte);
        b.round(leather, [foot[0], foot[1] + 0.015, foot[2] + 0.06], [0.085, 0.075, 0.25], 0.03, satin);
      });
    });
  }
  // Leaning to the handlebar
  const lean = 0.35;
  b.stamp(hip, [lean, 0, 0], [1, 1, 1], () => b.stamp([0, -0.9 + 0.086, 0], 0, [0.882, 0.914, 0.925], () => jacket(b, figure)));
  for (const s of [-1, 1]) {
    const shoulder: V = [s * 0.165, 1.44, -0.05],
      elbow: V = [s * 0.262, 1.2, 0.05],
      hand: V = [s * 0.245, 1.06, 0.245];
    b.pipe(figure.coat, [shoulder, [s * 0.225, 1.33, -0.015], elbow, [s * 0.255, 1.12, 0.16], hand], 0.05, matte);
    b.ball(figure.coat, shoulder, [0.066, 0.066, 0.066], matte);
    b.ball(figure.skin, [s * 0.245, 1.052, 0.265], [0.036, 0.034, 0.048], matte);
  }
  const g = b.build(parent, 'Cyclist'),
    top = new T.Group();
  head(top, figure);
  top.position.set(0, 0.086, 0.01);
  g.add(top);
  return g;
}
