// Finishes that the app and the scenery kit share. The box sends only their names, and the
// page uses its own copies, so that windows light up in the evening and textures load once.
import { blackIron, enamel, matte, metal, satin, snowCap, warm } from '../render/kit.ts';
import { brick, facade, limestone, pane, plaster, roofTiles } from '../world/buildings.ts';
import { curtains, sillWood } from '../world/joinery.ts';
import { blued, bright, casting, glazing, lining, paint } from '../vehicles/finishes.ts';

export const finishes = {
  matte,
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
