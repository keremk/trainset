import * as T from 'three';
import { tagged } from '../render/season-kinds.ts';
import { cell, type Ground, builtUp, railwayDistance } from './habitat.ts';
import { noise, path, riverY } from './fields.ts';
import { random, Surface, TAU, type V } from '../render/kit.ts';

// A sprig with three short stems and tiny cupped heads. The underside is
// visible as the cab passes through a curve, and from above in Layout.
function stems() {
  const b = new Surface(),
    rn = random(3861);
  function point(p: V, col: V) {
    b.points.push(...p);
    b.tints.push(...col);
    b.normals.push(0, 1, 0);
    return b.points.length / 3 - 1;
  }
  for (let i = 0; i < 3; i++) {
    const a = (TAU * i) / 3,
      x = Math.sin(a) * (0.034 + rn() * 0.091),
      z = Math.cos(a) * (0.048 + rn() * 0.084);
    const y = 0.281 + rn() * 0.179;
    for (let j = 0; j < 2; j++) {
      const dx = j ? 0.0041 : 0,
        dz = j ? 0 : 0.0041;
      const green: V = [0.109, 0.146, 0.032];
      const k = point([-dx, -0.038, -dz], green);
      point([dx, -0.038, dz], green);
      point([x + dx, y, z + dz], green);
      point([x - dx, y, z - dz], green);
      b.indexes.push(k, k + 1, k + 3, k + 3, k + 1, k + 2);
    }
    const base = point([x, y, z], [1.38, 0.54, 0.049]);
    const size = 0.024 + rn() * 0.02;
    const ax = (rn() - 0.5) * 0.81,
      az = (rn() - 0.5) * 0.81;
    for (let j = 0; j < 10; j++) {
      const t = (TAU * j) / 10;
      const r = size * (j % 2 ? 0.69 : 1),
        u = Math.sin(t) * r,
        v = Math.cos(t) * r;
      point([x + u, y + 0.012 + u * ax + v * az, z + v], [1.91, 1.8, 1.49]);
      b.indexes.push(base, base + j + 1, base + 1 + ((j + 1) % 10));
    }
  }
  return b.data();
}

export function wildflowers(scene: T.Scene, ground: Ground) {
  const shape = stems();
  const mat = tagged(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'flowers');
  mat.onBeforeCompile = (shader) => {
    // Keep stems green even in patches of orange flowers.
    shader.vertexShader = shader.vertexShader.replace(
      '#include <color_vertex>',
      '#include <color_vertex>\n if (color.r<.5) vColor=color;',
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;',
    );
  };
  const rn = random(45921);
  const patches = new Map<number, number[][]>();
  const tones = [0xffbd3d, 0xffdb44, 0xffca32, 0xfffff1, 0xfff9d1, 0xfff6bf, 0xe77832];
  function patch(cx: number, cz: number, tint: number) {
    for (let i = 0; i < 7; i++) {
      const x = cx + (rn() - 0.5) * 1.91,
        z = cz + (rn() - 0.5) * 0.94;
      const root = ground.at(x, z);
      if (
        (z > 30.48 && z < 31.4 && x > -18 && x < 22) ||
        railwayDistance(x, z) < 2 ||
        Math.abs(z) > 45.66 ||
        Math.abs(x) > 79.7 ||
        path(x, z) < 1.57 ||
        builtUp(x, z, 0.26) ||
        root.rock > 0.09 ||
        root.cover > 0.21 ||
        root.contact > 0.34 ||
        root.y < riverY + 0.15
      )
        continue;
      const key = cell(x, z, 24);
      if (!patches.has(key)) patches.set(key, []);
      patches.get(key)!.push([x, root.y, z, 0.61 + rn() * 0.58, TAU * rn(), tint]);
    }
  }
  for (let i = 0; i < 710; i++) {
    const x = rn() * 157 - 78.5,
      z = rn() * 90 - 45;
    if (noise(x * 0.19, z * 0.19) < 0.46 && railwayDistance(x, z) > 6.5) continue;
    patch(x, z, tones[Math.floor(rn() * tones.length)]);
  }
  for (const [x, z] of [
    [0.9, 35.9],
    [5.3, 36.64],
    [8.6, 36.52],
    [12.68, 37.27],
    [18.4, 36.17],
  ]) {
    patch(x, z, tones[Math.floor(rn() * 5)]);
  }
  const batches: T.InstancedMesh[] = [];
  const transform = new T.Object3D(),
    color = new T.Color();
  for (const group of patches.values()) {
    const mesh = new T.InstancedMesh(shape, mat, group.length);
    group.forEach(([x, y, z, s, a, tint], i) => {
      transform.position.set(x, y, z);
      transform.scale.setScalar(s);
      transform.rotation.y = a;
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      mesh.setColorAt(i, color.set(tint));
    });
    mesh.receiveShadow = true;
    mesh.name = 'Meadow flowers';
    mesh.computeBoundingSphere();
    batches.push(mesh);
    scene.add(mesh);
  }
  return batches;
}
