import type { Project, Theme } from './format.ts';

const rule = (selector: string, theme: Theme) =>
  selector +
  '{' +
  Object.entries(theme)
    .map(([token, value]) => `--${token}:${value}`)
    .join(';') +
  '}';

// Each layout colors its own page, and its own coach on the start page.
let sheet: HTMLStyleElement | undefined;
export function installThemes(projects: Iterable<Project>, fallback: Theme) {
  if (!sheet) document.head.prepend((sheet = document.createElement('style')));
  sheet.textContent =
    rule(':root', fallback) +
    [...projects].map(({ id, theme }) => rule(`[data-livery='${id}']`, theme)).join('');
}
