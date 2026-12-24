import * as T from 'three';
import { activeProject, openingTrain, projects } from './railway/projects.ts';
import type { Recovery } from './made/recovery.ts';
import type { Kept } from './project/store.ts';
import { switchView } from './interface/layouts.ts';
import { RouteService, halfEngine, unit, serviceSpeed } from './track/running.ts';
import { catalog, isVehicle, modelIds } from './railway/catalog.ts';
import { Movement, wrap } from './railway/line.ts';
import { Train } from './vehicles/train.ts';
import { framesOf, otherTrains, runOthers } from './vehicles/others.ts';
import { ModelLibrary } from './vehicles/library.ts';
import { initialLayout, trainLength, Workshop, type Copy } from './railway/layout.ts';
import { Builder } from './interface/builder.ts';
import { Ground, plantWoodland } from './world/habitat.ts';
import { Plots } from './world/plots.ts';
import { clearings } from './world/settlement.ts';
import { land } from './world/land.ts';
import { height } from './world/fields.ts';
import { rails } from './world/track.ts';
import { bakeScenery } from './render/scenery-shadow.ts';
import { lighting } from './render/light.ts';
import { buildings, interior } from './world/buildings.ts';
import { foliage } from './world/foliage.ts';
import { platformProps, lampPositions } from './world/platform.ts';
import { workshop as buildRoom } from './world/workshop.ts';
import { lens, stillSamples } from './render/lens.ts';
import { Navigation, viewsFor, type View } from './render/navigation.ts';
import { desk } from './interface/desk.ts';
import { Resolution, graphics } from './render/resolution.ts';
import { railwaySound } from './sound/player.ts';
import { trackPage } from './analytics/analytics.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#railway')!;
const boot = document.getElementById('boot')!;
const query = new URLSearchParams(location.search);
const id = activeProject(query),
  project = projects[id],
  { look, line } = project;

function countryside(scene: T.Scene) {
  const ground = new Ground();
  const woodland = plantWoodland(ground);
  const { time, grade } = land(scene, ground);
  rails(scene);
  const plots = new Plots(ground);
  const library = new ModelLibrary([...buildings(scene), ...platformProps(scene)], scene);
  const scenery = library.sites.map((s) => s.base);
  const update = foliage(scene, ground, woodland);
  function settle(items: Copy[], invalid?: string) {
    const changed = clearings(invalid ? items.filter((c) => c.id !== invalid) : items, scenery);
    update.clear(changed);
    grade(changed, items);
  }
  return {
    time,
    plots,
    grade: settle,
    library,
    scenery,
    update,
    region: { bounds: line.extent, height },
    lamps: lampPositions,
  };
}

// The table of this page, whatever it is made of
async function table(scene: T.Scene, alone: boolean, recovery?: Recovery) {
  const { kind } = project.scene;
  if (kind === 'alps') return (await import('./alps/scene.ts')).alps(scene);
  if (kind === 'meadow') return countryside(scene);
  return (await import('./made/scene.ts')).made(scene, project, alone, recovery);
}

async function start(kept?: Kept, recovery?: Recovery) {
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.info.autoReset = false;
  const live = kept?.draft ? await import('./made/live.ts') : undefined;
  const shaderErrors = live?.watchShaders(renderer);
  const scene = new T.Scene();
  const light = lighting(scene, renderer, look.light),
    room = buildRoom(scene, look.shade, line.extent);
  const railway = await table(scene, !kept?.key, recovery);
  const made = 'outcome' in railway ? railway : undefined;
  // An owner's layout says what went wrong and whom to ask. A starter has nobody to ask.
  if (!kept && made?.outcome && 'error' in made.outcome) {
    console.error(made.outcome.error);
    boot.innerHTML =
      project.title + ' could not be built<small>Reload this page and keep it in view. If that doesn’t help, close other busy pages.</small>';
    return;
  }
  const { time, plots, library, update: updateMeadow, grade: settleGround } = railway;
  const initial = initialLayout(railway.scenery, openingTrain(project));
  // A bare table, model preview or failed build must never become the new
  // baseline. Even a complete build waits for its first frame before saving.
  const complete = made?.outcome && 'pack' in made.outcome &&
    (!kept || (kept.draft?.files['landscape.js']?.text.trim() && !made.outcome.pack.report.problems.length));
  let workshop: Workshop;
  let commit: (() => void) | undefined;
  try {
    let storage: Pick<Storage, 'getItem' | 'setItem'> | undefined = window.localStorage;
    if (made) {
      if (complete || made.fallback) {
        const { reconcile } = await import('./made/reconcile.ts');
        const changes = reconcile(localStorage, project.rules, initial, plots, (model) => Object.hasOwn(catalog, model));
        storage = changes;
        if (complete) commit = changes.commit;
      } else storage = undefined;
    }
    workshop = new Workshop(initial, storage, plots.validate, project.rules);
    if (made && !complete) workshop.warning = 'This is a preview. Changes here last only until the scenery updates.';
  } catch {
    workshop = new Workshop(initial, undefined, plots.validate, project.rules);
    workshop.warning = 'Browser storage is unavailable. Changes last for this session.';
  }
  library.repaint(workshop.current.scenery);
  settleGround(workshop.current.scenery);
  const service = line.single
    ? undefined
    : new RouteService(workshop.current.train, query, line, project.speed);
  const motion = service ?? new Movement();
  motion.paused = query.has('still');
  if (!service) motion.speed = serviceSpeed(query, project.speed);
  if (!service && query.has('reverse')) motion.direction = -1;
  if (!service && query.has('front') && Number.isFinite(Number(query.get('front'))))
    motion.distance = Number(query.get('front')) * unit - halfEngine(workshop.current.train);
  // Finish all static shadow casters before adding the train.
  const longest = made ? Math.max(...modelIds.map((id) => (isVehicle(id) ? catalog[id].length : 0))) / 2 : 12;
  const updateSun = bakeScenery(scene, renderer, light.sun, !line.single, longest);
  const train = new Train(scene, library, workshop.current.train);
  train.path = service?.path;
  const others = otherTrains(scene, library, project);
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
    made?.dusk(dusk);
  };
  const { region } = railway;
  const nav = new Navigation(
    canvas,
    scene,
    (v, i) => {
      dirty = true;
      ui.view(v, i);
    },
    train,
    look.cameras,
    {
      ...region,
      follow:
        service && 'follow' in region
          ? (s, lead, portrait) => region.follow(service.drive.route, s, lead, portrait)
          : undefined,
    },
  );
  const camera = nav.camera;
  const sound = railwaySound(project, train, others, motion, camera, kept?.draft?.sounds);
  const render = lens(renderer, camera, railway.lamps, region.bounds, look);
  let builder: Builder | undefined;
  let resume:
    | { view: View; id: string; paused: boolean; eye: T.Vector3; center: T.Vector3; fov: number }
    | undefined;
  const resolution = new Resolution(graphics(query));
  const ui = desk(
    motion,
    train.stock,
    {
      change: (v, i) => nav.mode(v, i),
      sound,
      graphics: resolution.mode,
      quality: (mode) => {
        resolution.choose(mode);
        dirty = true;
      },
      build: () => build(false),
      track: () => showTrack(),
      light: applyLight,
      lens: (on) => {
        focus = on;
        dirty = true;
      },
      key: (code, down) => nav.key(code, down),
      seek: (s) => {
        dirty = true;
        if (service) service.seek(s);
        else motion.distance = s;
        train.steam.reset();
        train.update(motion.distance, time.value, 0);
        nav.move(0, train.frames, motion.distance);
      },
    },
    { dusk: query.has('dusk'), clean: query.has('clean') },
  );
  function showTrack() {
    const front = service ? service.drive.front : wrap(motion.distance + halfEngine(train.items)) / unit;
    const show = () =>
      switchView(id, true, {
        front,
        route: service?.drive.route.name ?? 'station',
        pending: service?.drive.pending,
        direction: motion.direction,
        still: builder?.active ? !!resume?.paused : motion.paused,
        dusk,
        speed: motion.speed,
      });
    if (builder?.active) builder.beforeSwitch(show);
    else show();
  }
  document.addEventListener('click', (e) => {
    if (e.target instanceof Element && e.target.closest('[data-track]')) showTrack();
  });
  const benchmark = query.has('benchmark');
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
    if (builder?.active) {
      const rect = builder.viewport.getBoundingClientRect();
      Object.assign(canvas.style, {
        left: rect.x + 'px',
        top: rect.y + 'px',
        width: rect.width + 'px',
        height: rect.height + 'px',
      });
    } else {
      for (const field of ['width', 'height', 'left', 'top']) canvas.style.removeProperty(field);
    }
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    resolution.resize();
    setResolution();
    if (!builder?.active || !builder.inspecting) nav.resize(width, height);
    if (builder?.active) builder.resize(width, height);
  };

  // On a phone lying on its side Safari first leaves the camera cutout's margins free. It
  // widens the page after its last resize event, so only an observer sees the final size.
  const widened = new ResizeObserver(() => {
    const view = builder?.active ? builder.viewport : canvas;
    if (view.offsetWidth !== width || view.offsetHeight !== height) resize();
  });

  function build(initial: boolean) {
    if (builder?.active) return;
    trackPage('build', id);
    resume = {
      view: nav.view,
      id: train.items[nav.subject].id,
      paused: motion.paused,
      eye: camera.position.clone(),
      center: nav.controls.target.clone(),
      fov: camera.fov,
    };
    motion.paused = true;
    sound.silence();
    nav.building = true;
    document.getElementById('desk')!.hidden = true;
    builder ??= new Builder(workshop, scene, renderer, nav, train, library, plots, {
      resize,
      track: () => showTrack(),
      redraw: () => {
        dirty = true;
        delete canvas.dataset.settled;
        renderer.shadowMap.needsUpdate = true;
      },
      show: (layout, invalid) => {
        if (train.items !== layout.train) {
          service?.setTrain(layout.train);
          train.configure(layout.train);
          train.update(motion.distance, time.value, 0);
          ui.setStock(train.stock);
        }
        if (library.repaint(layout.scenery)) {
          settleGround(layout.scenery, invalid);
          updateSun.invalidate();
        }
        ui.update(train.frames);
        dirty = true;
        renderer.shadowMap.needsUpdate = true;
      },
      run: (selected) => {
        trackPage('run', id);
        const previous = resume!;
        motion.paused = previous.paused;
        nav.building = false;
        document.getElementById('desk')!.hidden = false;
        resize();
        nav.move(0, train.frames, motion.distance);
        const restored = train.items.findIndex((c) => c.id === previous.id);
        const index = train.items.findIndex((c) => c.id === selected);
        nav.mode(previous.view, restored < 0 ? Math.max(index, 0) : restored);
        if (previous.view === 'free') {
          camera.position.copy(previous.eye);
          camera.fov = previous.fov;
          camera.updateProjectionMatrix();
          nav.controls.target.copy(previous.center);
          nav.controls.update();
        }
        renderer.shadowMap.needsUpdate = true;
        ui.sync();
        canvas.focus({ preventScroll: true });
      },
    });
    for (const id of ['board-window', 'model-window', 'place-view'])
      widened.observe(document.getElementById(id)!);
    builder.open(
      initial && !query.has('car') ? undefined : resume.id,
      initial ? query.get('model') : undefined,
      initial ? query.get('place') : undefined,
    );
  }
  resize();
  window.addEventListener('resize', resize);
  widened.observe(document.getElementById('desk')!);
  // Deterministic linkable views also make it possible to review the same frame repeatedly.
  if (query.has('s') && Number.isFinite(Number(query.get('s')))) {
    const s = Number(query.get('s'));
    if (service) service.seek(s);
    else motion.distance = s;
  }
  const requested = query.get('view') as View;
  train.update(motion.distance, 0, 0);
  runOthers(others, 0, 0);
  nav.move(0, train.frames, motion.distance);
  const subject = Number(query.get('car'));
  nav.mode(
    viewsFor(look.cameras).includes(requested) ? requested : 'follow',
    Number.isInteger(subject) && subject >= 0 && subject < train.frames.length ? subject : 0,
  );
  if (requested === 'layout' && query.has('frame'))
    nav.frameTable(query.get('frame')!.split(',').map(Number));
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
  if (query.has('model') || query.has('build') || query.has('place')) build(true);
  // Fit the light, the plants and the smallest stones to this camera.
  function prepare(changed: boolean) {
    if (changed)
      light.workDistance(nav.building || nav.relief || nav.view === 'layout' ? nav.focus : 0);
    const detail = resolution.distance(motion.paused);
    if (made) made.update(camera, detail);
    else updateMeadow(camera);
    updateSun(framesOf(train, others));
    // Tiny chips disappear into the continuous textured bed beyond a pixel.
    const detailRange = canvas.height * camera.projectionMatrix.elements[5] * 0.023;
    // The material already includes gravel texture. Once the lens blurs
    // fine detail, taper the extra stones behind the subject.
    const chipRange = detail * (focus
      ? Math.min(detailRange, (nav.focus * 2.1 + 15) / Math.max(0.01, nav.blur))
      : detailRange);
    for (const detail of closeDetails) {
      const bounds = detail.boundingSphere!;
      const near = camera.position.distanceTo(bounds.center) - bounds.radius;
      const density = T.MathUtils.smoothstep(chipRange - near, 0, chipRange * 0.49);
      detail.count = Math.round(detail.userData.chips * density);
      detail.visible = detail.count > 0;
    }
  }
  const lastView = new T.Matrix4();
  let lastFocus = -1,
    lastFov = -1,
    wasMoving = false;
  let last = 0;
  let stillIndex = 0;
  let frames = 0;
  let travelled = 0;
  const frame = (now: number) => {
    const dt = last === 0 ? 0 : Math.min(0.1, (now - last) / 1000);
    last = now;
    const before = motion.distance;
    motion.advance(dt);
    if (!benchmark && !document.hidden && !motion.paused && wasMoving) resolution.observe(dt);
    setResolution();
    if (!motion.paused) {
      time.value += dt;
      train.update(motion.distance, time.value, dt);
      if (others.length) {
        runOthers(others, dt, time.value, motion.speed / project.speed);
        // Shadows are drawn again after this much movement, whichever way the trains go.
        travelled += Math.max(Math.abs(motion.distance - before), (motion.speed / 3.6) * dt);
      }
      dirty = true;
    }
    const studio = builder?.active && builder.inspecting ? builder.studio : undefined;
    if (studio) studio.update(dt);
    else nav.move(dt, train.frames, motion.distance);
    const activeCamera = studio?.camera ?? camera;
    const focusDistance = studio?.controls.getDistance() ?? nav.focus;
    activeCamera.updateMatrix();
    sound.update(nav.view === 'cab');
    // Orbit damping, zoom and keyboard travel must still work while the clock is stopped.
    // Avoid rendering and updating the DOM when the paused scene has settled.
    const changed =
      dirty ||
      wasMoving ||
      activeCamera.fov !== lastFov ||
      Math.abs(lastFocus - focusDistance) > 1e-6 ||
      activeCamera.matrix.elements.some((value, i) => Math.abs(value - lastView.elements[i]) > 1e-7);
    if (changed) stillIndex = 0;
    // Once the view settles, refine the paused photograph and then stop drawing.
    const refine = motion.paused && !changed && stillIndex < stillSamples;
    if (changed || refine) {
      if (dirty) ui.update(train.frames);
      renderer.info.reset();
      if (!studio) {
        if (builder?.active && changed) builder.update();
        prepare(changed);
      }
      const sampled = render(
        studio?.scene ?? scene,
        focusDistance,
        studio ? 0 : focus ? nav.blur : 0,
        studio ? false : dusk,
        others.length ? travelled : motion.distance,
        motion.paused,
        refine ? stillIndex : -1,
        framesOf(train, others),
        train.engine.headlight,
        activeCamera,
        dirty && motion.paused,
      );
      if (refine) stillIndex = sampled ? stillIndex + 1 : stillSamples;
      if (refine && stillIndex === stillSamples) canvas.dataset.settled = 'true';
      if (changed && canvas.dataset.settled) delete canvas.dataset.settled;
      lastView.copy(activeCamera.matrix);
      lastFocus = focusDistance;
      lastFov = activeCamera.fov;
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
    sound.silence();
    motion.paused = true;
    boot.classList.remove('ready');
    boot.textContent = 'Restoring the railway…';
  });
  canvas.addEventListener('webglcontextrestored', () => {
    if (!recovery) location.reload();
    else if (!recovery.retry()) boot.textContent = 'The browser could not restore the railway. Please reload this page.';
  });
  frame(performance.now());
  if (complete && shaderErrors?.size)
    workshop.warning = 'This scenery has a rendering error. Changes here last only for this session.';
  if (complete && !shaderErrors?.size && !renderer.getContext().isContextLost()) {
    if (!workshop.warning) {
      try {
        commit?.();
      } catch {
        workshop.warning = 'Browser storage is full. Changes last for this session.';
      }
    }
    recovery?.ready();
  }
  if (made && live)
    live.connect(kept!, project, shaderErrors!, {
      renderer,
      scene,
      nav,
      library,
      outcome: made.outcome,
      fallback: made.fallback,
      sounds: sound.replace,
      building: () => !!builder?.active,
      settle() {
        dirty = true;
        renderer.shadowMap.needsUpdate = true;
      },
      // One finished picture, drawn between two frames of the page
      photograph(w, h, evening, aim, sharp, at) {
        const before = dusk,
          home = motion.distance;
        const park = (s: number) => {
          motion.distance = s;
          train.update(s, time.value, 0);
          travelled++;
        };
        if (at !== undefined) park(at);
        return nav.borrow(w / h, () => {
          if (evening !== before) applyLight(evening);
          renderer.setDrawingBufferSize(w, h, 1);
          aim();
          camera.updateMatrixWorld();
          prepare(true);
          renderer.shadowMap.needsUpdate = true;
          for (let i = 0; i < stillSamples; i++)
            render(scene, nav.focus, sharp ? 0 : nav.blur, evening, others.length ? travelled : motion.distance, true, i, framesOf(train, others), train.engine.headlight, camera, true);
          const picture = copyCanvas(canvas);
          if (evening !== before) applyLight(before);
          if (at !== undefined) park(home);
          return picture;
        });
      },
      frames: () => train.frames,
      distance: () => motion.distance,
      route: () => service?.drive.route,
      lead: () => trainLength(train.items) / 2 - halfEngine(train.items),
      state: () => ({
        view: nav.view,
        eye: camera.position.toArray(),
        center: nav.controls.target.toArray(),
        still: motion.paused,
        dusk,
        s: motion.distance,
        route: service?.drive.route.name,
      }),
    });
}
function copyCanvas(source: HTMLCanvasElement) {
  const copy = document.createElement('canvas');
  copy.width = source.width;
  copy.height = source.height;
  copy.getContext('2d')!.drawImage(source, 0, 0);
  return copy;
}

async function load(kept?: Kept) {
  let recovery: Recovery | undefined;
  try {
    if (kept?.draft && project.scene.kind === 'made')
      recovery = (await import('./made/recovery.ts')).recovery(kept);
    await start(kept, recovery);
  } catch (e) {
    console.error(e);
    if (recovery?.retry()) return;
    boot.innerHTML =
      'Unable to start the railway<small>This scene needs WebGL 2. Try a current browser with hardware acceleration enabled, then reload.</small>';
  }
}
export function launch(kept?: Kept) {
  // A page in the background gets no animation frames, but its AI app may still ask for a picture.
  if (document.hidden) setTimeout(load, 0, kept);
  else requestAnimationFrame(() => requestAnimationFrame(() => load(kept)));
}
