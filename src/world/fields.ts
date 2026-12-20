import { distanceToTrack, board } from '../railway/line.ts';
import { smooth } from '../math.ts';
const { sin, abs, hypot, exp } = Math;
export const riverY = -5.15;
export function channel(z: number) {
  return -29 + 3.55 * sin(z * 0.13 + 1.6) + 1.55 * sin(z * 0.26 - 0.74);
}
export function riverWidth(z: number) {
  return 4.1 + sin(z * 0.39) * 0.64 + 0.43 * sin(z * 0.92);
}
export function bank(x: number, z: number) {
  return abs(x - channel(z)) - riverWidth(z);
}
function h(ix: number, iy: number) {
  let a = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  a = Math.imul(a ^ (a >>> 13), 1274126177);
  return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
}
export function noise(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y);
  const a = smooth(0, 1, x - i),
    b = smooth(0, 1, y - j);
  return (
    ((1 - a) * h(i, j) + a * h(i + 1, j)) * (1 - b) + ((1 - a) * h(i, j + 1) + a * h(i + 1, j + 1)) * b
  );
}
export function road(z: number) {
  return 19.8 + 5.1 * sin(z * 0.16 + 0.8) + 6.8 * sin(z * 0.059);
}
export function path(x: number, z: number) {
  const v = abs(x - road(z));
  const lane = abs(z - (12.4 + sin(x * 0.25) * 1.5));
  return Math.min(
    v + Math.max(0, z - 23, -19 - z),
    lane + Math.max(0, -x - 19, x - 33),
    hypot(x - 1, z - 14) * 0.38,
  );
}
const hill = (x: number, z: number, a: number, b: number, w: number, d: number) =>
  exp(-(((x - a) / w) ** 2 + ((z - b) / d) ** 2));
export function height(x: number, z: number) {
  const channelMask = smooth(-1.5, 6.7, bank(x, z));
  const edge = Math.min(board.x - abs(x), board.z - abs(z));
  const flat =
    smooth(1.86, 7, distanceToTrack(x, z)) *
    smooth(0.1, 3.7, Math.max(-20 - x, x - 22, 15.9 - z, z - 31)) *
    smooth(0, 4, Math.max(-16 - x, x - 37, -31 - z, z + 24.9));
  const mountains =
    3.65 * hill(x, z, 27, 19, 6.2, 5.7) +
    18.4 * hill(x, z, 47, -4, 14, 16) +
    12.6 * hill(x, z, -52, -6, 12, 16) +
    9.4 * hill(x, z, -8, -12, 17, 10) +
    6.2 * hill(x, z, 1, -17, 18, 8) +
    1.1 * hill(x, z, 45, 38, 10, 10);
  const rugged =
    noise(x * 0.167, z * 0.167) * 0.27 +
    noise(x * 0.517, z * 0.517) * 0.073 +
    noise(x * 0.061, z * 0.061) * 0.48;
  const contour =
    1.27 * noise(x * 0.113, z * 0.113) +
    0.33 * noise(x * 0.6, z * 0.6) +
    0.11 * noise(x * 1.7, z * 1.7) -
    0.35;
  return (
    -6.42 +
    (6.4 +
      flat *
        smooth(0, 6, edge) *
        (mountains * (0.61 + rugged) + contour) *
        (0.23 + 0.77 * smooth(1.4, 6, path(x, z)))) *
      channelMask
  );
}

export function flatSite(x: number, z: number) {
  return (
    Math.max(abs(x - 2) - 20, abs(z - 23.46) - 7.24) < 0 ||
    Math.max(abs(x - 2) - 21.8, abs(z - 28.6) - 1.96) < 0 ||
    Math.max(abs(x - 15) - 9.54, abs(z + 20.78) - 4.06) < 0
  );
}

export const cottages = [
  { x: -13, z: 5, w: 8.7, d: 5.7, yaw: 0.33, h: 1, wall: 0xe9bc83, tile: 0x99502d },
  { x: 12, z: 4, w: 8.5, d: 6.4, yaw: -0.31, h: 2, wall: 0xf0dda8, tile: 0x56514c },
  { x: 34, z: 12, w: 8.5, d: 5.8, yaw: -0.61, h: 1, wall: 0xf7d29a, tile: 0x9d4621 },
  { x: -48, z: 13, w: 8.8, d: 6.1, yaw: -0.61, h: 2, wall: 0xe6cc9d, tile: 0x693625 },
];
