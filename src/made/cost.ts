// How long the surfaces of a new layout take to draw. An author can't see this, and a rich
// shader over the whole land can cost more than everything that stands on it.
import * as T from 'three';
import { soil } from '../box/ground.ts';

const apart = 7;
// Times a surface may take as long as the app's own ground on the same shape
export const dear = 1.5;

export function surfaces(renderer: T.WebGLRenderer, scene: T.Scene, land: T.Object3D, view: T.Vector3) {
  const target = new T.WebGLRenderTarget(1280, 800, { type: T.HalfFloatType }),
    camera = new T.PerspectiveCamera(38, 1.6, 0.5, 2000),
    pixel = new Uint16Array(4),
    plain = soil();
  const old = { target: renderer.getRenderTarget(), shadows: renderer.shadowMap.needsUpdate, background: scene.background };
  const lights: T.Object3D[] = [];
  scene.traverse((o) => {
    if ((o as T.Light).isLight && o.visible) lights.push(o);
  });
  const candidates: { mesh: T.Mesh; size: number }[] = [];
  const ball = new T.Sphere();
  land.traverseVisible((o) => {
    if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh || !(o.material instanceof T.MeshStandardMaterial)) return;
    // Only shaders that came with the layout
    if (o.material.transparent || !o.material.customProgramCacheKey().startsWith('made-') || !o.geometry.getAttribute('color')) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    ball.copy(o.geometry.boundingSphere!).applyMatrix4(o.matrixWorld);
    if (ball.radius < 8) return;
    candidates.push({ mesh: o, size: ball.radius });
  });
  candidates.sort((a, b) => b.size - a.size);
  const time = () => {
    let best = Infinity;
    for (let i = 0; i < 7; i++) {
      const start = performance.now();
      renderer.render(scene, camera);
      // Reading a pixel waits until the picture is done.
      renderer.readRenderTargetPixels(target, 0, 0, 1, 1, pixel);
      // The first one prepares the shader.
      if (i) best = Math.min(best, performance.now() - start);
    }
    return best;
  };
  const found: { name: string; times: number }[] = [];
  try {
    renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(target);
    scene.background = null;
    camera.layers.set(apart);
    for (const light of lights) light.layers.enable(apart);
    // What a picture takes with nothing in it
    const empty = time();
    const seen = new Set<T.Material>();
    for (const { mesh } of candidates) {
      const skin = mesh.material as T.Material;
      if (seen.has(skin) || seen.size >= 8) continue;
      seen.add(skin);
      // Fill the picture with this one shape.
      ball.copy(mesh.geometry.boundingSphere!).applyMatrix4(mesh.matrixWorld);
      camera.position.copy(view).normalize().multiplyScalar(ball.radius * 2.2).add(ball.center);
      camera.lookAt(ball.center);
      camera.updateMatrixWorld();
      mesh.layers.enable(apart);
      const own = time() - empty;
      mesh.material = plain;
      const usual = Math.max(0.3, time() - empty);
      mesh.material = skin;
      mesh.layers.disable(apart);
      if (own > usual * dear && own > 1.5) found.push({ name: mesh.name, times: own / usual });
    }
  } finally {
    for (const light of lights) light.layers.disable(apart);
    scene.background = old.background;
    renderer.setRenderTarget(old.target);
    renderer.shadowMap.needsUpdate = old.shadows;
    target.dispose();
    plain.dispose();
  }
  return found.sort((a, b) => b.times - a.times);
}
