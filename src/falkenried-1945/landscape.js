import { streets } from './shared/roads.js';
import { place } from './shared/scene.js';
import { front } from './shared/front.js';
import { VEHICLES, LANES, RUNNERS, FARMS } from './shared/forces.js';

export default function (kit) {
  const { noise, smooth, mix, blend, clamp } = kit;

  // ---- Lines on the map ----
  const river = kit.path([[-88, -104], [-86, -84], [-82, -60], [-67, -30], [-57, 0], [-47, 30], [-37, 66], [-34, 104]], 16);
  const roads = {
    east: kit.path([[207, 12], [183, 9], [165, 6], [148.3, 6], [130, 9], [110, 13], [88, 14], [60, 14], [36, 14], [12, 14], [-8, 12], [-24, 6], [-39, 1]], 8),
    west: kit.path([[-75, 1], [-88, 4], [-104, 7], [-126, 10], [-149, 11], [-168, 12], [-186, 15], [-208, 21]], 7),
    station: kit.path([[36, 20], [36, 32], [36, 44]], 8),
    north: kit.path([[-25, 4], [-24, -10], [-10, -8.5], [0, -14], [2, -30]], 5),
    south: kit.path([[207, 84], [150, 87], [100, 82], [60, 85], [20, 82], [-17, 84]], 6),
    southWest: kit.path([[-54, 85], [-90, 89], [-120, 91.4], [-141, 92.4]], 6),
  };
  const trenches = [kit.path([[98, -34], [94, -26], [99, -18], [94, -10], [98, -2], [95.5, 5]], 2), kit.path([[96, 24], [99.5, 32], [95, 40], [98.5, 50]], 2), kit.path([[118, 74], [124, 78], [131, 75], [138, 78.5]], 2)];
  const mount = kit.track.lines.find((l) => l.id.startsWith('mount'));
  const climb = kit.path(Array.from({ length: 60 }, (_, i) => { const p = mount.at((i / 59) * mount.length); return [p.x, p.z]; }), 3);

  const lanes = LANES.map(([, pts]) => kit.path(pts, 3));
  // Shell craters: thick in front of the town, a few inside it
  const r = kit.random(41), craters = [];
  const strew = (n, x1, x2, z1, z2, s1, s2) => {
    for (let i = 0, k = 0; i < n && k < n * 20; k++) {
      const x = x1 + r() * (x2 - x1), z = z1 + r() * (z2 - z1), s = s1 + r() ** 2 * (s2 - s1);
      if (kit.track.near(x, z).distance < s + 5 || Object.values(roads).some((p) => p.near(x, z).distance < s + 4.6) || river.near(x, z).distance < 17 + s || VEHICLES.some(([, a, c]) => Math.hypot(a - x, c - z) < s + 5.4) || FARMS.some(([, a, c]) => Math.hypot(a - x, c - z) < s + 9) || lanes.some((p) => p.near(x, z).distance < s + 2.6) || Math.hypot(x - 103, z + 9) < s + 7 || craters.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + s + 0.8)) continue;
      craters.push({ x, z, r: s });
      i++;
    }
  };
  strew(34, 100, 142, -36, 54, 1.5, 4.4);
  strew(12, 152, 178, -45, 45, 1.4, 2.6);
  strew(16, 30, 200, 72, 97, 1.5, 3.8);
  strew(8, 25, 78, -74, -48, 1.6, 4);
  strew(9, -142, -110, -34, 50, 1.5, 3.2);
  strew(5, -20, 10, 74, 96, 1.6, 3);

  // Craters alongside the advancing infantry keep their scorched outline,
  // but have a shallow lip. Calculate this once per crater, away from the
  // terrain's inner loop, without changing where the rest of the shells fell.
  const routes = RUNNERS.map(([, points]) => kit.path(points, 2.4));
  for (const c of craters) {
    const gap = Math.min(...routes.map((p) => p.near(c.x, c.z).distance)) - c.r;
    c.depth = mix(0.17, 1, smooth(1.7, 3.1, gap));
  }

  // Height and colour both visit every vertex of the table. Only measure features
  // nearby, including the halo of disturbed earth around the rim of a crater.
  const cells = new Map(), cell = (v) => Math.floor(v / 10);
  for (const c of craters) {
    const pad = 1.9 * c.r;
    for (let i = cell(c.x - pad); i <= cell(c.x + pad); i++)
      for (let j = cell(c.z - pad); j <= cell(c.z + pad); j++) {
        const key = i + 100 * j;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(c);
      }
  }
  const empty = [], nearby = (x, z) => cells.get(cell(x) + 100 * cell(z)) ?? empty;
  const distanceTo = (path, reach) => {
    const xs = path.points.map((p) => p.x), zs = path.points.map((p) => p.z);
    const pad = reach + 1;
    const left = Math.min(...xs) - pad, right = Math.max(...xs) + pad;
    const back = Math.min(...zs) - pad, front = Math.max(...zs) + pad;
    return (x, z) => x < left || x > right || z < back || z > front ? reach : path.near(x, z).distance;
  };
  const bank = distanceTo(river, 14), ditches = trenches.map((t) => distanceTo(t, 4.6));

  const townAt = (x, z) => smooth(-46, -34, x) * smooth(100, 88, x) * smooth(-40, -32, z) * smooth(64, 58, z);
  // The engine depot: its turntable is part of the track
  const table = kit.turntable('shed');
  const yard = (x, z) => Math.hypot(x - table.x, z - table.z);
  const height = (x, z) => {
    let y = 2.15 + 0.7 * noise(x * 0.022, z * 0.022) + 0.22 * noise(x * 0.11, z * 0.11);
    y = mix(y, 2.8, townAt(x, z));
    // Banks carry the mountain line where it is still low
    if (x > 118 && z > -34) y = Math.max(y, mix(y, clamp(5 - 0.034 * z, 3, 6.2) - 0.45, smooth(30, 5, climb.near(x, z).distance) * smooth(-34, -20, z)));
    if (x < -78 && z > -24) y = Math.max(y, mix(y, clamp(4.87 - 0.029 * z, 3, 5.6) - 0.45, smooth(24, 5, climb.near(x, z).distance) * smooth(-24, -8, z)));
    // A compacted turning area at the west end of the stone bridge.
    if (x < -75 && x > -97 && z > -16 && z < 7)
      y = mix(y, 2.93 - 0.025 * (x + 86), smooth(10, 6, Math.hypot(x + 86, z + 4.7)));
    // The mountain, and lower wooded hills at the back
    const wob = 0.86 + 0.3 * noise(x * 0.045 + 3, z * 0.045);
    const peak = Math.max(0, 1 - Math.hypot((x - 112) / 47, (z + 75) / 37) * wob);
    y += (24 + 20 * noise(x * 0.05 + 9, z * 0.06)) * smooth(0, 0.78, peak) * (0.86 + 0.14 * noise(x * 0.16, z * 0.16));
    y += 15 * smooth(0, 0.9, 1 - Math.hypot((x + 196) / 42, (z + 66) / 52)) * (0.7 + 0.5 * noise(x * 0.06, z * 0.06));
    y += 7 * smooth(0, 0.9, 1 - Math.hypot((x - 204) / 20, (z + 78) / 34));
    y = mix(y, 2.35, smooth(50, 30, yard(x, z)));
    for (const c of nearby(x, z)) {
      const k = Math.hypot(x - c.x, z - c.z) / c.r;
      if (k < 1.5) y += c.depth * c.r * (k < 1 ? -0.42 * (1 - k * k) + 0.13 * k ** 4 : 0.13 * smooth(1.5, 1, k));
    }
    for (const distance of ditches) { const k = distance(x, z); if (k < 4.4) y += -1.5 * smooth(1.5, 0.8, k) + 0.55 * smooth(1.2, 1.9, k) * smooth(4.4, 2.6, k); }
    return mix(-2.8, y, smooth(6, 14, bank(x, z)));
  };

  // ---- Houses: model, x, z, turn, walls, roof ----
  const S = kit.PI, E = kit.PI / 2, W = -kit.PI / 2;
  const list = [
    ['church', 36, -16.6, 0, null, null, 2.9],
    ['town-hall', 9, -1.5, E],
    ['town-house', 61.5, 3.4, 0, 0xb9a482], ['burnt-house', 77, 3, 0], ['timber-house', 90, 3.4, 0, 0xc9bda0],
    ['collapsed-house', 60, -14.5, W, 0xb4a48a], ['timber-house', 59, -29, W, 0xc4b594], ['town-house', 77, -17.6, 0.14, 0xa8987c],
    ['collapsed-house', 88.5, 25.8, S, 0xb8a888], ['town-house', 73.5, 25.2, S, 0xa99c84], ['timber-house', 60, 24.6, S, 0xcdbf9f], ['burnt-house', 47, 25.6, S],
    ['town-house', 22.5, 25.2, S, 0xbba786], ['collapsed-house', 7, 25.6, S, 0xa69a80], ['timber-house', -6.5, 24.8, S, 0xc9bda0], ['town-house', -21.5, 22.6, S + 0.12, 0xb09f80],
    ['town-house', 66, 44, 0, 0xb3a07e], ['timber-house', 82, 44, 0, 0xc4b594], ['burnt-house', 4.5, 44, 0], ['timber-house', -11, 44, 0, 0xc9bda0],
    ['timber-house', -9.5, 1.2, 0.12, 0xc9bda0], ['burnt-house', -12, -20.5, 0.1], ['town-house', 13, -26, E, 0xb9a482],
    ['factory', 0, -61.8, S, null, null, 2.8],
  ];
  const plots = list.map(([m, x, z, t, color, , y]) => kit.plot(m, x, z, t, { y: y ?? 2.8, margin: 0.6, ...(color ? { color } : {}) }));
  const farms = FARMS.map(([m, x, z, t, color]) => kit.plot(m, x, z, t, { margin: 1, color }));
  const parked = VEHICLES.map(([m, x, z, t, y]) => kit.plot(m, x, z, t, { margin: 0.5, ...(y ? { y } : {}) }));
  const hall = kit.plot('station-hall', 36.7, 53.9, 0, { y: 3.22, margin: 0.5 });

  kit.ground({
    // Keep several height samples across even a small shell crater.
    cell: 0.81,
    height,
    fill: 1.6,
    // The upper path crosses a steep rail embankment behind the wreck.
    // Smooth its grade the same way as a lane, without paving over it.
    level: [roads.east, roads.west, roads.station, roads.north, roads.south, roads.southWest, hall, ...plots, ...farms, ...parked, routes[0]],
    tunnels: [{ near: [111, -62], length: 66 }, { near: [112, -83], length: 66 }],
    rock: 0x3c3b32,
    edge: 0x3b3026,
    color: (x, z, { y, slope, rail }) => {
      const n = noise(x * 0.05, z * 0.05), m = noise(x * 0.19 + 5, z * 0.19);
      let c = blend(0x474a2c, 0x625c39, n);
      c = blend(c, 0x4b412d, 0.42 * smooth(0.45, 0.85, m));
      // Ploughed fields in front of the town and at the front edge
      const field = smooth(100, 104, x) * smooth(146, 140, x) * smooth(-36, -30, z) * smooth(60, 55, z) + smooth(71, 74, z) * smooth(20, 26, x) * 0.7;
      const furrow = 0.5 + 0.5 * Math.sin((x > 124 ? z + x * 0.2 : z * 0.3 + x) * 2.4);
      c = blend(c, blend(0x3c2f21, 0x57452f, furrow), 0.72 * clamp(field, 0, 1) * smooth(0.25, 0.5, noise(x * 0.04 + 20, z * 0.04)));
      c = blend(c, blend(0x57504a, 0x40392f, m), 0.92 * townAt(x, z));
      c = blend(c, 0x2f2b27, 0.9 * smooth(46, 30, yard(x, z)));
      const works = smooth(36, 28, Math.abs(x + 0)) * smooth(-48, -53, z) * smooth(-92, -88, z);
      c = blend(c, blend(0x3f3a34, 0x544b40, m), 0.85 * works);
      if (x < -78 && x > -94 && z > -13 && z < 4) {
        const d = Math.hypot(x + 86, z + 4.7);
        c = blend(c, blend(0x443630, 0x705b46, m), smooth(7.7, 5.3, d) * smooth(0, 3.4, d));
      }
      c = blend(c, 0x363b27, 0.55 * smooth(8, 18, y));
      for (const k of nearby(x, z)) { const q = Math.hypot(x - k.x, z - k.z) / k.r; if (q < 1.9) c = blend(c, q < 1 ? 0x211a14 : 0x3a2e22, 0.92 * smooth(1.9, 1.05, q)); }
      for (const distance of ditches) c = blend(c, 0x4a3a29, 0.9 * smooth(4.6, 2.4, distance(x, z)));
      c = blend(c, 0x5b5142, smooth(0.5, -0.4, y));
      c = blend(c, 0x5a5145, smooth(0.45, 0.8, slope) * 0.6);
      return blend(c, 0x4b443b, 0.75 * smooth(6, 3, rail));
    },
  });
  kit.water(river, { y: -0.7, color: 0x2c3530, shallow: 0x55503f, ripples: 0.9, flow: [0.12, 0.5] });
  kit.rails({
    ballast: 0x5d564d, sleepers: 0x3b3029, piers: 'stone', deck: 0x6b665c,
    turntable: { lining: 'stone', walls: 0x6f695f, floor: 0x4f4a43, bridge: 0x4a585e, planks: 0x5d4937, cabin: 0x9f957c, gantry: true },
  });
  streets(kit, roads);
  kit.barriers(roads.east);
  kit.barriers(roads.west);

  const roofs = [0x6a3a2a, 0x5a382d, 0x744532, 0x4e423c, 0x633729];
  plots.forEach((p, i) => kit.put(p, /house/.test(list[i][0]) && list[i][0] !== 'burnt-house' ? { paints: { Roof: roofs[(i * 3) % 5] } } : undefined));
  farms.forEach((p) => kit.put(p));
  const platform = kit.platform(kit.place('station'), { side: 'right', width: 6, height: 0.38, color: 0x6a645a, edge: 0x827b6e, line: false });
  kit.put(hall);
  parked.forEach((p) => kit.put(p, { y: kit.foot(p.x, p.z) }));
  const map = { river, roads, trenches, craters, townAt, yard, platform, height };
  place(kit, map);
  front(kit, map);
}
