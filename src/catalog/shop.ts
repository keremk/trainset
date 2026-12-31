// Models that the owner made with an AI app from Build. They stay in this browser, belong to no layout
// and stand under My creations. Their code only ever runs in the box, as that of a layout does.
import type { ModelInfo } from '../box/wire.ts';
import { fileName, limits, plain } from '../project/draft.ts';
import { add, load, remove, type Kept, type Shop } from '../project/store.ts';
import { delist, enlist, listed, type ModelId } from '../railway/catalog.ts';
import { validName } from './info.ts';
import { fromShop, homeOf, ownerFiles } from './sets.ts';

export const shopId = /^shop-[a-z\d]{6,24}-\d{1,6}$/;
export type ShopKept = Pick<Kept, 'id' | 'models'> & { shop: Shop };
const about = ({ by }: Pick<Shop, 'by'>) => 'Made with ' + (by ?? 'an AI app');

function enter({ id, shop, models }: ShopKept) {
  for (const [name, info] of Object.entries(models?.facts ?? {}))
    try {
      if (validName.test(name) && shop.files['models/' + name + '.js'] !== undefined) enlist(id + '/' + name, info, about(shop), shop.hidden);
    } catch (e) {
      console.warn('Left out ' + name, e);
    }
  ownerFiles.set(id, async () => shop.files);
}
// Before a page reads a save. The first ones come first.
export function enlistShops(all: readonly Kept[]) {
  for (const kept of all.toReversed()) if (kept.shop) enter(kept as ShopKept);
}

// A version that the owner may keep. Until then only this page knows it.
export function tryOut(id: string, shop: Shop, facts: Record<string, ModelInfo>) {
  ownerFiles.set(id, async () => shop.files);
  for (const [name, info] of Object.entries(facts)) enlist(id + '/' + name, info, about(shop), true);
}
// Only the files that this model needs
export async function keepModel(model: string, shop: Shop, info: ModelInfo) {
  const id = homeOf(model),
    name = model.slice(id.length + 1),
    files = needed(shop.files, 'models/' + name + '.js');
  const kept: ShopKept = { id, shop: { ...shop, files }, models: { revision: 1, facts: { [name]: info } } };
  await add(kept);
  enter(kept);
}
export function needed(files: Record<string, string>, first: string) {
  const result: Record<string, string> = {},
    open = [first];
  for (let file = open.pop(); file; file = open.pop()) {
    if (file in result || files[file] === undefined) continue;
    result[file] = files[file];
    const folder = file.slice(0, file.indexOf('/'));
    for (const [, a, b] of files[file].matchAll(/\bfrom\s*['"]([^'"]+)['"]|\bimport\s*['"]([^'"]+)['"]/g)) {
      const [, up, dir, name] = /^(\.{1,2})\/(?:([a-z\d-]+)\/)?([a-z][a-z\d-]*\.js)$/.exec(a ?? b) ?? [];
      if (name) open.push((dir ?? (up === '.' ? folder : '')) + '/' + name);
    }
  }
  return result;
}

// Returns the way back.
export async function forgetModel(model: ModelId) {
  const id = homeOf(model),
    kept = await load(id);
  if (!kept?.shop) return;
  await remove(id);
  delist(model);
  return async () => {
    await add(kept);
    enter(kept as ShopKept);
  };
}

// ---- Along with a layout that leaves this browser, or comes from another one
export const used = (texts: readonly (string | undefined)[]) =>
  [...new Set(texts.flatMap((text) => [...(text ?? '').matchAll(/"(shop-[a-z\d]{6,24}-\d{1,6})\//g)].map(([, id]) => id)))];
export async function shopsIn(...texts: (string | undefined)[]) {
  const all = await Promise.all(used(texts).map((id) => load(id).catch(() => undefined)));
  return all.flatMap((kept) => (kept?.shop ? [{ id: kept.id, shop: kept.shop, models: kept.models }] : []));
}
export function readShops(value: unknown): ShopKept[] {
  if (!Array.isArray(value)) return [];
  let total = 0;
  return value.slice(0, 60).flatMap((kept: Partial<ShopKept> | undefined) => {
    const { id, shop, models } = kept ?? {};
    if (typeof id !== 'string' || !shopId.test(id) || !shop || typeof shop.files !== 'object' || !shop.files || typeof models?.facts !== 'object') return [];
    const files = Object.entries(shop.files);
    if (!files.length || files.length > limits.files || !files.every(([name, text]) => fileName.test(name) && name !== 'landscape.js' && typeof text === 'string' && text.length <= limits.file)) return [];
    total += files.reduce((n, [, text]) => n + text.length, 0);
    if (total > limits.total * 2) return [];
    return [{
      id,
      shop: { title: plain(String(shop.title ?? '')).slice(0, 60), files: Object.fromEntries(files), ...(typeof shop.by === 'string' ? { by: plain(shop.by).slice(0, 24) } : {}), ...(shop.hidden === true ? { hidden: true } : {}) },
      // "enlist" checks what these say.
      models: { revision: 1, facts: models.facts },
    }];
  });
}
// What this browser has already stays as it is.
export async function addShops(all: readonly ShopKept[]) {
  for (const kept of all) if (!(await load(kept.id))) await add(kept);
}
export const isShopModel = (id: string) => fromShop(id) && listed.has(id);
