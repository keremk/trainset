// The page of a layout. The header stays, and Play, Build and Plan take turns below it. The railway
// loads when Play or Build needs it, and rests while the plan is open.
import { trackPage } from '../analytics/analytics.ts';
import type { Scene } from '../main.ts';
import type { Answer } from '../project/messages.ts';
import type { Draft } from '../project/draft.ts';
import type { Kept } from '../project/store.ts';
import { installThemes } from '../project/theme.ts';
import { projects, type OpenProject } from '../railway/projects.ts';
import { Choices } from './choices.ts';
import { keyboardTaken } from './controls.ts';
import { header, type Head, type Mode } from './header.ts';
import { goTo, layoutUrl, nameNow } from './layouts.ts';
import { opening, type Opening } from './opening.ts';
import type { Handoff, Plan, Tab } from './plan.ts';

// What the railway gets from its page
export interface Shell {
  readonly head: Head;
  readonly choices: Choices;
  readonly mode: Mode;
  // Say what comes next, and let the page draw it before the work begins. The share is how far
  // loading has come by then.
  step: (words: string, share: number) => Promise<void>;
  ready: () => void;
  fail: (title: string, text?: string) => void;
  // The place where the clip of the opening is now, so that the railway goes on from there
  clip: () => { at: number; speed: number } | undefined;
  // The place where somebody left the train on the plan, before there was a railway
  moved: () => Handoff | undefined;
  go: (mode: Mode) => void;
  plan: (tab: Tab) => void;
}

export function wantedMode(query: URLSearchParams): Mode {
  if (query.has('track') || query.has('parts')) return 'plan';
  if (['build', 'model', 'place'].some((name) => query.has(name))) return 'build';
  return 'play';
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function fade(change: () => void) {
  if (!document.startViewTransition || calm.matches || document.hidden) return change();
  document.startViewTransition(change).ready.catch(() => {});
}

export async function layoutPage(
  project: OpenProject,
  kept: Kept | undefined,
  query: URLSearchParams,
  // The styles of the two halves of this page, and the models of the owner's other layouts
  parts: { scene: () => Promise<unknown>; plan: () => Promise<unknown>; owners: Promise<unknown> },
  curtain?: Opening,
) {
  const { id } = project,
    first = wantedMode(query),
    choices = new Choices(query);
  let mode = first,
    tab: Tab = query.has('parts') && !project.line.single ? 'parts' : 'track',
    shown: Mode | undefined,
    scene: Scene | undefined,
    loading: Promise<Scene | undefined> | undefined,
    plan: Plan | undefined,
    planning: Promise<Plan> | undefined,
    // Where somebody left the train on the plan
    left: Handoff | undefined,
    draft = kept?.draft;

  const leave = (url: string) => {
    const away = () => location.assign(url);
    scene && shown === 'build' ? scene.leave(away) : away();
  };
  const head = header(project, kept, choices, {
    mode: (next) => go(next),
    leave,
    help: () => void help(),
    async restore() {
      const railway = await open();
      // Build is where it can be seen and undone.
      if (railway) go('build', railway.restore);
    },
  });
  document.title = projects[nameNow(id)].title + ' — Layout Yard';
  head.mark(mode);
  if (query.has('clean')) document.body.classList.add('bare', 'clean');
  const railway = document.getElementById('railway')!,
    desk = document.getElementById('desk')!;
  const cover = (on: boolean) => {
    railway.hidden = on;
    desk.inert = on;
    desk.style.visibility = on ? 'hidden' : '';
  };

  // ---- Play and Build

  function open() {
    return (loading ??= (async () => {
      const began = performance.now();
      if (shown !== 'plan') head.load(0.04);
      let app;
      try {
        [app] = await Promise.all([import('../main.ts'), parts.scene(), parts.owners]);
      } catch (e) {
        console.error(e);
        shell.fail('Unable to open the railway', 'Check your connection and try again.');
        return;
      }
      const railway = await app.launch(shell, project, kept, query);
      if (!railway) return;
      scene = railway;
      if (mode === 'plan') scene.rest();
      else if (scene.mode !== mode) scene.enter(mode);
      if (draft && draft !== kept?.draft) scene.live?.change(draft);
      if (import.meta.env.DEV) console.info('Opened in', Math.round(performance.now() - began), 'ms');
      return railway;
    })());
  }
  const shell: Shell = {
    head,
    choices,
    get mode() {
      return mode;
    },
    async step(words, share) {
      if (mode !== 'plan') head.load(share, 0.6);
      curtain?.say(words);
      // A hidden page gets no animation frames, but its AI app may still ask for a picture.
      if (document.hidden) return;
      await new Promise<void>((done) => {
        const next = () => setTimeout(done);
        requestAnimationFrame(next);
        // Nothing is drawn while another window covers this one.
        setTimeout(done, 200);
      });
    },
    ready() {
      head.load(1, 0.2);
      setTimeout(() => head.load(), 260);
      curtain?.end();
      curtain = undefined;
      head.root.querySelector<HTMLButtonElement>('#sound')!.disabled = false;
    },
    fail(title, text) {
      head.load();
      (curtain ??= opening(project, 'build', kept)).fail(title, text);
    },
    clip: () => curtain?.place(),
    moved() {
      const at = left;
      left = undefined;
      return at;
    },
    go,
    plan(next) {
      tab = next;
      go('plan');
    },
  };

  // ---- Plan

  const study = () =>
    (planning ??= Promise.all([import('./plan.ts'), parts.plan(), parts.owners]).then(async ([{ makePlan }]) => {
      const made = await makePlan(project, kept, {
        tab(next) {
          tab = next;
          address();
        },
        scenery: () => go('play'),
        say: head.say,
      });
      if (draft && draft !== kept?.draft) made.change(draft);
      return (plan = made);
    }));

  // ---- Going from one to another

  function address() {
    const view = mode === 'plan' ? tab : mode;
    goTo(layoutUrl(nameNow(id), view));
    trackPage(view, nameNow(id));
  }
  // What is chosen counts at once, and the page follows after a short fade. Whoever chooses again
  // in between gets the last choice.
  function go(next: Mode, then?: () => void) {
    head.close();
    if (next === mode && next === shown) return then ? then() : next === 'build' ? scene?.back() : undefined;
    if (shown === 'build' && mode === 'build' && scene) scene.leave(() => turn(next));
    else turn(next, then);
  }
  function turn(next: Mode, then?: () => void) {
    if (mode === next && shown === next) return;
    mode = next;
    head.say('');
    head.mark(next);
    address();
    if (next === 'plan') {
      head.load(scene ? 0.4 : undefined);
      void study().then(
        (made) => {
          if (scene) head.load();
          if (mode !== 'plan') return;
          const at = scene?.where();
          fade(() => {
            if (mode !== 'plan') return;
            scene?.rest();
            curtain?.hide(true);
            cover(true);
            made.show(tab, at);
            shown = 'plan';
          });
        },
        (e) => {
          console.error(e);
          planning = undefined;
          head.load();
          head.say('The plan could not be opened. Check your connection and try again.', 6000);
        },
      );
      return;
    }
    fade(() => {
      if (mode !== next) return;
      left = plan?.hide() ?? left;
      cover(false);
      shown = next;
      if (scene) {
        if (left) scene.meet(left);
        left = undefined;
        scene.enter(next);
        return then?.();
      }
      if (curtain) curtain.hide(false);
      else if (!loading) curtain = opening(project, next, kept);
      void open();
    });
  }

  // ---- The AI app that works on this layout

  // Colors and the name can change while everything else stays.
  async function renew(now: Draft) {
    const { compose } = await import('../project/draft.ts'),
      { theme, title } = compose(now);
    installThemes([{ ...project, theme }], theme);
    document.title = document.title.replace(projects[id].title, () => title);
    projects[id].title = title;
    head.become({ ...kept!, draft: now });
  }
  async function connect() {
    if (!kept?.key) return;
    const { follow } = await import('../project/live.ts');
    follow(kept, {
      change(now, before) {
        // Another track needs another railway.
        if (now.track?.revision !== kept.draft!.track!.revision) {
          goTo(layoutUrl(id, 'track'));
          return location.reload();
        }
        // The scenery begins, so let the owner watch it grow.
        const begins = !Object.keys(before?.files ?? {}).length && Object.keys(now.files).length;
        draft = now;
        void renew(now);
        plan?.change(now);
        scene?.live?.change(now);
        if (begins && mode === 'plan') go('play');
      },
      async ask(wish): Promise<Answer> {
        if (!scene && !Object.keys(draft!.files).length) return { error: 'There is no scenery yet.' };
        // Only the railway can show its scenery.
        if (!scene && mode === 'plan') go('play');
        const railway = await open();
        return railway?.live?.ask(wish) ?? { error: 'The owner’s browser could not open the railway.' };
      },
      state: (state) => scene?.live?.state?.(state),
    });
  }

  // ---- Help, and the keys that work everywhere

  async function help() {
    const { showHelp } = await import('./help.ts');
    showHelp(mode, project, tab);
  }
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || keyboardTaken(e)) return;
    if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return;
    const run = e.key === '?' ? help : ({ KeyP: () => go('play'), KeyB: () => go('build') } as Record<string, () => unknown>)[e.code];
    if (run) {
      e.preventDefault();
      void run();
    } else if (e.key === 'Escape' && document.body.classList.contains('bare')) head.bare(false);
  });
  // A change to a starter has made the owner's copy, or the layout has another name.
  window.addEventListener('renamed', (e) => {
    if (kept) Object.assign(kept, (e as CustomEvent<Kept>).detail);
    scene?.renamed();
  });
  // Back leads to the start page, which is another page. Out of the catalog it leads to this one.
  window.addEventListener('popstate', () => {
    const address = new URLSearchParams(location.search),
      layout = address.get('layout');
    if (layout ? layout !== nameNow(id) : !address.size || address.has('layouts')) location.reload();
  });

  // ---- The first one

  trackPage(mode === 'plan' ? tab : mode, id);
  if (first !== 'plan') {
    shown = first;
    curtain ??= opening(project, first, kept);
    await open();
  } else {
    curtain ??= opening(project, first, kept);
    head.load(0.3, 1);
    const made = await study();
    curtain?.end();
    curtain = undefined;
    head.load();
    if (mode === 'plan') {
      cover(true);
      made.show(tab, undefined);
      shown = 'plan';
    }
  }
  await connect();
}
