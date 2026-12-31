import * as T from 'three';
import { offset, type Frame } from '../railway/line.ts';
import { random, texture, TAU, Surface } from '../render/kit.ts';
import { tagged } from '../render/season-kinds.ts';
import { height } from './fields.ts';

// Paint the cross-grain on the visible face of the sleepers.
export function sleeperWood() {
  const rn = random(720);
  const wood = texture(96, 512, (c) => {
    c.fillStyle = '#eee0cd';
    c.fillRect(0, 0, 96, 512);
    for (let i = 0; i < 352; i++) {
      const x = rn() * 96,
        y = rn() * 636 - 128;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + rn() * 3 - 1.5, y + rn() * 86, x + rn() * 4 - 2, y + rn() * 262);
      c.strokeStyle = rn() > 0.34 ? 'rgba(26,12,10,.207)' : 'rgba(255,244,208,.42)';
      c.lineWidth = 0.31 + rn() * 1.631;
      c.stroke();
    }
    const edge = c.createLinearGradient(0, 0, 96, 0);
    edge.addColorStop(0, 'rgba(34,17,5,.65)');
    edge.addColorStop(0.094, 'rgba(253,245,183,.13)');
    edge.addColorStop(0.912, 'rgba(40,26,10,.11)');
    edge.addColorStop(1, 'rgba(44,23,11,.48)');
    c.fillStyle = edge;
    c.fillRect(0, 0, 96, 512);
  });
  return tagged(new T.MeshStandardMaterial({
    map: wood,
    bumpMap: wood,
    bumpScale: 0.146,
    roughness: 0.827,
    vertexColors: true,
  }), 'track');
}

// Each angular chip keeps all eight faces, but shares its six corners.
// Flat shading recovers the face normals after instancing.
function chip() {
  const shape = new Surface();
  for (const [x, y, z] of [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ]) {
    shape.points.push(x + 0.29 * y - 0.17 * z, y - 0.13 * z, z + y * 0.32);
    const c = y > 0 ? 1.27 : y < 0 ? 0.29 : 0.67;
    shape.tints.push(c, c, c);
  }
  shape.indexes.push(0, 2, 4, 0, 4, 3, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 3, 1, 3, 4, 1, 4, 2);
  return shape.data();
}
const fragment = chip(),
  crushedStone = tagged(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), 'track');
const colours = [
  0x786656, 0x897562, 0xac9f87, 0x847361, 0x998775, 0x5d554d, 0xc0ad8e, 0x7d7268, 0x5e493a, 0x574b3e,
];

// Low, angular chips break the profile of the gravel bed. Split the line up so
// the renderer can discard whole stretches when looking along one part of it.
export function ballast(scene: T.Scene, line: (d: number) => Frame, len: number, branch: boolean) {
  const rn = random(branch ? 2297 : 3297),
    o = new T.Object3D(),
    c = new T.Color();
  const segments = Math.ceil(len / 15);
  for (let i = 0; i < segments; i++) {
    const n = Math.floor((231 * len) / segments);
    const stones = new T.InstancedMesh(fragment, crushedStone, n);
    stones.name = 'Crushed stone';
    let j = 0;
    for (let k = 0; k < n; k++) {
      const along = (len * (i + rn())) / segments;
      if (branch && along < 7) continue;
      // Most chips flank the track. The rest lift the surface between the ties.
      const shoulder = rn() < 0.59;
      const a = shoulder ? 1.071 + rn() * 1.098 : rn() * 1.19;
      const p = offset(line(along), rn() < 0.5 ? -a : a);
      const h = 0.294 - (0.018 * a) / 1.398 - 0.615 * Math.max(0, a - 1.398);
      if (a > 1.91 && height(p.x, p.z) < -0.091) continue;
      const r = 0.021 + rn() ** 1.52 * 0.057;
      o.position.set(p.x, Math.max(-0.022, h) + rn() * 0.029 + (branch ? 0.01 : 0), p.z);
      o.scale.set(r * (0.8 + rn()), r * (0.58 + rn() * 0.49), r * (0.72 + rn() * 0.671));
      o.rotation.set(rn() - 0.5, rn() * TAU, rn() - 0.5);
      o.updateMatrix();
      c.set(colours[Math.floor(rn() * colours.length)]).multiplyScalar(
        (0.81 + rn() * 0.79) * (a < 0.89 ? 0.61 : 1),
      );
      stones.setColorAt(j, c);
      stones.setMatrixAt(j++, o.matrix);
    }
    if (j) {
      stones.count = j;
      stones.receiveShadow = true;
      const middle = line((len * (i + 0.5)) / segments);
      stones.boundingSphere = new T.Sphere(
        new T.Vector3(middle.x, 0, middle.z),
        (len / segments) * 0.5 + 2.35,
      );
      stones.userData.chips = j;
      // Inspect a patch of ballast by hitting the continuous bed underneath.
      stones.raycast = () => {};
      scene.add(stones);
    }
  }
}
