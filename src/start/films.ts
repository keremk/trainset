// The film of every layout: tools/start-media.mjs records it, and a layout that opens through its
// window goes on from the same place.
export interface Film {
  // Place and speed of the train when the recording page opens
  s: number;
  speed?: number;
  // The second of the loop that the clip opens on
  opens: number;
  // Where the train is in the first picture of the clip, and of the one for an upright phone. The
  // recording says it.
  at: number;
  up: number;
}
// Every clip is a loop of this many seconds.
export const loop = 7;
export const films: Record<string, Film> = {
  lapland: { s: 66, speed: 20, opens: 2, at: 84.6, up: 87.2 },
  falkenried: { s: 36.5, opens: 1.1, at: 50.7, up: 52.6 },
  bernina: { s: 70, speed: 12, opens: 2, at: 81.5, up: 82.7 },
  kyoto: { s: 55, speed: 20, opens: 2, at: 73.6, up: 76.1 },
  montana: { s: 466, speed: 20, opens: 2, at: 484.3, up: 487.1 },
  'falkenried-1945': { s: 180, speed: 20, opens: 2, at: 198.6, up: 201.2 },
};
// Where the train of a clip is after this many seconds, and how fast it goes
export function filmed(id: string, seconds: number, usual: number, upright = false) {
  const film = films[id];
  if (!film) return;
  const { speed = usual, opens, at, up } = film,
    now = seconds % loop;
  return { at: (upright ? up : at) + (speed / 3.6) * (now < loop - opens ? now : now - loop), speed };
}
