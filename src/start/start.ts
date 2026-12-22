// The start page: a train of coaches, one for each layout. It shows finished
// pictures and clips, so it never loads the 3D scenes.
import { layoutUrl } from '../interface/layouts.ts';
import { projects, tableSize, trackPlans, type ProjectId } from '../railway/projects.ts';
import type { UiDialogElement } from '../interface/controls.ts';
import { artwork } from './media.ts';

// Where to crop the window, how large the table stands under it, and whether
// the window band has its own color and belt line.
const framing: Record<ProjectId, { focus: number; zoom: number; belt?: boolean }> = {
  falkenried: { focus: 62, zoom: 1.16 },
  bernina: { focus: 46, zoom: 1, belt: true },
};
const ids = Object.keys(projects) as ProjectId[];
// Eras are worth filtering only once there is a yard full of layouts.
const filterFrom = 6;
const front = 7,
  step = 4;

const helpText = `
  <p>Each coach is a complete H0 model railway. Pick one along the bottom, or choose <b>All layouts</b> to see them side by side at the same scale.</p>
  <dl>
    <div><dt>Run the train</dt><dd>Ride along, change cameras and set the speed</dd></div>
    <div><dt>Build</dt><dd>Change the train, paint models and place scenery</dd></div>
    <div><dt>Track plan</dt><dd>See the bare track and its heights</dd></div>
    <div><dt>Turn a layout</dt><dd>Drag the table, or use ← and → on it</dd></div>
    <div><dt>Next coach</dt><dd>Scroll sideways, or use ← and →</dd></div>
  </dl>
  <p>This browser saves your changes for each layout separately.</p>`;

export function start(query: URLSearchParams) {
  const root = document.createElement('div');
  root.id = 'start';
  const art = Object.fromEntries(ids.map((id) => [id, artwork(id)])) as Record<
    ProjectId,
    ReturnType<typeof artwork>
  >;
  const size = (id: ProjectId) => tableSize(projects[id].track);
  const measure = (id: ProjectId) =>
    size(id)
      .map((side) => side.toFixed(2))
      .join(' × ') + ' m';
  // The pictures from above include a rim of one scene unit on each side.
  const width = (id: ProjectId) => `--table:${(size(id)[0] + 0.023).toFixed(3)}`;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.innerHTML = `
  <header>
    <h1 class="mark">Layout Yard</h1>
    <button type="button" id="leave-yard">Back to the train</button>
    <a id="open-catalog">Catalog</a>
    <button type="button" id="open-help">Help</button>
  </header>
  <main id="coaches">${ids
    .map((id) => {
      const { title, description, place, era, track } = projects[id];
      const { focus, zoom, belt } = framing[id];
      return `<section class="coach${belt ? ' belt' : ''}" data-coach="${id}" data-livery="${id}" aria-label="${title}">
      <div class="side"><a class="glass" href="${layoutUrl(id, 'run')}" aria-label="Run the train on ${title}" style="--focus:${focus}%">
        <img src="${art[id].still}" alt=""${id === ids[0] ? '' : ' loading="lazy"'}>
        ${art[id].clip ? `<video data-src="${art[id].clip}" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video>` : ''}
      </a></div>
      <div class="below">
        <h2>${title}</h2>
        <p>${description}</p>
        <dl><div><dt>${place}</dt><dd>${era}</dd></div><div><dt>Track</dt><dd>${trackPlans[track].title}</dd></div><div><dt>Table</dt><dd>${measure(id)}</dd></div></dl>
        <div class="go"><a class="main" href="${layoutUrl(id, 'run')}">Run the train</a><a href="${layoutUrl(id, 'build')}">Build</a><a href="${layoutUrl(id, 'track')}">Track plan</a></div>
        <div class="table" style="--zoom:${zoom}">
          <img src="${art[id].turns.at(front) ?? art[id].turns[0]}" alt="The whole ${title} layout" draggable="false"${id === ids[0] ? '' : ' loading="lazy"'}>
          ${
            art[id].turns.length > 1
              ? `<div class="turn" tabindex="0" role="slider" aria-label="Turn the ${title} layout" aria-valuemin="-48" aria-valuemax="48"></div><small>Drag to turn</small>`
              : ''
          }
        </div>
      </div>
    </section>`;
    })
    .join('')}</main>
  <nav id="shelf" aria-label="Layouts from above">
    <div>${ids
      .map(
        (id) =>
          `<button type="button" data-to="${id}" data-livery="${id}" style="${width(id)}"><img src="${art[id].thumb}" alt="" style="view-transition-name:above-${id}">${projects[id].title}</button>`,
      )
      .join('')}</div>
    <button type="button" id="open-yard"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 4h11v7H3zM17 4h4v7h-4zM3 14h6v6H3zM12 14h9v6h-9z"/></svg>All layouts</button>
  </nav>
  <section id="yard" aria-label="All layouts" class="${ids.length < 3 ? 'few' : ''}">
    <div class="lead"><h2>${ids.length} layouts from above</h2><div class="metre">1 metre</div><div id="eras" class="segments" role="group" aria-label="Era"></div></div>
    <div id="wall">${ids
      .map(
        (id) =>
          `<button type="button" class="field" data-to="${id}" data-livery="${id}" data-era="${projects[id].era}" style="${width(id)}"><span><img loading="lazy" src="${art[id].top}" alt="" style="view-transition-name:above-${id}"></span><span class="facts"><b>${projects[id].title}</b><span>${projects[id].place}</span><span>${measure(id)}</span></span></button>`,
      )
      .join('')}</div>
  </section>`;
  document.body.append(root);

  const $ = <E extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<E>(selector)!;
  const all = <E extends HTMLElement = HTMLElement>(selector: string) => [
    ...root.querySelectorAll<E>(selector),
  ];
  const train = $('#coaches'),
    shelf = $('#shelf > div'),
    coaches = all('.coach');
  const inYard = () => root.classList.contains('yard');
  const inHash = () => ids.find((id) => '#' + id === location.hash);
  let current = inHash() ?? ids[0];

  // Opening a layout and coming Back should land on the same coach. A local
  // file may refuse a new address. The page works without it.
  function remember(yard: boolean, push = false) {
    const url = location.pathname + (yard ? '?layouts' : '') + '#' + current;
    try {
      if (push) history.pushState(null, '', url);
      else history.replaceState(null, '', url);
    } catch {
      /* keep the old address */
    }
  }
  function mark(id: ProjectId) {
    current = id;
    for (const b of all('#shelf [data-to]')) {
      const active = b.dataset.to === id;
      b.setAttribute('aria-current', String(active));
      if (active)
        shelf.scrollTo({
          left: b.offsetLeft - (shelf.clientWidth - b.offsetWidth) / 2,
          behavior: calm ? 'instant' : 'smooth',
        });
    }
    $<HTMLAnchorElement>('#open-catalog').href = layoutUrl(id, 'build');
  }
  function go(id: ProjectId, behavior: ScrollBehavior = calm ? 'instant' : 'smooth') {
    const coach = coaches[ids.indexOf(id)];
    train.scrollTo({
      left: coach === coaches.at(-1) ? train.scrollWidth : coach.offsetLeft - coaches[0].offsetLeft,
      behavior,
    });
  }
  const change = (update: () => void) => {
    if (document.startViewTransition && !calm) document.startViewTransition(update);
    else update();
  };
  function show(yard: boolean) {
    root.classList.toggle('yard', yard);
    if (yard) $('#yard').scrollTop = 0;
    else {
      mark(current);
      go(current, 'instant');
    }
  }
  function openYard(yard: boolean) {
    if (yard === inYard()) return;
    change(() => show(yard));
    remember(yard, true);
  }
  $('#open-yard').onclick = () => openYard(true);
  $('#leave-yard').onclick = () => openYard(false);
  shelf.onclick = (e) => {
    const to = (e.target as Element).closest<HTMLElement>('[data-to]')?.dataset.to;
    if (to) go(to as ProjectId);
  };
  $('#wall').onclick = (e) => {
    const to = (e.target as Element).closest<HTMLElement>('[data-to]')?.dataset.to;
    if (!to) return;
    current = to as ProjectId;
    openYard(false);
  };
  window.addEventListener('popstate', () => {
    current = inHash() ?? current;
    show(new URLSearchParams(location.search).has('layouts'));
  });

  const eras = [...new Set(ids.map((id) => projects[id].era))];
  $('#eras').hidden = ids.length < filterFrom;
  for (const era of ['All', ...eras]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = era;
    b.setAttribute('aria-pressed', String(era === 'All'));
    b.onclick = () =>
      change(() => {
        for (const other of all('#eras button')) other.setAttribute('aria-pressed', String(other === b));
        for (const field of all('.field')) field.hidden = era !== 'All' && field.dataset.era !== era;
      });
    $('#eras').append(b);
  }

  // Only the coach in front loads and plays its clip. The still under it is the first
  // frame. People who ask for less motion or data keep the still.
  const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  const half = 0.55;
  const onScreen = new Set<HTMLVideoElement>();
  // Safari streams video only from servers that can send part of a file, which
  // Cloudflare's static files don't. Fetch the whole clip and play it locally.
  async function roll(video: HTMLVideoElement) {
    onScreen.add(video);
    const { src } = video.dataset;
    if (src) {
      delete video.dataset.src;
      const response = await fetch(src);
      if (!response.ok) return;
      video.src = URL.createObjectURL(await response.blob());
    }
    if (video.src && onScreen.has(video)) await video.play();
  }
  const watch = new IntersectionObserver(
    (entries) => {
      for (const { target, intersectionRatio } of entries) {
        const video = target.querySelector('video');
        if (video && !calm && !saving) {
          // Without the clip, the still remains.
          if (intersectionRatio >= half) roll(video).catch(() => {});
          else {
            onScreen.delete(video);
            video.pause();
          }
        }
        if (intersectionRatio >= half && !inYard()) {
          const id = (target as HTMLElement).dataset.coach as ProjectId;
          if (id === current) continue;
          mark(id);
          remember(false);
        }
      }
    },
    { root: train, threshold: half },
  );
  for (const video of all<HTMLVideoElement>('video'))
    video.onplaying = () => video.classList.add('playing');

  // The table turns through ready-made pictures. They load when a pointer or
  // the keyboard first reaches it.
  for (const handle of all('.turn')) {
    const id = handle.closest<HTMLElement>('.coach')!.dataset.coach as ProjectId;
    const picture = handle.parentElement!.querySelector('img')!;
    const urls = art[id].turns,
      frames: HTMLImageElement[] = [];
    let angle = front,
      from: { x: number; angle: number } | undefined;
    const load = () =>
      urls.forEach((url, i) => {
        frames[i] ??= Object.assign(new Image(), { src: url });
      });
    const turn = (next: number) => {
      angle = Math.max(0, Math.min(urls.length - 1, next));
      const i = Math.round(angle),
        degrees = (i - 12) * step;
      handle.setAttribute('aria-valuenow', String(degrees));
      handle.setAttribute(
        'aria-valuetext',
        degrees ? Math.abs(degrees) + '° ' + (degrees < 0 ? 'left' : 'right') : 'Straight on',
      );
      const frame = frames[i];
      if (!frame) return;
      const place = () => {
        if (Math.round(angle) === i) picture.src = frame.src;
      };
      if (frame.complete) place();
      else frame.onload = place;
    };
    turn(front);
    handle.onpointerenter = handle.onfocus = load;
    handle.onpointerdown = (e) => {
      if (e.button) return;
      load();
      from = { x: e.clientX, angle };
      handle.setPointerCapture(e.pointerId);
    };
    handle.onpointermove = (e) => {
      if (from) turn(from.angle - (e.clientX - from.x) / 15);
    };
    handle.onpointerup = handle.onpointercancel = () => (from = undefined);
    handle.onkeydown = (e) => {
      const by = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
      if (!by) return;
      e.preventDefault();
      turn(angle + by);
    };
  }

  $('#open-help').onclick = async () => {
    const { modal, modalHead } = await import('../interface/controls.ts');
    if (!$('#start-help'))
      root.insertAdjacentHTML(
        'beforeend',
        modal('start-help', modalHead('Welcome to Layout Yard', 'close-help', 'Close') + helpText),
      );
    $<UiDialogElement>('#start-help').open = true;
  };
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (root.querySelector('ui-dialog-content[data-open]')) return;
    if (inYard()) {
      if (e.key === 'Escape') openYard(false);
      return;
    }
    const next = ids[ids.indexOf(current) + ({ ArrowRight: 1, ArrowLeft: -1 }[e.key] ?? NaN)];
    if (!next) return;
    e.preventDefault();
    go(next);
  });
  window.addEventListener('resize', () => {
    if (!inYard()) go(current, 'instant');
  });
  show(query.has('layouts'));
  for (const coach of coaches) watch.observe(coach);
}
