import * as T from 'three';
import { Batch, TAU, matte, metal, satin, smooth, texture, type V } from '../render/kit.ts';
import type { Figure } from '../railway/figures.ts';
import { loft } from './sculpt.ts';
import { headPose, headSections } from './head.ts';

// UV coordinates follow the circumference of the head. All the tiny
// brushwork goes into shared, mipmapped transfers, including the eyes.
const transfers = new Map<string, T.MeshStandardMaterial>();
export function portraitName(material: T.Material) {
  for (const [name, portrait] of transfers) if (material === portrait) return name;
}

export function features(moustache: boolean, woman: boolean, focused = false) {
  const key = woman ? 'rouge' : moustache ? 'moustache' : focused ? 'focused' : 'portrait';
  focused = key === 'focused';
  const cached = transfers.get(key);
  if (cached) return cached;
  const map = texture(768, 336, (c) => {
    c.fillStyle = '#fffbf5';
    c.fillRect(0, 0, 768, 336);
    c.translate(384, 336);
    c.scale(768 / (TAU * 82), -336 / 232);
    const wash = (x: number, y: number, w: number, h: number, tone: string) => {
      c.save();
      c.translate(x, y);
      c.scale(w, h);
      const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, tone);
      gradient.addColorStop(1, tone.slice(0, 7) + '00');
      c.fillStyle = gradient;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    };
    function line(
      stroke: string,
      width: number,
      x: number,
      y: number,
      bx: number,
      by: number,
      tx: number,
      ty: number,
    ) {
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(bx, by, tx, ty);
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.lineCap = 'round';
      c.stroke();
    }
    wash(0, 158, 114, 42, '#5630296a');
    wash(0, 34, 91, 44, woman ? '#c6736233' : '#6959504f');
    wash(0, 69, 27, 11, '#9e59455f');
    wash(0, 37, 22, 7, '#925d4748');
    wash(0, 48, 32, 8, '#b7554068');
    const corner = focused ? 44 : 48;
    line(woman ? '#a32622' : '#b86255', 5, -20, corner, 0, 43, 20, corner);
    line('#51221be5', 1.55, -21, corner + 1, 0, 46, 21, corner + 1);
    line('#fff0dd', 1.5, -8, 44, 0, 43, 8, 44);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      wash(69, 45, 38, 77, '#a3654944');
      wash(48, 78, 42, 30, woman ? '#ed544675' : '#e8794938');
      wash(19, 81, 12, 25, '#b16c4a41');
      wash(32, 106, 32, 18, '#5e342483');
      wash(29, 97, 22, 6, '#b1715a4f');
      wash(9, 69, 7, 3, '#211311ee');
      line('#9148313d', 2, 14, 68, 24, 64, 28, 44);
      // Almond-shaped eyes, recessed under a painted upper lid.
      c.beginPath();
      c.moveTo(16, 105);
      c.quadraticCurveTo(32, 115, 49, 107);
      c.quadraticCurveTo(37, 100, 16, 105);
      c.fillStyle = '#fff4e3';
      c.fill();
      c.save();
      c.clip();
      c.fillStyle = '#382e21';
      c.beginPath();
      c.arc(32, 106, 5.9, 0, TAU);
      c.fill();
      c.fillStyle = '#100e0b';
      c.beginPath();
      c.arc(32, 107, 3.8, 0, TAU);
      c.fill();
      c.fillStyle = '#ffffff';
      c.fillRect(32 + side * 2, 107, 2.1, 2.1);
      c.restore();
      line('#30201b', 2.2, 17, 105, 32, 115, 49, 107);
      line('#874b3949', 1.3, 18, 101, 32, 95, 49, 99);
      for (let i = 0; i < 5; i++) {
        line(
          '#4729199c',
          woman ? 1 : 1.22,
          14 + i * 0.55,
          (focused ? 116 : 121) + i * 0.69,
          34,
          (focused ? 126 : 129) + i * 0.44,
          55 - i * 0.56,
          120 + i * 0.28,
        );
      }
      line('#562d2067', 1.7, 15, focused ? 115 : 120, 34, 126, 56, 120);
      if (moustache) {
        for (let i = 0; i < 8; i++)
          line(i % 3 ? '#462a1a' : '#70442d', 3.3, 1, 62 - i, 14, 62 - i, 29 + i, 48 - i * 0.26);
      }
      c.restore();
    }
  });
  const result = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.79 });
  transfers.set(key, result);
  return result;
}

// Keep the same chin, brows, nose and painted features on a smaller mesh for crowds.
// The neck and hat belong to the costume, so a head can turn without turning the collar.
const rows = [9, 12, 14, 17, 20, 22, 24, 27, 29, 31, 33, 35, 36];
const portrait = rows.map((i) => headSections[i]);
export function face(
  b: Batch,
  at: V,
  { skin = 0xd79d76, hair = 0x4c382a, jaw = 0.06, nose = 1, moustache = false, woman = false, focused = false } = {},
) {
  const { shape } = headPose({ model: 'passenger', headYaw: 0, jaw, nose, skirt: woman });
  b.stamp(at, 0, [1, 1, 1], () => {
    loft(b, skin, portrait, 16, features(moustache, woman, focused), (p, a, i) => shape(p, a, rows[i]));
    for (const s of [-1, 1])
      b.stone(skin, [s * 0.082, 0.093, 0], [0.015, 0.031, 0.018], matte, [0.26, 0, -s * 0.1]);
    loft(
      b, hair,
      [[0.048, 0.061, 0.064, 0, -0.02], [0.09, 0.089, 0.101, 0, -0.007],
       [0.15, 0.091, 0.104], [0.184, 0.077, 0.09], [0.204, 0, 0]],
      12, matte, (p, a, i) => {
        if (i < 3) p.y += (0.157 - p.y) * smooth(-0.54, 0.4, Math.cos(a)) + 0.005 * Math.cos(a * 5);
      },
    );
  });
}

const colourGold = 0xe5b25c;
function peakedCap(b: Batch, crown: number, master: boolean) {
  const band = master ? 0x1d1b19 : 0x20232b;
  loft(
    b,
    band,
    [
      [0.138, 0.069, 0.084],
      [0.139, 0.09, 0.108],
      [0.142, 0.092, 0.11],
      [0.171, 0.093, 0.11],
      [0.173, 0.093, 0.11],
    ],
    28,
    matte,
    (p, a) => (p.y += 0.007 * Math.cos(a)),
  );
  // The peak curves down at the sides and projects past the forehead.
  loft(
    b,
    0x211e1b,
    [
      [0.136, 0, 0, 0, 0.084],
      [0.137, 0.091, 0.061, 0, 0.084],
      [0.141, 0.092, 0.062, 0, 0.084],
      [0.145, 0.09, 0.061, 0, 0.084],
      [0.147, 0, 0, 0, 0.084],
    ],
    28,
    satin,
    (p) => (p.y += 0.015 - 0.18 * (p.z - 0.08) - 1.9 * p.x ** 2),
  );
  const brim = master ? 0.119 : 0.109;
  loft(
    b,
    crown,
    [
      [0.154, 0.088, 0.096],
      [0.159, 0.092, 0.108],
      [0.173, brim * 0.92, 0.122],
      [0.19, brim, 0.13],
      [0.207, brim, 0.131],
      [0.213, brim * 0.96, 0.125],
      [0.215, brim * 0.72, 0.094],
      [0.213, 0, 0],
    ],
    28,
    matte,
    (p, a, i) =>
      (p.y +=
        ((master ? 0.015 : -0.005) * Math.cos(a) * Math.min((i - 1) * 0.5, 1) + 0.007 * Math.sin(a)) *
        Math.min(1, (7 - i) * 0.54)),
  );
  for (const s of [-1, 1]) {
    b.pipe(
      master ? colourGold : 0x443630,
      [
        [0, 0.157, 0.111],
        [s * 0.055, 0.159, 0.092],
        [s * 0.086, 0.16, 0.046],
      ],
      0.0033,
      master ? metal : satin,
    );
    b.ball(colourGold, [s * 0.088, 0.16, 0.045], [0.005, 0.007, 0.006], metal);
  }
  // Set the pin into the sloped front and curve the wings around the cap.
  const badge: V = master ? [0, 0.195, 0.127] : [0, 0.183, 0.129];
  b.stamp(badge, [master ? 0.314 : 0.416, 0, 0], [1, 1, 1], () => {
    if (master)
      for (const s of [-1, 1])
        b.ball(colourGold, [s * 0.014, -0.001, -0.0007], [0.015, 0.004, 0.003], metal, [
          0,
          s * 0.15,
          s * 0.24,
        ]);
    b.cyl(colourGold, [0, 0, 0], 0.01, 0.008, 'z', metal, 12);
    b.cyl(0x28221e, [0, 0, 0.0045], 0.006, 0.002, 'z', satin, 12);
  });
}

function feltHat(b: Batch, crown: number, woman: boolean) {
  const r = woman ? 0.152 : 0.144;
  loft(
    b,
    crown,
    [
      [0.149, 0.05, 0.07],
      [0.15, r, 0.156],
      [0.156, r, 0.156],
      [0.158, 0.098, 0.114],
    ],
    32,
    matte,
    (p, a) => (p.y += 0.01 * Math.sin(a) - 0.09 * p.z + 0.006 * Math.cos(2 * a)),
  );
  loft(
    b,
    crown,
    [
      [0.138, 0.102, 0.116],
      [0.158, 0.105, 0.119],
      [0.199, 0.099, 0.111],
      [0.224, 0.094, 0.108],
      [0.233, 0.083, 0.099],
      [0.235, 0.066, 0.086],
      [0.222, 0.053, 0.074],
      [0.217, 0, 0],
    ],
    32,
    matte,
    (p, a, i) => {
      if (i > 1 && !woman)
        p.z -= 0.022 * Math.exp(-((Math.abs(a) - 0.62) ** 2) / 0.055) * Math.min((i - 1) / 2, 1);
    },
  );
  loft(
    b,
    woman ? 0x8e3926 : 0x3e261c,
    [
      [0.15, 0.107, 0.121],
      [0.181, 0.105, 0.118],
    ],
    28,
    matte,
    (p, a) => (p.y += 0.005 * Math.sin(a)),
  );
  b.ball(woman ? 0xa6371c : 0x4c3021, [-0.105, 0.168, 0], [0.008, 0.014, 0.032]);
}

export function head(parent: T.Group, figure: Figure, knit = false) {
  const { skin, hat: crown, model, hair, moustache = false, skirt: woman = false, prop } = figure;
  const { position, rotation, shape } = headPose(figure);
  const master = model === 'master',
    porter = model === 'porter';
  const b = new Batch();
  loft(b, skin, headSections, 48, features(moustache, woman), shape);
  for (const s of [-1, 1]) {
    b.ball(skin, [s * 0.081, 0.094, -0.001], [0.011, 0.029, 0.016], matte, [0.28, 0, -s * 0.13]);
    b.pipe(
      skin,
      [
        [s * 0.089, 0.081, 0.003],
        [s * 0.091, 0.099, 0.009],
        [s * 0.092, 0.112, 0.005],
        [s * 0.092, 0.112, -0.009],
        [s * 0.091, 0.091, -0.015],
        [s * 0.086, 0.072, -0.008],
      ],
      0.003,
    );
    b.ball(hair, [s * 0.078, 0.131, 0.026], [0.008, 0.027, 0.018], matte, [0.24, 0, 0]);
    if (woman) b.ball(colourGold, [s * 0.087, 0.064, 0.003], [0.005, 0.007, 0.005], metal);
  }
  loft(
    b,
    hair,
    [
      [0.045, 0.055, 0.054, 0, -0.018],
      [0.058, 0.075, 0.082, 0, -0.014],
      [0.091, 0.089, 0.101, 0, -0.007],
      [0.144, 0.091, 0.105, 0, -0.003],
      [0.174, 0.087, 0.099],
      [0.195, 0.067, 0.078],
      [0.198, 0, 0],
    ],
    36,
    matte,
    (p, a, row) => {
      if (row < 4) {
        const edge = smooth(-0.62, 0.45, Math.cos(a));
        const wave = 0.002 * Math.sin(a * 12) + 0.003 * Math.cos(8 * a);
        p.y += (0.164 - p.y) * edge + wave;
        if (woman) {
          p.z -= 0.015;
          p.y -= 0.021 * (1 - edge);
        }
      }
      p.z += 0.002 * Math.sin(a * 17);
    },
  );
  if (woman) {
    b.ball(hair, [0, 0.059, -0.111], [0.065, 0.058, 0.062]);
    for (const s of [-1, 1]) {
      b.ball(hair, [s * 0.054, 0.073, -0.079], [0.029, 0.056, 0.046], matte, [0.4, -s * 0.47, 0]);
      b.pipe(
        hair,
        [
          [s * 0.061, 0.154, 0.056],
          [s * 0.081, 0.14, 0.012],
          [s * 0.082, 0.116, -0.044],
          [s * 0.05, 0.091, -0.09],
        ],
        0.009,
      );
    }
  }
  if (prop === 'cane') {
    // A thin wire bridge and temples, following the curve of the face.
    const wire = 0x5d4029;
    for (const s of [-1, 1]) {
      b.stamp([s * 0.034, 0.105, 0.103], s * 0.34, [1, 0.927, 1], () =>
        b.ring(wire, [0, 0, 0], 0.022, 0.00165, 'z', satin, 20),
      );
      b.pipe(
        wire,
        [
          [s * 0.054, 0.111, 0.095],
          [s * 0.072, 0.112, 0.082],
          [s * 0.087, 0.114, 0.021],
          [s * 0.085, 0.113, -0.012],
        ],
        0.0019,
        satin,
      );
    }
    b.pipe(
      wire,
      [
        [-0.014, 0.108, 0.11],
        [0, 0.113, 0.113],
        [0.014, 0.108, 0.11],
      ],
      0.0017,
      satin,
    );
  }
  if (knit) {
    loft(
      b,
      crown,
      [
        [0.124, 0.092, 0.116],
        [0.129, 0.105, 0.126],
        [0.165, 0.105, 0.124],
        [0.173, 0.095, 0.113],
        [0.221, 0.082, 0.096, 0, -0.013],
        [0.245, 0.036, 0.069, 0, -0.013],
        [0.252, 0, 0],
      ],
      28,
    );
    loft(
      b,
      0xf5ebd6,
      [
        [0.147, 0.106, 0.127],
        [0.159, 0.106, 0.126],
      ],
      28,
    );
    b.ball(crown, [0, 0.262, -0.024], [0.043, 0.038, 0.043]);
  } else if (master || porter) peakedCap(b, crown, master);
  else if (prop === 'cane') {
    // Rounded felt bowler with a rolled edge.
    loft(
      b,
      crown,
      [
        [0.139, 0.072, 0.089],
        [0.14, 0.111, 0.144],
        [0.148, 0.124, 0.145],
        [0.156, 0.116, 0.14],
        [0.154, 0.095, 0.113],
        [0.196, 0.094, 0.108],
        [0.219, 0.082, 0.092],
        [0.244, 0.057, 0.061],
        [0.251, 0, 0],
      ],
      28,
      matte,
      (p, a, i) => {
        if (i > 0 && i < 4) p.y += 0.019 * Math.sin(a) ** 4;
      },
    );
    loft(
      b,
      0x281f19,
      [
        [0.154, 0.097, 0.115],
        [0.186, 0.097, 0.112],
      ],
      28,
    );
  } else feltHat(b, crown, woman);
  const g = b.build(parent, 'Hand-painted portrait');
  g.position.copy(position);
  g.rotation.copy(rotation);
}
