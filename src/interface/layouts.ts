import { projects, type ProjectId } from '../railway/projects.ts';
import type { UiMenuElement } from './controls.ts';
import { icon } from './icons.ts';

export interface Handoff {
  front: number;
  route: string;
  pending?: string;
  direction: number;
  still: boolean;
  speed: number;
  dusk?: boolean;
  framing?: number[];
}
export function switchView(
  id: ProjectId,
  track: boolean,
  { front, route, pending, direction, still, speed, dusk, framing }: Handoff,
) {
  const params = new URLSearchParams({ layout: id, front: front.toFixed(5) });
  if (track) params.set('track', '');
  else if (framing) {
    params.set('view', 'layout');
    params.set('frame', framing.map((v) => +v.toFixed(5)).join(','));
  } else params.set('view', 'follow');
  params.set('speed', String(speed));
  if (projects[id].track === 'high' && pending) params.set('pending', pending);
  if (projects[id].track === 'high') params.set('route', route);
  if (still) params.set('still', '');
  if (direction < 0) params.set('reverse', '');
  if (dusk || (new URLSearchParams(location.search).has('dusk') && !track)) params.set('dusk', '');
  location.search = params.toString();
}

export type Mode = 'build' | 'run' | 'track';
const modes: Record<Mode, string> = { build: 'build', run: 'view=follow', track: 'track' };

export const layoutUrl = (id: ProjectId, mode: Mode) => '?layout=' + id + '&' + modes[mode];
// The bare address is the start page. This also holds for the offline file.
export const startPage = (id: ProjectId) => location.pathname + '#' + id;
export const allLayouts = (id: ProjectId) => '?layouts#' + id;

// The name of the layout is also the way to every other one.
export function brand(id: ProjectId, mode: Mode) {
  const menu = mode + '-layouts';
  return `<button type="button" class="home" title="Start page" aria-label="Start page">${icon('back')}</button>
    <h1><ui-menu-trigger for="${menu}"><button type="button" class="project-switch" title="Change layout"><span>${projects[id].title}</span>${icon('down')}</button></ui-menu-trigger></h1>
    <ui-menu id="${menu}"><ui-menu-content class="pop layout-menu" align="start" side-offset="8">
      <ui-menu-radio-group value="${id}">${(Object.keys(projects) as ProjectId[])
        .map(
          (key) =>
            `<ui-menu-radio-item value="${key}">${projects[key].title}<small>${projects[key].place}</small></ui-menu-radio-item>`,
        )
        .join('')}</ui-menu-radio-group>
      <ui-menu-separator></ui-menu-separator>
      ${mode === 'track' ? '' : `<ui-menu-item value="track">${icon('cab')}Track plan</ui-menu-item>`}
      <ui-menu-item value="all">${icon('catalog')}All layouts</ui-menu-item>
    </ui-menu-content></ui-menu>`;
}

// Stay in the same mode when changing layouts. The caller decides whether
// unsaved work needs a question before leaving the page.
export function connectBrand(
  root: ParentNode,
  id: ProjectId,
  mode: Mode,
  leave: (url: string) => void,
  track?: () => void,
) {
  root.querySelector<HTMLElement>('.home')!.onclick = () => leave(startPage(id));
  const menu = root.querySelector<UiMenuElement>('#' + mode + '-layouts')!;
  menu.addEventListener('action', (e) => {
    if (e.detail.value === 'track') track?.();
    if (e.detail.value === 'all') leave(allLayouts(id));
  });
  menu.querySelector('ui-menu-radio-group')!.addEventListener('valuechange', (e) => {
    // The page changes only after unsaved work is settled, so keep the mark here.
    e.preventDefault();
    menu.open = false;
    leave(layoutUrl(e.detail.value as ProjectId, mode));
  });
}
