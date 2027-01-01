import { themeTokens, type Project, type Theme } from './format.ts';

// The open ground that the models of a layout stand on, from its lit middle to its dark edge, and
// quiet lettering that can be read on all of it.
export type Ground = Record<'g0' | 'g1' | 'g2' | 'quiet', string>;
const grounds: Record<string, Ground> = {
  kyoto: { g0: '#5272b4', g1: '#3a5797', g2: '#22396b', quiet: '#b6c1da' },
  falkenried: { g0: '#6d9470', g1: '#47704f', g2: '#1f4530', quiet: '#c0d0b8' },
  lapland: { g0: '#6588ae', g1: '#3c5f87', g2: '#19365a', quiet: '#b3c3d5' },
  // Red models would vanish on the red of the Rhaetian Railway. They stand on slate.
  bernina: { g0: '#8194a0', g1: '#516470', g2: '#2f3e48', quiet: '#c0cad0' },
  montana: { g0: '#a37c5d', g1: '#7b5a41', g2: '#4b2f1f', quiet: '#d6c7ba' },
};

type Color = [number, number, number];
const read = (text: string): Color | undefined => {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(text.trim())?.[1];
  if (!hex) return;
  const long = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  return [0, 2, 4].map((i) => parseInt(long.slice(i, i + 2), 16)) as Color;
};
const write = (c: Color) => '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
const mix = (a: Color, b: Color, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Color;
const light = (c: Color) => {
  const [r, g, b] = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => {
  const [x, y] = [a, b].map((c) => light(read(c) ?? [0, 0, 0])).sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
// An owner's layout has any colors. Take the ground from its bar, as dark as its lettering needs.
export function groundOf({ body, ink }: Pick<Theme, 'body' | 'ink'>): Ground {
  const letter = read(ink) ?? [240, 240, 240];
  let deep = read(body) ?? [34, 48, 56];
  const dark: Color = light(letter) > 0.3 ? [0, 0, 0] : [255, 255, 255];
  for (let i = 0; i < 30 && contrast(write(letter), write(deep)) < 9; i++) deep = mix(deep, dark, 0.08);
  const lit = (t: number, least: number) => {
    for (; t > 0; t -= 0.02) {
      const color = write(mix(deep, [226, 230, 232], t));
      if (contrast(write(letter), color) >= least) return color;
    }
    return write(deep);
  };
  return { g0: lit(0.4, 3), g1: lit(0.2, 5), g2: write(deep), quiet: write(mix(letter, deep, 0.22)) };
}

// Only the app supplies CSS names. Older copies may also contain tokens we don't use.
export function themeWithDefaults(theme: Partial<Theme> | undefined, fallback: Theme): Theme {
  const result = {} as Theme;
  for (const key of themeTokens) {
    const color = theme?.[key];
    result[key] = typeof color === 'string' && /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(color) ? color : fallback[key];
  }
  return result;
}

// The name of the track stands on the ground of its plan, which is light for some layouts.
const title = ({ ink, 'case-1': lit, 'case-2': ground, 'case-3': edge }: Theme) =>
  contrast('#15181c', ground) > contrast(ink, ground) ? { title: '#15181c', glow: lit } : { title: ink, glow: edge };

const rule = (selector: string, theme: Theme, ground: Ground) =>
  selector +
  '{' +
  Object.entries({ ...theme, ...ground, ...title(theme) })
    .map(([token, value]) => `--${token}:${value}`)
    .join(';') +
  '}';

// Each layout colors its own page, and its own coach on the start page.
let sheet: HTMLStyleElement | undefined;
export function installThemes(projects: Iterable<Project>, fallback: Theme) {
  if (!sheet) document.head.prepend((sheet = document.createElement('style')));
  const all = [...projects].map(({ id, from, theme }) => {
    const colors = themeWithDefaults(theme, fallback);
    return { id, theme: colors, ground: grounds[from ?? id] ?? groundOf(colors), original: theme };
  });
  sheet.textContent =
    rule(':root', fallback, all.find((p) => p.original === fallback)?.ground ?? groundOf(fallback)) +
    all.map(({ id, theme, ground }) => rule(`[data-livery='${id}']`, theme, ground)).join('');
}
