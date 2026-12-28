import { projects, starters } from '../railway/projects.ts';
import type { UiMenuElement } from './controls.ts';
import { icon } from './icons.ts';

export interface Handoff {
  front: number;
  route: string;
  pending?: string;
  direction: number;
  paused: boolean;
  speed: number;
  dusk?: boolean;
  framing?: number[];
}
export function switchView(
  id: string,
  track: boolean,
  { front, route, pending, direction, paused, speed, dusk, framing }: Handoff,
) {
  const params = new URLSearchParams({ layout: nameNow(id), front: front.toFixed(5) });
  if (track) params.set('track', '');
  else if (framing) {
    params.set('view', 'layout');
    params.set('frame', framing.map((v) => +v.toFixed(5)).join(','));
  } else params.set('view', 'follow');
  params.set('speed', String(speed));
  if (projects[id].line.routes.length > 1) {
    if (pending) params.set('pending', pending);
    params.set('route', route);
  }
  // Only the train. "still" would also stop the scenery and the other trains.
  if (paused) params.set('paused', '');
  if (direction < 0) params.set('reverse', '');
  if (dusk || (new URLSearchParams(location.search).has('dusk') && !track)) params.set('dusk', '');
  location.search = params.toString();
}

// The first change to a starter makes the owner's own copy, and the page goes on as that one.
const renamed = new Map<string, string>();
export const nameNow = (id: string) => renamed.get(id) ?? id;
export function goOnAs(id: string, copy: string) {
  renamed.set(id, copy);
  for (const old of document.querySelectorAll('.project-switch span')) old.textContent = projects[copy].title;
  for (const group of document.querySelectorAll('.layout-menu ui-menu-radio-group')) {
    group.innerHTML = entries();
    group.setAttribute('value', copy);
  }
  document.title = document.title.replace(projects[id].title, () => projects[copy].title);
  const url = new URL(location.href);
  url.searchParams.set('layout', copy);
  try {
    history.replaceState(null, '', url.href.replace(/=(?=&|$)/g, ''));
  } catch {
    /* A local file may refuse a new address. */
  }
}

export type Mode = 'build' | 'run' | 'play' | 'track' | 'parts';
const modes: Record<Mode, string> = {
  build: 'build',
  run: 'view=follow',
  play: 'play',
  track: 'track',
  parts: 'parts',
};

export const layoutUrl = (id: string, mode: Mode) => '?layout=' + id + '&' + modes[mode];
// The bare address is the start page. This also holds for the offline file.
export const startPage = (id: string) => location.pathname + '#' + id;
export const catalogPage = (model = '') => '?catalog' + (model && '=' + model);
export const allLayouts = (id: string) => '?layouts#' + id;

const entries = () =>
  Object.keys(projects)
    .map(
      (key) =>
        `<ui-menu-radio-item value="${key}">${projects[key].title}<small>${Object.hasOwn(starters, key) ? projects[key].place : 'My layout'}</small></ui-menu-radio-item>`,
    )
    .join('');
// The name of the layout is also the way to every other one.
export function brand(id: string, mode: Mode) {
  const menu = mode + '-layouts';
  return `<button type="button" class="home" title="Start page" aria-label="Start page">${icon('back')}</button>
    <h1><ui-menu-trigger for="${menu}"><button type="button" class="project-switch" title="Change layout"><span>${projects[id].title}</span>${icon('down')}</button></ui-menu-trigger></h1>
    <ui-menu id="${menu}"><ui-menu-content class="pop layout-menu" align="start" side-offset="8">
      <ui-menu-radio-group value="${id}">${entries()}</ui-menu-radio-group>
      <ui-menu-separator></ui-menu-separator>
      ${mode === 'track' ? '' : `<ui-menu-item value="track">${icon('cab')}Track plan</ui-menu-item>`}
      ${projects[id].line.single || mode === 'parts' ? '' : `<ui-menu-item value="parts">${icon('list')}Parts and budget</ui-menu-item>`}
      <ui-menu-item value="all">${icon('layout')}All layouts</ui-menu-item>
      <ui-menu-item value="catalog">${icon('catalog')}Catalog</ui-menu-item>
    </ui-menu-content></ui-menu>`;
}

// Stay in the same mode when changing layouts. The caller decides whether
// unsaved work needs a question before leaving the page.
export function connectBrand(
  root: ParentNode,
  id: string,
  mode: Mode,
  leave: (url: string) => void,
  track?: () => void,
  // Run and Play share a page.
  now = () => mode,
  // Over this layout, where the page can do that. Elsewhere Build opens with it.
  catalog = () => leave(layoutUrl(nameNow(id), 'build') + '&catalog'),
) {
  root.querySelector<HTMLElement>('.home')!.onclick = () => leave(startPage(nameNow(id)));
  const menu = root.querySelector<UiMenuElement>('#' + mode + '-layouts')!;
  menu.addEventListener('action', (e) => {
    if (e.detail.value === 'track') track ? track() : leave(layoutUrl(nameNow(id), 'track'));
    if (e.detail.value === 'parts') leave(layoutUrl(nameNow(id), 'parts'));
    if (e.detail.value === 'all') leave(allLayouts(nameNow(id)));
    if (e.detail.value === 'catalog') catalog();
  });
  menu.querySelector('ui-menu-radio-group')!.addEventListener('valuechange', (e) => {
    // The page changes only after unsaved work is settled, so keep the mark here.
    e.preventDefault();
    menu.open = false;
    leave(layoutUrl(e.detail.value, now()));
  });
}
