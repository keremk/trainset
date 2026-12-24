// Which AI apps the owner has connected, as far as this browser knows. A website can't look into
// Claude or ChatGPT. It goes by the layouts they made here and by what the owner says.
// Accounts can replace this file later.
import type { Kept } from './store.ts';

export const apps = ['claude', 'chatgpt', 'claude-code', 'codex'] as const;
export type App = (typeof apps)[number];
type Answers = Partial<Record<App, boolean>>;

const saveAs = 'layoutyard.apps';
// The connector calls both of Anthropic's apps Claude.
const makers = new Map<string | undefined, readonly App[]>([
  ['Claude', ['claude', 'claude-code']],
  ['ChatGPT', ['chatgpt']],
  ['Codex', ['codex']],
]);

function read(): Answers {
  try {
    return (JSON.parse(localStorage.getItem(saveAs) ?? '{}') as Answers | null) ?? {};
  } catch {
    // Private mode, or a damaged save
    return {};
  }
}
export const connectedApps = () => {
  const answers = read();
  return apps.filter((app) => answers[app] === true);
};
export function setConnected(app: App, connected: boolean) {
  try {
    localStorage.setItem(saveAs, JSON.stringify({ ...read(), [app]: connected }));
  } catch {
    /* private mode */
  }
}
// A layout that came through a chat link proves that its app is connected. An imported file
// proves nothing, since someone else may have made it. What the owner said comes first.
export function recognize({ id, draft }: Pick<Kept, 'id' | 'draft'>) {
  const made = makers.get(draft?.by);
  if (!made || id.startsWith('copy-')) return;
  const answers = read();
  if (made.every((app) => answers[app] === undefined)) setConnected(made[0], true);
}
