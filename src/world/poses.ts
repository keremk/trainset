import type { V } from '../render/kit.ts';
import type { Figure } from '../railway/figures.ts';

type Action = 'relaxed' | 'watch' | 'case' | 'lantern' | 'cane' | 'strap' | 'handbag' | 'newspaper';
export type Arm = { action: Action; shoulder: V; elbow: V; wrist: V };

// Keep the boot soles flat. The supporting ankle sits under the hip.
// The free leg bends at the knee, with the toe angled a little farther out.
export function legPose({ stance: [width, stagger, weight] }: Figure, side: number) {
  const free = Math.max(0, -side * weight);
  const x = width * side - weight * 0.059;
  const z = stagger * side;
  const knee = 0.52 * x + 0.048 * side;
  return { x, z, knee, bend: 0.055 * free, toe: side * (0.137 + 0.18 * free) };
}

// All poses face +Z. Local +X is the figure's left. The elbow sits behind
// the line from shoulder to wrist, including on a resting arm. Keep a
// little space for the hips on the arm that bears a case or lantern.
export function armPose(figure: Figure, side: number): Arm {
  const { model, prop, skirt } = figure;
  const right = side < 0;
  const carries = right && model !== 'master' && !skirt && prop !== 'newspaper';
  const shoulder: V = [(skirt ? 0.144 : 0.168) * side, carries ? 1.346 : 1.36, 0.004];
  const pose = (action: Action, elbow: V, wrist: V): Arm => ({ action, shoulder, elbow, wrist });
  if (prop === 'newspaper')
    return pose('newspaper', [side * 0.219, 1.073, 0.028], [side * 0.19, 1.103, 0.254]);
  if (skirt) return pose('handbag', [side * 0.192, 1.061, -0.018], [side * 0.144, 1.003, 0.192]);
  if (!right && model === 'master') return pose('watch', [0.212, 1.063, 0.033], [0.184, 1.18, 0.242]);
  if (!right && model === 'porter') return pose('strap', [0.216, 1.061, 0.014], [0.144, 1.208, 0.192]);
  if (right && prop === 'cane') return pose('cane', [-0.218, 1.078, 0.044], [-0.249, 0.946, 0.225]);
  if (carries) {
    const lamp = prop === 'lantern';
    return pose(
      lamp ? 'lantern' : 'case',
      [-0.232, 1.081, -0.008],
      [lamp ? -0.271 : -0.286, 0.855, 0.057],
    );
  }
  return pose(
    'relaxed',
    [side * 0.215, 1.09, -0.029],
    [side * 0.215, 0.851, model === 'master' ? 0.064 : prop === 'cane' ? 0.087 : 0.106],
  );
}
