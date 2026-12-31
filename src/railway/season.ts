// The season of the whole table: one choice for the land, the trees, the track, the water and every
// model. It lies over what a model has of its own, so a wagon keeps its rust when the snow goes.
export const seasons = {
  dry: { name: 'Dry', about: 'Leaves on the trees', icon: 'tree' },
  autumn: { name: 'Autumn', about: 'Leaves turn and fall', icon: 'leaf' },
  snow: { name: 'Snow', about: 'White roofs, bare trees', icon: 'flake' },
  wet: { name: 'Just rained', about: 'Wet roofs and puddles', icon: 'drop' },
} as const;
export type Season = keyof typeof seasons;
export const seasonNames = Object.keys(seasons) as Season[];
export const isSeason = (v: unknown): v is Season => typeof v === 'string' && Object.hasOwn(seasons, v);
