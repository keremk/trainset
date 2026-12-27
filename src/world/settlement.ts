import * as T from 'three';
import { catalog, isScenery } from '../railway/catalog.ts';
import { original, sameSpot, type Copy, type Item } from '../railway/layout.ts';
import { Appearance } from '../vehicles/appearance.ts';
import { sameFinish } from '../railway/finish.ts';
import type { Copies } from '../render/copies.ts';
import { Batch } from '../render/kit.ts';
import { footprint } from './plots.ts';
import { village } from './village.ts';
import { brick, limestone } from './buildings.ts';
import type { Site } from './sites.ts';

type Pattern = { base: Item; sample: T.Group };
type Occupant = Site & { finish: Appearance; current: Copy };

// The stone skirt extends into uneven ground. The studio and the catalog
// keep the clean model. A pad is needed only for a new or moved building.
const pads = new Map<string, T.Group>();
function foundation(item: Copy) {
  const shape = footprint(item, item.pose!);
  const key = item.model;
  let pad = pads.get(key);
  if (!pad) {
    const b = new Batch();
    const w = 2 * shape.w - 0.18,
      d = 2 * shape.d - 0.25;
    b.box(0xa58a67, [0, -1.77, 0], [w, 3.535, d], brick);
    b.box(0xc3ac8b, [0, -0.096, 0], [w + 0.129, 0.184, d + 0.139], limestone);
    pad = b.build(new T.Group(), 'Footing');
    pads.set(key, pad);
  }
  return pad.clone();
}

// Source models outlive every instance. Removing the last passenger, for
// example, must not break portraits, saved variants, undo or future placements.
export class Settlement {
  readonly sites: Occupant[] = [];
  readonly starters: Copy[];
  private patterns = new Map<string, Pattern>();
  // Gives a new copy its moving parts
  enliven?: (group: T.Group) => void;
  private scene?: T.Scene;
  private originals?: () => Settlement;
  private references?: Settlement;
  private copies?: Copies;
  constructor(sites: Site[], scene?: T.Scene, originals?: () => Settlement, copies?: Copies) {
    this.copies = copies;
    this.originals = originals;
    this.scene = scene;
    this.starters = sites.map((site) => site.base);
    for (const site of sites) {
      const { group, base } = site;
      const sample = group.clone();
      sample.position.set(0, 0, 0);
      sample.rotation.set(0, 0, 0);
      delete sample.userData.site;
      const pattern = { base, sample };
      this.patterns.set(base.id, pattern);
      if (!this.patterns.has(base.model) && !(base.model in village))
        this.patterns.set(base.model, pattern);
      this.sites.push({ ...site, current: base, finish: new Appearance(group, base, copies?.add(group)) });
    }
  }

  pattern(item: Item, site?: string): Pattern {
    const source = item.style ?? this.sites.find((s) => s.base.id === site)?.current.style ?? item.model;
    if (!this.patterns.has(source) && Object.hasOwn(village, item.model)) {
      const sample = village[item.model as keyof typeof village]();
      this.patterns.set(item.model, { base: original(item.model), sample });
    }
    const pattern = this.patterns.get(source);
    if (!pattern && this.originals) {
      this.references ??= this.originals();
      return this.references.pattern(item, site);
    }
    if (!pattern || pattern.base.model !== item.model)
      throw Error('Missing scenery model ' + item.model);
    return pattern;
  }

  sync(items: Copy[]) {
    let moved = false;
    const available = new Map(this.sites.map((s) => [s.base.id, s]));
    const next = items.map((item) => {
      let site = available.get(item.id);
      if (site && (item.model !== site.current.model || item.style !== site.current.style))
        site = undefined;
      if (site) available.delete(item.id);
      if (site && site.current === item) return site;
      const changed = !site || !sameSpot(item, site.current);
      if (!site) {
        const { sample, base } = this.pattern(item);
        const group = sample.clone();
        group.userData.site = item.id;
        this.scene!.add(group);
        const piece = this.copies?.add(group);
        this.enliven?.(group);
        site = { group, base: item, finish: new Appearance(group, base, piece), current: item };
      }
      if (changed && item.pose) {
        moved = true;
        const { x, y, z, yaw } = item.pose;
        const root = site.group;
        root.position.set(x, y, z);
        root.rotation.y = yaw;
        // A wagon stands on its wheels.
        const { kind, type } = catalog[item.model] as { kind: string; type?: string };
        if (kind === 'Buildings' && type !== 'wagon') {
          const original = this.starters.find((s) => s.id === item.id);
          const needsPad = !original || !sameSpot(item, original);
          let pad = root.getObjectByName('Footing');
          if (needsPad && !pad) root.add((pad = foundation(item)));
          if (pad) pad.visible = needsPad;
        }
        root.updateMatrixWorld(true);
      }
      if (site.current === item || !sameFinish(item, site.current)) site.finish.set(item);
      site.current = item;
      return site;
    });
    for (const old of available.values()) {
      this.copies?.remove(old.group);
      old.group.removeFromParent();
      old.finish.dispose();
      moved = true;
    }
    this.sites.splice(0, this.sites.length, ...next);
    return moved;
  }
}

// Return only changed footprints. Retain the original planting on an untouched
// layout and restore the plants as soon as the user lifts a placed model.
export function clearings(items: Copy[], starters: Copy[]) {
  return items
    .filter(
      (item) =>
        item.pose &&
        isScenery(item.model) &&
        !starters.some((s) => s.id === item.id && sameSpot(s, item)),
    )
    .map((item) => ({
      plot: footprint(item, item.pose!),
      pose: item.pose!,
      person: catalog[item.model].kind === 'People',
    }));
}
