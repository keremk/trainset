// A page's colors from the few that a design tool picks. Text always stays readable.
import type { Theme } from './format.ts';

type RGB = readonly [number, number, number];
const black = '#000000',
  white = '#ffffff';
export const isColor = (value: unknown): value is string =>
  typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as RGB;
const hex = (color: RGB) =>
  '#' +
  color
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
export const mix = (a: string, b: string, amount: number) => {
  const [p, q] = [rgb(a), rgb(b)];
  return hex(p.map((v, i) => v + (q[i] - v) * amount) as unknown as RGB);
};
export const number = (color: string) => parseInt(color.slice(1), 16);

const luminance = (color: string) => {
  const [r, g, b] = rgb(color).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contrast(a: string, b: string) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}
// Move a color towards white or black until it can be read on the given ground.
function readable(color: string, ground: string, ratio: number) {
  const end = contrast(white, ground) > contrast(black, ground) ? white : black;
  for (let i = 0; i <= 20; i++) {
    const next = mix(color, end, i / 20);
    if (contrast(next, ground) >= ratio) return next;
  }
  return end;
}

export interface Colors {
  // The bar across the top, and the buttons that matter most
  bar: string;
  accent: string;
  // Darkest color of the panels. Default: a dark shade of the bar.
  panel?: string;
  // Behind a bare table and a model on the workbench
  backdrop?: string;
}
export const plainColors: Colors = { bar: '#2f4a5c', accent: '#f0a335', backdrop: '#7f9aa8' };

export function themeOf(colors: Colors): Theme {
  const { bar, accent } = colors;
  let panel = colors.panel ?? mix(bar, black, 0.8);
  // Panels carry light text, so they have to stay dark.
  for (let i = 0; i < 20 && contrast(panel, white) < 13; i++) panel = mix(panel, black, 0.15);
  const backdrop = colors.backdrop ?? mix(bar, '#8c9aa3', 0.6);
  const ink = mix(white, bar, 0.09);
  const letter = readable(mix(panel, black, 0.1), bar, 7);
  // On a light bar the active tab is dark, and the other way round.
  const light = contrast(bar, black) > contrast(bar, white);
  const sel = light ? panel : mix(panel, black, 0.15);
  const act = contrast(accent, panel) >= 2.2 ? accent : readable(accent, panel, 2.2);
  return {
    body: bar,
    band: panel,
    lining: contrast(accent, bar) >= 1.35 ? accent : readable(accent, bar, 1.35),
    letter,
    soft: readable(mix(letter, bar, 0.28), bar, 4.5),
    sel,
    'sel-on': readable(mix(white, bar, 0.12), sel, 7),
    panel,
    well: mix(panel, black, 0.36),
    raise: mix(panel, white, 0.13),
    edge: '#ffffff24',
    ink,
    mute: readable(mix(ink, panel, 0.36), mix(panel, white, 0.13), 4.5),
    act,
    on: readable(contrast(act, white) >= 3.6 ? white : mix(panel, black, 0.3), act, 4.5),
    tint: readable(mix(act, white, 0.15), mix(panel, white, 0.13), 4.5),
    rim: mix(panel, black, 0.7),
    floor: mix(backdrop, black, 0.52),
    'case-1': mix(backdrop, white, 0.3),
    'case-2': mix(backdrop, black, 0.16),
    'case-3': mix(backdrop, black, 0.42),
  };
}
