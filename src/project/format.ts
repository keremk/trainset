// One project holds everything that makes a layout: track, setting, colors, cameras and
// the train it opens with. It is plain data, so the same file can be built in, saved in
// this browser, downloaded or sent by a design tool. Nothing here imports the renderer.
import type { VehicleId } from '../railway/catalog.ts';
import type { Spot } from '../track/design.ts';
import type { Suggestion } from './draft.ts';
import type { Ambience } from './sounds.ts';

export const format = 'layoutyard/project@1';
export type Vec = readonly [number, number, number];

// ---- Track. Horizontal distances and rail heights are H0 millimetres. Positive x runs
// right and positive z runs towards the front of the table.

// A distance along a line. Negative values count back from its end, and
// { piece } is the joint before that piece.
export type Along = number | { piece: number };
export type SwitchPath = 'through' | 'branch';
// A piece number. A positive curve turns right and a negative one left. A turnout is one
// physical piece with two paths. "back" enters it from a branch and leaves at the points.
export type Step = number | { at: string; path: SwitchPath; back?: boolean };
export interface Ramp {
  from: Along;
  to: Along;
  // Rail height at each end, and the length over which the slope builds up.
  rise: readonly [number, number];
  ease: number;
}
export interface Line {
  id: string;
  // Lines meet at named joints. Crossing in plan never connects two of them.
  from: string;
  to: string;
  pieces: readonly Step[];
  // Rail height where no ramp applies. Default: the plan's own level.
  level?: number;
  ramps?: readonly Ramp[];
  // What to call a tapped piece and the train's position, up to a distance.
  name?: string | readonly (readonly [Along | null, string])[];
  places?: readonly (readonly [Along | null, string])[];
  // Overlapping legs of a turnout share sleepers. These settle which leg draws them.
  lift?: number;
  sleepers?: { skip?: readonly [number, number]; wide?: readonly [number, number] };
}
export interface Turnout {
  sku: number;
  // A drawn substitute for the branch, as radius and degrees. Built-in plans only.
  drawn?: readonly [number, number];
}
// A turntable. Lines meet its bridge at the joints "id:1" to "id:30", which lie 12 degrees apart
// and are counted clockwise. Each of those lines begins or ends with a connection track, 74871.
// The first line in the plan that reaches it places it, like any other joint.
export interface Turntable {
  id: string;
  name?: string;
  // The track that the bridge is set to when the layout opens. Default: that first line's.
  home?: number;
}
export interface Service {
  id: string;
  name: string;
  over: readonly string[];
}
export interface Bridge {
  line: string;
  from: Along;
  to: Along;
  bays: number;
}
export interface PiecePlan {
  system: 'maerklin-c';
  title: string;
  summary: string;
  // The table's edge, clockwise from the back left corner.
  outline: readonly (readonly [number, number])[];
  level: number;
  joints: Record<string, readonly [x: number, z: number, degrees: number]>;
  turnouts: Record<string, Turnout>;
  lines: readonly Line[];
  // The first one runs when the layout opens. All of them begin with the same line.
  routes: readonly Service[];
  // Closed loops that no route enters, for further trains.
  circuits?: readonly Service[];
  // Change routes wherever the whole train stands on track that both routes use. Without it
  // that is only possible on the first lines that all routes share.
  switching?: 'anywhere';
  bridges?: readonly Bridge[];
  turntables?: readonly Turntable[];
  // Where the front buffer stands when the layout opens, and for a bare preview.
  start: number;
}
// A continuous curve without a parts list.
export interface OvalPlan {
  system: 'drawn';
  title: string;
  summary: string;
}
export type TrackPlan = PiecePlan | OvalPlan;

// ---- Setting. Scene distances are full-size metres (87 to one on the table).

export interface Sky {
  sun: readonly [color: number, intensity: number];
  fill: readonly [sky: number, ground: number, intensity: number];
  side: readonly [color: number, intensity: number];
  reflections: number;
  fog: readonly [color: number, density: number];
  exposure: number;
}
export interface Light {
  sun: Vec;
  // Half width, half height and depth of the area that receives sun shadows.
  shadow: Vec;
  day: Sky;
  dusk: Sky;
}
export interface Shot {
  // When following a travel tag, target and eye are relative to the moving subject.
  follow?: string;
  id: string;
  name: string;
  target: Vec;
  // Either a fixed place, or an offset that moves away on a narrow screen.
  from?: Vec;
  offset?: Vec;
  portrait?: Vec;
  // Landscape and portrait.
  fov?: readonly [number, number];
  // How strongly the lens blurs what is nearer or farther than the target, 1 by default
  blur?: number;
  // Offer to bring the train here, and to which distance.
  train?: { label: string; at: number };
}
export interface Cameras {
  shots: readonly Shot[];
  // The whole table: how much of it must fit, where to look and from which side.
  // A long table can have another side for upright screens.
  table: {
    fit: readonly [number, number];
    target: Vec;
    from: Vec;
    limit?: number;
    upright?: { fit: readonly [number, number]; from: Vec };
  };
  // The lowest camera outside the table and the highest point to look at.
  floor: number;
  ceiling: number;
}
export interface Look {
  light: Light;
  // Height above the board and distance towards the front of a row of platform lamps.
  lampHeight: readonly [number, number];
  // The soft shadow under the table, drawn in a 512 × 320 picture. The shape is a list of
  // corners, or a rectangle as left, top, width and height.
  shade: {
    size: readonly [number, number];
    shape: readonly (readonly [number, number])[] | readonly [number, number, number, number];
  };
  cameras: Cameras;
}

export const themeTokens = [
  'body',
  'band',
  'lining',
  'letter',
  'soft',
  'sel',
  'sel-on',
  'panel',
  'well',
  'raise',
  'edge',
  'ink',
  'mute',
  'act',
  'on',
  'tint',
  'rim',
  'case-1',
  'case-2',
  'case-3',
] as const;
export type Theme = Record<(typeof themeTokens)[number], string>;

export interface Project {
  format: typeof format;
  id: string;
  // The starter that the owner's copy was made from. Its sounds and its models are shared.
  from?: string;
  revision: number;
  title: string;
  description: string;
  place: string;
  era: string;
  // Changes made in Build are saved in this browser under this name.
  save: string;
  track: TrackPlan;
  // The train at the start and its speed in km/h.
  service: readonly VehicleId[];
  speed: number;
  ambience: Ambience;
  // Trains on loops of their own. A loop without an entry gets the same train. "line:" and the name
  // of a line stands for a siding or a stall of a roundhouse, where a train only stands if it has an entry.
  others?: readonly { loop: string; service?: readonly VehicleId[]; speed?: number; backwards?: boolean }[];
  // Lights on a post, or arms that rise. Older railways have arms.
  signals?: 'lights' | 'arms';
  // A train that only comes for Play, where one train alone has nobody to meet
  visitor?: { service: readonly VehicleId[]; speed?: number };
  // What the trains are called, in the order main train, others, visitor. Default: their engines.
  names?: readonly string[];
  theme: Theme;
  // Wall and floor behind a model on the workbench.
  bench: readonly [number, number];
  look: Look;
  // Trains, buildings and people to look for, shown with the parts list
  suggestions?: readonly Suggestion[];
  scene: Scene;
}
// Scenery that is part of the app, a bare table, or files that build it in an isolated box.
export type Scene =
  | { kind: 'meadow' | 'alps' | 'bare' }
  | {
      kind: 'made';
      // The version of the building kit that the files were written for
      kit: number;
      // Left out for a starter. The app has those files and loads them with the scene.
      files?: Readonly<Record<string, string>>;
      places: readonly Spot[];
    };
