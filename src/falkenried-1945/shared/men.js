import { soldier, sandbags } from './shapes.js';

// A soldier who runs along a path. Legs move with the distance
export function runner(kit, side, weapon = 'rifle') {
  const b = kit.batch('Runner'), f = kit.finish, us = side === 'us';
  const pants = us ? 0x62583c : 0x4c514b, shin = us ? 0x77704e : 0x1f1d1b, boot = us ? 0x4b3625 : 0x1f1d1b;
  b.move({ does: 'step', joint: 'body', by: [0, 0.03, 0], angle: 0.03 }, () => soldier(kit, b, { side, pose: 'run', weapon, legs: false }));
  for (const s of [1, -1]) {
    const x = 0.09 * s;
    b.move({ does: 'step', joint: 'hip', at: [x, 0.88, 0], side: s, angle: 0.62 }, () => {
      b.rod(pants, [x, 0.88, 0], [x, 0.47, 0.03], 0.088, f.matte, 7);
      b.move({ does: 'step', joint: 'knee', at: [x, 0.47, 0.03], side: s }, () => {
        b.rod(shin, [x, 0.47, 0.03], [x, 0.09, 0], 0.066, f.matte, 7);
        b.box(boot, [x, 0.05, 0.05], [0.1, 0.09, 0.27], f.matte);
      });
    });
  }
}
export function still(kit, o) {
  const b = kit.batch('Soldier');
  // Weight shifts a little, as when somebody aims
  b.move({ does: 'sway', at: [0, 0.1, 0], axis: 'y', angle: 0.05, seconds: 5 }, () => soldier(kit, b, { fire: true, ...o }));
}
export function nest(kit) {
  const b = kit.batch('Machine-gun nest'), f = kit.finish;
  sandbags(kit, b, [[-1.7, -0.7], [-1.6, 0.5], [-0.9, 1.3], [-0.3, 1.45]], 4, 2);
  sandbags(kit, b, [[0.35, 1.45], [0.95, 1.3], [1.6, 0.5], [1.7, -0.7]], 4, 5);
  sandbags(kit, b, [[-0.3, 1.45], [0.35, 1.45]], 3, 8);
  b.stamp([0, 0.28, 0.35], 0, () => soldier(kit, b, { side: 'de', pose: 'kneel', weapon: 'mg', fire: true }));
  b.stamp([0.75, 0, 0.1], -0.1, () => soldier(kit, b, { side: 'de', pose: 'kneel', weapon: 'none' }));
  b.box(0x57604c, [1.1, 0.18, -0.6], [0.5, 0.3, 0.25], f.matte);
  b.box(0x57604c, [-1.0, 0.18, -0.4], [0.5, 0.3, 0.25], f.matte, [0, 0.5, 0]);
  for (let i = 0; i < 14; i++) b.box(0x9a7b3c, [-0.5 + (i % 5) * 0.09, 0.03, 0.2 + Math.floor(i / 5) * 0.1], [0.03, 0.03, 0.07], f.metal, [0, i, 0]);
  for (let i = 0; i < 5; i++) b.box(0x5b4330, [-1.5 + i * 0.72, 0.03, -0.9], [0.66, 0.05, 0.5], f.boards, [0, 0.05 * i, 0]);
}
