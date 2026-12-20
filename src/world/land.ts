import * as T from 'three';
import { Batch, Surface, PI, clamp, smooth, random, blackIron } from '../render/kit.ts';
import { height, bank, noise, path, riverY, channel } from './fields.ts';
import { board, distanceToTrack, radius } from '../railway/line.ts';
import { granules, timber, masonry } from './materials.ts';
import { outcrops } from './rocks.ts';
import waves from '../shaders/waves.glsl?raw';

function terrain(scene: T.Scene) {
  const g = new Surface();
  const nx = 320,
    nz = 184;
  const green = new T.Color(0x576534),
    straw = new T.Color(0xc5ac5c),
    soil = new T.Color(0x72583d),
    tan = new T.Color(0xf3cb8b);
  const c = new T.Color();
  // Reuse every elevation for the surface and for the slope on its neighbours.
  const grid = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++)
      grid[j * (nx + 1) + i] = height(board.x * ((2 * i) / nx - 1), board.z * ((2 * j) / nz - 1));
  for (let j = 0; j <= nz; j++) {
    const z = board.z * ((2 * j) / nz - 1);
    for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i,
        x = board.x * ((2 * i) / nx - 1),
        y = grid[k];
      const n = noise(x * 1.04, z * 1.04),
        a = bank(x, z),
        d = distanceToTrack(x, z);
      const slope =
        Math.hypot(y - grid[k + (i < nx ? 1 : -1)], y - grid[k + (j < nz ? nx + 1 : -nx - 1)]) / 0.5;
      c.copy(green).lerp(straw, clamp(0.799 * noise(x * 0.127, z * 0.127) + n * 0.515 - 0.234));
      c.lerp(
        soil,
        clamp(
          smooth(0.45, 1.66, slope) * 0.85 + 0.8 * smooth(1.48, 0.5, a) + 0.91 * smooth(2.56, 1.64, d),
        ),
      );
      c.lerp(
        tan,
        smooth(2.1, 1.21, path(x, z) + n * 0.67) * smooth(2, 5, a) * smooth(1.66, 2.4, d) * 0.91,
      );
      if (z > 15 && z < 31 && x > -18 && x < 20) c.lerp(soil, 0.59);
      const shade =
        clamp(0.674 + 0.471 * n + 0.339 * noise(z * 0.67, x * 0.67), 0.4, 1.52) *
        (0.63 + 0.37 * smooth(-0.2, 2, a));
      g.points.push(x, y, z);
      g.uv.push((x - 0.51 * y) / 6.7, (z + 0.74 * y) / 6.7);
      g.tints.push(c.r * shade, c.g * shade, c.b * shade);
      if (j && i) g.indexes.push(k - nx - 2, k - 1, k, k - nx - 2, k, k - nx - 1);
    }
  }
  const grass = granules(483);
  const mat = new T.MeshStandardMaterial({
    map: grass,
    bumpMap: grass,
    bumpScale: 0.21,
    vertexColors: true,
    roughness: 0.96,
  });
  const mesh = new T.Mesh(g.data(), mat);
  mesh.receiveShadow = mesh.castShadow = true;
  mesh.name = 'Sculpted terrain';
  scene.add(mesh);
}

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

function stream(scene: T.Scene) {
  const time = { value: 0 };
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.248,
    metalness: 0.105,
    envMapIntensity: 0.91,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.clock = time;
    shader.fragmentShader =
      'uniform float clock;\n' +
      waves +
      '\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
      vec2 uvWater=vViewPosition.xz;
      vec3 wp=(vec4(-vViewPosition,0.) * viewMatrix).xyz + cameraPosition;
      uvWater=wp.xz;
      float px=max(0.001,length(fwidth(uvWater))*.67);
      uvWater+=vec2(.13*sin(uvWater.y*3.1+uvWater.x*1.1),.093*sin(uvWater.x*2.7+uvWater.y*1.8));
      vec4 w=waterWaveD(uvWater,clock,vec2(.4,1.),1.12,.009,1.,px)
        +waterWaveD(uvWater,clock,vec2(-.61,.71),.56,.0039,1.,px)
        +waterWaveD(uvWater,clock,vec2(.23,1.),.29,.0028,1.,px)
        +waterWaveD(uvWater,clock,vec2(-.12,1.),.19,.00185,1.,px);
      normal=normalize(mat3(viewMatrix)*vec3(-w.y,1.,-w.z));
    `,
      );
  };
  const b = new Surface(),
    n = 32;
  const c = new T.Color(),
    light = new T.Color(0x5e756b);
  for (let j = 0; j <= 184; j++) {
    const z = j * 0.5 - board.z;
    for (let i = 0; i <= n; i++) {
      const x = channel(z) + (i / n - 0.5) * 16;
      b.points.push(x, riverY, z);
      c.set(0x184541).lerp(light, 0.49 * smooth(-4, -0.01, bank(x, z)) + 0.3 * noise(x, z));
      b.tints.push(c.r, c.g, c.b);
      const k = j * (n + 1) + i;
      if (j && i) b.indexes.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1);
    }
  }
  const water = new T.Mesh(b.data(), mat);
  water.receiveShadow = true;
  scene.add(water);
  const rocks = new Batch(),
    rnd = random(2733);
  for (let i = 0; i < 890; i++) {
    const z = (rnd() - 0.5) * 91,
      x = channel(z) + (rnd() - 0.5) * 14,
      y = height(x, z);
    if (y < riverY - 1 || Math.abs(Math.abs(z) - radius) < 2.57) continue;
    const r = 0.095 + 0.87 * rnd() ** 3;
    rocks.stone(
      new T.Color(0x837566).multiplyScalar(0.45 + rnd() * 0.88),
      [x, y - 0.1, z],
      [r * 1.51, r * 0.81, r],
      undefined,
      [rnd(), rnd() * 6, rnd()],
    );
  }
  rocks.build(scene, 'River stones');
  return time;
}

export function land(scene: T.Scene) {
  terrain(scene);
  fascia(scene);
  outcrops(scene);
  const stone = masonry(14, 9);
  for (const z of [-radius, radius]) viaduct(scene, z, stone);
  return stream(scene);
}
