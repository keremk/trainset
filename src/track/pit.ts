// The pit of a turntable and what a layout can choose about it. All sizes are millimetres on the
// table, with 0 at the top of the rails.
export const linings = ['stone', 'brick', 'concrete'] as const;
// What a layout can choose
export interface TurntableLook {
  lining?: (typeof linings)[number];
  walls?: number;
  floor?: number;
  // The steel of the bridge, its boards and the walls of the driver's cabin
  bridge?: number;
  planks?: number;
  cabin?: number | false;
  // An arch over the middle, which brings the current to the bridge
  gantry?: boolean;
}
export const pit = {
  // From the pivot to the wall, and to the outer edge of the paving around it
  wall: 133,
  edge: 150,
  // Below the rails
  paving: 5.6,
  depth: 22,
} as const;
