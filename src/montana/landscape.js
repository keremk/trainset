// Copper Bluff, Montana, in the summer of 1905: a cattle and copper town on a bluff above Lost Horse Creek.
import { country, skin, TOWN, TUNNEL } from './shared/land.js';
import { wood, thing } from './shared/western.js';
import { steer, pronghorn } from './shared/animals.js';
import { cowboy } from './shared/people.js';
import { bents, bridgeSides, wagonBridge, boards, chute, engineHouse } from './shared/works.js';
import { streetLife, depotLife, rangeLife, race, tumbleweeds, hawks } from './shared/life.js';
import * as prop from './shared/props.js';

export default function (kit) {
  const { smooth, noise, blend, PI } = kit, F = kit.finish, m = wood(kit);
  const start = Date.now();
  let clock = start;
  const late = () => Date.now() - start > 29000; // a slow computer leaves out the last small plants
  const lap = (name) => { const now = Date.now(); console.log(name, now - clock); clock = now; };
  const land = country(kit), { shore, bluff, mountain, field, mouths } = land;

  // ---------------------------------------------------------------- roads and plots
  const street = kit.path([[-50, 31], [-20, 31.2], [25, 30.8], [70, 31], [97, 31]], 11);
  const east = kit.path([[97, 31], [110, 31], [122, 31], [134, 28], [142, 14], [143, -10], [136, -32], [122, -46], [108, -53]], 4.6);
  const west = kit.path([[-79.5, 31], [-96, 31], [-115, 31], [-126, 29], [-136, 22]], 4.4);
  const freight = kit.path([[25.5, 35], [25.8, 44], [26, 54]], 6);
  const town = { y: TOWN, margin: 0.4 };
  const plots = [
    kit.plot('livery', -39, 15.4, 0, town),
    kit.plot('barber', -21.6, 17, 0, town),
    kit.plot('sheriff', -11.3, 16.6, 0, town),
    kit.plot('saloon', 3.5, 15, 0, town),
    kit.plot('store', 19.7, 15.3, 0, town),
    kit.plot('hotel', 36.2, 15, 0, town),
    kit.plot('bank', 51.4, 16, 0, town),
    kit.plot('dressmaker', 62.8, 16.6, 0, town),
    kit.plot('homestead', 78, 13.6, 0, { ...town, color: 0x8f9a8c }),
    kit.plot('church', 99.5, 14, 0, town),
    kit.plot('homestead', 86, 50.5, -0.2, town),
    kit.plot('mine', -93, 18.2, 0, town),
    kit.plot('ranch', -139, 36, 0.06, { y: 2.9, margin: 1 }),
    kit.plot('redbarn', -140, 5, 0.04, { y: 2.9, margin: 1 }),
    kit.plot('windpump', -127.6, 13.6, 0.35, { y: 2.9, margin: 0.6 }),
    kit.plot('windpump', 137, 54, -0.4, { margin: 0.6 }),
    kit.plot('watertank', -28, -76.9, PI, { y: 2.6, margin: 0.4 }),
    kit.plot('coaldock', 22.7, -46.3, -0.524, { y: 2.6, margin: 0.4 }),
  ];

  kit.ground({
    height: land.height,
    color: land.color,
    level: [street, east, west, freight, ...plots],
    fill: 1.4,
    rock: false,
    skin: skin(kit),
    edge: 0x6b5540,
    tunnels: [{ ...TUNNEL, color: 0x7d766a }],
  });
  kit.water(land.creek, { y: -0.6, color: 0x2d5358, shallow: 0x7d8b6d, ripples: 0.6, flow: [0.1, 0.55] });
  kit.rails({ ballast: 0x81786a, sleepers: 0x4a3a2c, deck: 0x5b4734, piers: 'none' });
  kit.road(street, { color: 0xa88b62, edge: 0x97794f });
  for (const p of [east, west]) kit.road(p, { color: 0xa68b61, edge: 0x94794f });
  kit.road(freight, { color: 0xa88b62, edge: 0x97794f });
  lap('ground');
  for (const m of mouths) kit.block(m.x - m.dx * 3, m.z - m.dz * 3, 8);
  plots.forEach((p) => kit.put(p));
  lap('buildings');

  const b = kit.batch('Timber works'), life = kit.batch('Townsfolk'), range = kit.batch('Range');
  const into = (batch) => (x, z, turn, draw, y) => { batch.stamp([x, y ?? kit.y(x, z) + 0.05, z], [0, turn, 0], 1, draw); kit.block(x, z, 1.6); };
  const town3 = into(life), out = into(range), work = into(b);

  // ---------------------------------------------------------------- depot
  const place = kit.place('depot'), rise = 0.3;
  const deck = kit.platform(place, { side: 'right', length: 46, width: 12.6, height: rise, color: 0x7d6a50, edge: 0x5b4838, line: false });
  const floor = place.y + rise, mid = deck.at(0, 6.3), house = deck.at(0, 8.5);
  b.box(0x8a7760, [mid.x, floor + 0.01, mid.z], [46, 0.04, 12.6], m.deck);
  kit.put('depot', { x: house.x, z: house.z, turn: deck.toTrack });
  depotLife(kit, life, town3, floor + 0.03);
  const back = deck.at(0, 12.7);
  for (const x of [27, 63]) for (let i = 0; i < 4; i++) b.box(0x8a7760, [x, floor - 0.08 - i * 0.16, back.z - 0.1 - i * 0.3], [2.6, 0.1, 0.34], m.deck);

  // ---------------------------------------------------------------- bridges and trestles
  for (const id of ['trestle', 'trestle-back']) { const p = kit.place(id); bents(kit, b, { x: p.x, z: p.z, y: p.y - 0.95, long: p.length + 7, step: 4.4 }); bridgeSides(kit, b, { x: p.x, z: p.z, y: p.y, long: p.length + 6 }); }
  for (const id of ['creek-front', 'creek-back']) { const p = kit.place(id); bents(kit, b, { x: p.x, z: p.z, y: p.y - 0.95, long: p.length - 2, step: 4.4 }); bridgeSides(kit, b, { x: p.x, z: p.z, y: p.y, long: p.length - 1 }); }
  wagonBridge(kit, b, { x: -64.7, z: 31, y: TOWN + 0.03, long: 30.4 });
  kit.deck({ x: -64.7, z: 31, y: TOWN + 0.03, width: 30, depth: 4.4, turn: 0 });

  lap('depot, bridges');
  // ---------------------------------------------------------------- yard
  b.stamp([-2.2, 2.5, -31.75], [0, 0.3, 0], 1, () => engineHouse(kit, b));
  for (let i = -3; i <= 3; i++) kit.block(-2.2 + Math.sin(0.3) * i * 2, -31.75 + Math.cos(0.3) * i * 2, 5);
  for (const [x, z, t, n] of [[57.5, -44.6, 0.15, 7], [57, -40.6, 0.1, 5], [51.6, -38.6, -0.1, 6], [46, -37.6, 0.05, 4], [62.6, -42.4, 1.5, 6]]) work(x, z, t, () => prop.lumber(kit, b, { rows: n }));
  work(52.6, -46.4, 1.31, () => { for (const s of [-1, 1]) b.box(0x5b4838, [s * 1.1, 0.7, 0], [0.32, 1.9, 0.32], F.boards); b.box(0x9a3226, [0, 1.25, 0], [3.1, 0.36, 0.34], F.boards); });
  work(37.6, -32, 1.05, () => { for (const s of [-1, 1]) b.box(0x5b4838, [s * 1.1, 0.7, 0], [0.32, 1.9, 0.32], F.boards); b.box(0x9a3226, [0, 1.25, 0], [3.1, 0.36, 0.34], F.boards); });
  work(6, -34, 0.6, () => { for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r; i++) b.box([0x5a4636, 0x4c3b2d, 0x66503c][(i + r) % 3], [0, 0.12 + r * 0.23, -0.8 + i * 0.3 + r * 0.15], [2.5, 0.21, 0.24], F.boards); });
  work(10.6, -31.4, 0.3, () => { for (const x of [0, 0.95, 1.9]) { for (const s of [-0.75, 0.75]) b.cyl(0x5a4a42, [x, 0.42, s], 0.42, 0.12, 'z', F.steel, 18); b.cyl(0x4a3f39, [x, 0.42, 0], 0.07, 1.9, 'z', F.steel, 8); } });
  work(-39, -61.5, 0.4, () => { for (let i = 0; i < 7; i++) b.rod(0x6a4a3a, [-3.6, 0.1 + (i % 2) * 0.13, i * 0.17], [3.6, 0.1 + (i % 2) * 0.13, i * 0.17], 0.06, F.steel, 4); });

  // ---------------------------------------------------------------- cattle pens
  const pens = kit.place('stockyard');
  for (const x of [78, 86, 94]) {
    const z = pens.z + 2.35, gy = kit.y(x, z + 6.4);
    b.stamp([x, gy, z], [0, 0, 0], 1, () => chute(kit, b, { rise: pens.y + 1.1 - gy }));
    for (let i = 0; i < 4; i++) kit.block(x, z + i * 2, 2);
  }
  for (const line of [
    [[64, -74], [77.1, -74]], [[78.9, -74], [85.1, -74]], [[86.9, -74], [93.1, -74]], [[94.9, -74], [107, -74]],
    [[64, -74], [64, -54], [99, -54]], [[104, -54], [107, -54], [107, -74]],
    [[64, -69], [74, -69]], [[83, -69], [107, -69]], [[78.5, -69], [78.5, -54]], [[92.5, -69], [92.5, -54]],
  ]) boards(kit, b, line);
  boards(kit, b, [[104, -54], [106.5, -49.8]]);
  work(85.4, -53, 0, () => prop.board(kit, b, ['STOCK YARDS', 'MONTANA CENTRAL RAILWAY'], { w: 5 }));

  // ---------------------------------------------------------------- fences
  const jackleg = (points) => {
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], [cx, cz] = points[i], long = Math.hypot(cx - ax, cz - az), n = Math.max(1, Math.round(long / 3.3)), ux = (cx - ax) / long, uz = (cz - az) / long;
      let last = null;
      for (let k = 0; k <= n; k++) {
        const x = ax + ((cx - ax) * k) / n, z = az + ((cz - az) * k) / n, y = kit.y(x, z), p = (side, h) => [x - uz * side, y + h, z + ux * side];
        for (const s of [-1, 1]) b.rod(0x8c7a60, p(s * 0.62, -0.1), p(-s * 0.32, 1.35), 0.06, F.boards, 6);
        kit.block(x, z, 1.2);
        if (last) for (const [side, h] of [[0.42, 0.35], [0.25, 0.68], [0.06, 1.0], [-0.1, 1.28]]) b.rod(0x97856a, last(side, h), p(side, h), 0.055, F.boards, 6);
        last = p;
      }
    }
  };
  jackleg([[-150, 48], [-128, 48], [-128, 68], [-148, 68], [-150, 48]]);
  jackleg([[-151, -9], [-122, -9]]);
  boards(kit, b, [[-44, 45], [-24.8, 45], [-24.8, 61.5], [-44, 61.5], [-44, 45]], { h: 1.6 });
  kit.fence([[77.5, 60.6], [77, 44.6], [84.6, 44.2]], { style: 'picket', height: 0.95, color: 0xe6e0d0 });
  kit.fence([[88, 44.2], [96, 45.4], [94.6, 58], [77.5, 60.6]], { style: 'picket', height: 0.95, color: 0xe6e0d0 });
  kit.fence([[105.6, -34], [118.4, -34], [118.4, -24.4], [113.4, -24.4]], { style: 'picket', height: 0.9, color: 0xcfc6b2 });
  kit.fence([[111.4, -24.4], [105.6, -24.4], [105.6, -34]], { style: 'picket', height: 0.9, color: 0xcfc6b2 });
  work(112.4, -24.2, 0, () => { for (const s of [-1, 1]) b.box(0x6d5a43, [s * 1.1, 1.3, 0], [0.16, 2.9, 0.16], F.boards); b.box(0x6d5a43, [0, 2.7, 0], [2.7, 0.4, 0.1], F.boards); kit.sign(b, 'BOOT HILL', [0, 2.7, 0.06], [1.9, 0.3], { ink: '#efe3c4', back: 'none' }); });

  // ---------------------------------------------------------------- signs and crossings
  work(-47.4, 36.6, 0.5, () => prop.board(kit, b, ['COPPER BLUFF', 'ELEVATION 4012 FT', 'POPULATION 611'], { w: 3.6 }));
  work(-131.5, 27.6, 1.2, () => prop.board(kit, b, ['LAZY K RANCH'], { w: 3 }));
  for (const [x, z, t] of [[116.4, 27.6, PI / 2], [125.6, 34.2, -PI / 2], [-110.6, 34, -PI / 2], [-119.6, 27.6, PI / 2]]) work(x, z, t + PI, () => prop.crossing(kit, b));
  work(29.6, 48.5, 0.2, () => prop.flagpole(kit, b, 9.5));

  lap('yard, pens, fences');
  // ---------------------------------------------------------------- people, horses and wagons
  streetLife(kit, life, town3);
  rangeLife(kit, range, out);
  for (const [x, z, turn, color] of [[74.5, 30.6, -PI / 2, 0x4a2f20], [-36, 29.4, PI / 2, 0x8f6a45], [13.2, 35.4, 0.7, 0x2f2420]]) kit.put('rider', { x, z, turn, color });
  for (const [x, z, turn, color] of [[53.6, 28, 0.5, 0x4a6b5a], [21, 37.4, 0.3, 0xb0693f], [-18, 37.2, 0.2, 0x6b4a78]]) kit.put('lady', { x, z, turn, color });

  lap('people');
  // ---------------------------------------------------------------- everything on the move
  const free = kit.batch('On the move'), run = Array.from({ length: 80 }, (_, i) => [112 - i * 2, 98]);
  race(kit, free, run.map(([x, z]) => [x, kit.y(x, z) + 0.02, z]));
  run.forEach(([x, z]) => kit.block(x, z, 1.7));
  const bend = (points) => kit.path(points, 1).points.map((p) => [p.x, p.z]);
  tumbleweeds(kit, free, [
    [[-46, 39.4], [-26, 38.8], [-12, 40.8], [2, 39.2], [18, 41], [36, 40.2], [58, 41.2], [70, 39]],
    [[6, 41.6], [16, 35.2], [24, 31.4], [38, 33.6], [56, 32.6], [66, 31.2], [71, 31.6], [76, 33.4], [86, 33], [95, 31]],
    [[-44, 33.4], [-32, 32.6], [-20, 31], [-12, 32.8], [2, 29.8], [10, 34.4], [20, 34.8], [33, 34.8]],
    [[64, 38.6], [76, 40.6], [88, 40], [98, 37.4], [108, 38]],
  ].map(bend));
  // Gusts lift the dust of the street.
  for (const [x, z] of [[-40, 32], [-24, 31.6], [-8, 30.4], [6, 34], [20, 31.6], [34, 32.6], [50, 32.2], [70, 32], [86, 32], [-104, 31]]) kit.smoke([x, kit.y(x, z) + 0.1, z], { size: 1.5, height: 1.1, drift: 9, seconds: 6, puffs: 34, gusts: 1, color: 0xead8b4 });
  hawks(kit, free, [[30, 34, 10, 44, 34], [20, 40, 4, 38, 30], [-60, 33, 20, 38, 36]]);
  { const f = [-97.5, kit.y(-97.5, 51.5), 51.5]; kit.sparks([f[0], f[1] + 0.5, f[2]], { amount: 10 }); kit.smoke([f[0], f[1] + 1.1, f[2]], { size: 0.5, height: 4.6, drift: 2.4, puffs: 20 }); }
  // Herefords in the pens, on the trail and out on the grass
  const r = kit.random(31), herd = [[], [], [], []];
  const cattle = (x, z, turn) => { herd[Math.floor(r() * 4)].push({ x, z, turn, size: 0.9 + r() * 0.16 }); kit.block(x, z, 1.4); };
  for (const [x0, x1] of [[66, 77], [80, 91], [94, 105.4]]) for (let i = 0; i < 11; i++) cattle(x0 + ((i % 4) + 0.3 + r() * 0.5) * ((x1 - x0) / 4), -66.6 + Math.floor(i / 4) * 4 + r() * 1.6, r() * 6.28);
  for (const [x, z] of [[78, -78], [86, -75.4], [80.5, -71.6], [84.8, -71.4], [72, -71.5], [97, -71.7]]) cattle(x, z, x === 78 || x === 86 ? PI : r() * 6);
  for (let i = 0; i < 40; i++) {
    const s = (0.34 + (0.5 * (i + r())) / 40) * east.length, q = 0.5;
    const p = east.points[Math.min(east.points.length - 2, Math.floor((s / east.length) * east.points.length))], side = (r() - 0.5) * 9.5;
    cattle(p.x - p.dz * side + (r() - q), p.z + p.dx * side + (r() - q), Math.atan2(p.dx, p.dz) + (r() - 0.5) * 0.6);
  }
  for (const [x, z] of [[133, 57], [139.6, 58.4], [142, 51], [131, 49], [128.6, 43.5], [146.4, 46.5], [-146, -20], [-138, -17], [-131, -23], [-127, -15], [-142, -27]]) cattle(x, z, r() * 6.28);
  const coats = [[0x7c3f22, false], [0x5a2f1c, true], [0x8f5a34, true], [0x3b2a20, false]];
  coats.forEach(([coat, graze], i) => kit.repeat(`Cattle ${i + 1}`, herd[i], (h) => steer(kit, h, { coat, graze })));

  // ---------------------------------------------------------------- telegraph
  const poles = [[-167, -20], [-167, 8], [-167, 36], [-165.6, 62], [-155.4, 83], [-137, 96.4], [-112, 99.9], [-85, 100], [-58, 100], [-31, 100], [-4, 100], [23, 100], [50, 100], [77, 100], [104, 100], [130, 98.4], [151, 87], [164, 68], [167.3, 42], [167.3, 15], [167.3, -12], [167.3, -39]];
  const wired = poles.map(([x, z], i) => { const p = poles[Math.max(0, i - 1)], q = poles[Math.min(poles.length - 1, i + 1)]; return { x, z, y: kit.y(x, z), turn: Math.atan2(-(q[1] - p[1]), q[0] - p[0]) }; });
  kit.repeat('Telegraph poles', wired, (p) => {
    p.cyl(0x5f4c3a, [0, 3.2, 0], 0.13, 6.9, 'y', F.boards, 8, 0.09);
    for (const y of [6.1, 5.5]) {
      p.box(0x5f4c3a, [0.02, y, 0], [0.1, 0.12, 1.7], F.boards);
      for (const z of [-0.75, -0.35, 0.35, 0.75]) p.cyl(0x7fa79a, [0.02, y + 0.13, z], 0.045, 0.14, 'y', F.enamel, 7, 0.03);
    }
  });
  const wires = kit.batch('Telegraph wires');
  for (let i = 1; i < wired.length; i++)
    for (const [side, h] of [[-0.75, 6.32], [0.75, 6.32], [-0.35, 5.72], [0.35, 5.72]]) {
      const end = (w) => [w.x + Math.sin(w.turn) * side, w.y + h, w.z + Math.cos(w.turn) * side], p = end(wired[i - 1]), q = end(wired[i]);
      wires.pipe(0x2b2a28, [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.55, (p[2] + q[2]) / 2], q], 0.016, F.matte);
    }
  wired.forEach((p) => kit.block(p.x, p.z, 1.5));

  // ---------------------------------------------------------------- waterfall
  const fall = kit.batch('Waterfall'), cliff = [];
  for (let i = 0; i < 74; i++) {
    const y = -1.5 + Math.floor(i / 11) * 1.55, x = -101 + ((i % 11) - 5) * 2 + (r() - 0.5) * 1.3, near = Math.abs(x + 101) < 2.6;
    cliff.push({ x: near && y > 6 ? -101 + (x < -101 ? -3.1 : 3.1) : x, y: y - 0.6, z: -103.4 + (8 - y) * 0.3 - (near ? 1.2 : 0) + Math.abs(x + 101) * 0.22 + r() * 0.5, turn: r() * 6, size: 1.35 + r() * 0.75 });
  }
  kit.rocks(cliff, 0x7b7165);
  const foam = kit.material({ roughness: 0.35, dress: { color: 'float s = kNoise(vec2(kPos.x * 7., kPos.y * 1.1 + kPos.z + kTime * 3.2)); diffuseColor.rgb = mix(vec3(.3, .47, .5), vec3(.92, .96, .97), smoothstep(.25, .7, s + .25 * kNoise(vec2(kPos.x * 19., kPos.y * 3. + kTime * 6.))));' } });
  const sheet = [[8.9, -104.2, 1.5], [8.7, -102.7, 1.6], [5.6, -102, 1.8], [5.2, -101, 2.1], [1.9, -100, 2.0], [1.5, -99.1, 2.4], [-0.55, -98.2, 2.6]];
  fall.add(kit.loft(sheet.map(([y, z, w]) => [...Array.from({ length: 9 }, (_, i) => [-101 + (i / 8 - 0.5) * 2 * w, y + 0.12 * Math.sin(i * 2.1), z + 0.14 * Math.cos(i * 1.7)]), ...Array.from({ length: 9 }, (_, i) => [-101 + (0.5 - i / 8) * 2 * w, y - 0.35, z - 0.25])]), 0xffffff), 0xffffff, [0, 0, 0], [1, 1, 1], foam);

  // A prospector with his pan, where the creek leaves the canyon
  const bank = (z, side) => { let x = land.creek.near(-68, z).distance >= 0 ? -70 : -70; for (let i = 0; i < 60; i++) { if (kit.y(x, z) > -0.45 && shore(x, z) > 3) break; x += side * 0.4; } return x; };
  const bx = bank(83.5, -1);
  out(bx, 83.5, 1.4, () => { cowboy(kit, range, { shirt: 0xa8483a, vest: 0, hat: 0x7a6a50, beard: 0xc9c0ae, hair: 0xc9c0ae, left: 'hold', right: 'hold', gun: false }); range.cyl(0x5f5a52, [0, 1.12, 0.36], 0.2, 0.07, 'y', F.steel, 14, 0.26); });
  out(bx - 5.4, 82.4, 0.7, () => prop.tent(kit, range));

  // ---------------------------------------------------------------- lamps
  const glass = kit.glow(0xffb765, 3.4, 0.3);
  const lamps = [[-29, 36.9], [-6, 36.9], [15, 36.9], [44, 36.9], [66, 36.9], [88, 36.9], [-15.6, 25], [27.6, 25.2], [57, 25.2]].map(([x, z]) => ({ x, z, y: kit.y(x, z), turn: z > 30 ? PI / 2 : -PI / 2 }));
  for (const [a, i] of [[-20, 5.4], [-13, 5.4], [13, 5.4], [20, 5.4]]) { const p = deck.at(a, i); lamps.push({ x: p.x, z: p.z, y: floor, turn: deck.toTrack - PI / 2 }); }
  kit.repeat('Oil lamps', lamps, (l) => prop.lampPost(kit, l, glass));
  for (const l of lamps) { kit.lamp([l.x + Math.cos(l.turn) * 0.4, l.y + 2.8, l.z - Math.sin(l.turn) * 0.4], { color: 0xffb468 }); kit.block(l.x, l.z, 1.2); }
  for (const [x, y, z] of [[1.3, 10.1, 22.8], [5.7, 10.1, 22.8], [3.5, 13.4, 23], [33, 10.1, 22.8], [39.4, 10.1, 22.8], [19.7, 9.8, 23], [-11.3, 9.8, 22.6], [-39, 10, 23.4], [98.6, 10, 21], [-139, 5.2, 41], [-2.6, 5, -26], [-97.5, 8, 51.5], [40, 10.4, 63.6], [49, 10.4, 63.6]]) kit.lamp([x, y, z], { color: 0xffb468 });

  // ---------------------------------------------------------------- hay, garden, stones
  const straw = kit.material({ roughness: 1, dress: { color: 'diffuseColor.rgb *= .66 + .5 * kNoise(vec2(kPos.x * 3. + kPos.z * 5., kPos.y * 9.)); diffuseColor.rgb *= 1. - .3 * kNoise(vec2(kPos.x * 26., kPos.y * 30. + kPos.z * 18.)) * kSeen(.04);' } });
  for (const [x, z, t] of [[-134, -32, 0.3], [-126, -28, 1.1], [-119.5, -20, 0.6], [-149.5, 13, 1.5]]) work(x, z, t, () => {
    const ring = (y, w, l) => Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * kit.TAU, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.6 * l, y, Math.sign(s) * Math.abs(s) ** 0.7 * w]; });
    b.add(kit.loft([ring(-0.2, 1.75, 3), ring(1, 1.95, 3.2), ring(2, 1.6, 2.9), ring(2.8, 0.9, 2.3), ring(3.05, 0.2, 1.5)], 0xffffff), 0xb99c58, [0, 0, 0], [1, 1, 1], straw);
  });
  for (let i = 0; i < 5; i++) for (let k = 0; k < 9; k++) {
    const x = 79.4 + k * 0.62, z = 55.4 + i * 0.85, y = kit.y(x, z);
    b.ball([0x5f7a3a, 0x7f9a4a, 0x4f6b34, 0x8aa05a, 0x6a7f3c][i], [x, y + 0.12, z], [0.2, 0.16, 0.18], F.matte);
    if (i % 2) b.stone(i > 2 ? 0xc2662c : 0xb33a2c, [x + 0.12, y + 0.2, z + 0.1], [0.07, 0.07, 0.07], F.matte);
  }
  kit.block(82, 57, 4);

  lap('cattle, telegraph, fall, lamps, hay');
  // ---------------------------------------------------------------- trees, sage, rocks and grass
  const inTown = (x, z) => bluff(x, z) < -3 && x > -52;
  const yard = (x, z) => x > -72 && x < 66 && z > -90 && z < -22 && mountain(x, z) < 1.2;
  const penned = (x, z) => x > 58 && x < 109 && z < -41 && z > -82;
  // Highest treetop that keeps the pens in sight from behind the table
  const low = (x, z) => (z < -80 && x > 52 && x < 108 ? 26 - 0.58 * (z + 120.8) : 99);
  const pine = (x, z, { y, slope }) => {
    if (inTown(x, z) || yard(x, z) || penned(x, z) || slope > (z < -84 ? 2.6 : 1.4) || y < 0.4 || y > 34) return false;
    const h = mountain(x, z);
    if (low(x, z) - y < 3) return false;
    if (h > 1.4) return smooth(33, 15, y) * (0.4 + 0.6 * smooth(0.34, 0.6, noise(x * 0.07 + 3, z * 0.07)));
    return z < -20 && bluff(x, z) > 6 && noise(x * 0.08 + 3, z * 0.08) > 0.62 && 0.4;
  };
  const greens = [0x35482f, 0x3d5234, 0x2f4230, 0x465a38, 0x51603c];
  kit.trees(kit.scatter(1900, { gap: 2.1, seed: 3, where: pine }).map((s, i) => ({ ...s, kind: 'spruce', h: Math.min(low(s.x, s.z) - s.y, 5.5 + s.size * 6.5), color: greens[i % 5] })));
  lap('pines');
  if (late()) return;
  // Lone ponderosas on the bluff side and along the edges
  kit.trees(kit.scatter(130, { gap: 6, seed: 14, where: (x, z, { y, slope }) => !inTown(x, z) && !yard(x, z) && !penned(x, z) && mountain(x, z) < 1 && y > 1.2 && slope < 0.8 && (Math.abs(x) > 122 || z < -12) && noise(x * 0.05 - 4, z * 0.05) > 0.5 && 0.5 }).map((s, i) => ({ ...s, kind: 'spruce', h: 6 + s.size * 5, color: greens[(i + 2) % 5] })));
  lap('ponderosas');
  if (late()) return;
  // Cottonwoods and willows by the creek, a few for shade in town
  kit.trees(kit.scatter(170, { gap: 3.4, seed: 5, clear: 4.5, where: (x, z, { y, slope }) => { const d = shore(x, z); return d > 8.6 && d < 20 && y > -0.1 && slope < 0.75 && (z > 72 || z < -14) && 0.75; } }).map((s, i) => ({ ...s, kind: s.size > 0.45 ? 'broadleaf' : 'bush', h: s.size > 0.45 ? 5 + s.size * 4 : 1.2 + s.size * 1.6, color: [0x6c7f42, 0x7d8b48, 0x5f7440, 0x8c9450][i % 4] })));
  kit.trees([[88.5, 21, 7.2], [106, 17, 6.6], [72, 9.4, 6.8], [72.4, 43.8, 7.4], [98.6, 50.6, 6.6], [-19.4, 49, 6.8], [-15.6, 57, 6.2], [-49, 18, 6.4], [70.6, 50, 6.2], [-131.6, 42.4, 7.2], [-148.6, 41.4, 6.4], [-49.6, 41, 6]].map(([x, z, h], i) => ({ x, z, kind: 'broadleaf', h, color: [0x6c7f42, 0x7d8b48, 0x5f7440][i % 3] })));

  lap('cottonwoods');
  if (late()) return;
  const open = (x, z, { y, slope }) => !inTown(x, z) && !yard(x, z) && !penned(x, z) && !field(x, z) && y > 0.5 && slope < 0.7 && mountain(x, z) < 2;
  kit.trees(kit.scatter(1500, { gap: 1.3, seed: 8, clear: 2.8, where: (x, z, l) => open(x, z, l) && smooth(0.3, 0.7, noise(x * 0.09 + 2, z * 0.09)) }).map((s, i) => ({ ...s, kind: 'shrub', h: 0.45 + s.size * 0.6, w: 0.6 + s.size * 0.8, color: [0x8b9378, 0x7d8a70, 0x969a7c, 0x74805f][i % 4] })));
  kit.trees(kit.scatter(90, { gap: 2.4, seed: 18, where: (x, z) => inTown(x, z) && (z > 38 || z < 8) && 0.6 }).map((s, i) => ({ ...s, kind: s.size > 0.7 ? 'bush' : 'shrub', h: 0.5 + s.size * 0.8, color: [0x7d8a5c, 0x6c7f42, 0x8b9378][i % 3] })));

  lap('sage');
  if (late()) return;
  const stones = kit.scatter(420, { seed: 4, gap: 0.8, clear: 2.8, where: (x, z, { y, slope }) => { const d = shore(x, z); return (d < 13 && y > -1.6 && 0.75) || (mountain(x, z) > 3 && y < 15 && 0.4) || (open(x, z, { y, slope }) && noise(x * 0.16, z * 0.16) > 0.76 && 0.4); } });
  kit.rocks(stones.map((s) => ({ ...s, size: 0.25 + s.size ** 2 * (mountain(s.x, s.z) > 3 ? 1.7 : 1.05) })), 0x8a8071);

  lap('rocks');
  if (late()) return;
  const bloom = kit.scatter(420, { seed: 23, gap: 0.6, clear: 2.4, where: (x, z, l) => open(x, z, l) && noise(x * 0.12 + 9, z * 0.12) > 0.66 && 0.9 });
  [[0x7a6bb0, 0], [0xd9b23f, 1]].forEach(([color, k]) => kit.repeat(k ? 'Balsamroot' : 'Lupine', bloom.filter((_, i) => i % 2 === k).map((s) => ({ x: s.x, z: s.z, turn: s.turn, size: 0.8 + s.size * 0.5 })), (f) => {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05, q = 0.2 + (i % 2) * 0.14, x = Math.cos(a) * q, z = Math.sin(a) * q;
      f.rod(0x66733b, [x * 0.5, 0, z * 0.5], [x, 0.36, z], 0.012, F.matte, 3);
      if (k) f.cyl(color, [x, 0.38, z], 0.075, 0.03, 'y', F.matte, 7);
      else f.cyl(color, [x, 0.42, z], 0.05, 0.24, 'y', F.matte, 5, 0.012);
    }
  }));
  // Pronghorn between the ramp and the main line, and below the bluff
  const deer = [[], []];
  [[-28, 84.6], [-25.4, 86.2], [-23.2, 84], [-30.4, 87.2], [-20, 86.8], [-12, 83.6], [-26.8, 82.4], [124, -14], [127.4, -10.6], [122.8, -8.4], [-126, 78], [-122.6, 80.8]].forEach(([x, z], i) => deer[i % 2].push({ x, z, turn: i * 2.3, size: 1.12 }));
  deer.forEach((spots, i) => kit.repeat(`Pronghorn ${i + 1}`, spots, (p) => pronghorn(kit, p, { graze: !!i })));
  // Rail fence round the fields, ripe wheat inside
  jackleg([[125.6, 60], [150.4, 60]]);
  jackleg([[125.6, 60], [125.6, 81.6]]);
  const wheat = [[], []];
  for (let x = 126.8; x < 150; x += 0.55) for (let z = 61.3; z < 70.8; z += 0.6) if (field(x, z)) wheat[r() > 0.5 ? 1 : 0].push({ x: x + (r() - 0.5) * 0.3, z: z + (r() - 0.5) * 0.3, turn: r() * 6, size: 0.8 + r() * 0.3 });
  wheat.forEach((spots, k) => kit.repeat(`Wheat ${k + 1}`, spots, (w) => { for (let i = 0; i < 7; i++) { const a = i * 0.9, q = 0.1 + (i % 3) * 0.1; w.cyl(k ? 0xd2ab4e : 0xc29a40, [Math.cos(a) * q, 0.5, Math.sin(a) * q], 0.022, 1.05, 'y', F.matte, 3, 0.045); } }));
  lap('flowers');
  if (late()) return;
  // Bunchgrass, each tuft in the color of the land it grows on
  const T = kit.T, leaf = kit.material({ roughness: 1 });
  const tuft = (seed, count) => {
    const q = kit.random(seed), pos = [], up = [];
    for (let i = 0; i < count; i++) {
      const a = q() * kit.TAU, c = Math.cos(a), s = Math.sin(a), at = q() * 0.2, w = 0.014 + q() * 0.014, h = 0.45 + q() * 0.55, out = 0.1 + q() * 0.42;
      const p = (d, y, k) => [c * (at + d) - s * w * k, y, s * (at + d) + c * w * k];
      const [m0, m1, top] = [p(0, -0.05, -1), p(0, -0.05, 1), p(out, h, 0)];
      for (const v of [m0, m1, top, m1, m0, top]) { pos.push(...v); up.push(0, 1, 0); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(up, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
    return g;
  };
  const tufts = [[], [], []];
  kit.scatter(17000, { gap: 0.32, clear: 2.3, seed: 77, where: (x, z, { y, slope }) => z > -46 && y > 0.1 && slope < 0.9 && !yard(x, z) && !penned(x, z) && !field(x, z) && (inTown(x, z) ? (z > 39 || z < 6) && 0.25 : 0.12 + 0.88 * smooth(0.42, 0.66, noise(x * 0.2, z * 0.2))) }).forEach((s, i) => {
    const c = land.color(s.x, s.z, { y: s.y, slope: s.slope, rail: s.rail });
    tufts[i % 3].push({ ...s, size: 0.3 + s.size * 0.36, color: blend(c, [0xd0b46a, 0xa3a262, 0xc2a662][i % 3], 0.5) });
  });
  tufts.forEach((spots, i) => kit.repeat(`Bunchgrass ${i + 1}`, spots, (g) => g.add(tuft(i + 5, 17), 0xffffff, [0, 0, 0], [1, 1, 1], leaf)));
  lap('bunchgrass');
  console.log('routes', JSON.stringify(kit.track.routes.map((q) => [q.id, Math.round(q.length), q.closed])), 'platform', floor, JSON.stringify(house), 'prospector', bx);
}
