import type * as T from 'three';
import { catalog, isScenery, type ModelId } from '../railway/catalog.ts';
import { original, type Copy } from '../railway/layout.ts';

// Starter models may differ in geometry. Keep their source identities so a
// duplicate still looks right after the original is gone.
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
  const base: Copy = { ...original(model), id, color };
  if (isScenery(model)) {
    const { x, y, z } = group.position;
    base.pose = { x, y, z, yaw: group.rotation.y };
    base.style = id;
  }
  group.userData.site = id;
  return { base, group };
}
