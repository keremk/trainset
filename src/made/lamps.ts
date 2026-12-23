// Lamps of a made layout: a glow around each one, and light on the ground in the evening.
import * as T from 'three';
import type { Lamp } from '../box/wire.ts';
import { tableTop } from '../project/draft.ts';
import type { Spots } from '../render/lens.ts';
import { glow } from '../render/kit.ts';

// More lamps than this slow down a phone. The nearest ones shine on the ground.
const most = 24;

export function lampLight(lamps: Lamp[]) {
  const all = lamps.slice(0, 64).map((lamp) => {
    const [x, y, z] = lamp.at,
      color = new T.Color(lamp.color);
    const strongest = Math.max(0.05, color.r, color.g, color.b);
    return {
      at: new T.Vector3(x, y + tableTop, z),
      color,
      light: new T.Vector3(color.r, color.g, color.b).divideScalar(strongest),
      halo: Math.min(12, Math.max(0, lamp.halo)),
      pool: Math.min(24, Math.max(0.5, lamp.pool)),
    };
  });
  const n = Math.min(most, all.length);
  const spots: Spots = {
    places: Array.from({ length: Math.max(1, n) }, () => new T.Vector4(0, -900, 0, 1)),
    colors: Array.from({ length: Math.max(1, n) }, () => new T.Vector3()),
  };
  // All halos in one draw call, turned to the camera on the graphics card
  const root = new T.Group(),
    shown = all.filter((lamp) => lamp.halo > 0);
  const material = new T.MeshBasicMaterial({
    map: glow.map,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor,
    blendDst: T.OneFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
    fog: false,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 corner;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        mvPosition.xy+=corner;
        gl_Position=projectionMatrix*mvPosition;`,
      );
  };
  if (shown.length) {
    const position: number[] = [],
      corner: number[] = [],
      uv: number[] = [],
      color: number[] = [],
      index: number[] = [];
    shown.forEach(({ at, halo, light }, i) => {
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        position.push(at.x, at.y, at.z);
        corner.push((u - 0.5) * halo, (v - 0.5) * halo);
        uv.push(u, v);
        // The glow texture is warm already. Only pull it towards other colors.
        color.push(light.x, 0.4 + light.y * 1.1, 0.25 + light.z * 3);
      }
      index.push(...[0, 1, 2, 0, 2, 3].map((k) => k + i * 4));
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
    g.setAttribute('corner', new T.Float32BufferAttribute(corner, 2));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    g.setIndex(index);
    const mesh = new T.Mesh(g, material);
    mesh.name = 'Lamp glow';
    mesh.renderOrder = 9;
    mesh.raycast = () => {};
    root.add(mesh);
  }
  const eye = new T.Vector3();
  return {
    root,
    spots,
    dusk(evening: boolean) {
      material.opacity = evening ? 1 : 0.22;
    },
    // Fade the farthest ones, so that none switches on or off suddenly.
    update(camera: T.Camera) {
      if (all.length <= most) {
        if (spots.places[0].y === -900)
          all.forEach((lamp, i) => {
            spots.places[i].set(lamp.at.x, lamp.at.y, lamp.at.z, lamp.pool);
            spots.colors[i].copy(lamp.light);
          });
        return;
      }
      camera.getWorldDirection(eye);
      eye.multiplyScalar(30).add(camera.position);
      const near = all
        .map((lamp) => ({ lamp, d: lamp.at.distanceTo(eye) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, most + 1);
      const edge = near[most].d;
      near.slice(0, most).forEach(({ lamp, d }, i) => {
        spots.places[i].set(lamp.at.x, lamp.at.y, lamp.at.z, lamp.pool);
        spots.colors[i].copy(lamp.light).multiplyScalar(Math.min(1, (edge - d) / (edge * 0.12)));
      });
    },
  };
}
