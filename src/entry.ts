import './interface/livery.css';
import { activeProject, open, projects, starters, type OpenProject } from './railway/projects.ts';
import { installThemes } from './project/theme.ts';
import type { Kept } from './project/store.ts';
import { enlistOwners } from './catalog/owners.ts';
import { goTo, layoutUrl } from './interface/layouts.ts';
import type { Opening } from './interface/opening.ts';
import { logo } from './interface/logo.ts';
import { trackPage } from './analytics/analytics.ts';

const query = new URLSearchParams(location.search);
// Links into a layout carry at least one of these. Any other address,
// including one with a campaign tag, is the start page.
const views =
  'layout track parts build run play model place car view s cam frame front route pending reverse speed still paused clean dusk fullres adaptive motion signals';
const layoutIn = (query: URLSearchParams) => !query.has('layouts') && views.split(' ').some((name) => query.has(name));
const inside = layoutIn(query);
// A design tool gives the owner this link. The part after # never leaves the browser.
const invitation = /^#draft=([a-z\d-]{3,64})\.([\w-]{16,64})$/;
const railway = document.getElementById('railway')!,
  desk = document.getElementById('desk')!;

// The styles of a page. They go when it makes room for another one.
async function theme(load: Promise<{ default: string }>) {
  const style = document.createElement('style');
  style.textContent = (await load).default;
  document.head.append(style);
  return style;
}
// index.html keeps the last page in view until this one is built. Now it may fade.
async function built() {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The browser may need a moment before it has both pages.
  for (let i = 0; i < 10; i++) {
    const fades = document.getAnimations().filter((a) => a instanceof CSSAnimation && /^(old|new)-page$/.test(a.animationName));
    for (const fade of fades) calm ? fade.finish() : (fade.currentTime = fade.effect!.getTiming().delay!);
    if (fades.length) return;
    await new Promise(requestAnimationFrame);
  }
}
const bare = () => {
  document.getElementById('boot')?.remove();
  void built();
};

async function openStart() {
  document.documentElement.classList.add('at-start');
  railway.remove();
  desk.remove();
  const [{ start }, style] = await Promise.all([import('./start/start.ts'), theme(import('./start/start.css?inline'))]);
  await start(query, (id, address, curtain, leave) => {
    // The layout takes over this page, so the picture goes on moving while it loads. A local file
    // may refuse a new address. Then the layout gets a page of its own.
    if (!goTo(address, true)) return location.assign(address);
    document.body.prepend(railway, desk);
    setTimeout(() => {
      document.documentElement.classList.remove('at-start');
      leave();
      style.remove();
    }, 450);
    openLayout(id, new URLSearchParams(address), curtain).catch(failed);
  });
  bare();
  // What every layout needs, so that the next page is there at once
  const ahead = () => void import('./interface/page.ts').catch(() => {});
  'requestIdleCallback' in window ? requestIdleCallback(ahead, { timeout: 3000 }) : setTimeout(ahead, 1500);
}
async function openPrivacy() {
  document.title = 'Privacy notice — Layout Yard';
  railway.remove();
  desk.remove();
  const [{ privacy }] = await Promise.all([
    import('./analytics/privacy.ts'),
    theme(import('./analytics/privacy.css?inline')),
  ]);
  privacy();
  bare();
}
async function openCatalog() {
  document.title = 'Catalog — Layout Yard';
  railway.remove();
  desk.remove();
  const [{ catalogPage }] = await Promise.all([
    import('./catalog/page.ts'),
    // The style of the models comes before the page that they are on.
    theme(import('./catalog/models.css?inline')).then(() => theme(import('./catalog/catalog.css?inline'))),
  ]);
  await catalogPage(query);
  bare();
}
// Nothing to show before the first track arrives.
async function openWaiting(kept: Kept, joining = false) {
  const [{ waiting }, { follow }] = await Promise.all([
    import('./project/waiting.ts'),
    import('./project/live.ts'),
    theme(import('./project/waiting.css?inline')),
  ]);
  let leaving = false;
  const page = waiting(kept.draft?.title ?? 'New layout');
  follow(kept, {
    change: (draft) => {
      if (draft.track) {
        leaving = true;
        location.replace(layoutUrl(kept.id, 'track'));
      }
    },
    ask: async () => {
      // A question for the railway comes back after the track page takes over.
      if (joining && leaving) return new Promise<never>(() => {});
      return { error: 'There is no track yet.' };
    },
    state: (state) => {
      if (state === 'gone')
        page.say('This link has expired', 'Ask your AI app to start the layout again and give you a new link.');
    },
  }, joining);
}

// Changes were kept with the starters themselves once. They become the owner's own copies.
async function adoptSaves() {
  try {
    const old =
      Object.values(starters).some(({ save }) => localStorage.getItem(save) !== null) ||
      Object.keys(localStorage).some((key) => key.startsWith('layoutyard.project.') && localStorage.getItem(key)!.includes('"variants":[{'));
    // Most visitors have none, and don't load what follows.
    if (!old) return;
    const { adoptEdits } = await import('./project/copies.ts');
    const copies = await adoptEdits(localStorage),
      // Older links to the first starter don't name it.
      copy = copies.get(query.get('layout') ?? (inside ? activeProject(query) : ''));
    if (!copy) return;
    query.set('layout', copy.id);
    history.replaceState(null, '', '?' + query.toString().replace(/=(?=&|$)/g, ''));
  } catch (e) {
    // Private mode, or no room. The starters work without it.
    console.warn(e);
  }
}

async function openPage() {
  const invited = invitation.exec(location.hash);
  if (invited) {
    const [{ load, watchRemoval }, { reserved }] = await Promise.all([import('./project/store.ts'), import('./project/draft.ts')]);
    const [, id, key] = invited;
    history.replaceState(null, '', location.pathname);
    if (reserved(id)) return location.reload();
    const known = await load(id);
    if (known?.key === key) return location.replace(layoutUrl(id, 'track'));
    // Keep an unproven key in memory only. The first authenticated draft saves it.
    history.replaceState(null, '', layoutUrl(id, 'track'));
    installThemes(Object.values(projects), projects.falkenried.theme);
    watchRemoval(id);
    trackPage('waiting', id);
    return openWaiting({ id, key, saved: 0 }, true);
  }
  await adoptSaves();
  if (inside) return openLayout(query.get('layout') ?? activeProject(query), query);
  installThemes(Object.values(projects), projects.falkenried.theme);
  document.documentElement.dataset.livery = activeProject(query);
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = '#262b28';
  const page = (['privacy', 'catalog', 'layouts'] as const).find((name) => query.has(name)) ?? 'home';
  trackPage(page);
  if (page === 'privacy') return openPrivacy();
  if (page !== 'catalog') return openStart();
  const late = await enlistOwners(undefined).catch((e) => void console.warn(e));
  await openCatalog();
  later(late);
}

// A layout of the owner comes from this browser.
async function fetchOwn(id: string): Promise<Kept | undefined> {
  const { load, watchRemoval } = await import('./project/store.ts');
  watchRemoval(id);
  const kept = await load(id).catch(() => undefined);
  if (kept?.copy) {
    const { isCopy, projectOf } = await import('./project/copies.ts');
    if (isCopy(kept)) projects[id] = open(projectOf(kept));
  } else if (kept?.draft?.track) {
    const { compose } = await import('./project/draft.ts');
    projects[id] = open(compose(kept.draft));
  }
  return kept;
}
async function openLayout(wanted: string, query: URLSearchParams, curtain?: Opening) {
  let kept: Kept | undefined;
  if (!Object.hasOwn(starters, wanted))
    try {
      kept = await fetchOwn(wanted);
    } catch {
      return location.replace('?layouts#' + encodeURIComponent(wanted));
    }
  const id = Object.hasOwn(projects, wanted) ? wanted : activeProject(query),
    project: OpenProject = projects[id];
  installThemes(Object.values(projects), projects.falkenried.theme);
  document.documentElement.dataset.livery = id;
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = getComputedStyle(document.documentElement).getPropertyValue('--body');
  if (kept && !kept.copy && !kept.draft?.track) {
    trackPage('waiting', id);
    return openWaiting(kept);
  }
  const { layoutPage } = await import('./interface/page.ts');
  // The catalog has the models of the owner's other layouts, too. The page must know them before it
  // reads a save. Layouts that changed since then are measured once the page is up.
  const owners = enlistOwners(id).catch((e) => void console.warn(e));
  await layoutPage(project, kept, query, {
    owners,
    scene: () =>
      Promise.all([
        theme(import('./interface/app.css?inline')),
        // Also for a starter that was designed with the tools: it has more cameras than the others.
        (kept || project.scene.kind === 'made') && theme(import('./made/made.css?inline')),
      ]),
    plan: () =>
      Promise.all([
        theme(import('./track/study.css?inline')),
        theme(import('./parts/parts.css?inline')),
        kept?.draft && theme(import('./project/proposal.css?inline')),
      ]),
  }, curtain);
  later(await owners);
}
function later(late: Awaited<ReturnType<typeof enlistOwners>> | void) {
  if (late) setTimeout(() => void late(() => window.dispatchEvent(new Event('catalogchange'))).catch(console.warn), 4000);
}
function failed(e: unknown) {
  console.error(e);
  void built();
  const boot = document.getElementById('boot') ?? document.body.appendChild(document.createElement('div'));
  boot.id = 'boot';
  boot.className = 'failed';
  boot.innerHTML = `<div class="wait">${logo}<div><b>This page didn’t open</b><span>Check your connection and try again.</span></div><button type="button">Reload</button></div>`;
  boot.querySelector('button')!.onclick = () => location.reload();
}
// Layouts and Catalog fade into each other. A layout opens and closes in its own way.
window.addEventListener('pageswap', ({ viewTransition, activation }) => {
  const next = activation?.entry.url;
  if (!next || [location.href, next].some((url) => layoutIn(new URL(url).searchParams))) return viewTransition?.skipTransition();
  document.documentElement.classList.add('leaving');
});
// Back can bring a page that the browser kept as it was.
window.addEventListener('pagereveal', async ({ viewTransition }) => {
  if (!document.documentElement.classList.contains('leaving')) return;
  void built();
  await viewTransition?.finished;
  document.documentElement.classList.remove('leaving');
});
window.addEventListener('hashchange', () => {
  if (invitation.test(location.hash)) location.reload();
});
openPage().catch(failed);
