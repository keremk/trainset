import { winter, candyCane, garland, present } from './shared/winter.js';
import { folk } from './shared/folk.js';
import { steam, northernLights } from './shared/air.js';
import { skater, stroller, sledging } from './shared/motion.js';
import { joined } from './shared/joined.js';
import { lampPost, bench, snowman, lavvu, campfire, northPole, gate, gifts, litTree, sledge, goal, lightLine } from './shared/street.js';

export default function (kit) {
  const { noise, smooth, mix, blend, clamp, PI, TAU, T } = kit;
  kit.winter = true;
  const F = winter(kit), { matte, satin, boards, stone, blackIron } = kit.finish;

  // ---- The land -------------------------------------------------------------------------------
  const seg = (x, z, ax, az, bx, bz) => {
    const dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    return Math.hypot(x - ax - t * dx, z - az - t * dz);
  };
  const hillD = (x, z) => seg(x, z, -30, -12, 93, -12);
  const yardD = (x, z) => Math.min(seg(x, z, 54, 31, 79, 64), seg(x, z, 54, 31, 103, 59), seg(x, z, 88, 48, 136, 45));
  const LAKE = { x: -126, z: -6, rx: 40, rz: 28, y: 1.55 };
  const lakeR = (x, z) => Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) + 0.3 * (noise(x * 0.05 + 9, z * 0.05 + 2) - 0.5);
  const POOLS = [
    { x: -92, z: 52, rx: 7, rz: 4.4, y: 3.6 },
    { x: -78, z: 59.5, rx: 9, rz: 5.2, y: 2.95 },
    { x: -60, z: 66, rx: 10.5, rz: 4.8, y: 2.25 },
    { x: -97, z: 63.5, rx: 6, rz: 3.8, y: 2.5 },
    { x: -62, z: 53, rx: 5.5, rz: 3.6, y: 3.5 },
  ];
  const poolR = (p, x, z) => Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz) + 0.34 * (noise(x * 0.2 + p.x, z * 0.2) - 0.5);
  const nearPool = (x, z) => Math.min(...POOLS.map((p) => poolR(p, x, z)));

  const HILL = { x: -3, z: 62 };
  const height = (x, z) => {
    let y = 2.35 + 0.7 * (noise(x * 0.035, z * 0.035) - 0.5) + 0.3 * (noise(x * 0.12, z * 0.12) - 0.5);
    // The market hill and the terrace of the workshop
    const slope = smooth(74, 30, z) * smooth(-64, -34, x) * smooth(66, 50, x) * smooth(10, 20, z);
    const top = Math.max(smooth(57, 41.5, hillD(x, z)), smooth(31, 8, yardD(x, z)), slope);
    y = mix(y, 5.72, top);
    // Terraces of the hot springs
    const warm = smooth(-120, -106, x) * smooth(-34, -50, x) * smooth(41, 46, z);
    y = mix(y, mix(4.4, 2.4, smooth(47, 69, z)), warm);
    for (const p of POOLS) {
      const r = poolR(p, x, z);
      if (r > 2) continue;
      y = mix(y, p.y + 0.3, smooth(1.75, 1.15, r));
      y = mix(p.y - 1.1, y, smooth(0.78, 1.06, r));
    }
    // The fell with its two ears, in the back right corner
    const mx = x - 162, mz = z + 62, u = mx * 0.76 + mz * 0.65, v = -mx * 0.65 + mz * 0.76;
    const m = smooth(1, 0.02, Math.hypot(u / 66, v / 43));
    if (m > 0) {
      y += m * (27 + 15 * noise(x * 0.045 + 3, z * 0.045)) * (0.74 + 0.36 * noise(x * 0.11 + 5, z * 0.11));
      y += 11 * Math.exp(-((u - 17) ** 2 + (v + 3) ** 2) / 95) + 8 * Math.exp(-((u + 15) ** 2 + (v + 6) ** 2) / 80);
    }
    // A wooded rise in the back left corner, small ones in front
    y += 13 * smooth(62, 6, Math.hypot((x + 190) * 0.8, z + 84)) * (0.7 + 0.5 * noise(x * 0.07, z * 0.07));
    y += 4 * smooth(40, 6, Math.hypot(x - 190, z - 86)) + 3 * smooth(40, 6, Math.hypot(x + 190, z - 86));
    // The sledging hill below the chalets
    y += 2.7 * Math.exp(-(((x - HILL.x) / 6.4) ** 2) - ((z - HILL.z) / 5.6) ** 2);
    // The lake
    return mix(0.8, y, smooth(0.98, 1.14, lakeR(x, z)));
  };

  // ---- Roads, paths and building plots --------------------------------------------------------
  const road = kit.path([[18, 12], [18, 25.5], [18.4, 36], [13.5, 47], [1, 52.5], [-14, 53.5], [-28, 54.5], [-35, 57]], 4);
  const santaRoad = kit.path([[15.5, 45.5], [25, 52.5], [38, 61], [52, 62.5], [64, 60.5]], 3.4);
  const lakePath = kit.path([[6, 2], [-10, 3.5], [-28, -4], [-50, -10], [-68.4, -13], [-80, -20], [-90, -34], [-104, -42]], 2.8);
  const workPath = kit.path([[74, -4], [88, 4], [96, 14], [98.5, 25], [99, 30.5]], 2.6);
  const iglooPath = kit.path([[117, 39], [127, 33], [137, 20], [149, 4], [163, 1]], 2.6);
  const plots = [
    kit.plot('chalet-dark', -17, 41.5, 0.12),
    kit.plot('chalet-log', 1.5, 40.5, -0.06),
    kit.plot('chalet-red', 33.5, 41, -0.1),
    kit.plot('chalet-red', -24, 67, 0.16, { color: 0x3f5f58 }),
    kit.plot('chalet-log', 12, 66, -0.14),
    kit.plot('santa-house', 50, 50.5, 0, { y: 3.9 }),
    kit.plot('sauna', -43, 51, -0.75),
    kit.plot('skate-hut', -118, -47, 0.05),
    kit.plot('glass-igloo', 143, -4, 0.3),
    kit.plot('glass-igloo', 156, -9, 0.05),
    kit.plot('glass-igloo', 168, 0, -0.35),
    kit.plot('glass-igloo', 151, 13, 0.7),
    kit.plot('glass-igloo', 164, 12.5, -0.5),
    kit.plot('market-station', 2.93, -35.8, PI, { y: 6.2 }),
    kit.plot('santa-workshop', 101.5, 37.2, 0, { y: 5.8, margin: 0.4 }),
    kit.plot('santa-sleigh', 58.5, 67.2, -PI / 2 + 0.06),
  ];

  kit.ground({
    height,
    fill: 6,
    rock: 0x6d727b,
    snow: 0.95,
    edge: 0x54483d,
    level: [road, santaRoad, lakePath, workPath, iglooPath, ...plots],
    tunnels: [{ near: [152, -47], length: 120, color: 0x6a6e75 }],
    color: (x, z, { slope, rail }) => {
      let c = blend(0x7d828a, 0x9a9fa6, noise(x * 0.06, z * 0.06));
      c = blend(c, 0x6c7068, 0.4 * noise(x * 0.17, z * 0.17));
      return blend(c, 0x7c7f86, smooth(0.35, 0.7, slope) + 0.7 * smooth(6, 3, rail));
    },
  });
  kit.rails({ ballast: 0x8a8c92, sleepers: 0x4a3f37, piers: 'stone' });
  const Y = (x, z) => kit.y(x, z);
  const lamps = [];
  const light = (x, y, z, o) => lamps.push([[x, y, z], o]);
  // Skaters, strollers and children on the hill, all in one batch
  const folks = joined(kit, 'People on the move');

  // ---- The frozen lake ------------------------------------------------------------------------
  const RINK = { x: -119, z: -5, rx: 24, rz: 14 };
  const ice = kit.material({
    roughness: 0.16,
    dress: {
      common: `float iceCrack(vec2 p){ float a = abs(kNoise(p) - .5); return smoothstep(.022, .0, a); }`,
      color: `vec2 p = kPos.xz;
        float deep = kFbm(p * .045 + 3.);
        vec3 c = mix(vec3(.13, .36, .50), vec3(.38, .63, .75), smoothstep(.25, .75, deep));
        float e = length((p - vec2(${LAKE.x}., ${LAKE.z}.)) / vec2(${LAKE.rx}., ${LAKE.rz}.));
        float k = length((p - vec2(${RINK.x}., ${RINK.z}.)) / vec2(${RINK.rx}., ${RINK.rz}.));
        float cr = iceCrack(p * .16) * .55 + iceCrack(p * .37 + 7.) * .3 * kSeen(.1);
        c = mix(c, vec3(.88, .95, .98), cr);
        float drift = smoothstep(.62, .80, kNoise(p * .11 + 20.) * .7 + kNoise(p * .5) * .18 + smoothstep(.72, 1.12, e) * .46) * smoothstep(.98, 1.04, k);
        c = mix(c, vec3(.90, .93, .97), drift * .92);
        if (k < 1.) {
          float cut = smoothstep(.035, .0, abs(kNoise(p * vec2(.55, 1.3) + 4.) - .5)) + smoothstep(.03, .0, abs(kNoise(p * vec2(1.2, .5) + 31.) - .5));
          c = mix(c, vec3(.80, .90, .95), .5 * cut * kSeen(.08) + .10);
        }
        diffuseColor.rgb = c;`,
      rough: `roughnessFactor = mix(.14, .8, smoothstep(.55, .72, kNoise(kPos.xz * .11 + 20.) * .7 + .1));`,
    },
  });
  const rim = [];
  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * TAU;
    let k = 0.6;
    while (k < 1.6 && lakeR(LAKE.x + Math.cos(a) * LAKE.rx * k, LAKE.z + Math.sin(a) * LAKE.rz * k) < 1.12) k += 0.01;
    rim.push([LAKE.x + Math.cos(a) * LAKE.rx * k, LAKE.z + Math.sin(a) * LAKE.rz * k]);
  }
  const flat = (points, y, material, name) => {
    const g = new T.ShapeGeometry(new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z))));
    g.rotateX(-PI / 2);
    g.translate(0, y, 0);
    return kit.mesh(g, material, name);
  };
  flat(rim, LAKE.y, ice, 'Ice');
  kit.deck({ x: -121, z: -6, y: LAKE.y + 0.01, width: 58, depth: 34, turn: 0 });

  const lake = kit.batch('Lake'), onIce = (a, k = 1) => [RINK.x + Math.cos(a) * RINK.rx * k, RINK.z + Math.sin(a) * RINK.rz * k];
  // The snow that was cleared off the rink lies round it
  for (let i = 0; i < 150; i++) {
    const a = (i / 150) * TAU;
    if (Math.abs(a - 4.5) < 0.09 || Math.abs(a - 1.2) < 0.07) continue;
    const [x, z] = onIce(a, 1.03 + 0.012 * Math.sin(i * 2.3));
    lake.ball(0xf4f7fb, [x, LAKE.y + 0.06, z], [0.95 + 0.2 * Math.sin(i * 1.7), 0.34 + 0.1 * Math.sin(i * 3.1), 0.75], F.snow, [0, -a, 0]);
  }
  const poles = Array.from({ length: 12 }, (_, i) => { const [x, z] = onIce((i / 12) * TAU + 0.26, 1.09); return [x, LAKE.y, z]; });
  lightLine(kit, lake, F, poles, { h: 4.4, closed: true, mixed: true, sag: 0.8, gap: 0.75 });
  poles.forEach(([x, , z], i) => i % 2 === 0 && light(x, LAKE.y + 4.2, z, { color: 0xffd09a }));
  // Hockey at the left end
  lake.stamp([RINK.x - 20.5, LAKE.y, RINK.z], PI / 2, 1, () => goal(kit, lake));
  lake.stamp([RINK.x - 6.5, LAKE.y, RINK.z], -PI / 2, 1, () => goal(kit, lake));
  // Ice fishing on the far left
  [[-155, 2, 0.4], [-158.5, 5.5, 1.9]].forEach(([x, z, t], i) => {
    lake.cyl(0x143642, [x, LAKE.y + 0.01, z], 0.32, 0.03, 'y', satin, 16);
    for (let k = 0; k < 9; k++) lake.ball(0xf4f7fb, [x + Math.cos(k * 0.7) * 0.45, LAKE.y + 0.03, z + Math.sin(k * 0.7) * 0.45], [0.16, 0.09, 0.16], F.snow);
    const sx = x - Math.sin(t) * 1.15, sz = z - Math.cos(t) * 1.15;
    lake.cyl(0x8a5f3f, [sx, LAKE.y + 0.2, sz], 0.2, 0.4, 'y', boards, 10);
    folk(kit, lake, { at: [sx, LAKE.y - 0.42, sz], turn: t, coat: [0x4c5b3a, 0x6b3f2a][i], trousers: 0x2b2a2e, hatKind: 'fur', hat: 0x5a4636, scarf: 0xb3261f, hem: 0.7, footL: [0.13, 0.42, 0.62], footR: [-0.13, 0.42, 0.62], handL: [0.1, 1.15, 0.45], handR: [-0.08, 1.12, 0.42] });
    lake.rod(0x8a6444, [sx + Math.sin(t) * 0.4, LAKE.y + 0.7, sz + Math.cos(t) * 0.4], [x, LAKE.y + 1.15, z], 0.014, satin, 5);
    lake.rod(0xd8dde0, [x, LAKE.y + 1.15, z], [x, LAKE.y, z], 0.005, satin, 3);
    lake.cyl(0x2f5f8a, [sx + 0.8, LAKE.y + 0.17, sz + 0.2], 0.17, 0.34, 'y', satin, 12, 0.2);
  });
  // Skaters
  const skate = (model, a, k, dir = 1, color) => { const [x, z] = onIce(a, k), dx = -Math.sin(a) * RINK.rx * dir, dz = Math.cos(a) * RINK.rz * dir; kit.put(model, { x, z, turn: Math.atan2(dx, dz), color }); };
  [['skater-pair', 0.02, 0.36], ['skater-child', 1.0, 0.2], ['skater-child', 5.3, 0.24, 1, 0x7a4a9a], ['skater-pair', 5.6, 0.55, 1, 0x3c4f8a], ['skater-glide', 4.62, 0.95, 1, 0xc2553d]].forEach((q) => skate(...q));
  [[13.2, 11.2, 0.0, 'push', 0x2f7a5a, 0xf1ece0, 0.21], [13.2, 11.2, 1.5, 'glide', 0x7a2f58, 0xf1ece0, 0.21], [12.8, 11.4, 2.9, 'easy', 0xd9a13a, 0x2f5f8a, 0.205], [13.4, 11, 4.4, 'push', 0x2f5f8a, 0xb3261f, 0.215], [9.8, 8.2, 0.7, 'glide', 0x2f6a72, 0xe7c35c, 0.25], [9.6, 8, 2.8, 'easy', 0xa8332b, 0xf1ece0, 0.24], [9.8, 8.3, 4.9, 'push', 0xb0562a, 0x24262b, 0.25], [13, 11.2, 5.4, 'easy', 0x50545e, 0xb3261f, 0.21]].forEach(([rx, rz, start, pose, coat, hat, speed], i) =>
    skater(kit, folks, { x: RINK.x + 8.6, z: RINK.z, y: LAKE.y, rx, rz, start: start / TAU, speed: speed * rx, pose, look: { size: 0.94 + (i % 3) * 0.05, coat, hat, trousers: 0x23252c, boots: i % 2 ? 0xf1ece0 : 0x24262b, scarf: [0xf1ece0, 0xe7c35c, 0xb3261f][i % 3], hair: [0x6a4527, 0x2b2019, 0xb4622c][i % 3], longHair: i % 2 === 1, mitts: 0xf1ece0 } }));
  [[-137, -3.6, 1.4, 0xb3261f], [-134.5, -6.6, -1.2, 0x2f5f8a], [-130, -2.6, -1.7, 0xb3261f], [-128.6, -7.2, 1.9, 0x2f5f8a]].forEach(([x, z, turn, color]) => kit.put('skater-push', { x, z, turn, color }));

  // ---- The market -----------------------------------------------------------------------------
  const PL = { x: 30, z: -4, w: 32, d: 22 };
  const pavers = kit.material({
    roughness: 0.86,
    dress: {
      color: `vec2 p = kPos.xz; vec2 g = p * vec2(1.9, 2.6); g.x += .5 * mod(floor(g.y), 2.);
        vec2 f = abs(fract(g) - .5); float gap = smoothstep(.40, .48, max(f.x, f.y)) * kSeen(.08);
        vec3 c = mix(vec3(.30, .27, .26), vec3(.44, .39, .36), kHash(floor(g)));
        c = mix(c, vec3(.70, .73, .78), gap * .8);
        vec2 q = abs(p - vec2(${PL.x}., ${PL.z}.)) - vec2(${PL.w - 9}., ${PL.d - 9}.);
        float d = length(max(q, 0.)) - 9.;
        float snow = smoothstep(-4.2, -.8, d + 5. * (kFbm(p * .22) - .5)) + smoothstep(.56, .70, kFbm(p * .16 + 9.)) * .85;
        diffuseColor.rgb = mix(c, vec3(.88, .91, .95), clamp(snow, 0., 1.));`,
      normal: 'vec2 g2 = kPos.xz * vec2(1.9, 2.6); g2.x += .5 * mod(floor(g2.y), 2.); vec2 f2 = abs(fract(g2) - .5); normal = kBump(normal, -smoothstep(.36, .5, max(f2.x, f2.y)) * .03 * kSeen(.06), 1.);',
    },
  });
  const plaza = [];
  for (let c = 0; c < 4; c++) for (let i = 0; i <= 12; i++) { const a = (c + i / 12) * (PI / 2), sx = c === 0 || c === 3 ? 1 : -1, sz = c < 2 ? 1 : -1; plaza.push([PL.x + sx * (PL.w - 9) + Math.cos(a) * 9, PL.z + sz * (PL.d - 9) + Math.sin(a) * 9]); }
  flat(plaza, 5.79, pavers, 'Market square');
  kit.deck({ x: PL.x, z: PL.z, y: 5.79, width: PL.w * 2 - 6, depth: PL.d * 2 - 6, turn: 0 });
  // People stroll round the tree and past the stalls, some this way and some that way.
  const lane = kit.path([[10.4, -13.5], [13.5, -17.6], [30, -18], [46.6, -17.6], [50, -13], [50.2, -1], [49, 7.6], [45.4, 11.8], [30, 12], [14, 11.8], [10.6, 8], [10.4, -3]], 2, true);
  const round = Array.from({ length: 60 }, (_, i) => [30 + 10.6 * Math.cos((i / 60) * TAU), -6 + 9.8 * Math.sin((i / 60) * TAU)]);
  const busy = [[30, -6, 12.6], ...lane.points.filter((_, i) => i % 2 === 0).map((p) => [p.x, p.z, 1.5])];
  const put = (model, x, z, turn = 0, r = 3.4, color) => { kit.put(model, { x, z, turn, color }); busy.push([x, z, r]); };
  kit.put('christmas-tree', { x: 30, z: -6, turn: 0 });
  [['stall-glogi', 6.5, -21], ['stall-toys', 13, -21.6], ['stall-gingerbread', 19.5, -21.2], ['stall-candles', 40.5, -21.2], ['stall-knits', 47, -21.6], ['stall-glogi', 53.5, -21]].forEach(([m, x, z], i) => put(m, x, z, (i % 3 - 1) * -0.06, 3.4, i === 5 ? 0x2f5f4a : undefined));
  put('stall-knits', 5, -12.5, PI / 2 - 0.05); put('stall-candles', 5, -5.6, PI / 2 + 0.05);
  put('stall-gingerbread', 55.5, -12, -PI / 2); put('stall-toys', 55.5, -5, -PI / 2 - 0.06, 3.4, 0x355f86); put('stall-knits', 54.8, 2.2, -PI / 2 + 0.12);
  put('stall-toys', 6.4, 10.4, PI / 2 + 0.22); put('stall-gingerbread', 53, 9.6, -PI / 2 - 0.22);
  put('carousel', -11, -9, 0, 6.5);
  put('big-wheel', 84, -20, 0, 7);
  put('lapland-church', -40, -27, 0.1, 7);
  put('ice-castle', 105, -14, -0.35, 8);

  // The station at the back of the market
  const place = kit.place('market-station');
  const deck = kit.platform(place, { side: 'left', length: 47, width: 5, height: 0.55, color: 0x8d8780, edge: 0xb9b2a4 });
  const house = deck.at(0, 11.7);
  busy.push([house.x, house.z, 11]);
  const rnd = kit.random(12), pick = (list) => list[Math.floor(rnd() * list.length)];
  const COATS = [0x34506b, 0x8f3a2e, 0x3f6b52, 0x6b4a7a, 0xb98a3a, 0x2f6a72, 0xa8485a, 0x50545e, 0xd0642c];
  [[-20, 1.6, 'visitor-bags'], [-15, 2.8, 'family'], [-9, 1.4, 'visitor-mug'], [-7.8, 1.7, 'visitor-bags'], [8.5, 1.5, 'visitor-mug'], [12, 2.5, 'child'], [13, 2.1, 'visitor-bags'], [19, 1.6, 'elf']].forEach(([along, inn, m]) => { const p = deck.at(along, inn); kit.put(m, { x: p.x, z: p.z, turn: deck.toTrack + (rnd() - 0.5) * 1.4, color: m === 'elf' ? undefined : pick(COATS) }); });

  // The crowd: people look for a free spot between the stalls
  const tables = [[17, -9], [15.5, 9.5], [21.5, 6], [30, 9.6], [38.5, 7], [44.5, -10], [46.8, 9], [18.5, -15], [45.5, -2.5]].map(([x, z], i) => ({ x, z, y: 5.79, turn: i * 1.1 }));
  kit.repeat('Barrel tables', tables, (b) => {
    b.cyl(0x7d5233, [0, 0.5, 0], 0.3, 1.0, 'y', boards, 14, 0.3); b.ring(0x2c2a27, [0, 0.25, 0], 0.31, 0.03, 'y', blackIron); b.ring(0x2c2a27, [0, 0.78, 0], 0.31, 0.03, 'y', blackIron);
    b.cyl(0x9a6b41, [0, 1.05, 0], 0.55, 0.06, 'y', boards, 20);
    for (let i = 0; i < 3; i++) b.cyl(0xb3231d, [Math.cos(i * 2.1) * 0.36, 1.14, Math.sin(i * 2.1) * 0.36], 0.045, 0.11, 'y', satin, 8);
    b.cyl(0xffffff, [0, 1.17, 0], 0.07, 0.18, 'y', F.lantern, 8);
  });
  tables.forEach((t, i) => { busy.push([t.x, t.z, 2.3]); for (const a of [0.4, 2.6, 4.5].slice(0, 2 + (i % 2))) kit.put(['visitor-mug', 'visitor-fur', 'visitor-mug'][Math.floor(a + i) % 3], { x: t.x + Math.sin(a + i) * 1.15, z: t.z + Math.cos(a + i) * 1.15, turn: a + i + PI, color: pick(COATS) }); });
  busy.push([23.2, 8.4, 1.6], [5, -17.6, 2.2], [9.4, -16.4, 2.2], [53, -17.4, 2.2]);
  const crowd = [];
  for (let i = 0; i < 900 && crowd.length < 46; i++) {
    const x = PL.x + (rnd() - 0.5) * 2 * (PL.w - 3), z = PL.z + (rnd() - 0.5) * 2 * (PL.d - 3);
    if (busy.some(([bx, bz, r]) => Math.hypot(x - bx, z - bz) < r) || crowd.some((c) => Math.hypot(x - c[0], z - c[1]) < 1.25)) continue;
    crowd.push([x, z]);
    const m = pick(['visitor-mug', 'visitor-talk', 'visitor-fur', 'visitor-bags', 'visitor-talk', 'visitor-bags', 'visitor-fur', 'family', 'child', 'child']);
    kit.put(m, { x, z, turn: rnd() * TAU, color: pick(COATS) });
  }
  // Groups with a mug in front of the stalls, children at the carousel, wheel and castle
  [[5, -17.6, 3.3], [9.4, -16.4, -2.5], [53, -17.4, 2.9], [54.4, -17.3, -2.7], [-4.2, -4, -2.0], [-9, -1.6, 3.0], [-15, -2.2, 2.6], [83, -13.5, 3.1], [80, -13, 2.8], [101, -4.5, 3.0], [96, -5.5, 2.0], [108, -2.5, -2.8], [-36, -13.5, 2.9], [-42, -13, -2.9]].forEach(([x, z, turn], i) => kit.put(['visitor-mug', 'visitor-bags', 'child', 'family'][i % 4], { x, z, turn, color: pick(COATS) }));
  kit.put('elf', { x: 23.2, z: 8.6, turn: 0.2 }); kit.put('elf', { x: 66, z: 4, turn: -0.6 });

  const walkers = kit.random(77);
  for (let i = 0; i < 28; i++) {
    const tree = i < 16, way = i % 2 ? 1 : -1, child = i % 5 === 3;
    stroller(kit, folks, {
      path: tree ? kit.path(round, 2, true) : lane, start: (tree ? i / 16 : (i - 16) / 12) + walkers() * 0.03, right: 0.55 + walkers() * 0.4, speed: way * (child ? 1.15 : 0.95 + walkers() * 0.35),
      look: { size: child ? 0.7 : 0.96 + walkers() * 0.08, coat: COATS[i % COATS.length], hat: [0xb3261f, 0xf1ece0, 0x2f5f8a, 0xd9a13a][i % 4], hatKind: i % 7 === 2 ? 'fur' : 'beanie', trousers: [0x23252c, 0x3a3f4a, 0x4a3c32][i % 3], scarf: [0xf1ece0, 0xb3261f, 0xe7c35c][i % 3], hair: [0x6a4527, 0x2b2019, 0xb4622c][i % 3], longHair: i % 3 === 1 },
    });
  }

  const town = kit.batch('Market lights');
  const strings = [[-1, 13.5], [12, 16.2], [24.5, 16.6], [35.5, 16.6], [49, 15.8], [60.5, 11]].map(([x, z]) => [x, 5.79, z]);
  lightLine(kit, town, F, strings, { h: 5.4, sag: 0.9 });
  lightLine(kit, town, F, [[0.5, 5.79, -17], [30, 5.79, -18.2], [59.5, 5.79, -17]], { h: 6.4, sag: 1.6 });
  lightLine(kit, town, F, [[0.5, 5.79, -17], [-1, 5.79, 13.5]], { h: 6.2, sag: 1.3, mixed: true });
  lightLine(kit, town, F, [[59.5, 5.79, -17], [60.5, 5.79, 11]], { h: 6.2, sag: 1.3, mixed: true });
  const gx = 18, gz = 31.5;
  town.stamp([gx, Y(gx, gz), gz], 0, 1, () => gate(kit, town, F, 'JOULUTORI', 8.4));
  town.stamp([137.5, Y(137.5, 29), 29], -0.35, 1, () => northPole(kit, town, F));

  // Tents and fires
  const tents = [[66.5, -31, 0.2], [70, 7, -0.5], [-148.5, -40, 0.5], [163, 25.5, -0.9]].map(([x, z, turn]) => ({ x, z, turn, y: Y(x, z) - 0.05 }));
  kit.repeat('Sami tents', tents, (b) => lavvu(kit, b, F));
  const fires = [[63, 9.5], [-143.5, -36, 0], [158.5, 27.5], [-15.5, 62], [-104, 34.5]].map(([x, z]) => ({ x, z, y: Y(x, z) }));
  kit.repeat('Fires', fires, (b) => campfire(kit, b, F));
  fires.forEach((f, i) => { kit.sparks([f.x, f.y + 0.6, f.z]); kit.smoke([f.x, f.y + 1.1, f.z], { size: 0.5, height: 4.4, drift: 2, puffs: 20 }); light(f.x, f.y + 0.9, f.z, { color: 0xff9a4a }); kit.block(f.x, f.z, 3.4); for (const a of [0.6, 2.4, 4.1]) kit.put(['visitor-mug', 'child', 'visitor-mug'][Math.floor(a) % 3], { x: f.x + Math.sin(a + i) * 2.6, z: f.z + Math.cos(a + i) * 2.6, turn: a + i + PI, color: pick(COATS) }); });
  tents.forEach((t) => kit.block(t.x, t.z, 4.5));

  // ---- The village ----------------------------------------------------------------------------
  for (const p of [road, santaRoad]) kit.road(p, { color: 0x85807d, edge: 0xd9dee6 });
  for (const p of [lakePath, workPath, iglooPath]) kit.road(p, { color: 0x9a9592, edge: 0xdfe4eb });
  // Barriers close at the three level crossings when a train comes.
  for (const p of [road, lakePath, workPath]) kit.barriers(p);
  // A groomed ski trail round the lake, and one from the igloos into the forest
  const tracks = (color) => kit.material({ roughness: 0.95, side: T.DoubleSide, dress: { color: `diffuseColor.rgb = vec3(${color}) * (.94 + .1 * kNoise(kPos.xz * 1.7));` } });
  const groomed = tracks('.72, .77, .85'), grooves = tracks('.46, .55, .70');
  const ribbon = (path, off, half, lift, skin, name) => {
    const pos = [], index = [], q = path.closed || path === trails[0] ? [...path.points, path.points[0]] : path.points;
    q.forEach((p, i) => { const n = q[Math.min(i + 1, q.length - 1)], o = q[Math.max(i - 1, 0)], L = Math.hypot(n.x - o.x, n.z - o.z) || 1, dx = (n.x - o.x) / L, dz = (n.z - o.z) / L; for (const s of [-half, half]) { const x = p.x - dz * (off + s), z = p.z + dx * (off + s); pos.push(x, Y(x, z) + lift, z); } if (i) { const a = i * 2 - 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
    const mesh = kit.mesh(g, skin, name); if (mesh) mesh.castShadow = false;
  };
  const trails = [
    kit.path([[-74, 4], [-79, 20], [-90, 31], [-112, 33.5], [-138, 31.5], [-156, 22], [-168, 4], [-170, -16], [-161, -33], [-140, -46], [-119, -55.5], [-100, -52], [-84, -38], [-75, -24], [-73, -8]], 2, true),
    kit.path([[92, 72], [108, 66.5], [126, 57], [142, 41], [140, 33]], 2),
  ];
  trails.forEach((p) => { for (const s of [-0.9, -0.3, 0.3, 0.9]) ribbon(p, s, 0.3, 0.075, groomed, 'Ski trail'); for (const s of [-0.62, -0.32, 0.32, 0.62]) ribbon(p, s, 0.05, 0.095, grooves, 'Ski tracks'); });
  const skiers = kit.batch('Skiers');
  [[0, 0.07], [0, 0.2], [0, 0.225], [0, 0.33], [0, 0.45], [0, 0.6], [0, 0.63], [0, 0.88], [1, 0.3], [1, 0.62], [1, 0.68]].forEach(([n, t], i) => {
    const q = trails[n].points, k = Math.floor(t * (q.length - 2)) + 1, p = q[k], d = q[k + 1], turn = Math.atan2(d.x - p.x, d.z - p.z), L = Math.hypot(d.x - p.x, d.z - p.z) || 1, x = p.x - ((d.z - p.z) / L) * 0.47, z = p.z + ((d.x - p.x) / L) * 0.47;
    if (kit.track.near(x, z).distance < 2.6) return;
    skiers.stamp([x, Y(x, z) + 0.05, z], turn, 1, () => {
      const s = i % 2 ? 1 : -1;
      folk(kit, skiers, { lean: 0.4, drop: 0.06, hem: 0.8, coat: [0xd0502c, 0x2f6a8a, 0xc23b6a, 0x2f7a5a, 0xe0a030][i % 5], trousers: 0x23252c, hat: [0xf1ece0, 0xb3261f, 0x24304a][i % 3], scarf: 0xf1ece0, footL: [0.12, 0.05, 0.3 * s], footR: [-0.12, 0.05, -0.3 * s], handL: [0.3, 1.1, -0.35 * s], handR: [-0.3, 1.15, 0.45 * s] });
      for (const e of [-1, 1]) { const f = 0.3 * s * e; skiers.box(0xd8d2c4, [0.12 * e, 0.03, f + 0.1], [0.07, 0.03, 1.8], satin); skiers.rod(0xd8d2c4, [0.12 * e, 0.03, f + 1.0], [0.12 * e, 0.16, f + 1.16], 0.03, satin, 5); const hz = e > 0 ? -0.35 * s : 0.45 * s; skiers.rod(0x3a3d42, [0.3 * e, 1.2, hz], [0.36 * e, 0, hz - 0.45], 0.013, satin, 5); }
    });
    kit.block(x, z, 2);
  });
  trails.forEach((p) => p.points.forEach((q, i) => i % 3 === 0 && kit.block(q.x, q.z, 2.1)));
  plots.forEach((p) => kit.put(p));
  // Santa, his sleigh and the helpers
  kit.put('santa', { x: 47.5, z: 60.6, turn: -0.1 });
  [['child', 44.8, 63.2, 2.3, 0xd99a2c], ['child', 46.4, 64, 2.9, 0x7a4a9a], ['family', 41, 62.6, 1.4, 0x2f6a72], ['visitor-bags', 50.4, 64.3, -2.6, 0x3f6b52], ['elf', 52.6, 60.3, 0.3], ['elf', 64.8, 63.4, -0.6], ['elf-gift', 66.8, 65, -1.3], ['elf-gift', 68.6, 61.2, -1.9], ['reindeer', 39.6, 65.4, 1.9], ['family', 24, 53.4, 1.0, 0xa8485a], ['family', 8, 50.6, -1.3, 0x34506b], ['visitor-bags', -8, 53, -1.6, 0x8f3a2e], ['visitor-mug', 18.8, 38, 0.1, 0xb98a3a], ['family', -21, 54.2, 1.6, 0x6b4a7a]].forEach(([m, x, z, turn, color]) => kit.put(m, { x, z, turn, color }));
  // Children sledge down the hill below the chalets, and pull their sledges up beside it.
  const line = (points) => points.map(([x, z]) => [x, Y(x, z) + 0.04, z]);
  const track = (x0, z0, x1, z1, bow) => line(Array.from({ length: 30 }, (_, i) => { const t = i / 29; return [mix(x0, x1, t) + bow * Math.sin(t * PI), mix(z0, z1, t)]; }));
  sledging(kit, folks, {
    down: [track(-3.4, HILL.z - 0.4, -6.4, 77, 0.8), track(-2.4, HILL.z - 0.2, -0.6, 77.4, -0.5)],
    up: [track(-10.4, 75, -5, HILL.z - 1.4, -2.2), track(3.8, 75.2, -1.2, HILL.z - 1.6, 1.8)],
    looks: [0xd0502c, 0x2f7a8a, 0xb8408a, 0xe0a030].map((coat, i) => ({ coat, trousers: 0x2f4f7d, hat: [0x2f4f7d, 0xb3261f, 0xf1ece0, 0x2f7a5a][i], scarf: 0xf1ece0 })),
  });
  for (const [x, z, r] of [[HILL.x, HILL.z, 5], [-6, 70, 3.4], [-0.5, 70, 3.4], [-10, 72, 2], [3.4, 72, 2]]) kit.block(x, z, r);
  kit.put('child', { x: -4.4, z: HILL.z - 2.2, turn: 0.2, color: 0x7a4a9a }); kit.put('visitor-fur', { x: -0.4, z: HILL.z - 2.6, turn: -0.4, color: 0x3f6b52 });

  // ---- The workshop yard ----------------------------------------------------------------------
  [[91, 45.4, 0.5], [96.4, 45.6, 0.2], [107.5, 45.4, -0.2], [118.4, 46, -1.6]].forEach(([x, z, turn], i) => kit.put(i === 1 ? 'elf' : 'elf-gift', { x, z, turn }));
  [[72.4, 60.5, 1.9], [74, 66.8, 2.6], [107, 61, -1.6], [98, 62.6, 2.6], [121, 45, 0.4], [60.6, 46.5, 1.0]].forEach(([x, z, turn], i) => kit.put(i % 3 === 1 ? 'elf' : 'elf-gift', { x, z, turn }));
  const stacks = [[93.6, 44.9], [99, 45.3], [104.6, 45.2], [110, 45], [117.5, 43.8], [70.4, 57.4], [73, 65], [104, 63.6], [109.6, 59.4], [66.8, 67.6], [57.2, 55.2], [44, 57.8], [123.4, 41.4]].map(([x, z], i) => ({ x, z, y: Y(x, z), turn: i * 1.3, size: 0.95 + (i % 3) * 0.18 }));
  kit.repeat('Stacks of presents', stacks, (b) => gifts(kit, b, F));
  stacks.forEach((s) => kit.block(s.x, s.z, 1.8));
  const yard = kit.batch('Workshop yard');
  for (let i = 0; i < 7; i++) { const p = santaRoad.at ? santaRoad.at(8 + i * 7) : santaRoad.points[Math.floor(((i + 1) / 9) * santaRoad.points.length)]; for (const s of [-1, 1]) { const x = p.x - p.dz * 2.5 * s, z = p.z + p.dx * 2.5 * s; if (Math.abs(x - 47.5) < 2.2) continue; yard.stamp([x, Y(x, z), z], s > 0 ? 0 : PI, 1, () => candyCane(kit, yard, [0, 0, 0], 1.9, 0.075, 1)); } }

  // Loading ramps beside the sidings, with a small hoist on each
  const ramps = kit.batch('Loading ramps');
  [[[78.8, 63.3], [66, 41.7], 8, -1], [[102.4, 58.5], [82, 47], 8.5, 1], [[135.3, 44.5], [118, 49.3], 9, 1]].forEach(([end, from, back, side], n) => {
    const L = Math.hypot(end[0] - from[0], end[1] - from[1]), dx = (end[0] - from[0]) / L, dz = (end[1] - from[1]) / L;
    const q = kit.track.near(end[0] - dx * back, end[1] - dz * back), x = q.x - dz * 3.5 * side, z = q.z + dx * 3.5 * side, y = q.y - 0.5;
    const g = Math.min(Y(x, z), y), r = kit.random(60 + n);
    ramps.stamp([x, y, z], Math.atan2(-dz, dx), 1, () => {
      ramps.box(0x9a6b41, [0, 1.42, 0], [10, 0.14, 2.6], boards);
      for (let i = 0; i < 6; i++) for (const s of [-1.1, 1.1]) ramps.box(0x6d4a31, [-4.6 + i * 1.84, 0.7 - (y - g) / 2, s], [0.2, 1.5 + (y - g), 0.2], boards);
      for (let i = 0; i < 6; i++) ramps.box(0x9a6b41, [-5.3 - i * 0.32, 1.25 - i * 0.24, 0], [0.36, 0.1, 1.5], boards);
      for (let i = 0; i < 22; i++) { const s = 0.45 + r() * 0.4; present(kit, ramps, [-3.6 + r() * 6.6, 1.49 + (i > 14 ? 0.5 : 0), (r() - 0.5) * 1.5], [s, s * 0.8, s], i, r() * 3); }
      ramps.cyl(0xc4302b, [4.2, 3.0, 0.7 * side], 0.11, 3.1, 'y', satin, 10); ramps.rod(0xc4302b, [4.2, 4.5, 0.7 * side], [2.5, 4.9, 0.2 * side], 0.07, satin, 8); ramps.rod(0xc4302b, [4.2, 3.4, 0.7 * side], [3.1, 4.72, 0.38 * side], 0.05, satin, 6);
      ramps.rod(0x3a3d42, [2.5, 4.85, 0.2 * side], [2.5, 3.5, 0.2 * side], 0.015, blackIron, 4); present(kit, ramps, [2.5, 2.75, 0.2 * side], [0.75, 0.62, 0.7], n, 0.4);
      for (const e of [-1, 1]) candyCane(kit, ramps, [e * 4.7, 1.49, -1.0 * side], 1.7, 0.07, -e);
      garland(kit, ramps, F, [-5, 1.42, 1.34 * side], [0, 1.42, 1.34 * side], { sag: 0.3 }); garland(kit, ramps, F, [0, 1.42, 1.34 * side], [5, 1.42, 1.34 * side], { sag: 0.3 });
    });
    kit.block(x, z, 6);
  });

  // ---- The hot springs ------------------------------------------------------------------------
  const spa = kit.batch('Hot springs'), puffs = [];
  // Milky blue water: deep in the middle, pale over the stones at the edge, lit from below in the evening
  const springWater = kit.material({
    roughness: 0.34,
    dress: {
      common: `float poolEdge(vec2 p){ float d = 9.; ${POOLS.map((p) => `d = min(d, length((p - vec2(${p.x.toFixed(1)}, ${p.z.toFixed(1)})) / vec2(${p.rx.toFixed(1)}, ${p.rz.toFixed(1)})));`).join(' ')} return d; }`,
      color: `vec2 p = kPos.xz; float d = poolEdge(p) + .22 * (kNoise(p * .5) - .5);
        vec3 c = mix(vec3(.015, .25, .33), vec3(.05, .42, .47), smoothstep(.1, .65, d));
        c = mix(c, vec3(.30, .66, .64), smoothstep(.62, 1.05, d));
        float w = kNoise(p * 1.1 + kTime * .25) * .6 + kNoise(p * 2.7 - kTime * .3) * .4;
        diffuseColor.rgb = c * (.86 + .3 * w);`,
      normal: 'normal = kBump(normal, (kNoise(kPos.xz * 1.4 + kTime * .35) + .5 * kNoise(kPos.xz * 3.3 - kTime * .4)) * .035 * kSeen(.08), 1.);',
      glow: `totalEmissiveRadiance += vec3(.01, .20, .22) * kNight * (1.2 - .7 * poolEdge(kPos.xz));`,
    },
  });
  POOLS.forEach((p, n) => {
    const outline = [];
    for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; let k = 0.7; while (k < 1.5 && poolR(p, p.x + Math.cos(a) * p.rx * k, p.z + Math.sin(a) * p.rz * k) < 1.0) k += 0.01; outline.push([p.x + Math.cos(a) * p.rx * k, p.z + Math.sin(a) * p.rz * k]); }
    flat(outline, p.y, springWater, 'Warm water');
    const r = kit.random(40 + n), many = Math.round((p.rx + p.rz) * 3.4);
    for (let i = 0; i < many; i++) {
      const a = (i / many) * TAU + r() * 0.12;
      let k = 0.7;
      while (k < 1.5 && poolR(p, p.x + Math.cos(a) * p.rx * k, p.z + Math.sin(a) * p.rz * k) < 0.97) k += 0.02;
      const x = p.x + Math.cos(a) * p.rx * k, z = p.z + Math.sin(a) * p.rz * k, s = 0.42 + r() * 0.5;
      spa.stone(blend(0x3f4247, 0x6a625a, r()), [x, p.y + 0.05, z], [s * 1.15, s * 0.8, s], stone, [r() * 3, r() * 3, r()]);
      if (r() < 0.45) spa.ball(0xf4f7fb, [x + Math.cos(a) * 0.4, p.y + s * 0.62, z + Math.sin(a) * 0.4], [s * 0.85, 0.14, s * 0.7], F.snow);
      if (i % 5 === 0) { spa.cyl(0x24211e, [x + Math.cos(a) * 0.9, Y(x + Math.cos(a) * 0.9, z + Math.sin(a) * 0.9) + 0.1, z + Math.sin(a) * 0.9], 0.14, 0.2, 'y', blackIron, 6); spa.cyl(0xffffff, [x + Math.cos(a) * 0.9, Y(x + Math.cos(a) * 0.9, z + Math.sin(a) * 0.9) + 0.36, z + Math.sin(a) * 0.9], 0.1, 0.3, 'y', F.lantern, 6); }
    }
    for (let i = 0; i < Math.round(p.rx * 2.2); i++) { const a = r() * TAU, q = Math.sqrt(r()) * 0.8; puffs.push({ x: p.x + Math.cos(a) * p.rx * q, y: p.y + 0.5, z: p.z + Math.sin(a) * p.rz * q, r: 0.9 + r() * 1.5, phase: r() }); }
    light(p.x, p.y + 1.2, p.z, { color: 0x3fc8c0, halo: 0 });
  });
  steam(kit, puffs, 'Steam over the springs', { rise: 5, opacity: 0.19 });
  // Bathers up to their shoulders in warm water, with woolly hats
  const skins = [0xe9bfa0, 0xd9a27e, 0x8d5f42, 0xf0cbb0];
  [[-90, 53, 2.4], [-93.6, 51.2, 1.2], [-80.5, 60, 0.6], [-78.6, 61.4, 3.4], [-73.4, 58.2, -1.6], [-63, 66.6, 0.4], [-61.2, 67.4, -0.6], [-55.4, 65.6, -1.4], [-97.4, 64, 0.2], [-61.4, 53.6, 1.0], [-63.6, 52.8, 1.9]].forEach(([x, z, turn], i) => {
    const p = POOLS.reduce((a, q) => (Math.hypot(q.x - x, q.z - z) < Math.hypot(a.x - x, a.z - z) ? q : a)), skin = skins[i % 4];
    folk(kit, spa, { at: [x, p.y - 1.18, z], turn, coat: skin, trousers: skin, boots: skin, skin, mitts: skin, hat: [0xb3261f, 0xf1ece0, 0x2f5f8a, 0xe0a030][(i * 3) % 4], hair: 0x5a3a24, longHair: i % 3 === 0, handL: [0.5, 1.2, 0.25], handR: i % 4 === 1 ? [-0.42, 1.75, 0.1] : [-0.5, 1.2, 0.2] });
  });
  // Boardwalk from the sauna past the pools
  const walk = kit.path([[-50.5, 56.5], [-55, 58.8], [-62, 59.4], [-68.4, 57.4], [-71, 52.4], [-77, 50.4], [-83, 48]], 2);
  const planks = walk.points.filter((_, i) => i % 1 === 0), laid = [];
  for (let i = 1; i < planks.length; i++) { const p = planks[i - 1], q = planks[i], L = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.round(L / 0.34)); for (let k = 0; k < n; k++) laid.push({ x: mix(p.x, q.x, k / n), z: mix(p.z, q.z, k / n), turn: Math.atan2(q.x - p.x, q.z - p.z) }); }
  kit.repeat('Boardwalk', laid.map((p) => ({ ...p, y: Y(p.x, p.z) + 0.16 })), (b) => { b.box(0xa27850, [0, 0, 0], [2.0, 0.07, 0.29], boards); });
  laid.filter((_, i) => i % 9 === 4).forEach((p) => { for (const s of [-1, 1]) { const x = p.x + Math.cos(p.turn) * 1.05 * s, z = p.z - Math.sin(p.turn) * 1.05 * s, y = Y(x, z); spa.cyl(0x6d4a31, [x, y + 0.45, z], 0.05, 0.9, 'y', boards, 6); if (s > 0) spa.cyl(0xffffff, [x, y + 0.98, z], 0.07, 0.18, 'y', F.lantern, 6); } });
  [['visitor-mug', -66.5, 58.2, 2.6, 0xf1ece0], ['family', -58, 59.4, -1.6, 0x2f6a72], ['visitor-bags', -74.2, 51.2, 1.8, 0xa8485a]].forEach(([m, x, z, turn, color]) => kit.put(m, { x, z, turn, color }));

  // ---- Igloos and reindeer --------------------------------------------------------------------
  const pen = Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * TAU; return [148.5 + Math.cos(a) * 6.4, 29.5 + Math.sin(a) * 5.2]; });
  kit.fence(kit.path(pen, 1, true), { style: 'post', height: 1.3, color: 0x7a5a42 });
  [[146, 28, 0.6], [150.4, 27.4, 2.2], [148.6, 31.4, 1.4], [151.8, 31, -1.2], [147, 27.2, 2.9]].forEach(([x, z, turn], i) => kit.put('reindeer', { x, z, turn, color: [0x7a5a42, 0x9a8068, 0xcfc4b4, 0x6a4c38, 0x8d6e54][i] }));
  [[-150, 33, 1.2], [-146.5, 35, 0.4], [-108, 30.5, 2.0], [128, -34, 0.6], [132, -31, 2.4]].forEach(([x, z, turn]) => kit.put('reindeer', { x, z, turn }));
  [['family', 141, 12.6, 2.4, 0x34506b], ['visitor-mug', 157.5, 2.8, 0.2, 0x8f3a2e], ['visitor-bags', 129.5, 30.4, 2.2, 0x3f6b52], ['child', 142.2, 26.4, 1.2, 0xd99a2c]].forEach(([m, x, z, turn, color]) => kit.put(m, { x, z, turn, color }));

  // ---- Lamps, benches, snowmen and small trees ------------------------------------------------
  const posts = [];
  const along = (path, first, step, side, off) => { let s = 0, next = first; for (let i = 1; i < path.points.length; i++) { const p = path.points[i - 1], q = path.points[i]; s += Math.hypot(q.x - p.x, q.z - p.z); if (s >= next) { next += step; posts.push([q.x - q.dz * off * side, q.z + q.dx * off * side]); } } };
  along(road, 18, 13, 1, 3); along(santaRoad, 12, 14, 1, 2.9); along(lakePath, 14, 17, 1, 2.4); along(iglooPath, 6, 15, -1, 2.3); along(workPath, 5, 13, 1, 2.3);
  posts.push([1.5, 9], [59, 6.5], [21, 10], [40, 2], [20, -15.5], [40, -15.5], [-3, -17], [66, -14], [94, -3], [90.5, 46.4], [114.6, 45.6], [-105, -36.5], [-131, -38.5]);
  const free = posts.filter(([x, z]) => kit.track.near(x, z).distance > 2.7);
  kit.repeat('Street lamps', free.map(([x, z]) => ({ x, z, y: Y(x, z) })), (b) => lampPost(kit, b, F));
  free.forEach(([x, z]) => { light(x, Y(x, z) + 3.78, z, { color: 0xffc27a }); kit.block(x, z, 1.6); });
  for (const s of [-19, -11, 11, 20]) { const p = deck.at(s, 4.1); light(p.x, p.y + 3.4, p.z, { color: 0xffc27a }); }
  [[-20.4, 2.2], [-3, 2.4], [22, 2.2]].forEach(([, ], i) => i);
  light(30, 13, 1.5, { color: 0xffd9a0 }); light(-11, 9.5, -9, { color: 0xffc98a }); light(105, 9, -12, { color: 0x8fd4ff }); light(84, 13, -17, { color: 0xffb0a0 });

  const seats = [[24, 7.5, PI], [34.5, 7.8, PI], [15, 3, PI / 2], [46, 3.5, -PI / 2], [-19, -3.5, 2.4], [76, -11, 0.2], [-106, 13.5, PI], [-118, 14.3, PI], [-130, 13.6, PI], [-101, -22, 0.7], [-24, 58.6, 0], [29, 57, 0.6], [141.5, 6.5, 0.9]].map(([x, z, turn]) => ({ x, z, turn, y: lakeR(x, z) < 1.1 ? LAKE.y : x > 0 && x < 60 && z < 16 ? 5.79 : Y(x, z) }));
  kit.repeat('Benches', seats, (b) => bench(kit, b, F));
  const men = [[-84, 6, -1.4], [-88, 14, -2.2], [-11.5, 58.6, 0.3], [27.5, 60, 0.2], [66, 57, 0.3], [-30, 6, 0.2], [70, 12.5, 0.2], [98, 2, 0.4], [134, 8, 1.0], [-140, 30, 0.5], [-32, 74, 0.1], [22, 73.6, -0.1], [118, 34.5, 0.4], [159, 20, -0.4], [-128, -40, 0.2]].map(([x, z, turn], i) => ({ x, z, turn, y: Y(x, z) - 0.03, size: 0.85 + (i % 4) * 0.12 }));
  kit.repeat('Snowmen', men.filter((m) => kit.track.near(m.x, m.z).distance > 2.6), (b) => snowman(kit, b, F));
  const firs = [[12, 14.5], [24.6, 13.4], [11.6, 30.2], [24.4, 30.2], [43.6, 57], [56.4, 57], [-6.8, -26], [13, -26.5], [88, 45.6], [116.4, 45.4], [-3, 17.5], [62, -1], [-32, -15], [-48, -15], [-113, -40.5], [-123, -40.8], [139, 24], [-37, 60.5], [77, -13.6], [91, -13.6]].map(([x, z], i) => ({ x, z, y: Y(x, z), turn: i, size: 0.9 + (i % 3) * 0.2 }));
  kit.repeat('Small lit trees', firs.filter((m) => kit.track.near(m.x, m.z).distance > 2.6), (b) => litTree(kit, b, F));
  [...seats, ...men, ...firs].forEach((s) => kit.block(s.x, s.z, 1.9));
  // Fence round Santa's garden
  kit.fence([[41, 57.5], [40.5, 47], [43.5, 42.6], [57, 42.8], [59, 48], [58.8, 57.5]], { style: 'picket', height: 1, color: 0xf1ece0 });

  // ---- Forest, bushes and rocks ---------------------------------------------------------------
  const clearing = (x, z) => lakeR(x, z) < 1.2 || nearPool(x, z) < 1.5 || (hillD(x, z) < 34 && x > -26 && x < 116) || (x > 86 && x < 118 && z > 27 && z < 48) || (x > 134 && x < 175 && z > -16 && z < 48) || (x > 27 && x < 74 && z > 54) || (x > 6 && x < 28 && z > 26 && z < 60) || (x > 84 && x < 124 && z > 48 && z < 68) || (x < -48 && x > -104 && z > 43);
  const wood = (x, z, { slope, y }) => {
    if (slope > 0.9 || y > 33 || clearing(x, z)) return 0;
    const n = noise(x * 0.055 + 3, z * 0.055);
    const back = smooth(-46, -56, z), left = smooth(-136, -158, x) * smooth(14, -8, z), corner = smooth(120, 142, x) * smooth(50, 62, z) + smooth(-132, -150, x) * smooth(48, 60, z), foot = smooth(112, 130, x) * smooth(-14, -26, z);
    const p = Math.max(back, left, corner, foot);
    const grove = 0.55 * smooth(0.62, 0.74, noise(x * 0.075 + 31, z * 0.075 + 7)) * smooth(24, 30, z) + 0.6 * smooth(0.5, 0.66, noise(x * 0.09 + 11, z * 0.09)) * smooth(-68, -74, x) * smooth(-98, -88, x) * smooth(-30, -22, z);
    return p * (0.35 + 0.65 * smooth(0.3, 0.6, n)) + grove + 0.05;
  };
  kit.trees(kit.scatter(900, { gap: 3.1, seed: 3, clear: 3.6, where: wood }).map((s) => ({ ...s, kind: 'spruce', h: 5 + s.size * 7.5 + (s.z < -60 ? 2 : 0) })));
  // Lone spruces round the houses and the church, birches by the lake
  kit.trees([[-54, -32, 9], [-51, -22, 7], [-30, -38, 8], [-26, -30, 6.5], [-47, 8, 7], [-40, 14, 8.5], [-22, 14, 6], [118, 4, 7], [114, 10, 8.5], [120, -24, 9], [-29, 44, 8], [-6, 46, 6.5], [40.5, 38, 7], [26.5, 34, 6], [-34, 70, 7], [-15, 72, 5], [23, 68, 6], [61.5, 41, 6.5], [-38, 43, 8], [-52, 47, 7], [-106, 50, 8], [-108, 58, 6.5], [-86, 66.5, 5]].map(([x, z, h]) => ({ x, z, kind: 'spruce', h, tall: true })));
  kit.trees(kit.scatter(70, { gap: 3, seed: 21, clear: 4, where: (x, z, l) => l.slope < 0.5 && lakeR(x, z) > 1.2 && lakeR(x, z) < 1.55 && z > 6 ? 0.5 : 0 }).map((s) => ({ ...s, kind: 'broadleaf', h: 4.5 + s.size * 2.5, color: 0x8a7f74 })));
  kit.trees(kit.scatter(170, { gap: 2.2, seed: 8, clear: 3, where: (x, z, l) => l.slope < 0.6 && !clearing(x, z) && noise(x * 0.1, z * 0.1) > 0.52 }).map((s) => ({ ...s, kind: s.size > 0.5 ? 'bush' : 'shrub' })));
  const stones = kit.scatter(210, { seed: 4, clear: 2.8, where: (x, z, l) => (l.slope > 0.45 ? 0.8 : 0) + (Math.abs(lakeR(x, z) - 1.2) < 0.07 ? 0.5 : 0) + (nearPool(x, z) > 1.35 && nearPool(x, z) < 1.8 ? 0.5 : 0) }).map((s) => ({ ...s, size: 0.35 + s.size ** 2 * 1.5 }));
  // There are three shapes of rock. Up to 59 copies of a shape are drawn in one go, wherever they lie.
  for (let i = 0; i < stones.length; i += 3 * 59) kit.rocks(stones.slice(i, i + 3 * 59), 0x70757d);

  kit.snowfall();
  northernLights(kit, [{ z: -84, bend: 7, from: -190, to: 190 }, { z: -96, bend: 9, from: -170, to: 180 }]);
  lamps.slice(0, 64).forEach(([p, o]) => kit.lamp(p, o));
  console.log('heights', [[50, 50.5], [50, 58], [47.5, 60.6], [50, 63], [33.5, 41], [40, 72], [66, 70], [-88, 8], [110, 65]].map(([x, z]) => Y(x, z).toFixed(1)).join(' '), 'lamps', lamps.length, 'crowd', crowd.length, 'posts', free.length, 'station', JSON.stringify(house));
}
