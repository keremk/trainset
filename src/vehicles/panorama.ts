import * as T from 'three';
import { Batch, matte, PI } from '../render/kit.ts';
import { random } from '../math.ts';

// Fixed miniature passengers are part of the coach. Use one low-poly profile
// throughout the saloon so every passenger joins the existing material batch.
const profile = new T.SphereGeometry(1, 8, 6);
const coats = [0x334556, 0x743c3d, 0xc08637, 0x466763, 0x592f51, 0x323d5a, 0x904537, 0x496884, 0x354037];
const skin = [0xb97450, 0xe7b690, 0xbb825c, 0x955734, 0xe2af8b, 0xeec29a];
const hair = [0x3e2418, 0x282020, 0xa8663e, 0x321f19, 0xc09a62, 0x777776];
const scarves = [0xb4523e, 0x59415f, 0x395886, 0xd3c5a1, 0x966434, 0x558479];
export function saloon(first: boolean) {
  const rnd = random(first ? 3412 : 59731);
  const pick = (colors: number[]) => colors[Math.floor(rnd() * colors.length)];
  const fabric = first ? 0x753331 : 0x254058;
  return (b: Batch, x: number, z: number, f: number) => {
    b.stamp([x, 2.032, z], f === 1 ? PI : 0, [1, 1, 1], () => {
      b.round(fabric, [0, 0.274, 0], [0.151, 0.592, 0.438], 0.064, matte, [0, 0, 0.111]);
      b.round(
        first ? 0xead6b4 : 0xd9d3c4,
        [-0.008, 0.55, 0],
        [0.16, 0.145, 0.313],
        0.052,
        matte,
        [0, 0, 0.123],
      );
      b.box(fabric, [0.206, 0.037, 0], [0.45, 0.094, 0.418]);
      if (rnd() > (first ? 0.47 : 0.4)) return;
      const coat = pick(coats),
        face = pick(skin),
        crown = pick(hair),
        scarf = pick(scarves);
      const h = 0.94 + rnd() * 0.102,
        lean = (rnd() - 0.5) * 0.11;
      b.stamp([0.226, 0, 0], [lean, 0, (rnd() - 0.45) * 0.15], [0.972, h, 0.973], () => {
        b.add(profile, coat, [0, 0.304, 0], [0.148, 0.331, 0.206]);
        for (const side of [-1, 1]) {
          const elbow = 0.104 + rnd() * 0.077;
          b.rod(coat, [0, 0.469, side * 0.138], [elbow, 0.201, side * 0.188], 0.065, matte, 6);
          b.rod(coat, [elbow, 0.201, side * 0.188], [0.32, 0.236, side * 0.122], 0.052, matte, 6);
          b.add(profile, face, [0.343, 0.241, side * 0.119], [0.051, 0.039, 0.037]);
        }
        b.add(profile, scarf, [0.018, 0.543, 0], [0.148, 0.074, 0.164]);
        // Some passengers face across the table and others look out at the pass.
        const yaw = (rnd() - 0.5) * 0.47 + (rnd() < 0.59 ? -f * (0.36 + rnd() * 0.81) : 0);
        b.stamp([0.032, 0.677, 0], [0, yaw, (rnd() - 0.71) * 0.279], [1, 1, 1], () => {
          b.add(profile, face, [0, 0, 0], [0.11, 0.141, 0.096]);
          b.add(profile, face, [0.102, -0.019, 0], [0.029, 0.025, 0.021]);
          b.add(profile, crown, [-0.026, 0.061, 0], [0.121, 0.103, 0.108]);
          if (rnd() < 0.42) b.add(profile, crown, [-0.091, -0.008, 0], [0.065, 0.124, 0.1]);
          if (rnd() < 0.18) {
            b.add(profile, scarf, [0, 0.106, 0], [0.137, 0.107, 0.116]);
            b.cyl(scarf, [0, 0.071, 0], 0.13, 0.052, 'y', matte, 9);
          }
        });
      });
    });
  };
}
