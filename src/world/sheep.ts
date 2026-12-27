// The animals of the meadow
import * as T from 'three';
import { fleece } from '../railway/finish.ts';
import { Batch, TAU, random, satin, type V } from '../render/kit.ts';

const wool = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });

// Drawn at the size of a grown animal, facing +z
function drawn(grazes: boolean) {
  const b = new Batch(),
    r = random(grazes ? 91 : 47),
    dark = 0x3b322c;
  b.joins = true;
  b.ball(fleece[2], [0, 0.63, -0.03], [0.29, 0.275, 0.5], wool);
  // The curls of the fleece
  for (let i = 0; i < 150; i++) {
    const a = r() * TAU,
      c = 1 - r() * 1.7,
      q = Math.sqrt(1 - c * c),
      s = 0.05 + r() * 0.03;
    b.stone(fleece[Math.floor(r() * 5)], [Math.cos(a) * q * 0.275, 0.63 + c * 0.26, -0.03 + Math.sin(a) * q * 0.48], [s, s * 0.85, s], wool);
  }
  for (const x of [-0.13, 0.13])
    for (const z of [-0.33, 0.27]) {
      b.rod(0x41372f, [x, 0.46, z], [x, 0.03, z + 0.02], 0.036, wool, 8);
      b.ball(0x1f1a17, [x, 0.03, z + 0.03], [0.045, 0.035, 0.06], wool);
    }
  b.move({ does: 'sway', at: [0, 0.74, -0.5], axis: 'z', angle: 0.35, seconds: 1.3 }, () =>
    b.ball(fleece[1], [0, 0.62, -0.55], [0.06, 0.14, 0.055], wool),
  );
  const neck: V = [0, 0.7, 0.36],
    // Down in the grass, or up
    face: V = grazes ? [0, 0.27, 0.64] : [0, 0.92, 0.63];
  const head = () => {
    b.pipe(fleece[1], [neck, [0, (neck[1] + face[1]) / 2 + 0.02, (neck[2] + face[2]) / 2 + 0.03], [0, face[1] + (grazes ? 0.08 : 0), face[2] - 0.04]], 0.13, wool);
    b.stamp(face, [grazes ? 0.95 : 0.35, 0, 0], [1, 1, 1], () => {
      b.ball(dark, [0, 0, 0.06], [0.098, 0.108, 0.19], wool);
      b.ball(dark, [0, -0.025, 0.2], [0.068, 0.068, 0.085], wool);
      b.ball(fleece[2], [0, 0.085, -0.03], [0.115, 0.075, 0.115], wool);
      for (const s of [-1, 1]) {
        b.ball(dark, [s * 0.135, 0.035, -0.035], [0.085, 0.026, 0.042], wool, [0, 0, s * -0.3]);
        b.ball(0x0c0a09, [s * 0.071, 0.03, 0.08], [0.016, 0.018, 0.018], satin);
      }
    });
  };
  if (grazes)
    b.move({ does: 'pose', at: neck, axis: 'x', angle: -1.05, seconds: 0.9, when: 'train', reach: 30, shadow: true }, () =>
      b.move({ does: 'sway', at: neck, axis: 'x', angle: 0.13, seconds: 2.1 }, head),
    );
  else b.move({ does: 'sway', at: neck, axis: 'y', angle: 0.55, seconds: 7 }, head);
  return b.build(new T.Group(), 'Sheep');
}

// All of a kind share one shape, so that a whole flock is drawn at once.
const shapes = new Map<boolean, T.Group>();
export function sheep(grazes: boolean, size = 1) {
  if (!shapes.has(grazes)) shapes.set(grazes, drawn(grazes));
  const group = shapes.get(grazes)!.clone();
  if (size === 1) return group;
  const small = new T.Group();
  group.scale.setScalar(size);
  small.add(group);
  return small;
}
