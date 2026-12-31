import * as T from 'three';
import { Surface, random, TAU } from '../render/kit.ts';
import { tagged } from '../render/season-kinds.ts';
import { channel, noise, riverWidth, riverY } from './fields.ts';
import { radius } from '../railway/line.ts';
import type { Ground } from './habitat.ts';

// Long arching leaves break the boundary between the water and its banks.
export function rushes(scene: T.Scene, ground: Ground) {
  const b = new Surface(),
    rn = random(7453);
  for (let i = 0; i < 19; i++) {
    const a = TAU * rn(),
      x = Math.cos(a),
      z = Math.sin(a);
    const reach = 0.138 + rn() ** 2 * 0.53,
      h = 0.58 + rn() * 0.66 - reach * 0.39;
    const k = b.points.length / 3,
      w = 0.009 + rn() * 0.016;
    const r = rn() * 0.171,
      y = h * (0.57 + rn() * 0.23);
    const u = r + reach * 0.22;
    b.points.push(
      r * x - w * z,
      -0.057,
      r * z + w * x,
      r * x + w * z,
      -0.057,
      r * z - w * x,
      u * x - w * z,
      y,
      u * z + w * x,
      u * x + w * z,
      y,
      u * z - w * x,
      (r + reach) * x,
      h,
      (r + reach) * z,
    );
    for (let j = 0; j < 5; j++) b.normals.push(x * 0.56, 0.83, z * 0.56);
    const f = 0.62 + rn() * 0.51;
    for (const g of [0.18, 0.27, 0.87, 1.14, 1.66]) b.tints.push(g * f, g * f, g * f);
    b.indexes.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 4);
  }
  const mat = tagged(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'plant');
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;',
    );
  };
  const transform = new T.Object3D(),
    color = new T.Color();
  const reeds = new T.InstancedMesh(b.data(), mat, 800);
  let count = 0;
  for (let i = 0; i < 800; i++) {
    const z = rn() * 90 - 45,
      side = i % 2 ? 1 : -1;
    const patch = noise(z * 0.36, side);
    if (patch < 0.38 || Math.abs(Math.abs(z) - radius) < 2.78) continue;
    const x = channel(z) + side * (riverWidth(z) + 0.39 + rn() * 0.86);
    const root = ground.at(x, z);
    if (root.y < riverY - 0.29 || root.y > riverY + 0.62) continue;
    transform.position.set(x, root.y - 0.083, z);
    transform.scale.setScalar(0.43 + rn() * 0.85);
    transform.rotation.y = rn() * TAU;
    transform.updateMatrix();
    reeds.setMatrixAt(count, transform.matrix);
    reeds.setColorAt(count++, color.set(rn() > 0.65 ? 0x968139 : 0x627629));
  }
  reeds.count = count;
  reeds.receiveShadow = reeds.castShadow = true;
  reeds.name = 'Reeds';
  scene.add(reeds);
}
