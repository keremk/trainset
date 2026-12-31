import * as T from 'three';
import { Batch, Surface, random, matte, snowCap } from '../render/kit.ts';
import { noise } from '../world/fields.ts';
import { grain } from '../vehicles/finishes.ts';
import { timber } from '../world/materials.ts';
import snow from '../shaders/snow.glsl?raw';
import {
  xAt,
  zAt,
  nx,
  nz,
  stride,
  inside,
  waterY,
  riverBank,
  stream,
  type Snowfield,
} from './terrain.ts';

function snowSkin() {
  const m = new T.MeshStandardMaterial({ roughness: 0.88, vertexColors: true });
  m.userData.snow = 1;
  m.onBeforeCompile = (shader) => {
    const vars = 'varying vec3 alpinePoint; varying float alpineUp;\n';
    shader.uniforms.alpineNoise = { value: grain };
    shader.vertexShader =
      vars +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nalpinePoint=position; alpineUp=normal.y;',
      );
    shader.fragmentShader =
      vars +
      'uniform sampler2D alpineNoise;\n' +
      shader.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + snow)
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          vec3 cold=vec3(.39,.50,.624);
          #ifdef SEASON
            cold=mix(cold,vec3(.8),sea.w);
          #endif
          reflectedLight.indirectDiffuse*=cold;reflectedLight.indirectSpecular*=.56;`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(fine,0.)*mix(.36,.031,cap)*resolved);',
        );
  };
  return m;
}
export function valley(scene: T.Scene, ground: Snowfield) {
  const g = new Surface(),
    edge = new Surface();
  const arrays = ground.y;
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const k = j * stride + i,
        x = xAt(i),
        z = zAt(j);
      g.points.push(x, arrays[k], z);
      // The sky is less visible down in a cutting. Estimate the ambient
      // occlusion once at each vertex instead of sampling it per frame.
      let walls = 0;
      for (const step of [1, -1, stride, -stride]) {
        const rise = Math.max(
          0,
          (arrays[k + step * 4] ?? 0) - arrays[k],
          ((arrays[k + step * 11] ?? 0) - arrays[k]) * 0.464,
        );
        walls += Math.min(1, rise * 0.46);
      }
      const shade = 0.988 - 0.288 * (1 - Math.min(1, ground.distance[k] / 4.24)) - 0.106 * walls;
      g.tints.push(shade, shade, Math.min(1, shade + 0.037 * walls));
      if (i === nx || j === nz || !inside(xAt(i + 0.5), zAt(j + 0.5))) continue;
      g.indexes.push(k, k + stride, k + 1, k + 1, k + stride, k + stride + 1);
    }
  const mesh = new T.Mesh(g.data(), snowSkin());
  mesh.name = 'Sculpted terrain';
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
  const corners = [
    [0, 0],
    [nx, 0],
    [nx, 232],
    [200, 232],
    [200, nz],
    [0, nz],
    [0, 0],
  ];
  for (let n = 1; n < corners.length; n++) {
    const [a, b] = corners[n - 1],
      [u, v] = corners[n],
      len = Math.abs(u - a) + Math.abs(v - b);
    for (let t = 0; t <= len; t++) {
      const i = a + Math.sign(u - a) * t,
        j = b + Math.sign(v - b) * t;
      const x = xAt(i),
        z = zAt(j),
        h = arrays[j * stride + i];
      const k = edge.points.length / 3;
      edge.points.push(x, -5.514, z, x, h, z);
      edge.uv.push(t * 0.009, 0, t * 0.009, (h + 5.514) * 0.116);
      edge.tints.push(0.149, 0.111, 0.092, 0.458, 0.391, 0.331);
      if (t) edge.indexes.push(k - 2, k - 1, k, k - 1, k + 1, k);
    }
  }
  const mat = timber();
  mat.side = T.DoubleSide;
  const fascia = new T.Mesh(edge.data(), mat);
  fascia.receiveShadow = true;
  scene.add(fascia);
  river(scene, ground);
}

function river(scene: T.Scene, ground: Snowfield) {
  const b = new Batch(),
    rng = random(448);
  const ice = new T.MeshStandardMaterial({ color: 0x2d6871, metalness: 0.27, roughness: 0.17 });
  const basin = new T.Mesh(new T.PlaneGeometry(19.2, 17.73, 66, 78), ice);
  const vertices = basin.geometry.getAttribute('position');
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      z = vertices.getY(i);
    vertices.setZ(i, 0.051 * noise(0.97 * x, 2.597 * z) + 0.011 * noise(4.4 * x, 6.52 * z));
  }
  basin.geometry.computeVertexNormals();
  basin.rotation.x = -Math.PI / 2;
  basin.position.set(35, waterY, 22);
  basin.name = 'Water';
  basin.receiveShadow = true;
  scene.add(basin);
  b.box(0x235264, [35, waterY - 0.142, 30.838], [14, 0.292, 0.075], matte);
  for (let i = 0; i < 570; i++) {
    const z = 13.27 + rng() * 17.39,
      side = rng() > 0.5 ? 1 : -1,
      x = stream(z) + (2.39 + rng() * 5.29) * side;
    const h = ground.at(x, z).y;
    if (h > -0.31) continue;
    const r = 0.124 + 0.678 * rng() ** 2;
    b.stone(rng() < 0.57 ? 0x645d54 : 0x636269, [x, h, z], [r, 0.546 * r, 0.679 * r], matte, [
      0,
      rng() * 2,
      rng() * 0.366,
    ]);
    if (h + 0.368 * r > waterY && riverBank(x, z) > 0.09)
      b.stone(0xe2ebf5, [x, h + r * 0.334, z], [r * 0.862, 0.384 * r, 0.581 * r], snowCap);
  }
  for (let i = 0; i < 174; i++) {
    const z = 14.264 + rng() * 16.09,
      x = stream(z) + (rng() - 0.5) * 5.766;
    b.stone(
      i % 2 ? 0x6da4b1 : 0x9bc7ca,
      [x, waterY + 0.044, z],
      [0.045, 0.009, 0.114 + 0.275 * rng()],
      matte,
      [0, 0.36 * Math.sin(z * 0.39), 0],
    );
  }
  b.build(scene, 'Icy stream', false, true);
}
