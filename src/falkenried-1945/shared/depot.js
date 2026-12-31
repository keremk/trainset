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
        b.ball(i % 3 ? 0x1a1a1b : 0x29292b, [x + u * 1.95, 0.38 + up, v * 1.65], [0.14 + r() * 0.13, 0.12, 0.17], matte, [r() * 6, r() * 6, 0]);
      }
    }
    b.cyl(0x4a4f4c, [8.6, 0.35, 0], 0.75, 0.7, 'y', blackIron, 18, 0.6);
    b.cyl(0x4a4f4c, [8.6, 2.9, 0], 0.16, 4.6, 'y', blackIron, 12);
    b.rod(0x4a4f4c, [8.6, 2.6, 0], [5.2, 6.1, 0.1], 0.11, blackIron, 8);
    b.rod(0x2b2b2b, [8.6, 5.2, 0], [5.2, 6.1, 0.1], 0.03, blackIron, 5);
    b.rod(0x2b2b2b, [5.2, 6.1, 0.1], [5.2, 3.9, 0.1], 0.025, blackIron, 5);
    b.cyl(0x3a332c, [5.2, 3.5, 0.1], 0.45, 0.8, 'y', satin, 14, 0.36);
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
