import * as T from 'three';
import { Movement } from './railway/line.ts';
import { Train } from './vehicles/train.ts';
import { Ground, plantWoodland } from './world/habitat.ts';
import { land } from './world/land.ts';
import { rails } from './world/track.ts';
import { bakeScenery } from './render/scenery-shadow.ts';
import { lighting } from './render/light.ts';
import { buildings, interior } from './world/buildings.ts';
import { foliage } from './world/foliage.ts';
import { platformProps, lampPositions } from './world/platform.ts';
import { workshop } from './world/workshop.ts';
import { lens, stillSamples } from './render/lens.ts';
import { Navigation, views, type View } from './render/navigation.ts';
import { desk } from './interface/desk.ts';
import { Resolution } from './render/resolution.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#railway')!;
const boot = document.getElementById('boot')!;
const query = new URLSearchParams(location.search);
const motion = new Movement();
motion.paused = query.has('still');

function start() {
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.info.autoReset = false;
  const scene = new T.Scene();
  const light = lighting(scene, renderer),
    room = workshop(scene);
  const ground = new Ground();
  const woodland = plantWoodland(ground);
  const time = land(scene, ground);
  rails(scene);
  buildings(scene);
  platformProps(scene);
  const updateMeadow = foliage(scene, ground, woodland);
  // Finish all static shadow casters before adding the train.
  const updateSun = bakeScenery(scene, renderer, light.sun);
  const train = new Train(scene);
  const closeDetails = scene.children.filter((child) => child.userData.chips) as T.InstancedMesh[];
  let dusk = false,
    focus = true,
    dirty = true;
  const applyLight = (evening: boolean) => {
    dirty = true;
    dusk = evening;
    light.set(dusk);
    room(dusk);
    interior(dusk);
  };
  const nav = new Navigation(canvas, scene, (v, i) => {
    dirty = true;
    ui.view(v, i);
  });
  const camera = nav.camera;
  const render = lens(renderer, camera, lampPositions);
  const ui = desk(
    motion,
    {
      change: (v, i) => nav.mode(v, i),
      light: applyLight,
      lens: (on) => {
        focus = on;
        dirty = true;
      },
      key: (code, down) => nav.key(code, down),
      seek: (s) => {
        dirty = true;
        motion.distance = s;
        train.steam.reset();
        train.update(s, time.value, 0);
        nav.move(0, train.frames, s);
      },
    },
    { dusk: query.has('dusk'), clean: query.has('clean') },
  );
  const resolution = new Resolution(
    query.has('fullres') ? 'fullres' : query.has('adaptive') ? 'adaptive' : 'fixed',
  );
  let width = 1,
    height = 1;
  function setResolution() {
    const ratio = resolution.ratio(width, height, window.devicePixelRatio, motion.paused);
    if (
      renderer.getPixelRatio() !== ratio ||
      canvas.width !== Math.floor(width * ratio) ||
      canvas.height !== Math.floor(height * ratio)
    ) {
      renderer.setDrawingBufferSize(width, height, ratio);
      dirty = true;
    }
  }
  const resize = () => {
    dirty = true;
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    resolution.resize();
    setResolution();
    nav.resize(width, height);
  };
  resize();
  window.addEventListener('resize', resize);
  // Deterministic linkable views also make it possible to review the same frame repeatedly.
  if (query.has('s') && Number.isFinite(Number(query.get('s'))))
    motion.distance = Number(query.get('s'));
  const requested = query.get('view') as View;
  train.update(motion.distance, 0, 0);
  nav.move(0, train.frames, motion.distance);
  const subject = Number(query.get('car'));
  nav.mode(
    views.includes(requested) ? requested : 'follow',
    Number.isInteger(subject) && subject >= 0 && subject < train.frames.length ? subject : 0,
  );
  if (query.has('cam')) {
    const ar = query.get('cam')!.split(',').map(Number);
    if (ar.length === 6 && ar.every(Number.isFinite)) {
      nav.mode('free');
      camera.fov = 38;
      camera.updateProjectionMatrix();
      camera.position.fromArray(ar);
      nav.controls.target.fromArray(ar, 3);
    }
  }
  const lastView = new T.Matrix4();
  let lastFocus = -1,
    lastFov = -1,
    wasMoving = false;
  let last = 0;
  let stillIndex = 0;
  let frames = 0;
  const frame = (now: number) => {
    const dt = last === 0 ? 0 : Math.min(0.1, (now - last) / 1000);
    last = now;
    motion.advance(dt);
    if (!motion.paused && wasMoving) resolution.observe(dt);
    setResolution();
    if (!motion.paused) {
      time.value += dt;
      train.update(motion.distance, time.value, dt);
      dirty = true;
    }
    nav.move(dt, train.frames, motion.distance);
    camera.updateMatrix();
    // Orbit damping, zoom and keyboard travel must still work while the clock is stopped.
    // Avoid rendering and updating the DOM when the paused scene has settled.
    const changed =
      dirty ||
      wasMoving ||
      camera.fov !== lastFov ||
      Math.abs(lastFocus - nav.focus) > 1e-6 ||
      camera.matrix.elements.some((value, i) => Math.abs(value - lastView.elements[i]) > 1e-7);
    if (changed) stillIndex = 0;
    // Once the view settles, refine the paused photograph and then stop drawing.
    const refine = motion.paused && !changed && stillIndex < stillSamples;
    if (changed || refine) {
      if (dirty) ui.update(train.frames);
      renderer.info.reset();
      updateMeadow(camera);
      updateSun(train.frames);
      // Tiny chips disappear into the continuous textured bed beyond a pixel.
      const detailRange = canvas.height * camera.projectionMatrix.elements[5] * 0.023;
      // The material already includes gravel texture. Once the lens blurs
      // fine detail, taper the extra stones behind the subject.
      const chipRange = focus
        ? Math.min(detailRange, (nav.focus * 2.1 + 15) / Math.max(0.01, nav.blur))
        : detailRange;
      for (const detail of closeDetails) {
        const bounds = detail.boundingSphere!;
        const near = camera.position.distanceTo(bounds.center) - bounds.radius;
        const density = T.MathUtils.smoothstep(chipRange - near, 0, chipRange * 0.49);
        detail.count = Math.round(detail.userData.chips * density);
        detail.visible = detail.count > 0;
      }
      const sampled = render(
        scene,
        nav.focus,
        focus ? nav.blur : 0,
        dusk,
        motion.distance,
        motion.paused,
        refine ? stillIndex : -1,
        train.frames[0],
      );
      if (refine) stillIndex = sampled ? stillIndex + 1 : stillSamples;
      if (refine && stillIndex === stillSamples) canvas.dataset.settled = 'true';
      if (changed && canvas.dataset.settled) delete canvas.dataset.settled;
      lastView.copy(camera.matrix);
      lastFocus = nav.focus;
      lastFov = camera.fov;
      dirty = false;
    }
    wasMoving = !motion.paused;
    if (frames === 0) {
      boot.classList.add('ready');
      if (!motion.paused && !query.has('clean')) ui.welcome();
      performance.mark('railway-ready');
      if (import.meta.env.DEV)
        console.info('Railway ready', renderer.info.render.calls, renderer.info.render.triangles);
    }
    frames++;
    requestAnimationFrame(frame);
  };
  document.addEventListener('visibilitychange', () => {
    last = 0;
    dirty = true;
  });
  canvas.addEventListener('webglcontextlost', () => {
    boot.classList.remove('ready');
    boot.textContent = 'Restoring the railway…';
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  frame(performance.now());
}

function load() {
  try {
    start();
  } catch (e) {
    console.error(e);
    boot.innerHTML =
      'Unable to start the railway<small>This scene needs WebGL 2. Try a current browser with hardware acceleration enabled, then reload.</small>';
  }
}
requestAnimationFrame(() => requestAnimationFrame(load));
