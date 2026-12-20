import type * as T from 'three';
import { catalog, type ModelId } from '../railway/catalog.ts';
import { original, type Copy } from '../railway/layout.ts';

// Static placements retain the baked shadows. Repainting never moves their geometry.
export interface Site {
  base: Copy;
  group: T.Group;
}
export function site(
  group: T.Group,
  id: string,
  model: ModelId,
  color: number = catalog[model].color,
): Site {
  const base = { ...original(model), id, color };
  group.userData.site = id;
  return { base, group };
}
