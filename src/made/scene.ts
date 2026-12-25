// The table of a layout that was made with an AI model: bare track on a wooden board, or
// the landscape that its scenery files build.
import * as T from 'three';
import { readTrack } from '../box/track.ts';
import type { Outcome, Pack } from '../box/wire.ts';
import { smooth } from '../math.ts';
import { tableTop } from '../project/draft.ts';
import type { PiecePlan } from '../project/format.ts';
import { night, time, trains, wind } from '../motion/air.ts';
import { vent, type Vent } from '../motion/drift.ts';
import { Life } from '../motion/life.ts';
import type { Travel } from '../motion/motions.ts';
import { catalog, isScenery, type ModelId } from '../railway/catalog.ts';
import { original, type Copy, type Pose } from '../railway/layout.ts';
import type { OpenProject } from '../railway/projects.ts';
import { baseY, unit } from '../track/running.ts';
import { buildTable, type TableStyle } from '../track/table.ts';
import { ModelLibrary } from '../vehicles/library.ts';
import { buildings } from '../world/buildings.ts';
import { platformProps } from '../world/platform.ts';
import { contains } from '../world/plots.ts';
import { Settlement, clearings } from '../world/settlement.ts';
import type { Site } from '../world/sites.ts';
import { village } from '../world/village.ts';
import type { Recovery } from './recovery.ts';
import { build } from './box.ts';
import { Skyline, follower } from './follow.ts';
import { lampLight } from './lamps.ts';
import { MadePlots, landOf } from './plots.ts';
import { register } from './register.ts';
import { Budget, readTravel, unpack, type Lit, type Unpacked } from './unpack.ts';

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
  if (!pack.water.every((w) => w.outline.length < 5000 && w.outline.flat().every(real))) throw Error('The scenery has bad water.');
  list(pack.lamps, 64, 'color', 'halo', 'pool');
  if (!pack.lamps.every((lamp) => lamp.at.length === 3 && lamp.at.every(real))) throw Error('The scenery has bad lamps.');
  return pack;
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

// The scenery files of the starters that were designed with an AI model
const starterFiles = import.meta.glob<{ files: Record<string, string> }>('../*/files.ts');

// "alone": no AI model is working on it, so nobody asks what is wrong with the scenery.
export async function made(scene: T.Scene, project: OpenProject, alone = false, recovery?: Recovery) {
  const line = project.line,
    plan = project.track as PiecePlan,
    half = line.extent;
  const live = { time, night, wind, trains },
    life = new Life();
  const files =
      project.scene.kind === 'made' ? (project.scene.files ?? (await starterFiles[`../${project.id}/files.ts`]()).files) : {},
    places = project.scene.kind === 'made' ? project.scene.places : [];
  let outcome: Outcome | undefined, pack: Pack | undefined, landscape: Unpacked | undefined;
  const bodies = new Map<string, Unpacked>(),
    lit: Lit[] = [];
  async function assemble(source: Record<string, string>, unchecked: boolean): Promise<Outcome> {
    const built = await build({ plan, places: [...places], files: { ...source }, unchecked });
    if ('pack' in built)
      try {
        const budget = new Budget(),
          result = checked(built.pack);
        const land = unpack(result.scene, live, budget);
        for (const [name, { body }] of Object.entries(result.models)) bodies.set(name, unpack(body, live, budget));
        const walks = result.placed.map(({ walk }) => (walk ? readTravel(walk) : undefined));
        result.placed.forEach((o, i) => (o.walk = walks[i]));
        landOf(result, half);
        register(result.models, bodies, project);
        [pack, landscape] = [result, land];
      } catch (e) {
        console.error(e);
        bodies.clear();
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
  for (const part of [landscape, ...bodies.values()]) if (part) lit.push(...part.lit);

  const view = readTrack(plan, [...places]),
    at = landOf(pack, half);
  const railway = new T.Group();
  railway.scale.setScalar(unit);
  railway.position.set(-line.center.x * unit, baseY, -line.center.z * unit);
  scene.add(railway);
  if (pack?.ground) {
    const { ballast, sleepers, deck, piers } = pack.track ?? {};
    const style: TableStyle = {
      ballast: color(ballast),
      sleepers: color(sleepers),
      deck: color(deck),
      piers: piers === 'concrete' || piers === 'none' ? piers : 'stone',
      ground: (x, z) => (at((x - line.center.x) * unit, (z - line.center.z) * unit) - tableTop) / unit,
      lowest: Math.min(0, pack.ground.heights.reduce((a, b) => Math.min(a, b), 0)) / unit,
    };
    buildTable(railway, line, true, style);
  } else buildTable(railway, line, false);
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
    life.figure(group, walks.get(o.id));
    const base: Copy = { ...original(model), id: o.id, pose };
    sites.push({ base, group });
    scenery.push(o.color === undefined ? base : { ...base, color: color(o.color)! });
  }
  const library = new ModelLibrary(sites, scene, originals);
  library.village.enliven = (group) => life.figure(group);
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
    night.value = evening ? 1 : 0;
    for (const { material, day, evening: strong } of lit) material.emissiveIntensity = evening ? strong : day;
    lamps.dusk(evening);
  };
  dusk(false);
  // Someone whom the owner puts elsewhere takes the walk along, if the way is free there.
  function moved(walk: Travel, from: Pose, to: Pose, item: Copy): Travel | undefined {
    if (Math.hypot(from.x - to.x, from.z - to.z) < 0.01 && Math.abs(from.yaw - to.yaw) < 0.001) return walk;
    const path = walk.path.slice(),
      a = to.yaw - from.yaw,
      [c, s] = [Math.cos(a), Math.sin(a)];
    for (let i = 0; i < path.length; i += 3) {
      const [x, z] = [path[i] - from.x, path[i + 2] - from.z];
      path[i] = to.x + c * x + s * z;
      path[i + 2] = to.z - s * x + c * z;
      path[i + 1] = plots.level(path[i], path[i + 2]);
      if (i % 6 === 0 && plots.inspect(item, [], path[i], path[i + 2], 0).issue) return;
    }
    return { ...walk, path };
  }
  const drifts = (model: string) => bodies.get(model.replace('made/', ''))?.drifts;
  function enliven() {
    for (const { group, base, current } of library.sites) {
      const walk = walks.get(base.id),
        home = current.pose ?? base.pose;
      if (home) life.settle(group, home, walk && moved(walk, base.pose!, home, current));
    }
    life.breathe(
      scene,
      library.sites,
      (landscape?.drifts ?? []).map((drift) => ({ drift, at: stage.matrixWorld })),
      // The app's own houses know their chimneys.
      ({ group, current }) => drifts(current.model) ?? (group.userData.vents as Vent[] | undefined)?.map(vent),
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
      clear(clearings(invalid ? items.filter((c) => c.id !== invalid) : items, scenery));
      skyline.update(items);
      enliven();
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
