// A small picture of the track plan, so a model can compare it with the drawing it was given.
import type { Spot } from '../src/track/design.ts';
import type { Network } from '../src/track/network.ts';
import { turntable } from '../src/track/parts.ts';

const palette = [
  [250, 248, 243],
  [222, 218, 208],
  [120, 112, 100],
  [30, 34, 40],
  [214, 48, 38],
  [22, 118, 210],
  [30, 142, 72],
  [230, 138, 0],
  [142, 60, 180],
  [0, 150, 160],
  [255, 255, 255],
  [255, 219, 112],
  [150, 208, 244],
] as const;
export const lineColors = ['black', 'red', 'blue', 'green', 'orange', 'purple', 'teal'];

const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
const crc = (bytes: Uint8Array) => {
  let c = ~0;
  for (const b of bytes) c = table[(c ^ b) & 255] ^ (c >>> 8);
  return ~c >>> 0;
};
function chunk(name: string, data: Uint8Array) {
  const out = new Uint8Array(12 + data.length),
    view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set(new TextEncoder().encode(name), 4);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc(out.subarray(4, 8 + data.length)));
  return out;
}
async function png(width: number, height: number, pixels: Uint8Array) {
  const rows = new Uint8Array((width + 1) * height);
  for (let y = 0; y < height; y++) rows.set(pixels.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  const head = new Uint8Array(13);
  const view = new DataView(head.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  head.set([8, 3, 0, 0, 0], 8);
  const packed = await new Response(
    new Blob([rows]).stream().pipeThrough(new CompressionStream('deflate')),
  ).arrayBuffer();
  const parts = [
    Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
    chunk('IHDR', head),
    chunk('PLTE', Uint8Array.from(palette.flat())),
    chunk('IDAT', new Uint8Array(packed)),
    chunk('IEND', new Uint8Array()),
  ];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

// The table from above with a grid of 500 mm. Each track has its own color. A wide band marks
// stations and bridges, and an arrow shows where the train starts and which way it runs.
export async function planPicture(track: Network, places: readonly Spot[] = []) {
  const { left, right, back, front } = track.box;
  const xs = track.outline.map((p) => p[0]),
    zs = track.outline.map((p) => p[1]);
  const [x0, x1] = [Math.min(left, ...xs), Math.max(right, ...xs)],
    [z0, z1] = [Math.min(back, ...zs), Math.max(front, ...zs)];
  const pad = 14,
    scale = Math.min((900 - 2 * pad) / (x1 - x0), (700 - 2 * pad) / (z1 - z0));
  const width = Math.ceil((x1 - x0) * scale + 2 * pad),
    height = Math.ceil((z1 - z0) * scale + 2 * pad);
  const pixels = new Uint8Array(width * height);
  const px = (x: number) => pad + (x - x0) * scale,
    pz = (z: number) => pad + (z - z0) * scale;
  const dot = (x: number, y: number, r: number, color: number) => {
    for (let j = Math.floor(y - r); j <= y + r; j++)
      for (let i = Math.floor(x - r); i <= x + r; i++)
        if (i >= 0 && j >= 0 && i < width && j < height && (i - x) ** 2 + (j - y) ** 2 <= r * r)
          pixels[j * width + i] = color;
  };
  const stroke = (ax: number, ay: number, bx: number, by: number, r: number, color: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / Math.max(0.6, r * 0.6)));
    for (let i = 0; i <= n; i++) dot(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n, r, color);
  };
  for (let x = Math.ceil(x0 / 500) * 500; x <= x1; x += 500) stroke(px(x), pz(z0), px(x), pz(z1), 0.7, 1);
  for (let z = Math.ceil(z0 / 500) * 500; z <= z1; z += 500) stroke(px(x0), pz(z), px(x1), pz(z), 0.7, 1);
  track.outline.forEach(([x, z], i) => {
    const [nx, nz] = track.outline[(i + 1) % track.outline.length];
    stroke(px(x), pz(z), px(nx), pz(nz), 1.6, 2);
  });
  for (const p of places) {
    const [x, z] = [Math.cos((p.degrees * Math.PI) / 180), Math.sin((p.degrees * Math.PI) / 180)].map((v) => (v * p.length) / 2);
    stroke(px(p.x - x), pz(p.z - z), px(p.x + x), pz(p.z + z), 11, p.kind === 'station' ? 11 : 12);
  }
  // A turntable is a round pit with its bridge.
  for (const { x, z, deck } of track.turntables) {
    dot(px(x), pz(z), (turntable.pit / 2) * scale, 2);
    dot(px(x), pz(z), (turntable.pit / 2) * scale - 2, 1);
    const [a, b] = [0, deck.length].map((s) => track.sample(deck, s));
    stroke(px(a.x), pz(a.z), px(b.x), pz(b.z), 3, 2);
  }
  // Lower track first, so the picture shows which one is on top.
  type Piece = { y: number; a: [number, number]; b: [number, number]; color: number; near: Piece[] };
  const pieces: Piece[] = [];
  const colors = lineColorsOf(track);
  for (const run of track.runs) {
    const n = Math.max(2, Math.ceil(run.length / 18));
    const line = Array.from({ length: n }, (_, i): Piece => {
      const p = track.sample(run, (run.length * i) / n),
        q = track.sample(run, (run.length * (i + 1)) / n);
      return { y: p.y, a: [px(p.x), pz(p.z)], b: [px(q.x), pz(q.z)], color: colors.get(run.id)!, near: [] };
    });
    line.forEach((piece, i) => (piece.near = line.slice(Math.max(0, i - 3), i + 4)));
    pieces.push(...line);
  }
  pieces.sort((a, b) => a.y - b.y);
  const ground = pieces[0]?.y ?? 0;
  for (const { y, a, b, near } of pieces) {
    // A pale edge sets a bridge apart from the track below it.
    if (y > ground + 40) stroke(...a, ...b, 6, 0);
    for (const piece of near) stroke(...piece.a, ...piece.b, 3, piece.color);
  }
  const at = track.route(track.routes[0].id).at(track.start);
  // An arrowhead, drawn as ever smaller dots
  const arrow = (r: number, color: number) => {
    for (let t = 0; t <= 1; t += 0.05) {
      const d = -8 + 24 * t;
      dot(px(at.x) + Math.cos(at.yaw) * d, pz(at.z) + Math.sin(at.yaw) * d, r * (1 - t) + (r - 8.5), color);
    }
  };
  arrow(11, 3);
  arrow(8.5, 10);
  return png(width, height, pixels);
}
// One color for each track of the design. Its lines share the start of their names.
export function lineColorsOf(track: Network) {
  const colors = new Map<string, number>();
  const names: string[] = [];
  for (const run of track.runs) {
    const name = trackName(run.id);
    if (!names.includes(name)) names.push(name);
    colors.set(run.id, 3 + (names.indexOf(name) % lineColors.length));
  }
  return colors;
}
export const trackName = (id: string) => id.replace(/ \d+$/, '');
