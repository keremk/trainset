import { Euler, Quaternion, Vector3 } from 'three';
import type { Figure } from '../railway/figures.ts';
import { smooth } from '../math.ts';
import type { Section } from './sculpt.ts';

// Sample the portrait at its original heights so the eyes and mouth keep
// their places on the texture. Turn the lower rows up around the nape.
function profile(y: number): Required<Section> {
  const w = 0.084 * Math.sqrt(1 - Math.exp(-(y + 0.001) / 0.044));
  const d = 0.097 * Math.sqrt(1 - Math.exp(-(y + 0.001) / 0.027));
  const face = 0.093 + 0.0036 * Math.tanh((y - 0.062) / 0.038) - 0.014 * Math.exp(-y / 0.005);
  return [y, w, d, 0, face - d];
}

const faceRows = [
  0.0001, 0.003, 0.008, 0.015, 0.022, 0.03, 0.037, 0.042, 0.047, 0.052, 0.058, 0.063, 0.068, 0.073,
  0.078, 0.084, 0.091, 0.098, 0.105, 0.112, 0.12, 0.128, 0.139, 0.154, 0.172,
].map(profile);
const jawline = faceRows
  .filter(([y]) => y < 0.068)
  .map(([y, , depth, , z]) => {
    const rise = 0.033 * (1 - smooth(0, 0.068, y));
    const [, , radius, , centre] = profile(y + rise);
    return { y, rise, front: z + depth, back: centre - radius };
  });

// The neck samples the blank bottom edge of the portrait. Its points
// are fitted to the pose below, starting one ring inside the shirt.
const neckRows = 9;
export const headSections: Section[] = [
  ...Array.from({ length: neckRows }, (): Section => [0, 0, 0]),
  ...faceRows,
  [0.192, 0.076, 0.085, 0, -0.006],
  [0.215, 0.055, 0.06],
  [0.232, 0, 0],
];

export function headPose({ model, prop, headYaw, jaw, skirt: woman, nose }: Pick<Figure, 'model' | 'prop' | 'headYaw' | 'jaw' | 'skirt' | 'nose'>) {
  const master = model === 'master',
    porter = model === 'porter';
  const position = new Vector3(0, 1.497, porter ? 0.054 : 0.039);
  const rotation = new Euler(
    master ? 0.317 : porter ? 0.042 : prop === 'newspaper' ? 0.49 : -0.027,
    headYaw,
    master ? -0.057 : 0.032,
  );
  const inverse = new Quaternion().setFromEuler(rotation).invert();
  const base = new Vector3(),
    bend = new Vector3();

  function face(p: Vector3, a: number) {
    if (p.y > 0.158) p.y = 0.158 + (p.y - 0.158) * 0.41;
    const x = Math.abs(p.x),
      y = p.y;
    p.x *= 1 + jaw * (1 - smooth(0.026, 0.109, y));
    if (Math.abs(a) > 1.55) return;
    const hill = (cx: number, cy: number, sx: number, sy: number) =>
      Math.exp(-(((cx - x) / sx) ** 2 + ((cy - y) / sy) ** 2));
    const bridge = 0.017 * hill(0, 0.077, 0.014, 0.013) + 0.011 * hill(0, 0.095, 0.013, 0.035);
    const tip = 0.007 * hill(0.012, 0.073, 0.009, 0.007);
    const socket = 0.005 * hill(0.031, 0.106, 0.022, 0.012);
    const cheek = (woman ? 0.005 : 0.003) * hill(0.047, 0.085, 0.023, 0.022);
    const lip = 0.004 * hill(0, 0.047, 0.026, 0.008) - 0.0018 * hill(0, 0.036, 0.023, 0.007);
    const chin = 0.003 * hill(0.009, 0.015, 0.024, 0.012);
    p.z += nose * (bridge + tip) - socket + cheek + lip + chin + 0.003 * hill(0.028, 0.12, 0.028, 0.012);
  }
  function shape(p: Vector3, a: number, index: number) {
    // Use the same lower jaw as the target for every neck row. Raise its
    // back towards the hairline, solving the ellipse at the new height
    // so the visible cheeks retain the original skull profile.
    const row = jawline[Math.max(0, index - neckRows)];
    const c = Math.cos(a),
      s = Math.sin(a),
      rear = (1 - c) * 0.5;
    if (row) {
      p.y = row.y + row.rise * (rear + 0.15 * s * s);
      p.z = row.front + (row.back - row.front) * rear;
      const [, w, d, , mid] = profile(p.y);
      p.x =
        Math.abs(s) < 1e-8 ? 0 : Math.sign(s) * w * Math.sqrt(Math.max(0, 1 - ((p.z - mid) / d) ** 2));
    }
    face(p, a);
    if (index >= neckRows) return;

    // Keep the neckline fixed to the body. Express it in the head's
    // local coordinates so the upper end follows the tilt and turn.
    const at = a + headYaw;
    const drop = 0.019 * Math.max(0, Math.cos(at)) ** 7;
    base.set(
      0.051 * Math.sin(at),
      1.473 - drop - (index === 0 ? 0.02 : 0),
      0.016 + 0.054 * Math.cos(at),
    );
    base.sub(position).applyQuaternion(inverse);
    bend.set(0.047 * (1 + 0.45 * jaw) * s, 0.006 + 0.015 * rear + 0.003 * s * s, 0.032 - 0.098 * rear);

    // A cubic Bézier with a doubled control point under the jaw.
    const u = Math.max(index - 1, 0) / (neckRows - 1);
    const collar = (1 - u) ** 3,
      chin = u ** 3;
    p.multiplyScalar(chin)
      .addScaledVector(base, collar)
      .addScaledVector(bend, 1 - chin - collar);

    // Taper the sides and trace a soft muscle from collarbone to ear.
    const t = 1 - collar;
    const curve = 4 * t * (1 - t);
    const muscle = 0.002 * Math.exp(-((c - (0.56 - t)) ** 2) / 0.1);
    p.x += (muscle - 0.0017) * curve * s;
    p.z += (muscle * c - 0.0035 * rear - 0.001 * c) * curve;
  }
  return { position, rotation, shape };
}
