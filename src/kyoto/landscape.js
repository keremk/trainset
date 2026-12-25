import { land } from './shared/land.js';
import { skins, ink, tone } from './shared/skin.js';
import { city } from './shared/city.js';
import { grid } from './shared/roof.js';
import * as G from './shared/garden.js';
import * as T from './shared/street.js';
import { platformLife, overbridge } from './shared/station.js';
import { terrace } from './shared/riverside.js';
import { terraceOf } from './shared/homes.js';
import { crowd, pair, dressed } from './shared/crowd.js';
import { person } from './shared/people.js';
import { joined } from './shared/joined.js';
import { there, promenade, koi } from './shared/life.js';
import { leafSkin, puff, cushion } from './shared/leaf.js';

export default function (kit) {
  const L = land(kit), S = skins(kit), C = city(kit), { noise, smooth, blend, mix } = kit, { along, bank } = L;
  const plot = (...a) => kit.plot(...a), plotOf = (model, x, z, turn, change) => Object.assign(plot(model, x, z, turn), { change }), stonePath = { color: 0x9a948a, edge: 0x77726a };

  // ---- Where the buildings stand -------------------------------------------------------------
  const north = L.row(L.street, -1, 7.6, ['machiya-tea', 'machiya-sweets', 'machiya-home', ['machiya-pottery', { wood: 0x54402f, wall: 0xcfae7c }], 'machiya-inn', ['machiya-tea', { wood: 0x4a3324, wall: 0xb58a56, cloth: 0x3d5570, seed: 9 }]], 0, 2.05);
  const south = L.row(L.street, 1, 8, [['machiya-inn', { board: '花見旅館', wall: 0xc9a56e, seed: 11 }], ['machiya-pottery', { cloth: 0x7a3d2c, name: '香', board: '御香所', goods: [0x7b5a8a, 0xc98a9a, 0xe8d9b8, 0x5f7f6a, 0xb5563c] }], ['machiya-home', { wood: 0x3f2b1f, wall: 0xdccfb2, seed: 12 }], 6.2, ['machiya-tea', { seed: 7 }], ['machiya-sweets', { cloth: 0x35557a, nameInk: '#f3ecdc', name: '茶', board: '宇治抹茶', wall: 0xe0d4ba, seed: 13 }], ['machiya-home', { wall: 0xa9764a, seed: 15 }]], 0, 0.5);
  const lower = L.row(L.hanami, 1, 13, [['machiya-home', { wood: 0x54402f, wall: 0xd9cdb0, seed: 17 }], 2.5, ['machiya-tea', { wall: 0x9c6b45, seed: 19 }], 5, ['machiya-inn', { board: '嵐山荘', name: '湯', wall: 0xb98f55, seed: 21 }], 3, ['machiya-home', { seed: 23 }]], 0.4, 1.2);
  const west1 = [plotOf('house-cream', -92, 69.6, 0.02), plotOf('house-brown', -103.5, 69, -0.03, { wall: 0xc4b79c, tile: 0x5a5148 }), plotOf('house-grey', -114.6, 68.4, 0.02), plotOf('house-cream', -126.4, 68.2, 0, { wall: 0xc9cfc6, low: 0x6f7d78, car: 0x3f6b52 })];
  const east1 = [plotOf('house-brown', 93, 69.4, 0.02), plotOf('house-grey', 104, 68.6, -0.03, { wall: 0xd8cdb6, low: 0x8a6f58, car: 0xe5e6e2 }), plotOf('house-cream', 115.2, 68, 0.03, { wall: 0xd6d2c8, tile: 0x4c5a60 }), plotOf('house-brown', 126.8, 67.6, 0, { wall: 0xb9b6a8, car: 0x2f3a4a })];
  const big = {
    pagoda: plot('pagoda', L.hill[0], L.hill[1] - 2, 1.05), gate: plot('temple-gate', -17.4, 9.4, 1.13), hall: plot('temple-hall', 8, -28.5, 0), bell: plot('bell-tower', 24.4, -21.5, -0.4),
    pavilion: plot('golden-pavilion', 38.4, -37.6, 0.05), tea: plot('teahouse', 42.2, -3.2, 1.18), shrine: plot('shrine-hall', 90.6, 9.2, -0.75), station: plot('kyoto-station', -36, 69.6, 0),
    flats: plot('apartments', -75.5, 69.2, 0), store: plot('konbini', 79, 69, 0),
  };
  const plots = [...north, ...south, ...lower, ...west1, ...east1, ...Object.values(big)];
  const yard = kit.path([[-9.4, -15.4], [8, -15.4], [25, -15.4]], 7), shrineYard = kit.path([[80, 14], [85.5, 14.6]], 8);

  // ---- Land, water, rails ---------------------------------------------------------------------
  const pinkAt = (x, z) => smooth(4.2, 1.2, Math.abs(bank(x, z) - 13.4)) * (0.45 + 0.55 * noise(x * 0.35, z * 0.35));
  kit.ground({
    height: L.height, fill: 1.4, rock: false, edge: 0x5a4634, grain: 0.45, relief: 0.6,
    level: [L.street, L.steps, L.lane, L.hanami, L.cloister, L.east, L.inari, L.frontRoad, L.eastRoad, L.plaza, L.westWalk, L.westWalk2, L.eastWalk, yard, shrineYard, ...plots],
    color: (x, z, { y, slope, rail }) => {
      const n = noise(x * 0.05, z * 0.05), m = noise(x * 0.21, z * 0.21), f = noise(x * 0.8, z * 0.8), b = bank(x, z);
      let c = blend(0x5f6c3d, 0x7f7c4b, n);
      c = blend(c, 0x4b5a34, 0.6 * m);
      const wood = Math.max(smooth(1.08, 0.75, L.hillAt(x, z)), smooth(1.08, 0.75, L.shrineAt(x, z)), smooth(-66, -70, z));
      c = blend(c, blend(0x434a28, 0x55652f, f), 0.8 * wood);
      c = blend(c, 0x655f45, smooth(0.75, 1.3, slope) * 0.35);
      c = blend(c, blend(0x9c9177, 0x7b7a4e, noise(x * 0.4, z * 0.4)), smooth(12.2, 10.6, b));
      c = blend(c, 0x6a6353, smooth(7.9, 6.2, b));
      if (b < 5) c = blend(0x8a8371, 0x6f7a48, 0.7 * noise(x * 0.9, z * 0.9) * smooth(0.5, 0.2, Math.hypot((x - 58) / 2.6, (z - 32) / 8)));
      c = blend(c, 0xd9a9b3, 0.62 * pinkAt(x, z));
      c = blend(c, 0x6b5a3f, 0.75 * L.tea(x, z));
      if (L.field(x, z) > 0.1) c = blend(c, Math.floor(x / 9) % 2 ? 0x6c5236 : 0x8f8b3a, 0.8 * L.field(x, z));
      const temple = smooth(-12, -9.5, x) * smooth(29, 27, x) * smooth(-42, -40.5, z) * smooth(-9, -10.5, z);
      c = blend(c, blend(0xb9b19c, 0x9f9880, f), 0.85 * temple);
      const shrine = smooth(12.5, 9.5, Math.hypot((x - 86) / 1.15, z - 12));
      c = blend(c, blend(0xaaa089, 0x928a72, f), 0.85 * shrine);
      const town = smooth(9.5, 5.5, Math.min(L.street.near(x, z).distance, L.hanami.near(x, z).distance + 1.6, L.lane.near(x, z).distance + 2.5));
      c = blend(c, blend(0x8d8573, 0x77705e, f), 0.8 * town);
      if (z > 60) c = blend(c, blend(0x8b857a, 0x757765, m), 0.55);
      return blend(c, blend(0x8a8378, 0x9b9488, f), 0.85 * smooth(4.6, 2.6, rail));
    },
  });
  kit.water(L.river, { y: -0.55, color: 0x35524c, shallow: 0x7f8b70, ripples: 0.75, flow: [-0.05, 0.55] });
  kit.water(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * kit.TAU; let r = 0.6; while (L.pondAt(L.pond[0] + Math.cos(a) * r * 11.5, L.pond[1] + Math.sin(a) * r * 8) < 1.1 && r < 2) r += 0.02; return [L.pond[0] + Math.cos(a) * r * 11.5, L.pond[1] + Math.sin(a) * r * 8]; }), { y: 1.72, color: 0x2f4a3c, shallow: 0x62714c, ripples: 0.15 });
  kit.rails({ ballast: 0x8d8983, sleepers: 0xa5a29a, deck: 0xb4b1a8, piers: 'concrete' });
  for (const way of [L.street, L.lane, L.hanami, L.cloister, L.east]) kit.road(way, stonePath);
  for (const way of [L.steps, L.inari]) kit.road(way, { color: 0x8c8577, edge: 0x6d675b });
  for (const way of [L.westWalk, L.westWalk2, L.eastWalk]) kit.road(way, { color: 0xb09f86, edge: 0x8d8474 });
  for (const way of [L.frontRoad, L.eastRoad]) kit.road(way, { color: 0x5d5e5f, edge: 0xa5a199 });
  kit.road(L.plaza, { color: 0xaaa397, edge: 0x8b867c });
  Object.values(big).forEach((p) => kit.put(p));
  terraceOf(kit, 'Old street, north side', north); terraceOf(kit, 'Old street, south side', south); terraceOf(kit, 'Lower town', lower); terraceOf(kit, 'New quarter, west', west1); terraceOf(kit, 'New quarter, east', east1);
  const g = (x, z) => kit.y(x, z);

  // ---- Station ----------------------------------------------------------------------------------
  const deck = kit.platform(kit.place('kyoto'), { side: 'right', island: true, length: 98, height: 1.1, color: 0xb4b0a6, edge: 0xe9e6dc, line: 0xe2b93a });
  const st = kit.batch('Station'), lampSpots = platformLife(kit, st, deck, -36);
  overbridge(kit, st, deck, -36, 64.2, 38.4, g(-36, 38));
  kit.block(-36, 40, 4.6);
  lampSpots.forEach((p) => kit.lamp(p, { color: 0xfff0d8 }));
  kit.wires({ height: 5.75, spacing: 42, style: 'lattice', color: 0x8f9694 });

  // ---- River: stone walls, stepping stones, weir, bridge, terrace, boats ------------------------------
  const works = kit.batch('Town works'), rb = works;
  for (const s of [1, -1]) {
    const pts = along(L.river, 1.6, 0.5, 0).filter((p) => Math.abs(p.z) < L.D + 0.2);
    let run = [];
    const flush = () => { if (run.length > 2) { const q = run; rb.add(grid(kit, (u, v) => { const p = q[Math.round(u * (q.length - 1))], o = s * mix(10.7, 11.7, v), x = p.x - p.dz * o, z = p.z + p.dx * o; return [x, mix(0.1, p.top, v), Math.max(-L.D, Math.min(L.D, z))]; }, q.length - 1, 4, s > 0), 0x8f897c, [0, 0, 0], [1, 1, 1], S.rubble); rb.add(grid(kit, (u, v) => { const p = q[Math.round(u * (q.length - 1))], o = s * mix(11.65, 13.1, v), x = p.x - p.dz * o, z = p.z + p.dx * o; return [x, p.top + 0.02, Math.max(-L.D, Math.min(L.D, z))]; }, q.length - 1, 1, s > 0), 0xaaa498, [0, 0, 0], [1, 1, 1], S.granite); } run = []; };
    for (const p of pts) { const x = p.x - p.dz * s * 11.8, z = p.z + p.dx * s * 11.8; if (kit.track.near(x, z).distance < 3) { flush(); continue; } run.push({ ...p, top: Math.max(1.6, g(p.x - p.dz * s * 13.3, p.z + p.dx * s * 13.3)) + 0.06 }); }
    flush();
  }
  const cross = (z0) => { const p = along(L.river, 0.5, 0, 0).reduce((a, q) => (Math.abs(q.z - z0) < Math.abs(a.z - z0) ? q : a)); return (o, d = 0) => [p.x - p.dz * o + p.dx * d, p.z + p.dx * o + p.dz * d]; };
  const step = cross(-18);
  for (let i = -6; i <= 6; i++) { const [x, z] = step(i * 1.15, i % 3 === 0 ? 0.35 : 0); if (i % 3 === 0) { rb.stone(0x8c877b, [x, -0.42, z], [0.72, 0.3, 0.55], S.granite, [0, i, 0]); rb.stone(0x9a9588, [x - 0.62, -0.36, z + 0.1], [0.2, 0.16, 0.16], S.granite); } else rb.box(0x99948a, [x, -0.5, z], [0.85, 0.5, 0.8], S.granite, [0, i * 0.3, 0]); }
  for (const z0 of [-40, 24]) { const w = cross(z0), r = kit.random(z0 + 60); for (let o = -7; o <= 7; o += 0.42) { const [x, z] = w(o); rb.stone(0x7f7a6e, [x, -0.62, z], [0.42, 0.24, 0.5], S.granite, [r(), r() * 3, 0]); for (let k = 0; k < 9; k++) { const [fx, fz] = w(o + r() * 0.42, 0.45 + 1.9 * r() ** 1.8); rb.box(tone(0xf4f8f6, 0x9fb5ae, r() * 0.6), [fx, -0.535, fz], [0.05 + r() * 0.08, 0.02, 0.14 + r() * 0.34], kit.finish.matte, [0, (r() - 0.5) * 0.7, 0]); } } }
  // Gravel bar with pebbles and tufts
  { const q = kit.random(77); for (let i = 0; i < 330; i++) { const a = q() * kit.TAU, m = Math.sqrt(q()) * 1.12, z = 32 + Math.sin(a) * m * 9.5, x = 58 + 1.1 * Math.sin(z * 0.45) + Math.cos(a) * m * 3, w = 0.07 + 0.26 * q() ** 4; rb.stone([0x8f897b, 0x77726a, 0xa39c8b, 0x6a675f][i % 4], [x, Math.max(-0.62, g(x, z)) + w * 0.3, z], [w * 1.3, w * 0.7, w], S.granite, [0, q() * 3, 0]); if (i < 34) rb.add(puff(kit, 34, 0.55, 'needle', 4), [0x74883f, 0x8c9448][i % 2], [x, g(x, z) + 0.12, z], [0.42, 0.5, 0.42], leafSkin(kit), [0, i, 0]); } }
  const west = [45.3, 9.1], eastEnd = [69.4, 19.7];
  const onBridge = T.archBridge(kit, works, [west[0], g(...west) + 0.02, west[1]], [eastEnd[0], g(...eastEnd) + 0.02, eastEnd[1]], 4.4, 1.7);
  for (let i = 0; i < 10; i++) { const p = onBridge((i + 0.5) / 10, 0); kit.deck({ x: p.x, z: p.z, y: p.y, width: 3.8, depth: 2.7, turn: p.turn }); }
  const tt = big.tea.turn, tx = big.tea.x + Math.sin(tt) * 9.2, tz = big.tea.z + Math.cos(tt) * 9.2, ty = g(big.tea.x, big.tea.z) + 0.45;
  const tb = works;
  tb.stamp([tx, ty, tz], [0, tt, 0], [1, 1, 1], () => terrace(kit, tb, 11.4, 6.6, 2.7));
  kit.block(tx, tz, 6);
  const each = (list, draw) => { for (const p of list) works.stamp([p.x, p.y ?? g(p.x, p.z), p.z], [0, p.turn ?? 0, 0], [1, 1, 1], () => draw(works, p)); };
  each([{ x: 60.2, z: 9.6, y: -0.62, turn: 1.95 }, { x: 72.4, z: -27, y: -0.62, turn: 1.75 }, { x: 60.6, z: -50.2 + 8, y: -0.62, turn: 1.2 }], (b) => T.boat(kit, b));
  each([[57.6, 27.5], [58.8, 34], [66.5, -39.4], [63.4, -11]].map(([x, z], i) => ({ x, z, y: Math.max(g(x, z), -0.62), turn: i * 1.7 })), (b) => T.heron(kit, b));
  const sitting = [...along(L.river, 5.4, 60, 9.2), ...along(L.river, 7.3, 48, -9.3)].filter((p) => p.z > -38 && p.z < 40 && Math.hypot(p.x - tx, p.z - tz) > 7.5 && Math.abs(p.z - 14) > 5).map((p) => ({ x: p.x, z: p.z, turn: bank(p.x + 1, p.z) < bank(p.x, p.z) ? kit.PI / 2 : -kit.PI / 2 }));
  for (const k of [0, 1, 2]) each(sitting.filter((_, i) => i % 3 === k && i % 5 !== 4).map((p, i) => ({ ...p, turn: p.turn + ((i * 7) % 5) * 0.16 - 0.3 })), (b) => T.couple(kit, b, [3, 11, 26][k]));

  // ---- Temple, garden, shrine --------------------------------------------------------------------
  const tw = works, ground = (p) => g(p[0], p[1]) - 0.05;
  for (const [p, q] of [[[-11, -40.6], [27.6, -40.6]], [[-11, -40.6], [-11, -12.6]], [[27.6, -40.6], [27.6, -26]]]) { const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 9.5)); for (let i = 0; i < n; i++) { const a = [mix(p[0], q[0], i / n), mix(p[1], q[1], i / n)], e = [mix(p[0], q[0], (i + 1) / n), mix(p[1], q[1], (i + 1) / n)]; G.templeWall(kit, tw, a, e, Math.min(ground(a), ground(e))); } }
  const dry = works, yy = g(0, -15.4) + 0.07;
  for (const [x, w] of [[-2.6, 13], [18, 12.6]]) { dry.box(0xd8d2c2, [x, yy - 0.05, -15.4], [w, 0.1, 6], S.raked); for (const s of [-1, 1]) { dry.box(0x8f897c, [x, yy, -15.4 + s * 3.05], [w + 0.3, 0.16, 0.2], S.granite); dry.box(0x8f897c, [x + (s * w) / 2, yy, -15.4], [0.2, 0.16, 6.2], S.granite); } }
  { const r = kit.random(21); for (const [x, z] of [[-5.2, -15.6], [0.6, -14.2], [14.6, -16.4], [18.4, -14.6], [22.6, -16]]) { dry.cyl(0x5c6b38, [x, yy + 0.03, z], 1.0, 0.08, 'y', kit.finish.matte, 14, 0.85); for (let i = 0; i < 3; i++) dry.stone([0x6f6c66, 0x7d776c, 0x5f5e5b][i], [x - 0.4 + i * 0.42, yy + 0.25, z + (r() - 0.5) * 0.6], [0.3 + r() * 0.28, 0.35 + r() * 0.5, 0.28 + r() * 0.2], S.granite, [r() * 0.3, r() * 3, 0]); } }
  const pathSide = (way, stepLen, first, off) => [...along(way, stepLen, first, off), ...along(way, stepLen, first, -off)];
  const stepsY = along(L.steps, 0.62, 0.3);
  each(stepsY.map((p) => ({ x: p.x, z: p.z, y: g(p.x, p.z), turn: p.turn })), (b) => { b.box(0x9d978a, [0, 0.06, 0], [3.8, 0.3, 0.34], S.granite); });
  const inariS = along(L.inari, 0.98, 1.2);
  kit.repeat('Torii', inariS.map((p) => ({ x: p.x, z: p.z, y: g(p.x, p.z), turn: p.turn })), (b) => G.torii(kit, b, 2.0, 2.75, 0.12));
  each([{ x: 74.4, z: 20.6, turn: 1.57 }], (b) => G.torii(kit, b, 6.2, 7.4, 0.34));
  const lanterns = [...pathSide(L.steps, 5.2, 3, 2.75), ...pathSide(L.east, 4.6, 8.2, 3), ...along(L.cloister, 7.5, 14, 2.3), { x: 31.5, z: -30.8, turn: 0 }, { x: 47.5, z: -19.5, turn: 0 }, { x: 3.6, z: -11.9 }, { x: 12.4, z: -11.9 }, { x: -41, z: -17 }, { x: -55.5, z: -1.8 }];
  each(lanterns.map((p) => ({ x: p.x, z: p.z, turn: p.turn ?? 0 })), (b) => G.lamp(kit, b));
  for (const p of [lanterns[1], lanterns[4], lanterns[5], lanterns.at(-1), lanterns.at(-2), lanterns.at(-3), { x: 84, z: 16.4 }, { x: 88, z: -9.5 }, { x: 96, z: -14 }, { x: -41.6, z: -15 }, { x: -46, z: -3.4 }, { x: -57.6, z: -13 }, { x: 20.4, z: -26.4 }, { x: 4.6, z: -19 }]) kit.lamp([p.x, g(p.x, p.z) + 1.5, p.z], { color: 0xffb870 });
  each([{ x: 94.6, z: -25.4, turn: 0.2 }], (b) => { b.box(ink.stone, [0, 0.3, 0], [2.6, 0.7, 2.4], S.granite); b.box(0xeee6d4, [0, 1.4, 0], [1.4, 1.5, 1.2], S.clay); for (const x of [-0.75, 0.75]) for (const z of [-0.65, 0.65]) b.box(ink.red, [x, 1.4, z], [0.14, 1.6, 0.14], S.lacquer); b.box(0x8f3021, [0, 1.35, 0.63], [0.9, 1.2, 0.05], S.lacquer); b.add(grid(kit, (u, v) => [-1.35 + 2.7 * u, 2.9 - 2.2 * Math.abs(v - 0.5) ** 1.25, 1.5 - 3 * v], 2, 12, false), 0x5f4c3a, [0, 0, 0], [1, 1, 1], S.bark); b.box(ink.red, [0, 2.95, 0], [2.9, 0.2, 0.24], S.lacquer); });

  // ---- Old town and modern streets ------------------------------------------------------------------
  const lampPosts = [...along(L.street, 11, 9, 2.75), ...along(L.street, 11, 14.5, -2.75), ...along(L.hanami, 13, 20, -2.3), ...along(L.lane, 12, 16, 2.1)].filter((p) => Math.hypot(p.x - 19, p.z - 21) > 3.4);
  each(lampPosts.map((p) => ({ x: p.x, z: p.z, turn: p.turn })), (b) => T.andon(kit, b));
  lampPosts.slice(0, 17).forEach((p) => kit.lamp([p.x, g(p.x, p.z) + 2.7, p.z], { color: 0xffb060 }));
  const pinkLamps = [...along(L.westWalk, 8.5, 3, 1.5), ...along(L.westWalk2, 8.5, 3, 1.5), ...along(L.eastWalk, 8.5, 4, -1.5)];
  each(pinkLamps.map((p) => ({ x: p.x, z: p.z })), (b) => T.bonbori(kit, b));
  pinkLamps.filter((_, i) => i % 1 === 0).slice(0, 18).forEach((p) => kit.lamp([p.x, g(p.x, p.z) + 2.5, p.z], { color: 0xff9db0 }));
  const paint = [0x8f2f2a, 0x3d5d7c, 0xd9d6cb, 0x3f6b52, 0x23272b, 0xb98a3c];
  const bikes = [...Array.from({ length: 16 }, (_, i) => ({ x: 33.4 + i * 0.58, z: 63.6, turn: 1.45 })), ...[[1, 13.7], [1.7, 13.5], [24.6, 19.6], [25.3, 19.4], [73.4, 74.4], [74.1, 74.4], [74.8, 74.5], [-66, 74.4], [-65.4, 74.4], [-64.8, 74.4], [21.8, 31], [21.8, 31.7]].map(([x, z]) => ({ x, z, turn: 1.35 }))];
  kit.repeat('Bicycles', bikes.map((p, i) => ({ ...p, color: paint[(i * 7) % 6] })), (b) => T.bicycle(kit, b));
  each([{ x: -7.6, z: 10.6, turn: -0.5 }, { x: 40.6, z: 13.6, turn: 0.35 }], (b) => T.rickshaw(kit, b));
  each([{ x: 22, z: 72.6, turn: 0 }, { x: -96, z: 78.3, turn: kit.PI }], (b) => T.bus(kit, b));
  each([{ x: -8.4, z: 74.2, turn: 0 }, { x: -3, z: 74.2, turn: 0 }, { x: 2.4, z: 74.2, turn: 0 }, { x: 108, z: 76.5, turn: 0 }], (b) => T.taxi(kit, b));
  each([{ x: -60, z: 76.6, turn: 0 }, { x: 88, z: 78.4, turn: kit.PI }, { x: 17.6, z: 35, turn: 1.9 }], (b) => T.keiTruck(kit, b));
  const poleRow = (xs, z) => { const spots = xs.map((x) => ({ x, z, y: g(x, z), turn: 0 })); T.wires(kit, works, spots); return spots; };
  each([...poleRow([-133, -120.4, -108.8, -97.6, -85.8, -62.8], 75.2), ...poleRow([70.4, 86.4, 98.4, 109.8, 121, 133.4], 75.2)], (b) => T.utilityPole(kit, b));
  const pz = st, py = g(16, 69) + 0.04;
  for (const [x, z, w, d] of [[-3, 65.4, 9, 3], [14, 65.4, 13, 3], [14, 69.2, 13, 1.6]]) { pz.box(0x8d887d, [x, py + 0.2, z], [w, 0.42, d], S.granite); pz.box(0x5b4a34, [x, py + 0.4, z], [w - 0.4, 0.08, d - 0.4], kit.finish.matte); }
  for (const x of [16, 26]) { for (const k of [-2, 2]) pz.box(0x6f787c, [x + k, py + 1.3, 70.4], [0.1, 2.6, 0.1], kit.finish.metal); pz.box(0xb9c6cb, [x, py + 2.65, 70.6], [4.8, 0.1, 1.8], C.vault); pz.box(0x47719c, [x, py + 0.48, 70.3], [3, 0.08, 0.4], kit.finish.satin); pz.box(0xf4f3ec, [x + 2.8, py + 1.6, 70.9], [0.5, 1.5, 0.08], C.lamp); pz.box(0x2f6b4a, [x + 2.8, py + 2.5, 70.9], [0.5, 0.4, 0.1], kit.finish.satin); }
  pz.cyl(0x3b4247, [7, py + 2.3, 71.4], 0.09, 4.6, 'y', kit.finish.metal, 10); for (const s of [-1, 1]) { pz.cyl(0xf7f4e8, [7, py + 4.7, 71.4 + s * 0.12], 0.5, 0.06, 'z', C.lamp, 24); pz.box(0x1c2226, [7.06, py + 4.8, 71.4 + s * 0.17], [0.05, 0.3, 0.015], kit.finish.matte); pz.box(0x1c2226, [7.12, py + 4.68, 71.4 + s * 0.17], [0.26, 0.04, 0.015], kit.finish.matte); }
  const squareLamps = [[-8.6, 71.6], [1.4, 71.6], [12, 72], [31.4, 71.6], [40.8, 71.6]];
  each(squareLamps.map(([x, z]) => ({ x, z })), (b) => { b.cyl(0x3b4247, [0, 2.4, 0], 0.07, 4.8, 'y', kit.finish.metal, 8, 0.05); b.round(0xffffff, [0, 4.8, 0], [0.9, 0.1, 0.26], 0.04, C.lamp); });
  squareLamps.forEach(([x, z]) => kit.lamp([x, py + 4.6, z], { color: 0xffe9c8 }));

  // ---- Along the line: cable ducts, fence, cabinets -----------------------------------------------------
  const ducts = [];
  for (const line of kit.track.lines) {
    const out = line.id === 'outer' ? 1 : -1, sign = Math.hypot(line.beside(10, 5).x, line.beside(10, 5).z) > Math.hypot(line.at(10).x, line.at(10).z) ? 1 : -1;
    const duct = []; for (let s = 1; s < line.length; s += 2) { const p = line.beside(s, -sign * out * 3.1); if (bank(p.x, p.z) > 12.6 && deckFar(p)) duct.push({ x: p.x, z: p.z, y: g(p.x, p.z), turn: p.turn ?? 0, dx: p.dx, dz: p.dz }); }
    ducts.push(...duct.map((p) => ({ x: p.x, z: p.z, y: p.y, turn: Math.atan2(p.dx, p.dz) })));
    let run = []; const runs = [run];
    for (let s = 0; s <= line.length; s += 3) { const p = line.beside(s % line.length, sign * out * 4.3); if (bank(p.x, p.z) > 13.2 && !plots.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 9) && !(Math.abs(p.x + 36) < 8 && p.z > 36 && p.z < 66)) run.push([p.x, p.z]); else if (run.length) runs.push((run = [])); }
    for (const r of runs) if (r.length > 2) kit.fence(r, { style: 'railing', height: 1.05, color: 0x9aa39e });
  }
  each(ducts, (b) => { b.box(0x9c988e, [0, 0.09, 0], [0.42, 0.22, 1.94], S.granite); });
  function deckFar(p) { return !(p.x > -58 && p.x < 42 && p.z > 45 && p.z < 58); }
  each([[-70, 52], [-100, 47], [46, 52], [-119.5, 4], [119.5, -2], [20, -56], [-40, -56], [80, 51.5]].map(([x, z], i) => ({ x, z, turn: i })), (b) => { b.round(0xb5bab4, [0, 0.75, 0], [1.1, 1.4, 0.55], 0.04, kit.finish.satin); b.box(0x7f8683, [0, 0.75, 0.28], [0.03, 1.2, 0.02], kit.finish.matte); b.box(0xe2b93a, [0.3, 1.1, 0.285], [0.2, 0.2, 0.01], kit.finish.matte); });

  // Granite slabs in the old lanes, laid course by course
  const pave = (way, wide, long, across, from = 0, to = 1e9) => along(way, long, long / 2).forEach((p, i) => { if (i * long < from || i * long > to) return; const n = Math.round(wide / across), h = i % 2 ? 0.5 : 0, q = kit.random(i * 13 + 5); for (let k = 0; k < n + (h ? 1 : 0); k++) { let a = (k - h) * across - wide / 2, e = a + across; a = Math.max(a, -wide / 2); e = Math.min(e, wide / 2); const m = (a + e) / 2, x = p.x - p.dz * m, z = p.z + p.dx * m; works.box(tone(0x9a958b, 0x77736a, q()), [x, g(x, z) + 0.075, z], [e - a - 0.03, 0.05, long - 0.03], S.slabs, [0, p.turn, 0]); } });
  pave(L.street, 4.8, 0.62, 0.95); pave(L.lane, 2.4, 0.6, 0.8); pave(L.east, 3.2, 0.62, 0.8); pave(yard, 3, 0.62, 0.75, 14.5, 20);
  // Side gates and bamboo fences between the townhouses, garden fences behind them
  const cornerOf = (p, sx, sz) => { const c = Math.cos(p.turn), t = Math.sin(p.turn); return [p.x + c * sx + t * sz, p.z - t * sx + c * sz]; };
  const screen = (a, e, h, color) => { const l = Math.hypot(e[0] - a[0], e[1] - a[1]); if (l < 0.4) return; const turn = -Math.atan2(e[1] - a[1], e[0] - a[0]), x = (a[0] + e[0]) / 2, z = (a[1] + e[1]) / 2, y = Math.min(g(...a), g(...e)); works.stamp([x, y, z], [0, turn, 0], [1, 1, 1], () => { works.box(color, [0, h / 2, 0], [l, h, 0.06], S.planks); works.box(0x3a281d, [0, h + 0.03, 0], [l + 0.1, 0.07, 0.2], S.wood); for (let k = 0; k <= Math.ceil(l / 1.8); k++) works.box(0x3a281d, [-l / 2 + (k * l) / Math.ceil(l / 1.8), h / 2, 0], [0.1, h + 0.1, 0.12], S.wood); for (const y1 of [0.35, 0.8]) works.rod(0xb09457, [-l / 2, h * y1, 0.05], [l / 2, h * y1, 0.05], 0.025, S.wood, 5); }); };
  for (const [list, s] of [[north, 1], [south, -1], [lower, -1]]) list.forEach((p, i) => { const q = list[i + 1]; if (!q) return; const a = cornerOf(p, (s * p.width) / 2 - s * 0.2, p.depth / 2 - 1.6), e = cornerOf(q, (-s * q.width) / 2 + s * 0.2, q.depth / 2 - 1.6); if (Math.hypot(a[0] - e[0], a[1] - e[1]) < 6.5) screen(a, e, 1.9, 0x5b4230); });
  const garden = along(L.cloister, 2.4, 9, 3.6).filter((p) => p.z > -12 && p.x > -8 && p.x < 34); for (let i = 0; i < garden.length - 1; i += 1) if (i % 7 !== 5) screen([garden[i].x, garden[i].z], [garden[i + 1].x, garden[i + 1].z], 1.25, [0xa08a58, 0x94804f][i % 2]);

  // ---- People ----------------------------------------------------------------------------------------------
  const road = (x, z) => g(x, z) + 0.09, F = (kind, x, z, turn) => [kind, x, road(x, z), z, turn], two = (a, e, x, z, turn, gap) => pair(a, e, x, road(x, z), z, turn, gap);
  const on = (kind, a, i, turn) => { const p = deck.at(a, i); return [kind, p.x, p.y, p.z, deck.toTrack + turn]; }, on2 = (a, e, at0, i, turn, gap) => { const p = deck.at(at0, i); return pair(a, e, p.x, p.y, p.z, deck.toTrack + turn, gap); };
  crowd(kit, kit.batch('Travellers'), [
    on('staff', 45, 1.75, 1.2), on('traveller', 40.6, 2.2, 0.2), on('office', 37, 2.3, -0.3), ...on2('dress', 'child', 33.4, 2.3, 0.1), on('student', 28.8, 2.5, 0.5), on('student', 28, 2.1, -0.6), on('traveller', 21.4, 2.4, 0), on('visitor', 17.4, 2.2, 0.9), ...on2('lady', 'robe', 13.2, 2.4, 0.3), on('office', 8.4, 2.2, 0.1), on('walker', 5.4, 2.6, -1.4), on('traveller', 1.2, 2.3, 0.4), on('dress', -3, 2.4, -0.2), on('walker', -12.4, 2.5, 1.5), on('traveller', -19, 2.2, 0.2), ...on2('walker', 'child', -24.6, 2.2, 0.2), on('visitor', -30.6, 2.3, 0.6), on('staff', -43, 1.75, -1.3),
    on('office', 42, 6.6, 3.1), on('traveller', 35, 6.7, 2.9), on('dress', 30.4, 6.4, 3.4), on('walker', 19.6, 6.6, 3.0), on('student', 15, 6.7, 3.3), on('traveller', 6.6, 6.5, 2.8), on('visitor', -1.4, 6.6, 3.5), on('office', -16.6, 6.6, 3.1), ...on2('traveller', 'traveller', -22.4, 6.6, 3.2, 0.8), on('lady', -28.2, 6.5, 3.0), on('staff', -36, 7.1, 1.7),
    F('traveller', -23.6, 77, 1.9), F('office', -18.6, 74.4, 1.6), F('guide', -11.4, 72.8, -1.2), F('visitor', -9.3, 72.3, -1.5), F('walker', -9.1, 73.2, -1.9), F('visitor', -8.4, 72.8, -1.6), F('dress', -8.5, 71.9, -1.4), ...two('walker', 'child', 2.4, 68.8, 2.6), F('student', 3.8, 71.4, 0.8), F('student', 4.5, 71.9, -2.2), F('office', 11.4, 67.6, -1.6), F('traveller', 15.2, 71.3, 0.1), F('walker', 17, 71.2, 0.1), F('lady', 26.4, 71.2, 0), F('traveller', 30.4, 68.2, -1.5), ...two('dress', 'walker', 34.6, 66.6, 2.9), F('visitor', 38.4, 68.6, 2.4), F('walker', -38.2, 36.6, 0.5), F('traveller', -33.6, 35.8, 1.3), ...two('lady', 'visitor', -28, 36.2, 1.5),
    F('dress', 76, 75.6, 2.8), F('office', 81.4, 75.8, 1.4), F('walker', 99, 75.6, -1.5), ...two('walker', 'child', -98.6, 75.8, 1.5), F('dress', -80.4, 75.6, 1.4), F('office', -70, 75.8, -1.6),
  ]);
  const cross2 = (u, o) => onBridge(u, o), onB = (kind, u, o, turn) => { const p = cross2(u, o); return [kind, p.x, p.y + 0.02, p.z, p.turn + turn]; };
  // Walks: down the old street, over the bridge to the shrine and back, along the river and through the bamboo
  const folks = joined(kit, 'People on a walk'), flat = (way) => way.points.filter((_, i) => i % 2 === 0).map((p) => [p.x, p.z]);
  const town = there(kit, [...flat(L.street).slice(4, -2), ...Array.from({ length: 41 }, (_, i) => { const p = onBridge(i / 40, 0); return [p.x, p.y + 0.02, p.z]; }), ...flat(L.east).slice(2, -6)], 1.15);
  const river = [[L.westWalk, 6], [L.westWalk2, 5], [L.eastWalk, 11]].map(([way, n]) => [there(kit, flat(way).slice(1, -1), 0.5), n]), bamboo = there(kit, flat(L.hanami).slice(2, -2), 0.8);
  promenade(kit, folks, town, [['maiko', 'maiko'], 'visitor', ['robe', 'lady'], 'walker', 'student', ['lady', 'lady'], 'dress', ['walker', 'child'], 'office', 'lady', ['visitor', 'dress'], 'robe', 'maiko', 'walker', ['lady', 'robe'], 'visitor', 'student']);
  river.forEach(([path, n], k) => promenade(kit, folks, path, [['lady', 'robe'], 'walker', 'visitor', ['walker', 'child'], 'dress', 'office', 'lady', ['robe', 'lady'], 'student', 'visitor', 'walker'].slice(0, n), { speed: 0.78, start: k * 0.3, first: 5 + k * 3 }));
  promenade(kit, folks, bamboo, ['walker', ['visitor', 'dress'], 'lady', 'office', ['lady', 'lady'], 'robe', 'visitor', ['walker', 'child'], 'student'], { first: 9 });
  // Monks sweep petals from the temple yard.
  for (const [x, z, turn] of [[3.4, -18.6, 0.7], [20.6, -34.4, 1], [87.4, 16.6, -1]]) folks.stamp([x, road(x, z), z], turn, () => person(kit, folks, { ...dressed('monk', 0), sweep: true }));
  const pondWay = (a, share) => { const k = share / L.pondAt(L.pond[0] + Math.cos(a) * 11.5, L.pond[1] + Math.sin(a) * 8); return [L.pond[0] + Math.cos(a) * 11.5 * k, 1.715, L.pond[1] + Math.sin(a) * 8 * k]; };
  koi(kit, folks, { count: 14, at: pondWay });
  // Whoever stands in the way of the walk through the town steps out of the picture.
  const clear = (list) => list.filter(([, x, , z]) => town.every((p) => Math.hypot(p[0] - x, p[2] - z) > 1.05));
  crowd(kit, kit.batch('Visitors'), clear([
    F('puller', -5.7, 11.7, 1.1), ...two('lady', 'lady', -9.8, 11.8, 1.1), ...two('maiko', 'maiko', 4.6, 16, 1.5, 0.95), F('visitor', 8.4, 17.6, -1.4), F('visitor', 9, 16.2, -1.6), F('walker', 0.4, 15.9, -1.9), F('dress', 12.8, 16.4, 0.3), ...two('robe', 'lady', 15.4, 18.3, -1.5), ...two('walker', 'child', 20.8, 16.4, 1.9), F('lady', 24.2, 17.4, 0.2), F('student', 26, 14.6, 3), F('student', 26.8, 14.8, 2.7), F('maiko', 30.4, 14.9, 1.9), F('guide', 7.6, -19.6, 0), F('visitor', 6.5, -17.4, 2.7), F('visitor', 7.4, -16.9, 3.1), F('walker', 8.4, -17.3, 3.4), F('lady', 9.2, -17.9, 3.8), F('puller', 42.4, 12.9, 1.9), F('visitor', -1.4, 17.2, 2.6), F('walker', -12.8, 11.4, 1.1),
    onB('lady', 0.2, 1.2, 1.57), onB('visitor', 0.33, -1.4, -1.6), ...(() => { const p = onBridge(0.47, 0.3); return pair('robe', 'lady', p.x, p.y + 0.02, p.z, p.turn); })(), onB('maiko', 0.62, -0.8, 3.1), onB('visitor', 0.74, 1.4, 1.5), onB('walker', 0.88, 0, 3.2),
    F('visitor', 8.6, -13.2, 3.1), ...two('lady', 'robe', 11.4, -12.3, 2.9), F('walker', -7.4, -12.4, 2.2), ...two('visitor', 'dress', 31.6, -15.4, 0.9), F('lady', -3.6, -8.8, 0.9), F('visitor', 17, -10.7, -1.6), F('walker', 34.6, -8, 1.3),
    F('walker', -24.8, 5.6, -2.2), ...two('visitor', 'dress', -30.2, 1.2, -2.3), F('lady', -34.6, -3.2, 0.9), F('visitor', -38.6, -8, -2.4), F('visitor', -42.8, -4.2, -1), ...two('robe', 'lady', -51.6, -1.8, 0.4), F('dress', -57.6, -4.6, 1.4),
    F('visitor', 71.6, 19, 1.5), F('lady', 79.4, 19.6, 1.7), ...two('walker', 'child', 84.4, 14.6, 2.3), F('dress', 81.2, 6.6, 3), F('visitor', 85.2, -7, 2.3), F('walker', 95.4, -13.2, 2.4), F('farmer', 84.6, 27.5, 1.5), F('farmer', 90.4, 31.3, -1.2), F('farmer', -58.4, -41.6, 1.2), F('farmer', -46, -42.6, -1.4),
  ]));

  // ---- Plants -----------------------------------------------------------------------------------------------
  const pinks = [0xe9b9c5, 0xf0ced7, 0xe4a9b9, 0xf4e0e5], r = kit.random(17), far = (p, q, d) => Math.hypot(p.x - q[0], p.z - q[1]) > d;
  const cherry = [...along(L.river, 5.1, 2, 13.3), ...along(L.river, 5.1, 4.4, -13.3)].filter((p) => Math.abs(p.z) < L.D - 2 && kit.track.near(p.x, p.z).distance > 4 && far(p, west, 5) && far(p, eastEnd, 5) && far(p, [tx, tz], 8) && far(p, [40, 69], 8));
  const plants = [
    ...cherry.map((p) => ({ x: p.x + (r() - 0.5), z: p.z + (r() - 0.5), kind: 'blossom', h: 6 + r() * 2.4, w: 6.4 + r() * 1.6, color: pinks[Math.floor(r() * 4)] })),
    ...[[-6.2, 65.4], [0.2, 65.4], [9.4, 65.4], [13.8, 65.4], [18.4, 65.4], [24, 38.6], [9, 41], [-3, 41], [-14.6, 41.4], [-27, 41], [-46, 40.6], [-58, 40], [-10.4, 6.2], [-10.6, 17.8], [81.6, 24.4], [72.6, 25.6]].map(([x, z]) => ({ x, z, kind: 'blossom', h: 5 + r() * 1.6, color: pinks[Math.floor(r() * 4)] })),
  ];
  const free = (p, d = 3) => plants.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > d);
  const ridge = (x, z) => z < -66.5, onHill = (x, z) => L.hillAt(x, z) < 1.05, onShrine = (x, z) => L.shrineAt(x, z) < 1.05;
  const dai = (x, z, m = 1.3) => Math.abs(x + 28) < 5.6 + m && z < -66;
  const wood = kit.scatter(1300, { gap: 2.3, seed: 3, clear: 4.4, where: (x, z, { slope }) => ((ridge(x, z) && !dai(x, z)) || (onHill(x, z) && L.hillAt(x, z) > 0.42) || onShrine(x, z)) && slope < 1.7 && (ridge(x, z) ? 0.8 : 0.45 + 0.55 * smooth(0.3, 0.55, noise(x * 0.09 + 3, z * 0.09))) }).filter((p) => free(p));
  plants.push(...wood.map((s) => {
    const pick = noise(s.x * 0.07 + 11, s.z * 0.07), low = onHill(s.x, s.z);
    if (pick > 0.6 || (low && s.size > 0.62)) return { ...s, kind: 'blossom', h: 4.6 + s.size * 2.4, color: pinks[Math.floor(s.size * 97) % 4] };
    if (pick < 0.42 && !low) return { ...s, kind: 'spruce', h: 8 + s.size * 5, color: 0x3d5136 };
    return { ...s, kind: 'broadleaf', h: 4.6 + s.size * 3.2, color: [0x6f8a45, 0x8aa04f, 0x5b7540, 0x96823f][Math.floor(s.size * 53) % 4] };
  }));
  const edge = kit.scatter(210, { gap: 3.7, seed: 12, clear: 5, where: (x, z) => (Math.abs(x) > 129 && Math.abs(z) < 60) || (z < -66 && Math.abs(x) > 116) || (Math.abs(x) > 116 && Math.hypot(Math.abs(x) - 86, z) > 62 && Math.abs(z) < 58) });
  plants.push(...edge.filter((p) => free(p)).map((s) => ({ ...s, kind: s.size > 0.7 ? 'blossom' : s.size > 0.4 ? 'broadleaf' : 'spruce', h: 5 + s.size * 3, color: s.size > 0.7 ? pinks[Math.floor(s.size * 31) % 4] : s.size > 0.4 ? [0x6f8a45, 0x86994f][Math.floor(s.size * 53) % 2] : 0x3d5136 })));
  // Gardens behind the houses and the park below the hill
  plants.push(...[[2, 1.2], [8.6, -1.6], [15.8, -2.6], [23.6, -1.4], [30, 1.2], [-7.6, 29.6], [2.6, 31.6], [9.4, 32.2], [28.4, 29.4], [36.6, 28], [-24.5, 27.4]].map(([x, z], i) => ({ x, z, kind: i % 3 === 1 ? 'blossom' : 'broadleaf', h: 4.2 + (i % 4) * 0.5, color: i % 3 === 1 ? pinks[i % 4] : [0x7f9a4e, 0x9a4f35, 0x64803f][i % 3] })));
  plants.push(...kit.scatter(60, { gap: 6, seed: 41, clear: 5.4, where: (x, z) => x < -58 && x > -104 && z > 24 && z < 47 && L.hanami.near(x, z).distance > 3.4 }).filter((p) => free(p, 4)).map((s) => ({ ...s, kind: s.size > 0.35 ? 'blossom' : 'broadleaf', h: 5 + s.size * 2, color: s.size > 0.35 ? pinks[Math.floor(s.size * 71) % 4] : 0x7a9348 })));
  const grove = kit.scatter(260, { gap: 1.9, seed: 5, clear: 5, where: (x, z) => x < -78 && x > -110 && z > -34 && z < 26 && L.hillAt(x, z) > 1.02 && L.hanami.near(x, z).distance > 2.6 && L.hanami.near(x, z).distance < 13 });
  for (const k of [0, 1, 2]) kit.repeat(`Bamboo ${k + 1}`, grove.filter((_, i) => i % 3 === k).map((s) => ({ x: s.x, z: s.z, turn: s.turn, size: 0.8 + s.size * 0.4 })), (b) => G.bamboo(kit, b, 5 + k));
  kit.repeat('Garden pines', [[29.6, -20.5], [31.6, -13.8], [46.6, -27], [26, -12.6], [-9.2, -18.4], [99.6, 4.4], [95.4, 15.6], [33, 70.6], [-13, 65], [-56.5, 9.6]].map(([x, z], i) => ({ x, z, turn: i * 1.3, size: 0.85 + (i % 3) * 0.14 })), (b) => G.pine(kit, b, 8));
  kit.repeat('Weeping cherries', [[22.2, -29.6], [-6.6, -33], [48.4, -15.6], [-60.5, 2.4]].map(([x, z], i) => ({ x, z, turn: i * 1.9, size: [1, 0.86, 0.9, 0.95][i] })), (b) => G.weeping(kit, b, 4));
  const round = kit.scatter(200, { gap: 1.2, seed: 9, clear: 4.6, where: (x, z) => { const p = L.pondAt(x, z); return (p > 1.12 && p < 1.55) || (Math.abs(x - 8) < 18 && z > -12.8 && z < -11.6) || (Math.hypot(x - 86, z - 12) < 13 && Math.hypot(x - 86, z - 12) > 9) || (onHill(x, z) && L.steps.near(x, z).distance < 4.4 && L.steps.near(x, z).distance > 2.8); } });
  kit.repeat('Azaleas', round.map((s) => ({ x: s.x, z: s.z, turn: s.turn, size: 0.7 + s.size * 0.7 })), (b) => G.azalea(kit, b, 6));
  const rows = []; for (let z = 25.5; z < 36; z += 1.9) for (let x = 78; x < 101; x += 1.5) if (L.tea(x, z) > 0.6 && kit.track.near(x, z).distance > 4.6) rows.push({ x, z: z + 0.5 * Math.sin(x * 0.12), turn: 0 });
  kit.repeat('Tea bushes', rows, (b) => cushion(kit, b, [0, 0.36, 0], [1.0, 0.44, 0.52], [0x45602b, 0x5f7f39, 0x527034], { n: 120, size: 0.2, seed: 2 }));
  const crops = []; for (let x = -79; x < -26; x += 1.25) for (let z = -45; z < -39; z += 0.8) if (L.field(x, z) > 0.6 && Math.floor(x / 9) % 2 === 0 && kit.track.near(x, z).distance > 4) crops.push({ x, z, turn: x * 7 });
  crops.push(...kit.scatter(420, { gap: 0.8, seed: 51, clear: 3.6, where: (x, z) => Math.abs(x) > 92 && Math.abs(Math.abs(kit.track.near(x, z).distance) - 5.2) < 1.3 && Math.hypot(Math.abs(x) - 62, z) < 64 && noise(x * 0.09 + 2, z * 0.09) > 0.5 }).map((s) => ({ x: s.x, z: s.z, turn: s.turn, size: 0.8 + s.size * 0.4 })));
  kit.repeat('Rape blossom', crops, (b) => { const q = kit.random(2); for (let i = 0; i < 9; i++) { const x = (q() - 0.5) * 1.1, z = (q() - 0.5) * 0.7, h = 0.5 + q() * 0.35; b.stone(0x6d8a3e, [x, h * 0.4, z], [0.12, h * 0.45, 0.12], kit.finish.matte); b.stone(0xe2c02e, [x, h, z], [0.15, 0.12, 0.15], kit.finish.matte, [q(), q(), 0]); } });
  const shrubs = kit.scatter(360, { gap: 1.8, seed: 8, clear: 3.6, where: (x, z, { y }) => y > 1 && (Math.abs(kit.track.near(x, z).distance - 5.6) < 1.4 || L.hillAt(x, z) < 1.1 || L.shrineAt(x, z) < 1.1 || z < -66) && !dai(x, z, 0) && noise(x * 0.14, z * 0.14) > 0.5 }).filter((p) => free(p, 1.8));
  kit.repeat('Bushes', shrubs.map((s) => ({ x: s.x, z: s.z, turn: s.turn, size: 0.7 + s.size * 0.75, color: [0x5a7038, 0x6f8243, 0x4c6233, 0x7f7f42][Math.floor(s.size * 37) % 4] })), (b) => { cushion(kit, b, [0, 0.42, 0], [0.8, 0.62, 0.75], [0xffffff, 0xd8e4c0], { n: 120, size: 0.27, seed: 9, core: false }); b.ball(0xa9b08e, [0, 0.36, 0], [0.56, 0.42, 0.52], kit.finish.matte); });
  kit.trees(plants);
  kit.rocks([
    ...kit.scatter(420, { seed: 4, clear: 2.4, where: (x, z) => Math.abs(bank(x, z) - 7.2) < 0.9 }).map((s) => ({ ...s, size: 0.24 + s.size ** 2 * 0.7 })),
    ...kit.scatter(90, { seed: 14, clear: 3, where: (x, z) => { const p = L.pondAt(x, z); return p > 1.02 && p < 1.16; } }).map((s) => ({ ...s, size: 0.35 + s.size ** 2 * 0.8 })),
    ...kit.scatter(110, { seed: 24, gap: 2, where: (x, z, { slope }) => (onHill(x, z) || onShrine(x, z) || ridge(x, z)) && !dai(x, z, 0) && slope > 0.4 }).map((s) => ({ ...s, size: 0.4 + s.size ** 2 * 1.2 })),
  ], 0x7a766b);
  kit.repeat('Bank grass', kit.scatter(520, { gap: 0.75, seed: 71, clear: 2.4, where: (x, z, { y }) => y > -0.35 && bank(x, z) > 5.6 && bank(x, z) < 11.6 && 0.35 + 0.65 * noise(x * 0.4, z * 0.4) }).map((s) => ({ x: s.x, z: s.z, turn: s.turn, size: 0.7 + s.size * 0.8, color: [0x7a8c40, 0x92964c, 0x647a36][Math.floor(s.size * 41) % 3] })), (b) => { b.add(puff(kit, 44, 0.85, 'needle', 6), 0xffffff, [0, 0.02, 0], [0.42, 0.34, 0.42], leafSkin(kit)); });
  kit.repeat('Reeds', kit.scatter(150, { gap: 0.9, seed: 31, clear: 2.4, where: (x, z, { y }) => y > -0.5 && y < 0.35 && (Math.hypot((x - 58) / 2.6, (z - 32) / 8) < 1 || noise(x * 0.2, z * 0.2) > 0.62) }).map((s) => ({ x: s.x, z: s.z, turn: s.turn, size: 0.7 + s.size * 0.6 })), (b) => { const q = kit.random(3); for (let i = 0; i < 16; i++) { const a = q() * 6.28, d = q() * 0.25; b.rod([0x7d8a4a, 0x9a9a58, 0x6c7a40][i % 3], [Math.cos(a) * d, -0.1, Math.sin(a) * d], [Math.cos(a) * (d + 0.25 * q()), 0.6 + q() * 0.6, Math.sin(a) * (d + 0.25 * q())], 0.018, kit.finish.matte, 3); } });
  // Petals drift on the water and gather on the paths
  const drift = kit.scatter(1, { where: () => false });
  for (let i = 0; i < 420; i++) { const p = L.river.points[Math.floor(r() * L.river.points.length)], o = (r() < 0.5 ? -1 : 1) * (6.6 - 4.5 * r() ** 2.2); const x = p.x - p.dz * o, z = p.z + p.dx * o; if (Math.abs(z) < L.D - 1) drift.push({ x, z, y: -0.53, turn: r() * 6, size: 0.6 + r() * 1.1 }); }
  kit.repeat('Petals on the river', drift, (b) => { const T3 = kit.T, leaf = new T3.CircleGeometry(1, 5).rotateX(-kit.PI / 2), q = kit.random(9); for (let i = 0; i < 18; i++) b.add(leaf, [0xf3cdd6, 0xf8e2e7, 0xeab4c2][i % 3], [(q() - 0.5) * 1.3, 0.001 * i, (q() - 0.5) * 1.9], [0.04 + q() * 0.05, 1, 0.035 + q() * 0.05], kit.finish.matte, [0, q() * 6, 0]); });
  // Petals come down from the cherry trees all the time, and every train whirls up those beside the track.
  const bloom = plants.filter((p) => p.kind === 'blossom' && Math.abs(p.x) < 110 && p.z > -66), q2 = kit.random(808);
  kit.falling(Array.from({ length: 5200 }, () => { const p = bloom[Math.floor(q2() * bloom.length)], a = q2() * kit.TAU, d = Math.sqrt(q2()) * 3.2; return [p.x + Math.cos(a) * d, g(p.x, p.z) + p.h * (0.55 + 0.4 * q2()), p.z + Math.sin(a) * d, 7]; }), { name: 'Falling petals', color: 0xf9c3d3, size: 0.24 });
  kit.whirl({ color: 0xffb9cd, size: 0.27 });
  // The character "great" on the mountain, as on the slope above the city
  const beds = [], stroke = (pts) => { for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), n = Math.ceil(l / 0.55); for (let k = 0; k <= n; k++) { const x = -28 + mix(pts[i][0], pts[i + 1][0], k / n), y = 11.6 + mix(pts[i][1], pts[i + 1][1], k / n); for (let z = -66; z > -79; z -= 0.1) if (g(x, z) >= y) { beds.push({ x, z, y: g(x, z), turn: k * 0.7 }); break; } } } };
  stroke([[-4, 1.5], [4, 1.5]]); stroke([[0.1, 4.6], [-0.2, 1.5], [-1.6, -1.5], [-4, -4]]); stroke([[0, 1.5], [1.7, -1.4], [4.3, -4]]);
  kit.repeat('Mountain character', beds, (b) => { const q = kit.random(5); for (let i = 0; i < 6; i++) b.stone([0xb8ae98, 0xa79d88, 0xc6bda8][i % 3], [(q() - 0.5) * 0.85, 0.05 + (q() - 0.5) * 0.15, (q() - 0.5) * 0.5], [0.2 + q() * 0.16, 0.13, 0.18 + q() * 0.14], S.granite, [0.7, q() * 3, 0]); });
  kit.grass({ amount: 2.9, height: 0.24, where: (x, z, l) => l.y > 0.2 && l.rail > 2.6 && z > -66 && (Math.abs(x) < 104 || l.rail < 7.5) && L.hillAt(x, z) > 0.62 && L.shrineAt(x, z) > 0.62 && L.field(x, z) < 0.3 && L.tea(x, z) < 0.3 && !(x > -11 && x < 28 && z > -41 && z < -10) && Math.hypot(x - 86, z - 12) > 9 && (z < 61 || Math.abs(x) > 82) && 0.4 + 0.6 * noise(x * 0.3, z * 0.3) });
}
