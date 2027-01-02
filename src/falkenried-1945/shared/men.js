import { runningStep } from './running.js';
import { sandbags } from './shapes.js';
import { soldier } from './people.js';

export function runner(kit, side, weapon = 'rifle') {
  const b = kit.batch('Runner');
  b.move(runningStep('pelvis'), () => soldier(kit, b, { side, pose: 'run', weapon }));
}
export function still(kit, o) {
  soldier(kit, kit.batch('Soldier'), { fire: true, ...o });
}
export function nest(kit) {
  const b = kit.batch('Machine-gun nest'), f = kit.finish;
  sandbags(kit, b, [[-1.63, -0.7], [-1.57, 0.5], [-0.9, 1.3], [-0.3, 1.45]], 4, 2);
  sandbags(kit, b, [[0.35, 1.45], [0.95, 1.3], [1.57, 0.5], [1.63, -0.7]], 4, 5);
  sandbags(kit, b, [[-0.3, 1.45], [0.35, 1.45]], 3, 8);
  b.stamp([0, 0.28, 0.35], 0, () => soldier(kit, b, { side: 'de', pose: 'kneel', weapon: 'mg', fire: true }));
  b.stamp([0.75, 0, 0.1], -0.1, () => soldier(kit, b, { side: 'de', pose: 'kneel', weapon: 'none' }));
  b.box(0x57604c, [1.1, 0.18, -0.6], [0.5, 0.3, 0.25], f.matte);
  b.box(0x57604c, [-1.0, 0.18, -0.4], [0.5, 0.3, 0.25], f.matte, [0, 0.5, 0]);
  for (let i = 0; i < 14; i++) b.box(0x9a7b3c, [-0.5 + (i % 5) * 0.09, 0.03, 0.2 + Math.floor(i / 5) * 0.1], [0.03, 0.03, 0.07], f.metal, [0, i, 0]);
  for (let i = 0; i < 5; i++) b.box(0x5b4330, [-1.5 + i * 0.72, 0.03, -0.9], [0.66, 0.05, 0.5], f.boards, [0, 0.05 * i, 0]);
}
