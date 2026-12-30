import './interface/livery.css';
import { activeProject, open, openingLayout, projects, starters, type OpenProject } from './railway/projects.ts';
import { installThemes } from './project/theme.ts';
import type { Kept } from './project/store.ts';
import { enlistOwners } from './catalog/owners.ts';
import { allCars, readTrains } from './railway/layout.ts';
import { layoutUrl, switchView } from './interface/layouts.ts';
import { trackPage } from './analytics/analytics.ts';

const query = new URLSearchParams(location.search);
// Links into a layout carry at least one of these. Any other address,
// including one with a campaign tag, is the start page.
const views =
  'layout track parts build run play model place car view s cam frame front route pending reverse speed still paused clean dusk fullres adaptive motion';
const inside = !query.has('layouts') && views.split(' ').some((name) => query.has(name));
const boot = document.getElementById('boot')!;
// A design tool gives the owner this link. The part after # never leaves the browser.
const invitation = /^#draft=([a-z\d-]{3,64})\.([\w-]{16,64})$/;

async function theme(load: Promise<{ default: string }>) {
  const style = document.createElement('style');
  style.textContent = (await load).default;
  document.head.append(style);
}
async function openStart() {
  document.documentElement.classList.add('at-start');
  document.getElementById('railway')!.remove();
  document.getElementById('desk')!.remove();
  const [{ start }] = await Promise.all([
    import('./start/start.ts'),
    theme(import('./start/start.css?inline')),
  ]);
  await start(query);
  boot.remove();
}
async function openPrivacy() {
  document.title = 'Privacy notice — Layout Yard';
  document.getElementById('railway')!.remove();
  document.getElementById('desk')!.remove();
  const [{ privacy }] = await Promise.all([
    import('./analytics/privacy.ts'),
    theme(import('./analytics/privacy.css?inline')),
  ]);
  privacy();
  boot.remove();
}
async function openCatalog() {
  document.title = 'Catalog — Layout Yard';
  document.getElementById('railway')!.remove();
  document.getElementById('desk')!.remove();
  const [{ catalogPage }] = await Promise.all([
    import('./catalog/page.ts'),
    // The style of the models comes before the page that they are on.
    theme(import('./catalog/models.css?inline')).then(() => theme(import('./catalog/catalog.css?inline'))),
  ]);
  await catalogPage(query);
  boot.remove();
}
async function openTrack(project: OpenProject, kept?: Kept) {
  document.title = project.title + ' track plan — Layout Yard';
  const [{ study }] = await Promise.all([
    import('./track/study.ts'),
    theme(import('./track/study.css?inline')),
  ]);
  const base = openingLayout(project);
  let { trains } = base;
  try {
    trains = readTrains(localStorage.getItem(project.rules.key), base, project.rules);
  } catch {
    /* private mode */
  }
  // The trains may have vehicles from any layout.
  const { ensure } = await import('./catalog/bodies.ts');
  await ensure(allCars({ trains }).map((car) => car.model));
  study({
    id: project.id,
    track: project.line,
    speed: project.speed,
    trains,
    scenery: (d, speed, framing) =>
      switchView(project.id, false, {
        front: d.front,
        route: d.route.name,
        pending: d.pending,
        direction: d.direction,
        paused: !d.playing,
        speed,
        framing,
      }),
  });
  if (!kept?.draft) return;
  const [{ accompany }] = await Promise.all([
    import('./project/accompany.ts'),
    theme(import('./project/proposal.css?inline')),
  ]);
  accompany(project, kept);
}
async function openParts(project: OpenProject, kept?: Kept) {
  const [{ parts }] = await Promise.all([
    import('./parts/parts.ts'),
    theme(import('./parts/parts.css?inline')),
  ]);
  const { follow } = await import('./project/live.ts');
  if (kept?.key)
    follow(kept, {
      change: (now, before) => {
        if (now.track?.revision !== before?.track?.revision) location.reload();
      },
      ask: async () => ({ error: 'The owner is reading the parts list. Ask them to open the scenery.' }),
    });
  parts(project, kept?.draft);
  boot.remove();
}
async function openLayout(project: OpenProject, kept?: Kept) {
  document.title = project.title + ' — Layout Yard';
  const [app] = await Promise.all([
    import('./main.ts'),
    theme(import('./interface/app.css?inline')),
    // Also for a starter that was designed with the tools: it has more cameras than the others.
    (kept || project.scene.kind === 'made') && theme(import('./made/made.css?inline')),
  ]);
  app.launch(kept);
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
  let kept: Kept | undefined;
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
  const wanted = query.get('layout');
  if (inside && wanted && !Object.hasOwn(projects, wanted)) {
    const { load, watchRemoval } = await import('./project/store.ts');
    watchRemoval(wanted);
    kept = await load(wanted).catch(() => undefined);
    try {
      if (kept?.copy) {
        const { isCopy, projectOf } = await import('./project/copies.ts');
        if (isCopy(kept)) projects[wanted] = open(projectOf(kept));
      } else if (kept?.draft?.track) {
        const { compose } = await import('./project/draft.ts');
        projects[wanted] = open(compose(kept.draft));
      }
    } catch {
      return location.replace('?layouts#' + encodeURIComponent(wanted));
    }
  }
  const id = activeProject(query),
    project = projects[id];
  installThemes(Object.values(projects), projects.falkenried.theme);
  document.documentElement.dataset.livery = id;
  if (inside) boot.innerHTML = project.title + '<small>Setting up the layout…</small>';
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = inside
    ? getComputedStyle(document.documentElement).getPropertyValue('--body')
    : '#262b28';
  if (!inside) {
    const page = (['privacy', 'catalog', 'layouts'] as const).find((name) => query.has(name)) ?? 'home';
    trackPage(page);
    if (page === 'privacy') return openPrivacy();
    if (page !== 'catalog') return openStart();
    await follow(undefined, openCatalog);
    return;
  }
  const waiting = kept && !kept.copy && !kept.draft?.track;
  const building = ['build', 'model', 'place'].some((name) => query.has(name));
  trackPage(
    waiting ? 'waiting' : query.has('parts') ? 'parts' : query.has('track') ? 'track' : building ? 'build' : query.has('play') ? 'play' : 'run',
    id,
  );
  if (waiting) return openWaiting(kept!);
  if (query.has('parts')) return openParts(project, kept);
  return follow(id, () => (query.has('track') ? openTrack(project, kept) : openLayout(project, kept)));
}
// The catalog has the models of the owner's other layouts, too. The page must know them before it
// reads a save. Layouts that changed since then are measured once the page is up.
async function follow(id: string | undefined, page: () => Promise<void>) {
  const late = await enlistOwners(id).catch((e) => void console.warn(e));
  await page();
  if (late) setTimeout(() => void late(() => window.dispatchEvent(new Event('catalogchange'))).catch(console.warn), 4000);
}
window.addEventListener('hashchange', () => {
  if (invitation.test(location.hash)) location.reload();
});
openPage().catch((e) => {
  console.error(e);
  boot.textContent = 'Unable to open the railway. Please reload this page.';
});
