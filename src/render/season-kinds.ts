// What a finish is, as far as the season of the table cares. src/render/season.ts draws it.
//   land, water, track; plant: green that turns to straw; blossom: autumn leaves later and bare in
//   winter; flowers: gone after the summer;
//   melts: snow that belongs to a model, and what stands only with it.
import type { Material } from 'three';

export const seasonKinds = ['land', 'water', 'track', 'plant', 'blossom', 'flowers', 'melts'] as const;
export type SeasonKind = (typeof seasonKinds)[number];
export function tagged<M extends Material>(material: M, kind: SeasonKind) {
  material.userData.season = kind;
  return material;
}
// The pictures of the models and the paint bench share many finishes with the table. Before one of
// them is drawn, the finishes take off what the season has put on them.
let undress = () => {};
export const indoors = () => undress();
export const whenIndoors = (then: () => void) => {
  undress = then;
};
// The leaves of src/world/leaves.ts. The shaders know them by these numbers.
export const leafKinds = { needles: 0, frosted: 1, broad: 2, shrub: 3, blossom: 4, grass: 5 } as const;
