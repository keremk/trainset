// The AI apps that this browser has seen connected, the last one used first. A website can't look
// into Claude or ChatGPT. It goes by the layouts they made here and by where the owner went from
// the start page. Accounts can replace this file later.
import type { Kept } from './store.ts';

export const apps = ['claude', 'chatgpt', 'claude-code', 'codex'] as const;
export type App = (typeof apps)[number];

const saveAs = 'layoutyard.apps';
// The connector calls Claude in the browser and Claude Code in a terminal both Claude.
const makers = new Map<string | undefined, readonly App[]>([
  ['Claude', ['claude', 'claude-code']],
  ['ChatGPT', ['chatgpt']],
  ['Codex', ['codex']],
]);

export function connectedApps(): App[] {
  try {
    const saved = JSON.parse(localStorage.getItem(saveAs) ?? '[]') ?? [];
    // The first release saved a yes or no for each app.
    const list: unknown[] = Array.isArray(saved) ? saved : Object.keys(saved).filter((app) => saved[app] === true);
    return list.filter((app): app is App => apps.includes(app as App));
  } catch {
    // Private mode, or a damaged save
    return [];
  }
}
const save = (list: App[]) => {
  try {
    localStorage.setItem(saveAs, JSON.stringify(list));
  } catch {
    /* private mode */
  }
};
export const rememberApp = (app: App) => save([app, ...connectedApps().filter((other) => other !== app)]);
// A layout that came through a chat link proves that its app is connected. An imported file
// proves nothing, since someone else may have made it.
export function recognize({ id, draft }: Pick<Kept, 'id' | 'draft'>) {
  const made = makers.get(draft?.by);
  if (!made || id.startsWith('copy-')) return;
  const known = connectedApps();
  if (!made.some((app) => known.includes(app))) save([...known, made[0]]);
}
