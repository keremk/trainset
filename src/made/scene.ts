// The table of a layout that was made with an AI model: bare track on a wooden board, or
// the landscape that its scenery files build.
import * as T from 'three';
import { readTrack } from '../box/track.ts';
import type { Outcome, Pack, PlacedModel } from '../box/wire.ts';
import { smooth } from '../math.ts';
import { withModels } from '../project/copies.ts';
import { tableTop } from '../project/draft.ts';
import type { PiecePlan } from '../project/format.ts';
import { attach, airOf, bodyOf, ensure, light, live } from '../catalog/bodies.ts';
import { filesOf } from '../catalog/texts.ts';
import { safe } from '../catalog/info.ts';
import { drafted } from '../catalog/sets.ts';
import { time } from '../motion/air.ts';
import { Life } from '../motion/life.ts';
import type { Travel } from '../motion/motions.ts';
import type { Frame } from '../railway/line.ts';
import { catalog, enlist, isScenery, type ModelId } from '../railway/catalog.ts';
import { partsFor, repaint } from '../railway/finish.ts';
import { original, type Copy } from '../railway/layout.ts';
import { originOf, type OpenProject } from '../railway/projects.ts';
import { Copies } from '../render/copies.ts';
import { signs } from '../render/kit.ts';
import { baseY, unit } from '../track/running.ts';
import { buildTable, type TableStyle } from '../track/table.ts';
import { linings } from '../track/pit.ts';
import { Turning } from '../track/turntable.ts';
import { ModelLibrary } from '../vehicles/library.ts';
import { buildings } from '../world/buildings.ts';
import { platformProps } from '../world/platform.ts';
import { Walks } from '../world/walks.ts';
import { contains } from '../world/plots.ts';
import { Settlement, clearings } from '../world/settlement.ts';
import type { Site } from '../world/sites.ts';
import { village } from '../world/village.ts';
import type { Recovery } from './recovery.ts';
import { build } from './box.ts';
import { Skyline, follower } from './follow.ts';
import { lampLight } from './lamps.ts';
import { MadePlots, landOf } from './plots.ts';
import { Budget, readTravel, unpack, type Unpacked } from './unpack.ts';

const real = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const color = (v: unknown) => (Number.isInteger(v) ? Math.min(0xffffff, Math.max(0, v as number)) : undefined);

// Everything apart from the meshes, which unpack.ts checks
function checked(pack: Pack): Pack {
  const list = <V extends object>(items: V[], most: number, ...keys: (keyof V)[]) => {
    if (!Array.isArray(items) || items.length > most || !items.every((o) => o && keys.every((k) => real(o[k]))))
      throw Error('The scenery has bad data.');
    return items;
  };
  list(pack.placed, 2000, 'x', 'y', 'z', 'turn');
  list(pack.decks, 60, 'x', 'z', 'y', 'width', 'depth', 'turn');
  list(pack.fixtures, 20_000, 'x', 'z', 'r');
  list(pack.trunks, 60_000, 'x', 'y', 'z', 'w', 'h', 'r');
  list(pack.water, 200, 'y');
  list(pack.roads, 400, 'width');
  if (!pack.water.every((w) => w.outline.length < 5000 && w.outline.flat().every(real))) throw Error('The scenery has bad water.');
  if (!pack.roads.every((r) => r.width > 0 && r.width < 60 && r.points.length < 5000 && r.points.flat().every(real))) throw Error('The scenery has bad roads.');
  list(pack.lamps, 64, 'color', 'halo', 'pool');
  if (!pack.lamps.every((lamp) => lamp.at.length === 3 && lamp.at.every(real))) throw Error('The scenery has bad lamps.');
  return pack;
}

// The colors that the scenery gives to one copy of a model
function painted(base: Copy, { color: main, paints = {} }: PlacedModel): Copy {
  let copy = main === undefined ? base : { ...base, color: color(main)! };
  for (const part of partsFor(base)) {
    const own = part.id !== 'body' && Object.hasOwn(paints, part.id) ? color(paints[part.id as keyof typeof paints]) : undefined;
    if (own !== undefined) copy = repaint(copy, part, { color: own });
  }
  return copy;
}

// Put the plants under a building aside, and bring them back when it moves away.
function planting(plants: T.InstancedMesh[]) {
  const patches = plants.map((mesh) => ({
    mesh,
    grass: mesh.name === 'Grass',
    heights: undefined as Float32Array | undefined,
    hidden: new Set<number>(),
    bounds: mesh.boundingSphere!,
  }));
  return (plots: ReturnType<typeof clearings>) => {
    for (const patch of patches) {
      const { mesh, grass, hidden, bounds } = patch,
        { array } = mesh.instanceMatrix;
      const cover = plots.filter(
        ({ plot, person }) =>
          (!person || grass) &&
          Math.hypot(plot.x - bounds.center.x, plot.z - bounds.center.z) < bounds.radius + Math.hypot(plot.w, plot.d) + 2,
      );
      if (!cover.length && !hidden.size) continue;
      const n = mesh.instanceMatrix.count;
      if (!patch.heights) {
        patch.heights = new Float32Array(n);
        for (let i = 0; i < n; i++) patch.heights[i] = array[i * 16 + 13];
      }
      let changed = false;
      for (let i = 0; i < n; i++) {
        const x = array[i * 16 + 12],
          z = array[i * 16 + 14];
        const hide = cover.some(({ plot, person }) => contains(plot, x, z, person ? 0.03 : grass ? 0.39 : 1.35));
        if (hide === hidden.has(i)) continue;
        if (hide) hidden.add(i);
        else hidden.delete(i);
        array[i * 16 + 13] = hide ? -1000 : patch.heights[i];
        changed = true;
      }
      if (changed) mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

// "alone": no AI model is working on it, so nobody asks what is wrong with the scenery.
export async function made(scene: T.Scene, project: OpenProject, alone = false, recovery?: Recovery) {
  const line = project.line,
    plan = project.track as PiecePlan,
    half = line.extent;
  const life = new Life();
  const { files: own, places } = project.scene.kind === 'made' ? project.scene : { files: {}, places: [] },
    shared = project.scene.kind === 'made' && (!own || project.from) ? await filesOf(originOf(project)) : {},
    files = own ? (project.from ? withModels(own, shared) : own) : shared;
  // In its own files a model has a short name. The catalog of all layouts needs the set as well.
  const { set } = project.rules,
    listedAs = (model: string) => (model.startsWith('made/') ? set + model.slice(4) : model) as ModelId;
  let outcome: Outcome | undefined, pack: Pack | undefined, landscape: Unpacked | undefined;
  const stop = places.find((p) => p.kind === 'station');
  signs.station = safe(stop?.name ?? project.title, 24, 'STATION').toUpperCase();
  async function assemble(source: Record<string, string>, unchecked: boolean): Promise<Outcome> {
    const built = await build({ plan, places: [...places], files: { ...source }, unchecked });
    if ('pack' in built)
      try {
        const budget = new Budget(),
          result = checked(built.pack);
        const land = unpack(result.scene, live, budget);
        const shapes = Object.entries(result.models).map(([name, { info, body }]) => ({ id: set + '/' + name, info, body: unpack(body, live, budget) }));
        const walks = result.placed.map(({ walk }) => (walk ? readTravel(walk) : undefined));
        result.placed.forEach((o, i) => (o.walk = walks[i]));
        landOf(result, half);
        for (const { id, info, body } of shapes) {
          if (set === drafted) enlist(id, info, 'Made for ' + project.title);
          attach(id, body);
        }
        // The files may also use models of other layouts.
        for (const o of result.placed) o.model = listedAs(o.model);
        await ensure(result.placed.map((o) => o.model));
        [pack, landscape] = [result, land];
      } catch (e) {
        console.error(e);
        return { error: String((e as Error).message), notes: [] };
      }
    return built;
  }
  if (Object.keys(files).length) {
    outcome = recovery?.skip
      ? { error: 'The browser could not draw this revision. The saved files are still available.', notes: [] }
      : await assemble(files, alone);
    // Keep reporting the failed revision to the agent, even while drawing a
    // working copy for the player. Never show scenery from a different track.
    if ('error' in outcome && recovery?.previous)
      await assemble(Object.fromEntries(Object.entries(recovery.previous).map(([name, f]) => [name, f.text])), true);
  }
  const fallback = !!pack && !!outcome && 'error' in outcome;

  const view = readTrack(plan, [...places]),
    at = landOf(pack, half);
  const railway = new T.Group();
  railway.scale.setScalar(unit);
  railway.position.set(-line.center.x * unit, baseY, -line.center.z * unit);
  scene.add(railway);
  let bridges: ReturnType<typeof buildTable>['bridges'];
  if (pack?.ground) {
    const { ballast, sleepers, deck, piers, turntable: table = {} } = pack.track ?? {};
    const style: TableStyle = {
      ballast: color(ballast),
      sleepers: color(sleepers),
      deck: color(deck),
      piers: piers === 'concrete' || piers === 'none' ? piers : 'stone',
      turntable: {
        lining: linings.find((l) => l === table.lining),
        walls: color(table.walls),
        floor: color(table.floor),
        bridge: color(table.bridge),
        planks: color(table.planks),
        cabin: table.cabin === false ? false : color(table.cabin),
        gantry: table.gantry === true,
      },
      ground: (x, z) => (at((x - line.center.x) * unit, (z - line.center.z) * unit) - tableTop) / unit,
      lowest: Math.min(0, pack.ground.heights.reduce((a, b) => Math.min(a, b), 0)) / unit,
    };
    ({ bridges } = buildTable(railway, line, true, style));
  } else ({ bridges } = buildTable(railway, line, false));
  const stage = new T.Group();
  stage.name = 'Scenery';
  stage.position.y = tableTop;
  if (landscape) stage.add(...landscape.root.children.slice());
  scene.add(stage);
  stage.updateMatrixWorld(true);
  life.adopt(stage);
  const lamps = lampLight(pack?.lamps ?? []);
  scene.add(lamps.root);

  const plots = new MadePlots(view, at, pack);
  // The app's own buildings and people, drawn only if this layout uses them
  let shelf: Settlement | undefined;
  const originals = () => {
    if (!shelf) {
      const models = new T.Scene();
      shelf = new Settlement([...buildings(models), ...platformProps(models)]);
    }
    return shelf;
  };
  const patterns = new Map<string, T.Group>();
  const pattern = (model: ModelId) => {
    let group = patterns.get(model);
    if (!group) {
      group = Object.hasOwn(village, model)
        ? village[model as keyof typeof village]()
        : originals().pattern(original(model)).sample;
      patterns.set(model, group);
    }
    return group;
  };
  const walks = new Map<string, Travel>();
  const sites: Site[] = [],
    scenery: Copy[] = [];
  for (const o of pack?.placed ?? []) {
    const model = o.model as ModelId;
    if (!/^[a-z]+-[1-9]\d{0,14}$/.test(o.id) || !Object.hasOwn(catalog, model) || !isScenery(model)) continue;
    const group = pattern(model).clone();
    const yaw = Math.atan2(Math.sin(o.turn), Math.cos(o.turn));
    const pose = { x: o.x, y: o.y + tableTop, z: o.z, yaw };
    group.position.set(pose.x, pose.y, pose.z);
    group.rotation.y = yaw;
    group.userData.site = o.id;
    scene.add(group);
    if (o.walk) {
      // The scenery measures from the top of the table.
      const path = o.walk.path.slice();
      for (let i = 1; i < path.length; i += 3) path[i] += tableTop;
      walks.set(o.id, { ...o.walk, path });
    }
    const base: Copy = { ...original(model), id: o.id, pose };
    sites.push({ base, group });
    scenery.push(painted(base, o));
  }
  const library = new ModelLibrary(sites, scene, originals, new Copies(scene, life.rig));
  for (const { base, group } of library.sites) life.figure(group, walks.get(base.id));
  library.village.enliven = (group) => life.figure(group);
  library.enlivenVehicle = (runner) => life.adopt(runner);
  const clear = planting(landscape?.plants ?? []),
    skyline = new Skyline(half, at, pack?.trunks ?? []);
  skyline.update(scenery);
  const follow = follower(line, skyline);
  const eye = new T.Vector3();
  const fading = (landscape?.fading ?? []).map(({ mesh, from }) => ({
    mesh,
    from,
    all: mesh.count,
    center: mesh.boundingSphere!.center.clone().setY(mesh.boundingSphere!.center.y + tableTop),
    radius: mesh.boundingSphere!.radius,
  }));
  const dusk = (evening: boolean) => {
    light(evening);
    for (const { material, day, evening: strong } of landscape?.lit ?? []) material.emissiveIntensity = evening ? strong : day;
    lamps.dusk(evening);
  };
  dusk(false);
  const drifts = (model: string) => bodyOf(model)?.drifts;
  const ways = new Walks(walks, plots);
  function enliven(changed: ReturnType<typeof clearings>) {
    const built = changed.filter((c) => !c.person).map((c) => c.plot);
    for (const { group, base, current } of library.sites) {
      const home = current.pose ?? base.pose;
      if (home) life.settle(group, home, ways.of(base, current, built));
    }
    life.breathe(
      scene,
      library.sites,
      (landscape?.drifts ?? []).map((drift) => ({ drift, at: stage.matrixWorld })),
      airOf,
    );
  }
  return {
    life,
    time,
    plots,
    library,
    scenery,
    outcome,
    drifts,
    fallback,
    lamps: lamps.spots,
    dusk,
    grade(items: Copy[], invalid?: string) {
      const changed = clearings(invalid ? items.filter((c) => c.id !== invalid) : items, scenery);
      clear(changed);
      skyline.update(items);
      enliven(changed);
    },
    // Bridges come last. The shadows of everything that stands still are drawn once, without them.
    turntables(scene: T.Scene) {
      if (!bridges.length) return;
      const turning = new Turning(bridges);
      const group = new T.Group();
      group.name = 'Turntable bridges';
      group.scale.copy(railway.scale);
      group.position.copy(railway.position);
      group.add(...bridges.map((b) => b.root));
      scene.add(group);
      const pivots: Frame[] = line.turntables.map(({ x, y, z }) => ({ x: (x - line.center.x) * unit, y: y * unit + baseY, z: (z - line.center.z) * unit, dx: 1, dz: 0 }));
      return { pivots, update: () => turning.update() * unit };
    },
    region: {
      bounds: half,
      follow,
      angle: skyline.angle,
      height: (x: number, z: number) => (view.edge(x, z) > 0 ? plots.level(x, z) : tableTop),
    },
    update(camera: T.Camera, detail = 1) {
      lamps.update(camera);
      eye.copy(camera.position);
      for (const { mesh, from, all, center, radius } of fading) {
        const near = Math.max(0, eye.distanceTo(center) - radius);
        mesh.count = Math.round(all * smooth(from, from * 0.35, near / detail));
        mesh.visible = mesh.count > 0;
      }
    },
  };
}
