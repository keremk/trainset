import { projects, trackPlans, tableSize, type ProjectId } from '../railway/projects.ts';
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
export function layouts(current: ProjectId) {
  let modal = document.querySelector<HTMLDialogElement>('#layouts');
  if (!modal) {
    modal = document.createElement('dialog');
    modal.id = 'layouts';
    modal.setAttribute('aria-labelledby', 'layout-label');
    modal.innerHTML = `<div class="picker-top"><div><div class="eyebrow">Layout Yard &nbsp; / &nbsp; H0</div><h2 id="layout-label">Choose a layout</h2></div><button id="leave-layouts" aria-label="Close layouts">${icon('close')}</button></div>
    <div class="layout-options">${(Object.keys(projects) as ProjectId[])
      .map((id) => {
        const project = projects[id];
        return `<article class="layout-card ${id}">
     <div class="layout-photo">${id === current ? '<span>Current layout</span>' : ''}</div>
     <div class="layout-details">
     <div class="eyebrow">${project.place} &nbsp; · &nbsp; ${project.era}</div>
     <h3>${project.title}</h3>
     <div class="route-info"><b>${trackPlans[project.track].title}</b> &nbsp;·&nbsp; ${tableSize(project.track)}</div>
     <p>${project.description}</p>
     <div class="project-actions"><a class="open-track" href="?layout=${id}&track">${icon('cab')} Preview track</a><a href="?layout=${id}&view=follow">${icon('run')} Run scene</a></div>
     </div></article>`;
      })
      .join('')}</div>
    <p class="save-hint">Preview the track first, or run the train with scenery. This browser saves your edits separately for each layout.</p>`;
    document.body.append(modal);
    void import('./covers.ts').then(({ covers }) => {
      for (const [id, url] of Object.entries(covers)) {
        modal!.querySelector<HTMLElement>('.' + id + ' .layout-photo')!.style.backgroundImage =
          'url("' + url + '")';
      }
    });
    modal.querySelector('button')!.onclick = () => modal!.close();
    modal.onclick = (e) => {
      if (e.target === modal) {
        const r = modal!.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
          modal!.close();
      }
    };
    modal.addEventListener('keydown', (e) => e.stopPropagation());
  }
  modal.showModal();
}
export function brand(id: ProjectId) {
  const p = projects[id];
  const button =
    '<button class="project-switch" data-layouts title="Choose a layout" aria-label="Layouts"><span>' +
    p.title +
    '</span>' +
    icon('down') +
    '</button>';
  return '<h1>' + button + '</h1><p>Layouts <span></span> H0 &nbsp;1:87</p>';
}
