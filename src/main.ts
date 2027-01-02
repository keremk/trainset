import * as T from 'three';
import { open, openingLayout, projects, type OpenProject } from './railway/projects.ts';
import type { Recovery } from './made/recovery.ts';
import type { Kept } from './project/store.ts';
import type { Connected, Page } from './made/live.ts';
import { goOnAs, goTo, layoutUrl, nameNow } from './interface/layouts.ts';
import type { Mode } from './interface/header.ts';
import type { Shell } from './interface/page.ts';
import type { Handoff } from './interface/plan.ts';
import { RouteService, halfEngine, unit, serviceSpeed } from './track/running.ts';
import { catalog, isVehicle, modelIds } from './railway/catalog.ts';
import { airOf, ensure, light as lightModels } from './catalog/bodies.ts';
import { Movement } from './railway/line.ts';
import { Train } from './vehicles/train.ts';
import { framesOf } from './vehicles/others.ts';
import { type Table } from './railway/timetable.ts';
import { Traffic } from './railway/traffic.ts';
import type { Driver } from './railway/driver.ts';
import { signalling } from './play/signalling.ts';
import { Play } from './play/play.ts';
import { markers } from './play/markers.ts';
import { type Points, type Signal } from './play/yard.ts';
import type { Bridge, Wish } from './play/bridge.ts';
import { towards } from './track/network.ts';
import { turntable } from './track/parts.ts';
import type { FirstChange } from './project/copies.ts';
import { Skyline, follower } from './made/follow.ts';
import { ModelLibrary } from './vehicles/library.ts';
import { allCars, startingTable, trainLength, trainOf, Workshop, type Copy, type Formation, type Layout } from './railway/layout.ts';
import { isSeason } from './railway/season.ts';
import { Builder } from './interface/builder.ts';
import { Ground, plantWoodland } from './world/habitat.ts';
import { Plots } from './world/plots.ts';
import { clearings } from './world/settlement.ts';
import { land } from './world/land.ts';
import { alive, garden, scenes } from './world/scenes.ts';
import { Walks } from './world/walks.ts';
import { Copies } from './render/copies.ts';
import { height } from './world/fields.ts';
import { rails } from './world/track.ts';
import { bakeScenery } from './render/scenery-shadow.ts';
import { SeasonView } from './render/season.ts';
import { indoors } from './render/season-kinds.ts';
import { lighting } from './render/light.ts';
import { buildings, interior } from './world/buildings.ts';
import { foliage } from './world/foliage.ts';
import { platformProps, lampPositions } from './world/platform.ts';
import { workshop as buildRoom } from './world/workshop.ts';
import { lens, stillSamples } from './render/lens.ts';
import { surface } from './render/surface.ts';
import { Navigation, viewsFor, type View } from './render/navigation.ts';
import { desk, type Fleet } from './interface/desk.ts';
import { Resolution } from './render/resolution.ts';
import { time } from './motion/air.ts';
import { Life, type Car } from './motion/life.ts';
import { share } from './motion/level.ts';
import { railwaySound } from './sound/player.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#railway')!;
// Chosen at launch. The offline file runs this module before anybody has picked a layout.
let id: string, project: OpenProject, look: OpenProject['look'], line: OpenProject['line'], query: URLSearchParams;

// The railway as its page knows it
export interface Scene {
  readonly mode: 'play' | 'build';
  enter: (mode: Exclude<Mode, 'plan'>) => void;
  // Nothing is drawn while the plan covers the railway.
  rest: () => void;
  // Do this once nothing is left unsaved.
  leave: (then: () => void) => void;
  // One step back in Build, whatever is open there
  back: () => void;
  // Where the train of the timetable is, for the plan
  where: () => Handoff;
  meet: (at: Handoff) => void;
  restore: () => void;
  renamed: () => void;
  readonly live?: Connected;
}

function countryside(scene: T.Scene) {
  const ground = new Ground();
  const woodland = plantWoodland(ground);
  const { grade } = land(scene, ground);
  const life = new Life();
  rails(scene);
  const plots = new Plots(ground);
  const flock = alive(scene, ground),
    sites = [...buildings(scene), ...platformProps(scene), ...flock];
  const library = new ModelLibrary(sites, scene, undefined, new Copies(scene, life.rig)),
    walks = new Map(flock.flatMap(({ base, way }) => (way ? [[base.id, way] as const] : []))),
    ways = new Walks(walks, plots);
  for (const { base, group } of library.sites) life.figure(group, walks.get(base.id));
  library.village.enliven = (group) => life.figure(group);
  library.enlivenVehicle = (runner) => life.adopt(runner);
  const tints = new Map(flock.map(({ base, tint }) => [base.id, tint]));
  const scenery = library.sites.map(({ base }) => ({ ...base, color: tints.get(base.id) ?? base.color }));
  const update = foliage(scene, ground, woodland),
    clear = scenes(scene, ground, life);
  function settle(items: Copy[], invalid?: string) {
    const changed = clearings(invalid ? items.filter((c) => c.id !== invalid) : items, scenery);
    update.clear([...changed, garden]);
    grade(changed, items);
    clear(items);
    const built = changed.filter((c) => !c.person).map((c) => c.plot);
    for (const { group, base, current } of library.sites) if (current.pose) life.settle(group, current.pose, ways.of(base, current, built));
    life.breathe(scene, library.sites, [], airOf);
  }
  return {
    life,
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

async function start(shell: Shell, kept?: Kept, recovery?: Recovery): Promise<Scene | undefined> {
  const { head, choices } = shell;
  await shell.step('Building the scenery', 0.2);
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
  // A layout from an AI app says what went wrong and whom to ask. The others have nobody to ask.
  if (!kept?.draft && made?.outcome && 'error' in made.outcome) {
    console.error(made.outcome.error);
    shell.fail(project.title + ' could not be built', 'Reload this page and keep it in view. If that doesn’t help, close other busy pages.');
    return;
  }
  await shell.step('Placing the models', 0.6);
  const { plots, library, update: updateMeadow, grade: settleGround, life } = railway;
  // A copy of a starter begins with what the starter had at that time.
  const copy = kept?.copy,
    snapshot = startingTable(copy?.start, project.rules),
    initial: Layout = snapshot ?? openingLayout(project, railway.scenery);
  // A bare table, model preview or failed build must never become the new
  // baseline. Even a complete build waits for its first frame before saving.
  const complete = made?.outcome && 'pack' in made.outcome &&
    (!kept?.draft || (kept.draft.files['landscape.js']?.text.trim() && !made.outcome.pack.report.problems.length));
  let workshop: Workshop,
    builder: Builder | undefined,
    // The name of the owner's copy, once this starter's page has made one
    mine: string | undefined;
  let commit: (() => void) | undefined,
    first: FirstChange | undefined;
  try {
    let storage: Pick<Storage, 'getItem' | 'setItem'> | undefined = window.localStorage;
    if (!kept) {
      const { FirstChange } = await import('./project/copies.ts');
      storage = first = new FirstChange(id, localStorage, { trains: initial.trains, scenery: initial.scenery }, { made: goOn, failed: stay });
    } else if (kept.draft ? complete || made?.fallback : !snapshot) {
      const { reconcile } = await import('./made/reconcile.ts');
      const changes = reconcile(
        localStorage,
        project.rules,
        initial,
        plots,
        (model) => Object.hasOwn(catalog, model),
        // The sheep and the cyclist were part of the land once. Saves from then don't know them.
        project.scene.kind === 'meadow' ? (item) => !/^(sheep|cyclist)-/.test(item.id) : undefined,
      );
      storage = changes;
      if (complete || !made) commit = changes.commit;
      // From here on nothing that changes in the starter reaches this copy.
      if (copy)
        commit = () => {
          changes.commit();
          void settle(kept.id, copy).catch(console.warn);
        };
    } else if (kept.draft) storage = undefined;
    workshop = new Workshop(initial, storage, plots.validate, project.rules);
    if (kept?.draft && !complete) workshop.warning = 'This is a preview. Changes here last only until the scenery updates.';
  } catch {
    workshop = new Workshop(initial, undefined, plots.validate, project.rules);
    workshop.warning = 'Browser storage is unavailable. Changes last for this session.';
  }
  async function settle(id: string, copy: NonNullable<Kept['copy']>) {
    const { keep } = await import('./project/store.ts');
    await keep({ id, copy: { ...copy, start: { trains: initial.trains, scenery: initial.scenery } } }, { create: false });
    localStorage.removeItem(project.rules.key + '.base');
  }
  // The first change to a starter has made a copy, and this page shows it now.
  async function goOn(kept: Kept) {
    const [{ isCopy, projectOf }, { watchRemoval }] = await Promise.all([import('./project/copies.ts'), import('./project/store.ts')]);
    if (!isCopy(kept)) return;
    projects[kept.id] = open(projectOf(kept));
    goOnAs(id, kept.id);
    watchRemoval(kept.id);
    mine = kept.id;
    head.become(kept);
    builder?.becameCopy(kept.copy.title);
  }
  function stay(error: unknown) {
    console.warn(error);
    workshop.warning = 'This browser could not make your own copy. Your changes stay with this layout.';
    ui.update();
  }
  // The catalog is shared, so a layout may have models from any other one. Get their shapes first.
  await ensure([
    ...[initial, workshop.current].flatMap((l) => [...allCars(l), ...l.scenery].map((c) => c.model)),
    ...(project.visitor?.service ?? []),
  ]);
  library.repaint(workshop.current.scenery);
  settleGround(workshop.current.scenery);
  const service = line.single
    ? undefined
    : new RouteService(workshop.current.trains[0].cars, query, line, project.speed);
  const motion = service ?? new Movement();
  const everything: Table = { still: query.has('still') };
  motion.paused = query.has('paused');
  if (!service) motion.speed = serviceSpeed(query, project.speed);
  if (!service && query.has('reverse')) motion.direction = -1;
  if (!service && query.has('front') && Number.isFinite(Number(query.get('front'))))
    motion.distance = Number(query.get('front')) * unit - halfEngine(workshop.current.trains[0].cars);
  const signals = signalling(scene, project, railway.region.height);
  const season = new SeasonView(scene, renderer, line.extent);
  const asked = query.get('season');
  season.show(workshop.current.season ?? (isSeason(asked) ? asked : undefined));
  // Finish all static shadow casters before adding the trains.
  const longest = Math.max(12, ...modelIds.map((id) => (isVehicle(id) ? catalog[id].length / 2 : 0)));
  const updateSun = bakeScenery(scene, renderer, light.sun, !line.single, longest);
  // The bridges of turntables move, so their shadows come with those of the trains.
  const turning = made?.turntables(scene);
  // On Automatic the trains keep to the timetable and the signals. On Manual each one does what its driver says.
  const traffic = new Traffic(
    project,
    initial,
    everything,
    motion,
    service,
    signals.yard,
    signals.frame,
    (cars) => new Train(scene, library, cars),
  );
  traffic.sync(workshop.current.trains);
  season.dress();
  // The address says how the first train runs, also when it shares its track.
  if (traffic.drivers[0] !== traffic.main) {
    const { speed, paused, direction } = motion;
    Object.assign(traffic.drivers[0], { speed, paused, direction });
  }
  const closeDetails = scene.children.filter((child) => child.userData.chips) as T.InstancedMesh[];
  let dusk = false,
    dirty = true;
  const applyLight = (evening: boolean) => {
    dirty = true;
    dusk = evening;
    signals.dusk(dusk);
    play.effects.dusk(dusk);
    light.set(dusk);
    room(dusk);
    interior(dusk);
    lightModels(dusk);
    made?.dusk(dusk);
    life.relight();
  };
  const { region } = railway;
  const nav = new Navigation(
    canvas,
    scene,
    (v, i) => {
      dirty = true;
      ui.view(v, i);
    },
    traffic.trains[0],
    look.cameras,
    { bounds: region.bounds, height: region.height, angle: 'angle' in region ? region.angle : undefined },
  );
  nav.travel = (tag, origin) => life.follow(tag, origin);
  const camera = nav.camera;
  let selected = 0;
  // Whether nothing moves, so the picture can be refined and then stay as it is. The scenery goes
  // on without the trains, unless its animation is off.
  const still = () =>
    play.active
      ? !life.share && play.still
      : everything.still || (!life.share && !traffic.drivers.some((d) => d.running));
  const fleet: Fleet = {
    get drivers(): readonly Driver[] {
      return play.active ? play.drivers : traffic.drivers;
    },
    get selected() {
      return selected;
    },
    get manual() {
      return play.active;
    },
    get still() {
      return !play.active && everything.still;
    },
    get timetabled() {
      return !play.active && traffic.drivers[selected] === traffic.main;
    },
    get route() {
      return !play.active && traffic.routed(selected) ? traffic.route : undefined;
    },
  };
  const driver = () => fleet.drivers[selected];
  // Every car with the wind behind it, for the scenery that reacts to trains
  // A film of the timetable's train says how fast that one seems to go.
  const cars = (filmed?: number): Car[] =>
    fleet.drivers.flatMap((d) => {
      const { train } = d,
        now = filmed && d === traffic.main ? filmed : d.now,
        fast = Math.min(1, Math.abs(now) / 95) ** 0.8;
      return train.frames.map(({ x, y, z }) => ({ x, y, z, fast, speed: Math.abs(now) / 3.6 }));
    });
  // All trains on the table, first the one whose headlights and camera count
  const trains = () => {
    const all = fleet.drivers.map((d) => d.train);
    return [all[selected], ...all.filter((_, i) => i !== selected)];
  };
  const sound = railwaySound(
    project,
    {
      get drivers() {
        return fleet.drivers;
      },
      get selected() {
        return selected;
      },
      get still() {
        return fleet.still;
      },
      get waiting() {
        return play.active ? -1 : traffic.drivers.findIndex((d) => d.note === 'Reversing');
      },
    },
    camera,
    kept?.draft?.sounds,
  );
  let filmed: { view: View; subject: number; eye: T.Vector3; center: T.Vector3; fov: number } | undefined;
  const play: Play = new Play(scene, library, project, signals, {
    sound: sound.effect,
    tell: (text) => head.say(text, 3400),
    card: (report) => ui.card(report),
    // The camera watches a crash from the side and then goes back to where it was.
    film(shot) {
      if (shot) {
        filmed ??= {
          view: nav.view,
          subject: nav.subject,
          eye: camera.position.clone(),
          center: nav.controls.target.clone(),
          fov: camera.fov,
        };
        nav.film(shot.target, shot.eye, shot.fov);
      } else if (filmed) {
        nav.mode(filmed.view, filmed.subject);
        if (filmed.view === 'free') restoreView(filmed);
        filmed = undefined;
      }
    },
    steered: () => nav.view !== 'free' || nav.cameraAdjusted,
    surface: () =>
      surface(renderer, scene, line.extent, play.trains.flatMap((t) => t.parts)),
    eye: () => camera.position,
  });
  function restoreView({ eye, center, fov }: { eye: T.Vector3; center: T.Vector3; fov: number }) {
    camera.position.copy(eye);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    nav.controls.target.copy(center);
    nav.controls.update();
  }
  // Bernina's own camera work knows only its timetable. Trains that go anywhere need a general one.
  let anywhere: ReturnType<typeof follower> | undefined;
  function follow(s: number, lead: boolean, portrait: boolean) {
    const now = driver(),
      { route, distance } = now.course,
      along = s + distance - now.distance;
    if (made) return made.region.follow(route, along, lead, portrait);
    if (!('follow' in region)) return;
    if (fleet.timetabled) return region.follow(route, along, lead, portrait);
    anywhere ??= follower(line, new Skyline(line.extent, region.height, []));
    return anywhere(route, along, lead, portrait);
  }
  const aboard = () => nav.board(driver().train, 'follow' in region ? follow : undefined);
  function select(i: number) {
    if (i === selected || !fleet.drivers[i]) return;
    selected = i;
    aboard();
    if (nav.view === 'follow' || nav.view === 'cab') nav.mode(nav.view);
    ui.setTrains();
    dirty = true;
  }
  aboard();
  const choose = (train: Train) => select(fleet.drivers.findIndex((d) => d.train === train));
  nav.onRide = (train, car) => {
    choose(train);
    nav.mode('follow', car);
  };
  // A tap on a train chooses it. A drag only turns the view.
  let press: { x: number; y: number; at: number } | undefined;
  canvas.addEventListener('pointerdown', (e) => {
    press = e.isPrimary && !e.button ? { x: e.clientX, y: e.clientY, at: e.timeStamp } : undefined;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!press || nav.building) return;
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 7 || e.timeStamp - press.at > 400) return;
    const hit = nav.pick(e.clientX, e.clientY, fleet.drivers.map((d) => d.train));
    if (hit) return choose(hit.train);
    // The bridge of a turntable, or one of the tracks around it
    for (const bridge of signals.yard.bridges) {
      const { x, y = 0, z } = signals.frame({ ...bridge.table, grade: 0 }),
        at = nav.point(e.clientX, e.clientY, y);
      if (!at) continue;
      const far = Math.hypot(at.x - x, at.z - z) / unit,
        turn = Math.atan2(at.z - z, at.x - x);
      if (far < turntable.pit / 2) return swing(bridge, 'half');
      const track = bridge.table.tracks.find((t) => Math.cos(turn - towards(bridge.table, t.position)) > 0.996);
      if (track && far < turntable.reach + 60) return swing(bridge, track.position);
    }
  });
  function setPoints(points: Points) {
    dirty = true;
    if (play.active) {
      if (play.turn(points)) return;
      ui.shake(points);
      return signs.shake(points);
    }
    // On Automatic the timetable decides. Take its route over the other leg.
    const { route, waits, refused } = traffic.choose(points);
    if (refused) {
      ui.shake(points);
      return head.say(refused, 3800);
    }
    const { name } = line.routes.find((r) => r.id === route)!;
    head.say(waits ? name + ' · The points change when the last car is clear' : name, 3200);
  }
  function swing(bridge: Bridge, wish: Wish) {
    dirty = true;
    if (play.active) return void play.swing(bridge, wish);
    const { refused } = traffic.swing(bridge, wish);
    if (refused) head.say(refused, 3800);
    else sound.effect('points', 0.5, signals.frame({ ...bridge.table, grade: 0 }) as { x: number; y: number; z: number });
  }
  function hold(signal: Signal) {
    play.toggle(signal);
    dirty = true;
  }
  // The trains go on just as they are, and from now on somebody else sets the signals.
  function drive(manual: boolean) {
    if (play.active === manual) return;
    if (manual) {
      play.enter(traffic.give());
      season.dress();
      signs.trains(play.drivers);
    } else {
      traffic.take(play.leave());
      filmed = undefined;
      traffic.draw(clock);
    }
    selected = Math.min(selected, fleet.drivers.length - 1);
    nav.keep(driver().train, driver().distance, 'follow' in region ? follow : undefined);
    travelled++;
    dirty = true;
    ui.setTrains();
  }
  function setSignals(manual: boolean) {
    drive(manual);
    head.say(
      manual ? `You set the ${signals.yard.points.length ? 'points and signals' : 'signals'} now. Trains can crash.` : 'The signals keep the trains apart again.',
      5000,
    );
  }
  const render = lens(renderer, camera, railway.lamps, region.bounds, look);
  let resume:
    | { view: View; id: string; still: boolean; manual: boolean; eye: T.Vector3; center: T.Vector3; fov: number }
    | undefined;
  const resolution = new Resolution(choices.now.graphics);
  // Someone who asked the system for less motion gets a scenery that stands still, unless they choose more here.
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  sound.trains = choices.now.trains / 100;
  sound.scenery = choices.now.scenery / 100;
  choices.follow((name) => {
    const { now } = choices;
    dirty = true;
    if (name === 'dusk') applyLight(now.dusk);
    if (name === 'graphics') resolution.choose(now.graphics);
    if (name === 'trains' || name === 'scenery') sound[name] = now[name] / 100;
  });
  const ui = desk(project, fleet, signals, head, choices, {
    select,
    manual: setSignals,
    points: setPoints,
    signal: hold,
    swing,
    halt(on) {
      for (const d of fleet.drivers) if (on || !d.parked) d.running = !on;
    },
    again: () => play.watchAgain(),
    restore: () => play.restore(),
    restart() {
      if (play.active) return play.restore(true);
      sound.silence();
      traffic.home();
      refresh();
      nav.keep(driver().train, driver().distance, 'follow' in region ? follow : undefined);
      head.say(fleet.drivers.length > 1 ? 'Every train is back at its start' : 'The train is back at its start');
    },
    change: (v, i) => nav.mode(v, i),
    sound,
    key: (code, down) => nav.key(code, down),
    seek: (s) => {
      if (!traffic.drivers[selected].seek(s)) {
        const { parked, bound } = driver();
        return head.say(parked ?? bound ?? 'Another train stands there.', 3200);
      }
      refresh();
    },
  });
  applyLight(choices.now.dusk);
  const signs = markers(document.getElementById('signs')!, signals, { points: setPoints, signal: hold, swing, train: select });
  // After a train was moved by hand
  function refresh() {
    const { train, distance } = driver();
    train.rest();
    train.update(distance, clock, 0);
    traffic.show();
    life.update(0, cars(), undefined, true);
    nav.move(0, train.frames, distance);
    travelled++;
    dirty = true;
  }
  const leader = () => traffic.main ?? traffic.drivers[0];
  function where(): Handoff {
    // The plan shows the train on the timetable.
    const { place, direction, paused, speed } = leader();
    return {
      front: place.front,
      route: place.route.name,
      pending: traffic.main && service?.drive.pending,
      direction,
      // On the workshop's table everything rests. That isn't a pause of the train.
      paused: paused || (nav.building ? !!resume?.still : everything.still),
      speed,
    };
  }
  // Somebody moved it there. In Manual the trains are wherever the player has left them.
  function meet(at: Handoff) {
    if (play.active || nav.building) return;
    const train = leader();
    traffic.meet(at);
    train.paused = at.paused;
    if (!at.paused) everything.still = false;
    traffic.draw(clock);
    if (driver() === train) {
      if (nav.view === 'follow' || nav.view === 'cab') nav.mode(nav.view);
      nav.move(0, train.train.frames, train.distance);
    }
    travelled++;
    dirty = true;
    ui.update();
  }
  let travelled = 0,
    // Seconds that the table was alive. The scenery has its own clock, which can stand still.
    clock = 0;
  const benchmark = query.has('benchmark');
  let width = 1,
    height = 1;
  function setResolution() {
    const ratio = resolution.ratio(width, height, window.devicePixelRatio, still());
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

  // Build adds and removes trains, and couples cars.
  let arranged = workshop.current.trains;
  function arrange(trains: Formation[]) {
    if (trains === arranged) return;
    arranged = trains;
    const before = traffic.idOf(driver().train);
    traffic.sync(trains);
    selected = Math.max(0, trains.findIndex((t) => t.id === before));
    traffic.draw(clock);
    aboard();
    nav.move(0, driver().train.frames, driver().distance);
    life.update(0, cars(), undefined, true);
    ui.setTrains();
  }
  // Before anybody changes a starter, say what will happen.
  async function announce() {
    const { copiesOf } = await import('./project/copies.ts'),
      [last] = await copiesOf(id);
    if (!mine) builder!.aboutCopies(last && { title: last.copy.title, open: () => location.assign(layoutUrl(last.id, 'build')) });
  }
  function build(initial: boolean) {
    if (builder?.active) return;
    const manual = play.active;
    drive(false);
    traffic.dismiss();
    selected = Math.min(selected, fleet.drivers.length - 1);
    ui.setTrains();
    resume = {
      manual,
      view: nav.view,
      id: driver().train.items[nav.subject].id,
      still: everything.still,
      eye: camera.position.clone(),
      center: nav.controls.target.clone(),
      fov: camera.fov,
    };
    everything.still = true;
    sound.silence();
    nav.building = true;
    life.hold(true);
    document.getElementById('desk')!.hidden = true;
    const news = !builder;
    builder ??= new Builder(project, workshop, scene, renderer, nav, traffic, library, plots, choices, {
      resize,
      saveAs: (name) => first?.name(name) ?? name,
      built: season.built,
      prepareSeason: () => season.prepare(camera).then(() => void (dirty = true)),
      redraw: (shadows = true) => {
        dirty = true;
        delete canvas.dataset.settled;
        if (shadows) renderer.shadowMap.needsUpdate = true;
      },
      async picture(wish, item) {
        const { encode, look } = await import('./made/look.ts');
        try {
          const { canvas, text } = look(page, project, wish, item);
          return { picture: encode(canvas), text };
        } catch (e) {
          return { error: (e as Error).message };
        } finally {
          page.settle();
          resize();
        }
      },
      async faults(item) {
        const [{ look }, { watchShaders }] = await Promise.all([import('./made/look.ts'), import('./made/live.ts')]),
          before = renderer.debug.onShaderError,
          errors = watchShaders(renderer);
        try {
          look(page, project, { width: 320, height: 240 }, item);
        } finally {
          renderer.debug.onShaderError = before;
          page.settle();
          resize();
        }
        return [...errors];
      },
      show: (layout, invalid) => {
        arrange(layout.trains);
        if (library.repaint(layout.scenery)) {
          settleGround(layout.scenery, invalid);
          updateSun.invalidate();
          season.touch();
        }
        season.dress();
        season.show(layout.season, camera, () => (dirty = true));
        ui.update();
        dirty = true;
        renderer.shadowMap.needsUpdate = true;
      },
      run: (chosen) => {
        photographSoon();
        const previous = resume!;
        everything.still = previous.still;
        nav.building = false;
        life.hold(false);
        document.getElementById('desk')!.hidden = false;
        resize();
        const train = traffic.trainOf(trainOf(workshop.current, chosen)!.id)!;
        choose(train);
        nav.move(0, train.frames, driver().distance);
        const restored = train.items.findIndex((c) => c.id === previous.id);
        const index = train.items.findIndex((c) => c.id === chosen);
        nav.mode(previous.view, restored < 0 ? Math.max(index, 0) : restored);
        if (previous.view === 'free') restoreView(previous);
        renderer.shadowMap.needsUpdate = true;
        ui.setTrains();
        if (previous.manual) drive(true);
        canvas.focus({ preventScroll: true });
      },
    });
    for (const id of ['board-window', 'model-window'])
      widened.observe(document.getElementById(id)!);
    if (news && !kept) void announce();
    builder.open(initial ? query.get('model') : undefined, initial ? query.get('place') : undefined);
    // What a link asked for happens once. A reload comes back to the layout.
    if (initial && (query.has('catalog') || query.has('place'))) {
      goTo(layoutUrl(nameNow(id), 'build'));
      if (query.has('catalog')) void builder.openCatalog();
    }
  }
  resize();
  window.addEventListener('resize', resize);
  widened.observe(document.getElementById('desk')!);
  // The open track board of a phone takes a part of the picture.
  widened.observe(canvas);
  // Deterministic linkable views also make it possible to review the same frame repeatedly.
  if (query.has('s') && Number.isFinite(Number(query.get('s')))) {
    traffic.drivers[0].seek(Number(query.get('s')));
  }
  const requested = query.get('view') as View;
  traffic.draw();
  life.level(share(choices.now.animation, calm.matches, 0));
  traffic.show();
  life.update(0, cars(), undefined, true);
  ui.setTrains();
  nav.move(0, driver().train.frames, driver().distance);
  const subject = Number(query.get('car'));
  nav.mode(
    viewsFor(look.cameras).includes(requested) ? requested : 'follow',
    Number.isInteger(subject) && subject >= 0 && subject < driver().train.frames.length ? subject : 0,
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
  if (shell.mode === 'build') build(['model', 'build', 'place'].some((name) => query.has(name)));
  else if (query.get('signals') === 'manual') drive(true);
  await shell.step('Preparing the light', 0.85);
  await season.during(() => render.ready(scene));
  // Fit the light, the plants and the smallest stones to this camera.
  function prepare(changed: boolean) {
    if (changed)
      light.workDistance(nav.building || nav.relief || nav.view === 'layout' ? nav.focus : 0);
    const detail = resolution.distance(still());
    if (made) made.update(camera, detail);
    else updateMeadow(camera);
    updateSun([...framesOf(trains()), ...(turning?.pivots ?? [])]);
    // Tiny chips disappear into the continuous textured bed beyond a pixel.
    const detailRange = canvas.height * camera.projectionMatrix.elements[5] * 0.023;
    // The material already includes gravel texture. Once the lens blurs
    // fine detail, taper the extra stones behind the subject.
    const chipRange = detail * (choices.now.focus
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
  let frames = 0,
    resting = false,
    pace = 1;
  const frame = (now: number) => {
    if (resting) return;
    // The first draw uses performance.now(). The browser's first animation
    // timestamp can refer to an earlier point in that same refresh.
    const dt = last === 0 ? 0 : Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = Math.max(last, now);
    // A bridge gets to its track even while all the trains stand still.
    const swings = !play.active && everything.still && traffic.turn(dt),
      quiet = still() && !swings;
    if (!benchmark && !document.hidden && !quiet && wasMoving) resolution.observe(dt);
    setResolution();
    if (!quiet) clock += dt;
    if (life.level(share(choices.now.animation, calm.matches, resolution.behind))) dirty = true;
    if (!quiet && life.share) time.value += dt;
    // Shadows are drawn again after this much movement, whichever way the trains go.
    if (play.active) travelled += play.step(dt, clock);
    else if (!quiet && !swings) {
      travelled += traffic.step(dt * pace, clock);
      pace = Math.min(1, pace + dt / 4);
    }
    if (turning) travelled += turning.update();
    for (const { table } of traffic.box.arrived.splice(0)) sound.effect('lock', 0.6, signals.frame({ ...table, grade: 0 }) as { x: number; y: number; z: number });
    if (!quiet) life.update(dt, cars(), camera.position);
    if (signals.update(dt) || !quiet) dirty = true;
    const turn = season.step(dt);
    if (turn) {
      dirty = true;
      renderer.shadowMap.needsUpdate = true;
      if (turn === 'done') updateSun.invalidate();
    }
    // Nothing should cover a crash.
    signs.show(play.active && play.phase === 'driving');
    ui.crashed(play.phase !== 'driving');
    const studio = builder?.active && builder.inspecting ? builder.studio : undefined;
    if (studio) studio.update(dt);
    else nav.move(dt, driver().train.frames, driver().distance);
    const activeCamera = studio?.camera ?? camera;
    const focusDistance = studio?.controls.getDistance() ?? nav.focus;
    activeCamera.updateMatrix();
    sound.update(nav.view === 'cab');
    // Orbit damping, zoom and keyboard travel must still work while the clock is stopped.
    // Avoid rendering and updating the DOM when a scene without motion has settled.
    const changed =
      dirty ||
      wasMoving ||
      activeCamera.fov !== lastFov ||
      Math.abs(lastFocus - focusDistance) > 1e-6 ||
      activeCamera.matrix.elements.some((value, i) => Math.abs(value - lastView.elements[i]) > 1e-7);
    if (changed) stillIndex = 0;
    // Once the view settles, refine the still photograph and then stop drawing.
    const refine = quiet && !changed && stillIndex < stillSamples;
    // While the finishes get ready for another season, the last picture stays.
    if (studio || !season.busy) if (changed || refine) {
      if (dirty) ui.update();
      renderer.info.reset();
      if (!studio) {
        if (builder?.active && changed) builder.update();
        prepare(changed);
      }
      const draw = () =>
        render(
          studio?.scene ?? scene,
          focusDistance,
          studio ? 0 : choices.now.focus ? nav.blur : 0,
          studio ? false : dusk,
          travelled,
          quiet,
          refine ? stillIndex : -1,
          framesOf(trains()),
          driver().train.lamp,
          activeCamera,
          dirty && quiet,
        );
      // The paint bench is indoors.
      const sampled = studio ? (indoors(), draw()) : season.during(draw);
      if (play.active && play.phase === 'driving') signs.update(camera, width, height, play.drivers, nav.view === 'follow' || nav.view === 'cab' ? selected : -1);
      if (refine) stillIndex = sampled ? stillIndex + 1 : stillSamples;
      if (refine && stillIndex === stillSamples) canvas.dataset.settled = 'true';
      if (changed && canvas.dataset.settled) delete canvas.dataset.settled;
      lastView.copy(activeCamera.matrix);
      lastFocus = focusDistance;
      lastFov = activeCamera.fov;
      dirty = false;
    }
    wasMoving = !quiet;
    // What the page showed while it loaded was a film of this train. Go on from where that is now,
    // unless the plan or the address says where the train begins.
    const moved = frames === 0 && !builder?.active ? shell.moved() : undefined;
    if (moved) {
      meet(moved);
      refresh();
    } else if (frames === 0 && !builder?.active && !['s', 'front', 'route', 'reverse'].some((name) => query.has(name))) {
      const film = shell.clip(),
        { speed } = traffic.drivers[0];
      if (film && nav.view === 'follow' && traffic.drivers[0].seek(film.at)) {
        refresh();
        // The film is slower. The trains pick up speed.
        if (speed > film.speed) pace = film.speed / speed;
      }
    }
    // The clips are recorded from this. They say where their train is.
    if (query.has('clean')) canvas.dataset.place = leader().course.distance.toFixed(2);
    if (frames === 1) {
      shell.ready();
      if (traffic.drivers[0].running && !builder?.active && !query.has('clean')) ui.welcome();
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
    everything.still = true;
    shell.fail('Restoring the railway…');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    if (!recovery) location.reload();
    else if (!recovery.retry()) shell.fail('The browser could not restore the railway', 'Loading it again helps.');
  });
  frame(performance.now());
  if (complete && shaderErrors?.size)
    workshop.warning = 'This scenery has a rendering error. Changes here last only for this session.';
  if ((complete || !made) && !shaderErrors?.size && !renderer.getContext().isContextLost()) {
    if (!workshop.warning) {
      try {
        commit?.();
      } catch {
        workshop.warning = 'Browser storage is full. Changes last for this session.';
      }
    }
    recovery?.ready();
  }
  const page: Page = {
    renderer,
    scene,
    nav,
    library,
    drifts: made?.drifts,
    outcome: made?.outcome,
    fallback: !!made?.fallback,
    sounds: sound.replace,
    building: () => !!builder?.active,
    resting: () => resting,
    plan: () => shell.plan('track'),
    settle() {
      life.update(0, cars());
      dirty = true;
      renderer.shadowMap.needsUpdate = true;
    },
    season: (draw) => season.during(draw),
    // Finished pictures, drawn between two frames of the page
    photograph(w, h, evening, aim, sharp, at, film) {
      const before = dusk,
        home = motion.distance,
        // On Manual the player has the trains, and trains that share a track wait for signals.
        main = play.active ? undefined : traffic.main;
      if (!main) at = undefined;
      const { moments, seconds } = film ?? { moments: 1, seconds: 0 },
        pace = film && main ? motion.speed / 3.6 : 0,
        moves = !!film || at !== undefined;
      const park = (s: number, dt = 0) => {
        if (main) {
          motion.distance = s;
          main.train.update(s, clock, 0);
        }
        life.update(dt, cars(pace * 3.6), undefined, !dt);
        travelled++;
      };
      // An open route has an end, and a train doesn't run past it.
      const route = service?.drive.route,
        last = main && route && !route.closed ? route.length * unit - halfEngine(main.train.items) : Infinity;
      const run = (span: number) => {
        for (let left = span; left > 1e-6; left -= 0.1) {
          const dt = Math.min(0.1, left);
          time.value += dt;
          park(Math.min(last, motion.distance + pace * dt), dt);
        }
      };
      if (moves) {
        // The film shows how the scenery moves, also where the owner's browser rests it.
        if (film) life.level(1);
        // A train that should be at a place gets there halfway through the film.
        const before = 8;
        park((at ?? home) - (film ? pace * ((at === undefined ? 0 : (seconds * (moments - 1)) / 2) + before) : 0));
        if (film) run(before);
      }
      try {
        return nav.borrow(w / h, () => {
          if (evening !== dusk) applyLight(evening);
          renderer.setDrawingBufferSize(w, h, 1);
          return Array.from({ length: moments }, (_, k) => {
            if (k) run(seconds);
            aim();
            camera.updateMatrixWorld();
            prepare(true);
            renderer.shadowMap.needsUpdate = true;
            for (let i = 0; i < stillSamples; i++) season.during(() =>
              render(scene, nav.focus, sharp ? 0 : nav.blur, evening, travelled, true, i, framesOf(trains()), driver().train.lamp, camera, true));
            return copyCanvas(canvas);
          });
        });
      } finally {
        if (dusk !== before) applyLight(before);
        if (film) life.level(share(choices.now.animation, calm.matches, resolution.behind));
        if (moves) park(home);
      }
    },
    frames: () => leader().train.frames,
    distance: () => leader().distance,
    route: () => (service ? leader().course.route : undefined),
    lead: () => trainLength(leader().train.items) / 2 - halfEngine(leader().train.items),
    state: () => ({
      view: nav.view,
      eye: camera.position.toArray(),
      center: nav.controls.target.toArray(),
      still: everything.still,
      paused: leader().paused,
      dusk,
      s: leader().distance,
      route: service && leader().course.route.name,
    }),
  };
  const connected = made && live ? live.connect(kept!, project, shaderErrors!, page) : undefined;
  // The start page shows an owner's copy as it is now. The pictures wait until nothing else goes on.
  let timer = 0;
  const pictured = new Map<string, number>();
  function photographSoon() {
    const name = copy ? kept!.id : mine;
    if (!name || workshop.warning) return;
    clearTimeout(timer);
    timer = window.setTimeout(async () => {
      if (builder?.active || play.active || document.hidden) return;
      const [{ portray }, { load }] = await Promise.all([import('./made/pictures.ts'), import('./project/store.ts')]),
        { pictures } = (await load(name)) ?? {},
        shows = hash(JSON.stringify(workshop.current));
      if ((pictures?.shows ?? pictured.get(name)) === shows || builder?.active || play.active) return;
      pictured.set(name, shows);
      await portray(name, page, project, (pictures?.revision ?? 0) + 1, shows).catch(console.warn);
    }, 6000);
  }
  photographSoon();
  document.addEventListener('visibilitychange', () => document.hidden || photographSoon());
  return {
    get mode() {
      return builder?.active ? 'build' : 'play';
    },
    enter(mode) {
      if (mode === 'build') build(false);
      else builder?.close();
      if (!resting) return;
      resting = false;
      last = 0;
      resize();
      connected?.wake();
      requestAnimationFrame(frame);
    },
    rest() {
      builder?.close();
      resting = true;
      sound.silence();
      canvas.classList.remove('holding');
    },
    leave: (then) => (builder?.active ? builder.beforeSwitch(then) : then()),
    back: () => builder?.stepBack(),
    where,
    meet,
    restore: () => builder!.restore(),
    renamed() {
      const { title } = projects[nameNow(id)];
      if (copy) copy.title = title;
      builder?.renamed(title);
    },
    live: connected,
  };
}
// Tells one arrangement from another
function hash(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return h;
}
function copyCanvas(source: HTMLCanvasElement) {
  const copy = document.createElement('canvas');
  copy.width = source.width;
  copy.height = source.height;
  copy.getContext('2d')!.drawImage(source, 0, 0);
  return copy;
}

export async function launch(shell: Shell, wanted: OpenProject, kept: Kept | undefined, address: URLSearchParams) {
  ({ id, look, line } = project = wanted);
  query = address;
  let recovery: Recovery | undefined;
  try {
    if (kept?.draft && project.scene.kind === 'made') recovery = (await import('./made/recovery.ts')).recovery(kept);
    return await start(shell, kept, recovery);
  } catch (e) {
    console.error(e);
    if (recovery?.retry()) return;
    shell.fail('Unable to start the railway', 'This scene needs WebGL 2. Try a current browser with hardware acceleration enabled, then reload.');
  }
}
