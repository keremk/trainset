import * as T from 'three';
import { ModelLibrary } from '../vehicles/library.ts';
import { airOf } from '../catalog/bodies.ts';
import { Settlement } from '../world/settlement.ts';
import { site, type Site } from '../world/sites.ts';
import { village } from '../world/village.ts';
import { buildings } from '../world/buildings.ts';
import { platformProps } from '../world/platform.ts';
import { PI } from '../render/kit.ts';
import { buildTable } from '../track/table.ts';
import { network } from '../track/plan.ts';
import { centerX, centerZ, baseY, extent, unit } from '../track/running.ts';
import { Snowfield, inside, homeSites, piste } from './terrain.ts';
import { MountainPlots } from './plots.ts';
import { valley } from './snow.ts';
import { forest } from './forest.ts';
import { followShot } from './follow.ts';
import { Sightline } from './sightline.ts';
import { skiRun, slalom } from './ski-run.ts';
import { Life } from '../motion/life.ts';
import type { Travel } from '../motion/motions.ts';

import { lamps, station } from './station.ts';

export function alps(scene: T.Scene) {
  const field = new Snowfield();
  const plots = new MountainPlots(field);
  const railway = new T.Group();
  railway.scale.setScalar(unit);
  railway.position.set(-centerX * unit, baseY, -centerZ * unit);
  scene.add(railway);
  buildTable(railway, network, true);
  valley(scene, field);
  const life = new Life();
  life.adopt(station(scene, field));
  life.adopt(skiRun(scene, field));
  const clear = forest(scene, field);
  const sightline = new Sightline(field);
  const sites: Site[] = [];
  const paintById = new Map<string, number>();
  const templates = {
    chalet: village.chalet(),
    alpineStation: village.alpineStation(),
    skier: village.skier(),
    skiGuest: village.skiGuest(),
  };
  function place(
    model: keyof typeof templates,
    id: string,
    x: number,
    z: number,
    yaw: number,
    paint?: number,
  ) {
    const group = templates[model].clone();
    group.position.set(x, plots.level(x, z), z);
    group.rotation.y = yaw;
    const source = site(group, id, model);
    delete source.base.style;
    if (paint) paintById.set(id, paint);
    scene.add(group);
    sites.push(source);
  }
  place('alpineStation', 'station-1', -13.28, 10.921, PI);
  place('skiGuest', 'guest-1', -0.967, 6.968, 2.275);
  place('skiGuest', 'guest-2', -3.824, 7.186, 2.69, 0xb53127);
  place('skiGuest', 'guest-3', -21.437, 6.958, 3.483, 0x366291);
  place('skiGuest', 'guest-4', -22.441, 7.303, 1.93, 0xe6a423);
  const timbers = [0xa36b3d, 0x71412b, 0x813926, 0x914328, 0x855634, 0xb47744, 0x682f27];
  homeSites.forEach(([x, z, r], i) => place('chalet', 'alpine-' + (i + 1), x, z, r, timbers[i]));
  const jackets = [0xf1ae12, 0x286fb7, 0xf43e22, 0x42aeaa, 0xe34975, 0x2545a6, 0xb3db36, 0xee4d18];
  [17, 22.72, 24.49, 29.3, 34.4, 39.6, 42.22, 47.41].forEach((z, i) => {
    const x = piste(z) + [0.11, 1.8, -1.49, -1.2, 1.78, -1.39, 1.383, 0.24][i];
    place(
      'skier',
      'ski-' + (i + 1),
      x,
      z,
      Math.cos(z * 0.115 + 0.84) * 0.456 + 0.229 * (i % 2 ? 1 : -1),
      jackets[i],
    );
  });
  const library = new ModelLibrary(sites, scene, () => {
    const models = new T.Scene();
    return new Settlement([...buildings(models), ...platformProps(models)]);
  });
  const runs = new WeakMap<T.Group, { key: string; way?: Travel }>();
  function grade(items: import('../railway/layout.ts').Copy[], invalid?: string) {
    clear(items, invalid);
    sightline.update(items);
    for (const s of library.sites) {
      const p = s.current.pose;
      if (!p || s.current.model !== 'skier') continue;
      const x = Math.sin(p.yaw) * 0.616,
        z = Math.cos(p.yaw) * 0.616;
      const diff = plots.level(p.x + x, p.z + z) - plots.level(p.x - x, p.z - z);
      const pitch = -Math.atan2(diff, 1.232);
      s.group.rotation.set(pitch, p.yaw, 0, 'YXZ');
      // Whoever stands on the piste skis down it.
      const key = p.x + ' ' + p.z;
      let run = runs.get(s.group);
      if (run?.key !== key) runs.set(s.group, (run = { key, way: slalom(field, p) }));
      life.settle(s.group, { ...p, pitch }, run.way);
    }
    life.breathe(scene, library.sites, [], airOf);
  }
  const region = {
    bounds: extent,
    follow: followShot,
    angle: sightline.angle,
    height: (x: number, z: number) => (inside(x, z) ? plots.level(x, z) : -5.4),
  };
  const scenery = sites.map(({ base }) => ({ ...base, color: paintById.get(base.id) ?? base.color }));
  return {
    plots,
    region,
    library,
    scenery,
    lamps,
    grade,
    life,
    update: (_: T.Camera) => {},
  };
}
