// Photograph a whole layout on a transparent ground for the start page.
// tools/start-media.mjs drives this page. It is outside the production build.
import * as T from 'three';
import { openingLayout, projects } from '../../src/railway/projects.ts';
import { type Copy } from '../../src/railway/layout.ts';
import { Movement } from '../../src/railway/line.ts';
import { RouteService } from '../../src/track/running.ts';
import { Train } from '../../src/vehicles/train.ts';
import { runOthers } from '../../src/railway/timetable.ts';
import { framesOf, loopTrains } from '../../src/vehicles/others.ts';
import { ModelLibrary } from '../../src/vehicles/library.ts';
import { Ground, plantWoodland } from '../../src/world/habitat.ts';
import { clearings } from '../../src/world/settlement.ts';
import { land } from '../../src/world/land.ts';
import { rails } from '../../src/world/track.ts';
import { buildings, interior } from '../../src/world/buildings.ts';
import { foliage } from '../../src/world/foliage.ts';
import { platformProps } from '../../src/world/platform.ts';
import { bakeScenery } from '../../src/render/scenery-shadow.ts';
import { lighting } from '../../src/render/light.ts';

const id = new URLSearchParams(location.search).get('id')!;
const project = projects[id];
const { look, line } = project;
const canvas = document.querySelector('canvas')!;
const renderer = new T.WebGLRenderer({
  canvas,
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.toneMapping = T.ACESFilmicToneMapping;
const scene = new T.Scene();
const light = lighting(scene, renderer, look.light);

function meadow() {
  const ground = new Ground(),
    woodland = plantWoodland(ground);
  const { grade } = land(scene, ground);
  rails(scene);
  const library = new ModelLibrary([...buildings(scene), ...platformProps(scene)], scene);
  const scenery = library.sites.map((s) => s.base);
  const update = foliage(scene, ground, woodland);
  return {
    library,
    scenery,
    update,
    grade: (items: Copy[]) => {
      const changed = clearings(items, scenery);
      update.clear(changed);
      grade(changed, items);
    },
  };
}
const railway =
  project.scene.kind === 'alps'
    ? (await import('../../src/alps/scene.ts')).alps(scene)
    : project.scene.kind === 'made'
      ? await (await import('../../src/made/scene.ts')).made(scene, project, true)
      : meadow();
if ('outcome' in railway && railway.outcome && 'error' in railway.outcome) throw Error(railway.outcome.error);
const initial = openingLayout(project, railway.scenery);
railway.library.repaint(initial.scenery);
railway.grade(initial.scenery);
const service = line.single ? undefined : new RouteService(initial.trains[0].cars, new URLSearchParams(), line);
const motion = service ?? new Movement();
// Park the steam train by its station.
if (!service) motion.distance = 60;
const sun = bakeScenery(scene, renderer, light.sun, !line.single);
// The bridges of turntables move, so their shadows come with those of the trains.
const tables = 'turntables' in railway ? railway.turntables(scene) : undefined;
const train = new Train(scene, railway.library, initial.trains[0].cars);
train.path = service?.path;
train.update(motion.distance, 0, 0);
const others = loopTrains(scene, railway.library, project, initial.trains);
runOthers(others, 0, 0);
interior(false);
scene.background = null;
scene.fog = null;
const bounds = new T.Box3(),
  part = new T.Box3();
for (const child of scene.children) {
  part.setFromObject(child);
  if (!part.isEmpty() && part.min.y > -60 && part.max.y < 200) bounds.union(part);
}

// Render once on black and once on white. Their difference is the alpha of each
// pixel, including soft edges. Grade the result like the app's own lens.
const mix = new T.ShaderMaterial({
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: T.NoBlending,
  uniforms: {
    dark: { value: null },
    bright: { value: null },
    exposure: { value: line.single ? 1.12 : 0.99 },
  },
  vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `varying vec2 at;
    uniform sampler2D dark, bright;
    uniform float exposure;
    void main() {
      vec3 k = texture2D(dark, at).rgb, w = texture2D(bright, at).rgb;
      float a = clamp(1. - dot(w - k, vec3(.3333)), 0., 1.);
      gl_FragColor = vec4(pow(max(k / max(a, .002) * exposure, 0.), vec3(1.043)), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * a, a);
    }`,
});
const sheet = new T.Mesh(new T.PlaneGeometry(2, 2), mix);
sheet.frustumCulled = false;
const print = new T.Scene().add(sheet);
const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

function photograph(camera: T.Camera, width: number, height: number, quality: number) {
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  railway.update(camera as T.PerspectiveCamera);
  sun([...framesOf([train, ...others.map((o) => o.train)]), ...(tables?.pivots ?? [])]);
  renderer.shadowMap.needsUpdate = true;
  const plates = [0x000000, 0xffffff].map((color) => {
    const plate = new T.WebGLRenderTarget(width * 2, height * 2, { type: T.HalfFloatType, samples: 4 });
    renderer.setClearColor(color, 1);
    renderer.setRenderTarget(plate);
    renderer.clear();
    renderer.render(scene, camera);
    return plate;
  });
  renderer.setRenderTarget(null);
  renderer.setClearColor(0, 0);
  mix.uniforms.dark.value = plates[0].texture;
  mix.uniforms.bright.value = plates[1].texture;
  renderer.clear();
  renderer.render(print, flat);
  for (const plate of plates) plate.dispose();
  return canvas.toDataURL('image/webp', quality);
}

const studio = {
  // Layouts share this camera, so a bigger table looks bigger. From the size of Bernina Pass
  // on, it steps back to keep the corners in the picture while the table turns.
  turned(yaw: number, width: number, height: number) {
    const camera = new T.PerspectiveCamera(24, width / height, 5, 2000);
    const pitch = (44 * Math.PI) / 180,
      a = (yaw * Math.PI) / 180,
      distance = 404 * Math.max(1, Math.hypot(line.extent.x, line.extent.z) / 118.6),
      center = new T.Vector3(0, -13, 0);
    camera.position
      .set(Math.sin(a) * Math.cos(pitch), Math.sin(pitch), Math.cos(a) * Math.cos(pitch))
      .multiplyScalar(distance)
      .add(center);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    return photograph(camera, width, height, 0.8);
  },
  // Straight down at a fixed number of pixels per scene unit.
  above(scale: number, quality: number) {
    const size = bounds.getSize(new T.Vector3()).addScalar(2),
      center = bounds.getCenter(new T.Vector3());
    const camera = new T.OrthographicCamera(-size.x / 2, size.x / 2, size.z / 2, -size.z / 2, 1, 900);
    camera.up.set(0, 0, -1);
    camera.position.set(center.x, 400, center.z);
    camera.lookAt(center.x, 0, center.z);
    camera.updateMatrixWorld();
    return photograph(camera, Math.round(size.x * scale), Math.round(size.z * scale), quality);
  },
};
export type Studio = typeof studio;
Object.assign(window, { studio });
