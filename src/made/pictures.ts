// Pictures of a finished layout for the start page, kept in this browser. They match the
// ready-made ones of the starters, which come from tools/start-media.
import * as T from 'three';
import { keep } from '../project/store.ts';
import type { OpenProject } from '../railway/projects.ts';
import type { Page } from './live.ts';

// Render once on black and once on white. Their difference is the alpha of each pixel.
const sheet = new T.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: { dark: { value: null }, bright: { value: null }, mask: { value: false } },
  vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `varying vec2 at;
    uniform sampler2D dark, bright;
    uniform bool mask;
    void main() {
      vec3 k = texture2D(dark, at).rgb, w = texture2D(bright, at).rgb;
      float a = clamp(1. - dot(w - k, vec3(.3333)), 0., 1.);
      gl_FragColor = vec4(pow(max(k / max(a, .002) * .99, 0.), vec3(1.043)), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      if (mask) gl_FragColor = vec4(vec3(a), 1.);
    }`,
});
const quad = new T.Mesh(new T.PlaneGeometry(2, 2), sheet);
quad.frustumCulled = false;
const print = new T.Scene().add(quad),
  flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

function cutOut({ renderer, scene, season }: Page, camera: T.Camera, w: number, h: number) {
  const { background, fog } = scene,
    around = scene.children.filter((o) => o.name === 'Workshop'),
    clear = renderer.getClearColor(new T.Color()).clone();
  scene.background = scene.fog = null;
  for (const o of around) o.visible = false;
  renderer.setDrawingBufferSize(w, h, 1);
  renderer.shadowMap.needsUpdate = true;
  const plates = [0x000000, 0xffffff].map((color) => {
    const plate = new T.WebGLRenderTarget(w * 2, h * 2, { type: T.HalfFloatType, samples: 4 });
    renderer.setClearColor(color, 1);
    renderer.setRenderTarget(plate);
    renderer.clear();
    season(() => renderer.render(scene, camera));
    return plate;
  });
  Object.assign(scene, { background, fog });
  for (const o of around) o.visible = true;
  renderer.setClearColor(clear, 1);
  renderer.setRenderTarget(null);
  sheet.uniforms.dark.value = plates[0].texture;
  sheet.uniforms.bright.value = plates[1].texture;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const c = out.getContext('2d', { willReadFrequently: true })!;
  const [colors, alphas] = [false, true].map((mask) => {
    sheet.uniforms.mask.value = mask;
    renderer.render(print, flat);
    c.drawImage(renderer.domElement, 0, 0);
    return c.getImageData(0, 0, w, h);
  });
  for (let i = 0; i < alphas.data.length; i += 4) colors.data[i + 3] = alphas.data[i];
  c.putImageData(colors, 0, 0);
  for (const plate of plates) plate.dispose();
  return out;
}

const pause = () => new Promise<void>((done) => setTimeout(done, 350));
const saved = (canvas: HTMLCanvasElement) => canvas.toDataURL('image/webp', 0.82);
export async function portray(id: string, page: Page, project: OpenProject, revision: number, shows?: number) {
  const { nav } = page,
    { x: wide, z: deep } = project.line.extent;
  const first = project.look.cameras.shots[0]?.id ?? 'follow';
  const window = saved(
    page.photograph(
      1440,
      760,
      false,
      () => {
        nav.mode(first);
        nav.move(0, page.frames(), page.distance());
      },
      false,
    )[0],
  );
  page.settle();
  await pause();
  // Every layout shares this camera, so a bigger table looks bigger.
  const [w, h] = [1296, 900],
    camera = new T.PerspectiveCamera(24, w / h, 5, 2000),
    pitch = (44 * Math.PI) / 180,
    yaw = (-20 * Math.PI) / 180,
    center = new T.Vector3(0, -13, 0);
  const away = new T.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)),
    corner = new T.Vector3();
  // Step back until a table that is larger than the starters fits.
  for (let distance = 404; distance < 1600; distance *= 1.04) {
    camera.position.copy(away).multiplyScalar(distance).add(center);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    const fits = [-1, 1].every((x) =>
      [-1, 1].every((z) =>
        [-13, 14].every((y) => {
          corner.set(x * wide, y, z * deep).project(camera);
          return Math.abs(corner.x) < 0.96 && Math.abs(corner.y) < 0.96;
        }),
      ),
    );
    if (fits) break;
  }
  const table = saved(cutOut(page, camera, w, h));
  page.settle();
  await pause();
  // One scene unit wider than the table on each side, like the starters
  const high = new T.OrthographicCamera(-wide - 1, wide + 1, deep + 1, -deep - 1, 1, 900);
  high.up.set(0, 0, -1);
  high.position.set(0, 400, 0);
  high.lookAt(0, 0, 0);
  high.updateMatrixWorld();
  const top = saved(cutOut(page, high, Math.round((wide + 1) * 10), Math.round((deep + 1) * 10)));
  page.settle();
  await keep({ id, pictures: { window, table, top, revision, ...(shows === undefined ? {} : { shows }) } }, { create: false });
}
