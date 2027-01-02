import { PI, ONE, O, hexa, sandbags } from './shapes.js';
import { skins } from './ruin.js';

// The engine depot. Its turntable and its tracks belong to the railway, so engines drive in and out
// of the shed. The scenery adds the brick shed around them, and what the crews need outside.
export const BOMBED = 7;

export function depot(kit) {
  const table = kit.turntable('shed'), S = skins(kit, { soot: 0.7, seed: 3 }), f = kit.finish;
  // Tarred felt in rings around the pivot
  const tar = kit.material({
    roughness: 0.85,
    dress: {
      uniforms: { hubX: table.x, hubZ: table.z },
      color: `vec2 c=kPos.xz-vec2(hubX,hubZ); float r=length(c)*1.5, a=atan(c.y,c.x)*length(c)*.7;
        float row=floor(r), sheet=kHash(vec2(floor(a+.5*row),row));
        diffuseColor.rgb*=mix(1.,.74+.45*sheet,kSeen(.35))*mix(1.,.62+.38*smoothstep(0.,.14,fract(r)),kSeen(.2))*(.7+.42*kFbm(kPos.xz*.4));`,
      normal: 'normal=kBump(normal,smoothstep(0.,.1,fract(length(kPos.xz-vec2(hubX,hubZ))*1.5))*.03*kSeen(.2),1.);',
    },
  });
  const stalls = kit.roundhouse('shed', {
    tracks: [4, 5, 6, 7, 8], roof: 'ridge', roofSkin: tar, roofColor: 0x4b4744, walls: 0x7d4a37, wallSkin: S.brick,
    base: 0x7d776c, trim: 0x8b8579, doorColor: 0x3c4a3e, frames: 0xb9b19c, floor: 0x5d574f, roofless: [BOMBED],
  });
  rafters(kit, table, stalls);
  bombed(kit, table, stalls.find((s) => s.number === BOMBED), S, tar);
  yard(kit, table, S);
  const end = stalls[stalls.length - 1];
  const p = table.at(0, 0), b = kit.batch('Depot sign');
  // On the outer wall that people see from the front of the table
  b.stamp([p.x, table.y, p.z], -(table.tracks.find((t) => t.number === 4).angle - PI / 30), () => {
    kit.sign(b, 'BETRIEBSWERK FALKENRIED', [32.6, 4.75, -0.3], [8.4, 0.62], { ink: '#d8d2bd', back: '#26302c', turn: PI });
  });
  return end;
}

// The bomb went through the fourth stall. Its track is clear again.
function bombed(kit, table, stall, S, tar) {
  const b = kit.batch('Bombed stall'), r = kit.random(8), T = Math.tan(PI / 30), wood = 0x4d3a2a;
  b.stamp([table.x, table.y, table.z], stall.turn, () => {
    for (let x = stall.front; x < stall.back; x += 1.7) {
      const y = stall.roof(x) - 0.3, w = x * T, cut = 0.25 + r() * 0.75;
      b.rod(wood, [x, y, -w], [x + (r() - 0.5) * 0.7, Math.max(5.2, y - (1 - cut) * 1.3), -w + 2 * w * cut], 0.1, S.wood, 5);
      if (r() > 0.55) b.rod(wood, [x + 0.5, y, w], [x + 0.2, Math.max(5.2, y - 0.6), w * (0.3 + r() * 0.4)], 0.09, S.wood, 5);
    }
    // Strips of the roof still hang on both neighbours.
    for (const s of [-1, 1])
      for (let x = stall.front - 0.6; x < stall.back; x += 1.15) {
        const x2 = x + 1.15, k = 0.72 - 0.5 * r() * Math.sin(((x - stall.front) / (stall.back - stall.front)) * PI) - 0.1, y = (q) => stall.roof(q);
        const t = [[x, y(x), s * x * T], [x2, y(x2), s * x2 * T], [x2, y(x2) - 0.05, s * x2 * T * k], [x, y(x) - 0.05, s * x * T * k]];
        const c = s > 0 ? t : t.reverse();
        b.add(hexa(kit, c, c.map(([a, h, z]) => [a, h - 0.14, z])), 0x4b4744, O, ONE, tar);
      }
    // Bricks, plaster and burnt wood, shovelled away from the track
    for (const [x, s, long] of [[28.5, 1, 4.6], [31.5, -1, 5], [37.5, 1, 6], [40.4, -1, 4.4]])
      for (let i = 0; i < 190; i++) {
        const u = (r() + r() - 1) * long * 0.6, w = (x + u) * T, k = r() ** 1.6, q = 0.13 + r() * r() * 0.34, up = (1 - k) * (1 - Math.abs(u) / long) * 0.95;
        b.box([0x5f3527, 0x6d4435, 0x74503f, 0x857d70, 0x4b3d33, 0x59493c][i % 6], [x + u, -0.06 + up, s * (w - 0.25 - k * (w - 2.3))], [q * 1.5, q * 0.7, q], kit.finish.stone, [r() * 0.9, r() * 6, r() * 0.9]);
        if (i % 24 === 0) b.box(0x3a2d22, [x + u, 0.25 + up, s * (w - 0.6)], [1.6 + r() * 1.4, 0.13, 0.15], S.wood, [0, r() * 0.7 - 0.35, (r() - 0.5) * 0.7]);
      }
  });
}

function yard(kit, table, S) {
  const b = kit.batch('Depot yard'), { matte, satin, blackIron, steel, boards, warm } = kit.finish, r = kit.random(4), wood = 0x4d3a2a;
  const on = (deg, far, draw) => {
    const p = table.at(far, (deg * PI) / 180);
    b.stamp([p.x, kit.y(p.x, p.z), p.z], (-deg * PI) / 180, draw);
  };
  const lamp = () => {
    b.cyl(0x23302c, [0, 0.25, 0], 0.16, 0.5, 'y', blackIron, 10, 0.1);
    b.cyl(0x23302c, [0, 2.7, 0], 0.07, 5.2, 'y', blackIron, 10, 0.05);
    b.cyl(0x23302c, [0, 5.5, 0], 0.34, 0.18, 'y', blackIron, 14, 0.07);
    b.ball(0xffffff, [0, 5.33, 0], [0.15, 0.13, 0.15], warm);
  };
  for (const [deg, far] of [[34, 16.4], [92, 16.6], [146, 17.4], [258, 18.6], [322, 16.8]]) on(deg, far, lamp);
  // Water crane between the two tracks in the open
  on(174, 26.5, () => {
    b.cyl(0x3d4a43, [0, 0.2, 0], 0.42, 0.4, 'y', blackIron, 16, 0.3);
    b.cyl(0x3d4a43, [0, 2.7, 0], 0.17, 5, 'y', blackIron, 14, 0.14);
    b.rod(0x3d4a43, [0, 5.15, 0], [2.9, 5.15, 0], 0.12, blackIron, 10);
    b.rod(0x3d4a43, [0, 5.9, 0], [2.3, 5.2, 0], 0.03, blackIron, 5);
    b.rod(0x3d4a43, [0, 5, 0], [0, 5.95, 0], 0.06, blackIron, 8);
    b.cyl(0x7a6d55, [2.9, 4.6, 0], 0.13, 1, 'y', matte, 12, 0.11);
  });
  // Coaling stage beside the first open track, with a small crane
  on(158.6, 31.5, () => {
    for (const z of [-1.9, 1.9]) b.box(wood, [0, 0.95, z], [13, 1.9, 0.16], boards);
    for (const x of [-6.5, -2.2, 2.2, 6.5]) b.box(wood, [x, 0.95, 0], [0.16, 1.9, 3.7], boards);
    for (const x of [-6.5, -4.3, -2.2, 0, 2.2, 4.3, 6.5]) for (const z of [-2.03, 2.03]) b.box(0x3f3024, [x, 1.05, z], [0.2, 2.1, 0.18], matte);
    for (const [x, h] of [[-4.4, 1.5], [0, 1.9], [4.4, 1.15]]) {
      b.ball(0x171718, [x, 0.35, 0], [2.05, h, 1.75], matte);
      for (let i = 0; i < 120; i++) {
        const u = r() * 2 - 1, v = r() * 2 - 1, up = h * Math.sqrt(Math.max(0, 1 - u * u * 0.85 - v * v * 0.85));
        b.stone(i % 3 ? 0x1a1a1b : 0x29292b, [x + u * 1.95, 0.38 + up, v * 1.65], [0.14 + r() * 0.13, 0.12, 0.17], matte, [r() * 6, r() * 6, 0]);
      }
    }
    b.cyl(0x4a4f4c, [8.6, 0.35, 0], 0.75, 0.7, 'y', blackIron, 18, 0.6);
    b.cyl(0x4a4f4c, [8.6, 2.9, 0], 0.16, 4.6, 'y', blackIron, 12);
    b.cyl(0x292d2e, [8.6, 1.48, 0], 0.25, 0.218, 'y', blackIron, 12);
    b.move({ does: 'swing', axis: 'y', at: [8.6, 0, 0], angle: 0.53, seconds: 21, start: 0.11 }, () => {
      for (const s of [-1, 1]) {
        b.rod(0x52554c, [8.6, 2.28, 0.22 * s], [5.2, 6.1, 0.13 * s], 0.1, blackIron, 5);
        b.rod(0x2b2b2b, [8.6, 5.2, 0], [5.2, 6.1, 0.13 * s], 0.03, blackIron, 5);
        b.cyl(0x6a612f, [5.2, 6.1, 0.084 * s], 0.173, 0.043, 'z', blackIron, 10);
        b.cyl(0x4a4f4c, [8.6, 1.83, 0.257 * s], 0.313, 0.075, 'z', blackIron, 12);
      }
      b.rod(0x383430, [8.6, 1.83, 0], [5.32, 6.19, 0], 0.02, blackIron, 5);
      b.cyl(0x292926, [8.6, 1.83, 0], 0.214, 0.43, 'z', blackIron, 12);
      b.move({ does: 'swing', axis: 'z', at: [5.064, 6.1, 0], seconds: 3.6, angle: 0.059 }, () => {
        b.rod(0x262724, [5.064, 6.1, 0], [5.064, 4.12, 0], 0.023, blackIron, 5);
        for (const s of [-1, 1])
          b.rod(0x3c3932, [5.064, 4.24, 0], [5.064, 3.71, 0.47 * s], 0.042, blackIron, 5);
        kit.turned(b, 0x56493a, [5.064, 3, 0], [[0, 0], [0, 0.395], [0.12, 0.405], [0.16, 0.433],
          [0.194, 0.407], [0.712, 0.46], [0.75, 0.49], [0.831, 0.49], [0.831, 0.416], [0.696, 0.41], [0.694, 0]], 'y', blackIron, 12);
        for (let i = 0; i < 15; i++) {
          const a = i * 2.4, radius = Math.sqrt(i / 15) * 0.35;
          b.stone(0x262526, [5.064 + Math.cos(a) * radius, 3.86 - radius * 0.24, Math.sin(a) * radius],
            [0.108, 0.12, 0.138], blackIron, [0.24, a, 0.53]);
        }
      });
    });
  });
  // Ash heap, wheel sets and drums
  on(136, 19.5, () => {
    b.ball(0x4c4945, [0, 0, 0], [2.4, 0.95, 1.5], matte);
    for (let i = 0; i < 40; i++) b.stone([0x55514c, 0x3a3835, 0x6a4a3a][i % 3], [(r() - 0.5) * 4.4, 0.3 + r() * 0.5, (r() - 0.5) * 2.6], [0.2, 0.14, 0.2], matte, [r(), r() * 6, 0]);
  });
  for (const [deg, far, turn] of [[272, 19, 0.2], [279, 19.6, 0.45]])
    on(deg, far, () => b.stamp([0, 0, 0], turn, () => {
      for (const z of [-0.75, 0.75]) {
        b.ring(0x8d8f8e, [0, 0.62, z], 0.57, 0.06, 'z', steel);
        for (let i = 0; i < 5; i++) { const a = (i / 5) * PI; b.rod(0x6e2418, [-0.52 * Math.cos(a), 0.62 - 0.52 * Math.sin(a), z], [0.52 * Math.cos(a), 0.62 + 0.52 * Math.sin(a), z], 0.04, satin, 5); }
      }
      b.rod(0x55524e, [0, 0.62, -0.85], [0, 0.62, 0.85], 0.09, steel, 10);
    }));
  for (const [deg, far, c] of [[290, 17.4, 0x3d4d58], [292.4, 17.2, 0x5b4a35], [291, 18.2, 0x3d4d58], [52, 17.2, 0x5b4a35], [54.4, 17.5, 0x3d4d58]]) on(deg, far, () => b.cyl(c, [0, 0.45, 0], 0.31, 0.9, 'y', satin, 16));
  for (const [deg, far, y] of [[45, 17.6, 0.35], [47.4, 17.9, 0.35], [46.2, 17.8, 1.02]]) on(deg, far, () => b.box(0x6f5a3c, [0, y, 0], [0.8, 0.66, 0.7], boards));
  // Sandbags towards the road
  const y = kit.y(table.x + 13, table.z + 14.5);
  b.stamp([0, y, 0], 0, () => sandbags(kit, b, [[table.x + 9, table.z + 17.6], [table.x + 12, table.z + 16.6], [table.x + 14.6, table.z + 14.4]], 4, 7));
}

// The reservoir is boarded over, held by iron straps and carried on
// corbels. A level indicator runs down the side facing the railway.
export function waterTower(kit, b, S) {
  const { blackIron: iron, satin, boards } = kit.finish;
  const dark = 0x343838, trim = 0x9d8e73;
  // Unwrap the bricks around the tower to keep their courses even.
  const drum = new kit.T.CylinderGeometry(1.8, 2.1, 6, 32, 1, true);
  const { uv } = drum.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 9);
  b.add(drum, 0xd3815f, [0, 3, 0], ONE, kit.finish.brick);
  kit.turned(b, 0x8b8579, O, [[-0.42, 2.26], [0.17, 2.26], [0.2, 2.18], [0.86, 2.18],
    [0.91, 2.2], [1.01, 2.08]], 'y', S.stone, 24);
  for (const a of [0, PI / 2, PI, -PI / 2]) b.stamp(O, a, () => {
    kit.window(b, [0, 3.4, 1.96], [0.7, 1.4], { panes: [2, 3], frame: trim });
    b.box(trim, [0, 2.67, 1.98], [0.97, 0.1, 0.29], S.stone);
    b.box(trim, [0, 4.12, 1.88], [0.93, 0.15, 0.32], S.stone);
  });
  kit.turned(b, trim, O, [[4.83, 1.854], [4.89, 1.946], [5.08, 1.946], [5.18, 1.865],
    [5.72, 2.29], [5.83, 2.33]], 'y', S.stone, 24);
  b.cyl(dark, [0, 5.94, 0], 2.77, 0.25, 'y', iron, 28);
  b.cyl(0x342d25, [0, 7.6, 0], 2.686, 3.2, 'y', boards, 48);
  for (let i = 0; i < 48; i++) b.stamp(O, i * PI / 24, () => {
    b.box([0x665342, 0x5c4b35, 0x755b43, 0x69543a, 0x59402b][i % 5], [0, 7.61, 2.67], [0.346, 3.2, 0.085], S.wood);
    if (i % 4) return;
    b.rod(0x624b33, [0, 4.9, 1.85], [0, 5.82, 2.64], 0.147, boards, 5);
    b.rod(dark, [0, 9.18, 2.96], [0, 10.64, 0.22], 0.043, iron, 4);
  });
  for (const h of [6.16, 6.56, 7.32, 8.29, 9.06]) {
    b.cyl(dark, [0, h, 0], 2.747, 0.085, 'y', iron, 48);
    for (const s of [-1, 1]) b.box(0x787462, [s * 2.74, h, 0], [0.073, 0.135, 0.265], satin);
  }
  kit.turned(b, 0x454947, O, [[9.13, 2.73], [9.13, 3.02], [9.23, 3.02], [10.64, 0.22],
    [10.69, 0.27], [10.78, 0.21], [10.8, 0]], 'y', iron, 24);
  b.cyl(dark, [0, 11.28, 0], 0.044, 1.04, 'y', iron, 7);
  b.stone(0xab8843, [0, 10.98, 0], [0.129, 0.138, 0.129], satin);
  b.box(0xcabf9d, [0, 7.63, -2.76], [0.294, 2.82, 0.048], satin);
  for (let i = 0; i < 21; i++)
    b.box(i % 5 ? dark : 0x8f392b, [0.031, 6.32 + i * 0.13, -2.79], [i % 5 ? 0.106 : 0.215, 0.038, 0.02], satin);
  b.box(0xaf4230, [0.195, 8.21, -2.814], [0.39, 0.127, 0.031], satin);
  b.rod(dark, [0.34, 8.21, -2.8], [0.34, 9.21, -2.8], 0.015, iron, 4);
  b.stamp(O, -0.75, () => {
    b.box(0x302b23, [0, 1.1, 2.04], [1.21, 2.2, 0.187], boards);
    for (let i = -3; i <= 3; i++) b.box(0x575442, [i * 0.145, 1.02, 2.14], [0.137, 2.02, 0.024], boards);
    for (const h of [0.44, 1.74]) b.box(dark, [0, h, 2.158], [1.1, 0.112, 0.042], iron);
  });
  // Suspended water spout.
  b.rod(dark, [0, 6.2, -2], [0, 5, -4.6], 0.12, iron, 10);
  b.rod(dark, [0, 5.05, -4.6], [0, 4.34, -4.6], 0.134, iron, 10);
  for (const h of [4.4, 4.94]) b.cyl(0x645e4d, [0, h, -4.6], 0.173, 0.097, 'y', satin, 10);
  b.rod(dark, [0, 5, -4.6], [0, 8, -2.6], 0.028, iron, 5);
}

// Tie beams, roof seams and the iron shoes that carry the smoke ducts.
function rafters(kit, table, stalls) {
  const b = kit.batch('Shed ironwork'), { blackIron: iron, matte } = kit.finish;
  for (const { number, turn, front, back, roof } of stalls) b.stamp([table.x, table.y, table.z], turn, () => {
    const rusty = 0x533e2c, edge = 0x3b4141;
    const span = (x) => x * Math.tan(PI / 30);
    const crest = front + (back - front) * 0.4;
    b.box(edge, [front - 0.75, roof(front - 0.7) - 0.11, 0], [0.13, 0.236, 2 * span(front - 0.7)], iron);
    if (number === BOMBED) return;
    for (const x of [front + 2.27, crest, back - 4.24]) {
      const h = roof(x) - 0.39, w = span(x) - 0.16;
      b.box(rusty, [x, h - 0.68, 0], [0.146, 0.14, 2 * w], iron);
      for (const side of [-1, 1]) {
        b.rod(edge, [x, h - 0.69, 0], [x, h, side * w], 0.056, iron, 5);
        b.rod(edge, [x, h - 0.69, side * w], [x, h, side * w / 2], 0.052, iron, 5);
      }
    }
    const duct = front + (back - front) * 0.24, high = roof(duct);
    for (const h of [0.49, 1.21, 1.94])
      b.cyl(0x68675f, [duct, high + h, 0], 0.382 - h * 0.03, 0.086, 'y', iron, 13);
    for (const s of [-1, 1]) {
      b.rod(edge, [duct, high + 1.69, 0], [duct + 0.8, roof(duct + 0.8), s * 1.1], 0.038, iron, 5);
      for (const [x0, x1] of [[front - 0.7, crest], [crest, back + 0.7]])
        b.rod(0x302d28, [x0, roof(x0) + 0.035, span(x0) * s], [x1, roof(x1) + 0.035, span(x1) * s], 0.056, matte, 5);
    }
    b.box(edge, [crest, roof(crest) + 0.053, 0], [0.48, 0.096, span(crest) * 2], iron);
  });
}
