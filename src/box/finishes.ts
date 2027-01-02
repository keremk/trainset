// Finishes that the app and the scenery kit share. The box sends only their names, and the
// page uses its own copies, so that windows light up in the evening and textures load once.
import type { Material } from 'three';
import { blackIron, enamel, matte, metal, satin, shadow, snowCap, warm } from '../render/kit.ts';
import { brick, facade, limestone, pane, plaster, roofTiles } from '../world/buildings.ts';
import { curtains, sillWood } from '../world/joinery.ts';
import { features, portraitName } from '../world/faces.ts';
import { blued, bright, casting, glazing, lining, paint } from '../vehicles/finishes.ts';

const common = {
  matte,
  shadow,
  satin,
  enamel,
  metal,
  warm,
  brick,
  stone: limestone,
  plaster,
  facade,
  tiles: roofTiles,
  boards: sillWood,
  glass: pane,
  curtains,
  blackIron,
  paint,
  casting,
  steel: blued,
  chrome: bright,
  lining,
  tinted: glazing,
  snow: snowCap,
};

// Index just the ready-made finishes. Enumerating all of the getters would
// paint every face texture in the worker, even for an empty landscape.
const names = new Map<Material, string>(Object.entries(common).map(([name, material]) => [material, name]));
export const sharedFinishes = {
  get(material: Material) { return names.get(material) ?? portraitName(material); },
};
export const finishes = {
  ...common,
  get portrait() { return features(false, false); },
  get moustache() { return features(true, false); },
  get rouge() { return features(false, true); },
  get focused() { return features(false, false, true); },
};
