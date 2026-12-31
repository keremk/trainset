import * as T from 'three';
import { Surface, random, TAU, texture, type V } from '../render/kit.ts';
import { time, wind } from '../motion/air.ts';
import { leafKinds } from '../render/season-kinds.ts';
import vertex from '../shaders/foliage.vert.glsl?raw';
import fragment from '../shaders/foliage.frag.glsl?raw';

// "kind" says what the seasons do to them.
// The sun still sees the cutout mask for shadows. In the colour pass
// coverage goes to the existing MSAA samples and never into exhaust alpha.
export function leafSurface(map: T.Texture, kind: number = leafKinds.broad) {
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping;
  map.anisotropy = 1;
  map.colorSpace = T.NoColorSpace;
  map.premultiplyAlpha = true;
  const mat = new T.MeshLambertMaterial({
    map,
    alphaTest: 0.35,
    alphaToCoverage: true,
    vertexColors: true,
    side: T.DoubleSide,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.ZeroFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.kTime = time;
    shader.uniforms.kWind = wind;
    shader.uniforms.leafKind = { value: kind };
    shader.vertexShader = vertex;
    shader.fragmentShader = fragment;
  };
  mat.userData.leaf = kind;
  return mat;
}

// Paint a hierarchy of twigs with small, uneven lobes and sparse tips.
// Their local brightness survives mip filtering apart from leaf coverage.
export function sprig(fir: boolean, winter = false) {
  return texture(384, 384, (c) => {
    const rn = random(fir ? 834 : 792);
    c.lineCap = 'round';
    const frost: number[][] = [];
    const ink = (v: number) =>
      winter
        ? 'rgb(' + Math.round(v * 0.26) + ',' + Math.round(v * 0.465) + ',' + Math.round(v * 0.381) + ')'
        : 'rgb(' + Math.round(v) + ',' + Math.round(v * 0.98) + ',' + Math.round(v * 0.83) + ')';
    const line = (x: number, y: number, u: number, v: number, t: number, w: number) => {
      c.strokeStyle = ink(t);
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.stroke();
    };
    line(192, 383, 193, 25, 66, fir ? 5 : 3);
    const count = fir ? 22 : 14;
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1,
        t = (i + rn()) / count;
      const x = 192 + rn() * 5 - 2.5,
        y = 370 - 312 * t;
      const radius = fir ? (1 - t) ** 0.64 : 0.08 + 0.92 * Math.sin(Math.PI * (0.08 + 0.91 * t));
      const len = (82 + rn() * 64) * radius,
        dy = Math.min(y - 28, len * (0.24 + rn() * 0.61));
      const u = x + len * side,
        v = y - dy;
      line(x, y, u, v, 97, 2.4);
      if (winter) frost.push([x, y, u, v]);
      const n = fir ? 10 : 9;
      for (let j = 0; j < n; j++) {
        const s = (j + 0.75) / n;
        const a = x + (u - x) * s,
          b = y + (v - y) * s;
        const tx = (rn() - 0.22) * side * (fir ? 39 : 62),
          ty = -Math.min(b - 18, (fir ? 4 : 9) + rn() * 52);
        const lum = 97 + rn() * 75 + s * 22 + t * 22;
        line(a, b, a + tx, b + ty, lum * 0.7, fir ? 1.86 : 1.29);
        for (let l = 0; l < 7; l++) {
          const f = rn();
          const px = a + tx * f,
            py = b + ty * f;
          const val = lum + rn() * 164 - 99 + f * 52;
          if (fir) {
            line(px, py, px + (rn() - 0.4) * side * 21, py - 2 - rn() * 13, val, 1.1 + rn() * 2.2);
          } else {
            c.fillStyle = ink(val);
            c.beginPath();
            c.ellipse(
              px + rn() * 22 - 11,
              py + rn() * 19 - 12,
              2.3 + rn() * 4.6,
              3.3 + rn() * 4.3,
              rn() * TAU,
              0,
              TAU,
            );
            c.fill();
          }
        }
      }
    }
    // Broad, uneven caps on the upper side of the bough. Keep tips dark
    // and leave pockets of needles between drifts, even from a distance.
    for (const [x, y, u, v] of frost) {
      const size = 9 + rn() * 10;
      for (let j = 0; j < 20; j++) {
        const t = rn() * 0.937;
        const a = x + (u - x) * t,
          b = y + (v - y) * t - rn() * 23;
        const r = (0.47 + rn() * 0.66) * size * (1 - t * 0.53);
        const lum = 132 + rn() * 99;
        c.fillStyle = 'rgb(' + lum * 0.91 + ',' + lum * 0.984 + ',' + lum * 1.07 + ')';
        c.beginPath();
        c.ellipse(a, b, r, 0.71 * r, Math.atan2(v - y, u - x), 0, TAU);
        c.fill();
      }
    }
  });
}

export function card(b: Surface, base: V, right: V, up: V, norm: V, light: number, root: number) {
  const k = b.points.length / 3;
  for (let i = 0; i < 4; i++) {
    const u = i % 2,
      r = u - 0.5,
      v = i >> 1;
    for (let j = 0; j < 3; j++) {
      b.points.push(base[j] + right[j] * r + up[j] * v);
      b.normals.push(norm[j] + right[j] * r * 0.58);
    }
    b.uv.push(u, v);
    const g = light * (v ? 1 : root);
    b.tints.push(g * (v ? 1.14 : 0.76), g, g * (v ? 0.99 : 1.04));
  }
  b.indexes.push(k, k + 1, k + 3, k, k + 3, k + 2);
}
