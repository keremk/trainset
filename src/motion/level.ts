// How much of the scenery moves. Kept in this browser, like the choice of graphics.
export type Animation = 'auto' | 'off' | 'less' | 'full';
export const animations: readonly Animation[] = ['auto', 'off', 'less', 'full'];
const preference = 'layoutyard.animation';

export function animation(query: URLSearchParams): Animation {
  // For bookmarked views and comparisons
  const asked = query.get('motion') as Animation;
  if (animations.includes(asked)) return asked;
  try {
    const mode = localStorage.getItem(preference) as Animation;
    if (animations.includes(mode)) return mode;
  } catch { /* Storage is optional. */ }
  return 'auto';
}
export function remember(mode: Animation) {
  try {
    localStorage.setItem(preference, mode);
  } catch { /* Keep this choice for the current page. */ }
}
// The share of small things in the air, and whether anything moves at all. "slow" is how many
// steps Auto already gave up in the picture to keep up.
export function share(mode: Animation, calm: boolean, slow: number) {
  if (mode === 'off') return 0;
  if (mode === 'less') return 0.35;
  if (mode === 'full') return 1;
  return calm ? 0 : slow >= 3 ? 0.35 : slow === 2 ? 0.65 : 1;
}
