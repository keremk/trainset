import { time } from '../motion/air.ts';
import * as T from 'three';
import { Batch, Surface, PI, clamp, smooth, blackIron } from '../render/kit.ts';
import { height, bank, noise, riverY, channel } from './fields.ts';
import { board, radius } from '../railway/line.ts';
import { timber, masonry } from './materials.ts';
import { rushes } from './rushes.ts';
import { terrain } from './ground.ts';
import type { Ground } from './habitat.ts';
import waves from '../shaders/waves.glsl?raw';

function fascia(scene: T.Scene) {
  const wood = timber(),
    b = new Batch(),
    rim = new Surface();
  const span = board.x * 2,
    depth = board.z * 2;
  for (let edge = 0; edge < 4; edge++) {
    const count = (edge % 2 ? depth : span) * 2;
    for (let i = 0; i <= count; i++) {
      const a = i / 2,
        side = edge < 2 ? 1 : -1;
      const x = side * (edge % 2 ? board.x : -board.x + a),
        z = side * (edge % 2 ? -board.z + a : -board.z);
      const h = Math.max(height(x, z), Math.min(riverY, riverY - 2 * clamp(bank(x, z))));
      const j = rim.points.length / 3;
      rim.points.push(x, -8.86, z, x, h, z);
      rim.uv.push(a / 25, 0, a / 25, (h + 8.86) / 8.86);
      if (i) rim.indexes.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
  }
  const wall = new T.Mesh(rim.data(), wood);
  wall.receiveShadow = true;
  scene.add(wall);
  b.round(0x573218, [0, -9, 0], [span + 0.55, 0.55, depth + 0.55], 0.16);
  b.round(0x936138, [0, -9.6, 0], [span + 1.12, 0.813, depth + 1.12], 0.19);
  b.round(0x402817, [0, -10.07, 0], [span + 0.86, 0.239, depth + 0.86], 0.088);
  b.build(scene, 'Walnut and ply base');
}

function viaduct(scene: T.Scene, z: number, stone: T.Material) {
  const b = new Batch(),
    cx = channel(z);
  const left = -11.63,
    right = -left;
  const arch = new T.Shape();
  arch.moveTo(left, 0);
  arch.lineTo(left, -7.8);
  for (const a of [-7, 0, 7]) {
    arch.lineTo(a - 3, -7.8);
    arch.lineTo(a - 3, -3.93);
    arch.absarc(a, -3.93, 3, PI, 0, true);
    arch.lineTo(a + 3, -7.8);
  }
  arch.lineTo(right, -7.8);
  arch.lineTo(right, 0);
  arch.closePath();
  const g = new T.ExtrudeGeometry(arch, { depth: 4.54, bevelEnabled: false, curveSegments: 18 });
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 10, uv.getY(i) / 4.2);
  b.add(g, 0xbfb8ab, [cx, 0, z - 2.27], [1, 1, 1], stone);
  for (const s of [-1, 1]) {
    for (const a of [-7, 0, 7]) {
      for (let j = 0; j < 21; j++) {
        const th = ((j + 0.5) * PI) / 21,
          keystone = j === 10;
        b.box(
          keystone ? 0xc1ac8d : 0x9b8a73,
          [cx + a + 3.211 * Math.cos(th), -3.93 + 3.211 * Math.sin(th), z + s * 2.293],
          [keystone ? 0.591 : 0.45, 0.459, 0.171],
          undefined,
          [0, 0, th],
        );
      }
      for (const f of [-1, 1])
        for (let i = 0; i < 8; i++) {
          b.box(0x806e5b, [cx + a + f * 3.23, -4.13 - i * 0.407, z + s * 2.294], [0.438, 0.392, 0.125]);
        }
    }
    for (let j = 0; j < 26; j++)
      b.box(0x93806b, [cx - 11.25 + j * 0.9, -0.055, z + s * 2.228], [0.885, 0.26, 0.417]);
    for (let j = 0; j <= 22; j++)
      b.box(0x363933, [cx - 11 + j, 0.506, z + s * 2.27], [0.084, 1.05, 0.088], blackIron);
    for (const y of [0.53, 1.04])
      b.cyl(0x595246, [cx, y, z + s * 2.27], 0.045, 22.07, 'x', blackIron, 8);
  }
  b.build(scene, 'Three arch viaduct');
}

function stream(scene: T.Scene, grain: T.Texture) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.23,
    metalness: 0.091,
    envMapIntensity: 0.72,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.clock = time;
    shader.uniforms.flowNoise = { value: grain };
    shader.fragmentShader =
      'uniform float clock; uniform sampler2D flowNoise;\n' +
      waves +
      '\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
      // Bend the wave fronts with the current. A filtered copy of the
      // ground noise also breaks up the reflected workshop windows.
      vec2 p=((vec4(-vViewPosition,0.) * viewMatrix).xyz + cameraPosition).xz;
      float px=max(.001,length(fwidth(p))*.67);
      vec2 along=p-vec2(0.,.39*clock);
      float a=texture2D(flowNoise,along*.21,1.56).r-.5;
      float b=texture2D(flowNoise,along.yx*.37,1.65).r-.5;
      vec2 water=p+vec2(.43*a+.14*b,.22*a+.32*b);
      vec4 w=waterWaveD(water,clock*.31,vec2(.3,1.),1.49,.008,1.,px)
        +waterWaveD(water,clock*.34,vec2(-.61,.71),.67,.0029,1.,px)
        +waterWaveD(water,clock*.36,vec2(.49,1.),.356,.0017,1.,px)
        +waterWaveD(water,clock*.39,vec2(-.23,1.),.21,.0012,1.,px);
      vec2 ripple=w.yz+.182*vec2(a,b);
      normal=normalize(mat3(viewMatrix)*vec3(-ripple.x,1.,-ripple.y));
      vec3 bed=texture2D(flowNoise,p*.46+ripple*.16).rgb;
      diffuseColor.rgb*=(.73+.51*bed.r)*(.84+.32*bed.b);
    `,
      );
  };
  const b = new Surface(),
    n = 32;
  const c = new T.Color(),
    light = new T.Color(0x799074);
  for (let j = 0; j <= 184; j++) {
    const z = j * 0.5 - board.z;
    for (let i = 0; i <= n; i++) {
      const x = channel(z) + (i / n - 0.5) * 16;
      b.points.push(x, riverY, z);
      const a = bank(x, z);
      c.set(0x164846)
        .lerp(light, 0.51 * smooth(-2.2, 0.3, a) + 0.26 * noise(x * 0.79, z * 0.56))
        .multiplyScalar(1 - 0.72 * smooth(-0.21, 1.29, a));
      b.tints.push(c.r, c.g, c.b);
      const k = j * (n + 1) + i;
      if (j && i) b.indexes.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1);
    }
  }
  const water = new T.Mesh(b.data(), mat);
  water.name = 'Water';
  water.receiveShadow = true;
  scene.add(water);
  return time;
}

export function land(scene: T.Scene, ground: Ground) {
  const { grain, grade } = terrain(scene, ground);
  fascia(scene);
  rushes(scene, ground);
  const stone = masonry(14, 9);
  for (const z of [-radius, radius]) viaduct(scene, z, stone);
  return { time: stream(scene, grain), grade };
}
