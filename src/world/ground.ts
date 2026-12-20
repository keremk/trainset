import * as T from 'three';
import { Surface, random, smooth, texture } from '../render/kit.ts';
import { board } from '../railway/line.ts';
import { bank, noise, path, riverY } from './fields.ts';
import { type Ground, nx, nz, stride, railwayDistance } from './habitat.ts';
import { terraces } from './terraces.ts';
import { outcrops } from './rocks.ts';
import strata from '../shaders/ground.glsl?raw';

// One tile for grass fibres, stone relief and mineral/moss patches. Make
// its expensive noise once, then let texture filtering handle distance.
function groundTile() {
  const n = 384;
  const rn = random(83971);
  const relief = new Float32Array(n * n);
  const field = new Float32Array(n * n);
  const tex = texture(n, n, (c) => {
    const d = c.createImageData(n, n);
    // Periodic value noise. Each band is shared by the rock and soil.
    // Each axis visits the same lattice. Compute the sample pair and
    // interpolation weight once per coordinate instead of once per texel.
    const from = new Uint16Array(n),
      to = new Uint16Array(n),
      blend = new Float64Array(n);
    for (let s = 4; s <= 256; s *= 2) {
      const samples = new Float32Array(s * s);
      for (let i = 0; i < samples.length; i++) samples[i] = rn() - 0.5;
      const weight = (4 / s) ** 0.58;
      for (let i = 0; i < n; i++) {
        const u = (i * s) / n;
        from[i] = Math.floor(u);
        to[i] = (from[i] + 1) % s;
        blend[i] = smooth(0, 1, u - from[i]);
      }
      for (let j = 0; j < n; j++) {
        const row = from[j] * s,
          next = to[j] * s,
          t = blend[j];
        for (let i = 0; i < n; i++) {
          const x = from[i],
            a = blend[i],
            b = to[i];
          const val =
            (samples[row + x] * (1 - a) + samples[row + b] * a) * (1 - t) +
            (samples[next + x] * (1 - a) + samples[next + b] * a) * t;
          field[j * n + i] += val * weight;
        }
      }
    }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = j * n + i;
        const f = field[k];
        const seam = Math.abs(Math.sin(((j * 6 + i) * Math.PI) / n + f * 1.72));
        const crack = Math.abs(Math.sin(((i * 7 - j * 2) * Math.PI) / n + f * 2.01));
        relief[k] = f * 0.81 - 0.183 * smooth(0.33, 0.041, seam) - 0.14 * smooth(0.23, 0.031, crack);
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = j * n + i,
          t = 4 * k;
        const dx = relief[j * n + ((i + 1) % n)] - relief[j * n + ((i + n - 1) % n)];
        const dy = relief[((j + 1) % n) * n + i] - relief[((j + n - 1) % n) * n + i];
        const grit = rn() - 0.5;
        d.data[t] = 128 + field[k] * 138;
        d.data[t + 1] = 142 + relief[k] * 104 - 476 * (dy + 0.75 * dx) + grit * 58;
        d.data[t + 2] = 122 + field[k] * 69 + grit * 125;
        d.data[t + 3] = 255;
      }
    // A bed of short static fibres remains visible between taller blades.
    for (let i = 0; i < 23000; i++) {
      const x = rn() * n,
        y = rn() * n;
      const a = rn() * 6.28,
        dx = Math.sin(a) * 5,
        dy = Math.cos(a) * 4;
      for (let j = 0; j < 6; j++) {
        const k =
          ((Math.floor(y + n + (dy * j) / 6) % n) * n + (Math.floor(x + n + (dx * j) / 6) % n)) * 4;
        d.data[k + 2] = d.data[k + 2] * 0.49 + 18 + j * 22;
      }
    }
    c.putImageData(d, 0, 0);
  });
  tex.colorSpace = T.NoColorSpace;
  tex.anisotropy = 2;
  return tex;
}

function groundMaterial() {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, map: groundTile() });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vGround; varying vec2 vCover;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vGround=position; vCover=uv;',
      );
    shader.fragmentShader =
      'varying vec3 vGround; varying vec2 vCover;\n' +
      shader.fragmentShader
        .replace('#include <map_fragment>', strata)
        .replace('#include <color_fragment>', '');
  };
  return mat;
}
export function terrain(scene: T.Scene, ground: Ground) {
  const g = new Surface();
  const straw = new T.Color(0x797336),
    green = new T.Color(0x42511c);
  const soil = new T.Color(0x695038),
    dirt = new T.Color(0xb59061),
    humus = new T.Color(0x72472b);
  const c = new T.Color();
  const mat = groundMaterial();
  outcrops(scene, ground, mat);
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const k = j * stride + i,
        x = i * 0.5 - board.x,
        z = j * 0.5 - board.z,
        y = ground.levels[k];
      const d = railwayDistance(x, z),
        a = bank(x, z),
        e = noise(x * 1.52, z * 1.52);
      const litter = ground.cover[k],
        bare = Math.max(
          smooth(2.65, 1.67, d + e * 0.28),
          smooth(riverY + 1.1, riverY, y),
          litter * 0.23,
        );
      const lane = smooth(1.95, 0.96, path(x, z) + e * 0.52) * smooth(1, 4, a) * smooth(1.66, 2.4, d);
      c.copy(straw)
        .lerp(green, smooth(0.06, 0.9, ground.moisture[k]))
        .lerp(soil, bare)
        .lerp(humus, litter * (0.13 + 0.39 * e))
        .lerp(dirt, lane);
      const occlusion =
        (0.69 + 0.45 * e + 0.22 * noise(z * 0.67, x * 0.67)) *
        (1 - ground.contact[k]) *
        (1 - 0.35 * litter) *
        (0.62 + 0.38 * smooth(-0.2, 2, a));
      g.points.push(x, y, z);
      const exposed = smooth(0.15, 0.83, ground.crags[k] + 0.346 * litter) * (0.16 + 0.27 * e);
      g.uv.push((ground.crags[k] + exposed) * (1 - lane), occlusion);
      g.tints.push(c.r, c.g, c.b);
      if (i && j) g.indexes.push(k - stride - 1, k - 1, k, k - stride - 1, k, k - stride);
    }
  // Share the vertex data and the continuous normals across boundaries.
  // Only indices and bounds differ from tile to tile.
  const source = g.data();
  const tileSize = 64;
  for (let j = 0; j < nz; j += tileSize)
    for (let i = 0; i < nx; i += tileSize) {
      const tile = new T.BufferGeometry();
      for (const [name, attr] of Object.entries(source.attributes)) tile.setAttribute(name, attr);
      const bounds = new T.Box3(),
        corner = new T.Vector3(),
        indices: number[] = [];
      const rowEnd = Math.min(nz, j + tileSize),
        colEnd = Math.min(nx, i + tileSize);
      for (let row = j; row <= rowEnd; row++) {
        if (row < rowEnd) indices.push(...g.indexes.slice((row * nx + i) * 6, (row * nx + colEnd) * 6));
        for (let col = i; col <= colEnd; col++)
          bounds.expandByPoint(
            corner.fromBufferAttribute(source.attributes.position, row * stride + col),
          );
      }
      tile.setIndex(indices);
      tile.boundingBox = bounds;
      tile.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
      const mesh = new T.Mesh(tile, mat);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.name = 'Sculpted terrain';
      scene.add(mesh);
    }
  return { grain: mat.map!, grade: terraces(ground, source) };
}
