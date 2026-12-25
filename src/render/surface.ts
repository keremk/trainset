// How high everything on the table is, houses, trees and bridges included. One picture from
// above gives it for any layout. A camera that has to see something can then look for a way.
import * as T from 'three';

const span = 130;
export function surface(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  half: { x: number; z: number },
  // Things that move, or that the camera may look through
  without: readonly T.Object3D[],
) {
  const columns = Math.ceil(half.x * 2),
    rows = Math.ceil(half.z * 2),
    top = 110,
    target = new T.WebGLRenderTarget(columns, rows, { magFilter: T.NearestFilter, minFilter: T.NearestFilter }),
    pixels = new Uint8Array(columns * rows * 4),
    camera = new T.OrthographicCamera(-half.x, half.x, half.z, -half.z, 0, span),
    material = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, blending: T.NoBlending, side: T.DoubleSide });
  camera.position.y = top;
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  const hidden = scene.children.filter((o) => o.visible && (without.includes(o) || o.name === 'Workshop'));
  scene.traverse((o) => {
    const { material: m } = o as T.Mesh;
    if (o.visible && (o instanceof T.Sprite || (m && !Array.isArray(m) && m.transparent && !m.depthWrite))) hidden.push(o);
  });
  for (const o of hidden) o.visible = false;
  const before = { target: renderer.getRenderTarget(), color: renderer.getClearColor(new T.Color()), alpha: renderer.getClearAlpha() },
    { autoUpdate } = renderer.shadowMap;
  const { overrideMaterial, background } = scene;
  try {
    renderer.shadowMap.autoUpdate = false;
    scene.overrideMaterial = material;
    scene.background = null;
    renderer.setClearColor(0xffffff, 1);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, columns, rows, pixels);
  } finally {
    renderer.setRenderTarget(before.target);
    renderer.setClearColor(before.color, before.alpha);
    renderer.shadowMap.autoUpdate = autoUpdate;
    Object.assign(scene, { overrideMaterial, background });
    for (const o of hidden) o.visible = true;
    target.dispose();
    material.dispose();
  }
  // The rows of the picture begin at the front of the table.
  return (x: number, z: number) => {
    const i = Math.floor(x + half.x),
      j = rows - 1 - Math.floor(z + half.z);
    if (i < 0 || j < 0 || i >= columns || j >= rows) return -1e3;
    const k = 4 * (j * columns + i),
      depth = pixels[k] / 256 + pixels[k + 1] / 65536;
    return depth > 0.995 ? -1e3 : top - depth * span;
  };
}
