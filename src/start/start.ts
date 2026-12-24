// The start page: a train of coaches, one for each layout. It shows finished
// pictures and clips, so it never loads the 3D scenes.
import { layoutUrl } from '../interface/layouts.ts';
import { icon } from '../interface/icons.ts';
import { recognize } from '../project/connected.ts';
import { open, projects, starters, tableSize } from '../railway/projects.ts';
import type { UiDialogElement } from '../interface/controls.ts';
import { artwork, type Artwork } from './media.ts';
import { sketchToTrack } from './sketch.ts';
import { privacyLinks, track, trackPage } from '../analytics/analytics.ts';

// Where to crop the window, how large the table stands under it, and whether
// the window band has its own color and belt line.
const framing: Record<keyof typeof starters, { focus: number; zoom: number; belt?: boolean }> = {
  lapland: { focus: 50, zoom: 0.95, belt: true },
  falkenried: { focus: 62, zoom: 1.16 },
  bernina: { focus: 46, zoom: 1, belt: true },
  kyoto: { focus: 50, zoom: 0.98, belt: true },
  montana: { focus: 50, zoom: 0.98, belt: true },
};
// What a layout of the owner can already show
type Stage = 'waiting' | 'proposed' | 'approved' | 'built' | 'finished';
interface Coach {
  id: string;
  title: string;
  description: string;
  place: string;
  era: string;
  // Not known before the first track
  track?: string;
  size?: readonly [number, number];
  art: Pick<Artwork, 'still' | 'clip' | 'turns' | 'top' | 'thumb'>;
  focus: number;
  zoom: number;
  belt?: boolean;
  stage: Stage;
  // Made with an AI app and kept in this browser
  own?: boolean;
}
const drawnTrack = 'drawn';

// Eras are worth filtering only once there is a yard full of layouts.
const filterFrom = 6;
const front = 7,
  step = 4;

const helpText = `
  <p>Each coach is a complete H0 model railway. Pick one along the bottom, or choose <b>All layouts</b> to see them side by side at the same scale.</p>
  <dl>
    <div><dt>Run the train</dt><dd>Ride along, change cameras and set the speed</dd></div>
    <div><dt>Sound</dt><dd>In Run, use the speaker or M to listen and T to blow the whistle or horn</dd></div>
    <div><dt>Build</dt><dd>Change the train, paint models and place scenery</dd></div>
    <div><dt>Track plan</dt><dd>See the bare track and its heights</dd></div>
    <div><dt>Turn a layout</dt><dd>Drag the table, or use ← and → on it</dd></div>
    <div><dt>Next coach</dt><dd>Scroll sideways, or use ← and →</dd></div>
    <div><dt>Design with AI</dt><dd>Turn your own drawing into a layout with Claude, ChatGPT or Codex</dd></div>
  </dl>
  <p>This browser saves your changes for each layout separately.</p>
  ${privacyLinks()}`;

const starterCoach = (id: keyof typeof starters): Coach => {
  const { title, description, place, era, track } = projects[id];
  const base = { id, title, description, place, era, track: track.title, size: tableSize(projects[id]) };
  return { ...base, art: artwork(id), ...framing[id], stage: 'finished' };
};
// Layouts that an AI app made for the owner, newest first. Reading them needs the track
// code, so people without any never load it.
async function ownCoaches(): Promise<Coach[]> {
  const { list } = await import('../project/store.ts');
  const all = await list();
  if (!all.length) return [];
  all.forEach(recognize);
  const [{ compose }, { planPicture }] = await Promise.all([
    import('../project/draft.ts'),
    import('../track/drawing.ts'),
  ]);
  return all.flatMap((own): Coach[] => {
    const { id, draft, pictures } = own;
    const nothing = { still: '', turns: [], top: '', thumb: '' };
    const waiting: Coach = {
      ...{ id, own: true, title: draft?.title ?? 'New layout', place: draft?.setting.place ?? '', era: '' },
      description: 'Your AI app is working on the first track. It appears here as soon as it’s ready.',
      ...{ art: nothing, focus: 50, zoom: 1, stage: 'waiting' },
    };
    if (!draft?.track) return [waiting];
    try {
      const project = (projects[id] = open(compose(draft)));
      const approved = draft.approved === draft.track.revision,
        built = project.scene.kind === 'made',
        stage: Stage = built ? (pictures ? 'finished' : 'built') : approved ? 'approved' : 'proposed';
      const drawn = project.line.single ? '' : planPicture(project.line as Parameters<typeof planPicture>[0]);
      const { title, description, place, era, track } = project;
      return [
        {
          ...{ id, own: true, title, place, era, stage, track: track.title, size: tableSize(project) },
          description:
            built
              ? description
              : stage === 'approved'
                ? 'The track is settled. Your AI app is building the scenery.'
                : 'A track is ready. Look at it, then tell your AI app what you think.',
          art:
            stage === 'finished'
              ? { still: pictures!.window, turns: [pictures!.table], top: pictures!.top, thumb: pictures!.top }
              : { still: drawnTrack, turns: [drawn], top: drawn, thumb: drawn },
          ...{ focus: 50, zoom: stage === 'finished' ? 1.05 : 0.86 },
        },
      ];
    } catch (e) {
      // One damaged layout must not hide the others. Its owner can still remove it.
      console.warn(id, e);
      return [{ ...waiting, description: 'This layout can’t be shown, because its data is damaged. You can download or delete it.' }];
    }
  });
}

export async function start(query: URLSearchParams) {
  const root = document.createElement('div');
  root.id = 'start';
  const own = await ownCoaches();
  const all = [...own, ...(Object.keys(starters) as (keyof typeof starters)[]).map(starterCoach)];
  if (own.length) {
    const { installThemes } = await import('../project/theme.ts');
    installThemes(Object.values(projects), projects.falkenried.theme);
  }
  const coachOf = Object.fromEntries(all.map((c) => [c.id, c]));
  const ids = all.map((c) => c.id);
  // The last coach is the way to a new layout.
  const fresh = 'new',
    stops = [...ids, fresh];
  const measure = ({ size }: Coach) => (size ? size.map((side) => side.toFixed(2)).join(' × ') + ' m' : '');
  // The pictures from above include a rim of one scene unit on each side.
  const width = ({ size = [2.4, 1.2] }: Coach) => `--table:${(size[0] + 0.023).toFixed(3)}`;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.innerHTML = `
  <header>
    <h1 class="mark">Layout Yard</h1>
    <button type="button" id="leave-yard">Back to the train</button>
    <a id="open-catalog">Catalog</a>
    <button type="button" id="open-help">Help</button>
    <button type="button" class="design-new" data-design>Design<span>with AI</span></button>
  </header>
  <main id="coaches">${all
    .map((coach) => {
      const { id, title, description, place, era, track, art, focus, zoom, belt, stage } = coach;
      const { clip, turns } = art,
        lazy = id === ids[0] ? '' : ' loading="lazy"';
      const [main, to] = (
        {
          finished: ['Run the train', 'run'],
          built: ['Run the train', 'run'],
          approved: ['Track plan', 'track'],
          proposed: ['Look at the track', 'track'],
          waiting: ['Open', 'track'],
        } as const
      )[stage];
      const links =
        stage === 'finished' || stage === 'built'
          ? `<a href="${layoutUrl(id, 'build')}">Build</a><a href="${layoutUrl(id, 'track')}">Track plan</a>`
          : stage === 'waiting'
            ? ''
            : `<a href="${layoutUrl(id, 'parts')}">Parts and budget</a>`;
      const facts = [
        place && era ? [place, era] : place && ['Place', place],
        track && ['Track', track],
        coach.size && ['Table', measure(coach)],
      ].filter((f) => !!f);
      return `<section class="coach${belt ? ' belt' : ''}" data-coach="${id}" data-livery="${id}" aria-label="${title}">
      <div class="side"><a class="glass" href="${layoutUrl(id, to)}" aria-label="${main}: ${title}" style="--focus:${focus}%">
        ${stage === 'finished' ? `<img src="${art.still}" alt=""${lazy}>` : `<span class="baize">${stage === 'waiting' ? sketchToTrack() : `<img src="${turns[0]}" alt="">`}</span>`}
        ${clip ? `<video data-src="${clip}" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video>` : ''}
      </a></div>
      <div class="below">
        <h2${title.length > 13 ? ' class="long"' : ''}>${title}</h2>
        <p>${description}</p>
        <dl>${facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
        <div class="go"><a class="main" href="${layoutUrl(id, to)}">${main}</a>${links}${
          coach.own
            ? `<button type="button" data-more="${id}" title="More" aria-label="More for ${title}">${icon('more')}</button>`
            : ''
        }</div>
        ${
          stage === 'finished'
            ? `<div class="table" style="--zoom:${zoom}">
          <img src="${turns.at(front) ?? turns[0]}" alt="The whole ${title} layout" draggable="false"${lazy}>
          ${
            turns.length > 1
              ? `<div class="turn" tabindex="0" role="slider" aria-label="Turn the ${title} layout" aria-valuemin="-48" aria-valuemax="48"></div><small>Drag to turn</small>`
              : ''
          }
        </div>`
            : ''
        }
      </div>
    </section>`;
    })
    .join('')}<section class="coach fresh" data-coach="${fresh}" aria-label="Your own layout">
      <div class="side"><button type="button" class="glass" data-design aria-label="Design with AI"><span class="baize">${sketchToTrack()}</span></button></div>
      <div class="below">
        <h2 class="long">Your own layout</h2>
        <p>Draw a track on paper and say where and when it runs. Claude, ChatGPT or Codex builds it from real Märklin track, with a parts list. Then come the land, the buildings and the trains.</p>
        <div class="go"><button type="button" class="main" data-design>Design with AI</button><button type="button" id="open-file">Open a layout file</button></div>
        <p id="file-reply" role="status"></p>
        <input type="file" id="layout-file" accept=".json,application/json" hidden>
      </div>
    </section></main>
  <nav id="shelf" aria-label="Layouts from above">
    <div>${all
      .map(
        (c) =>
          `<button type="button" data-to="${c.id}" data-livery="${c.id}" style="${width(c)}">${c.art.thumb ? `<img src="${c.art.thumb}" alt="" style="view-transition-name:above-${c.id}">` : icon('pencil')}<span>${c.title}</span></button>`,
      )
      .join('')}<button type="button" class="fresh" data-to="${fresh}">${icon('add')}<span>New</span></button></div>
    <button type="button" id="open-yard"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 4h11v7H3zM17 4h4v7h-4zM3 14h6v6H3zM12 14h9v6h-9z"/></svg>All layouts</button>
  </nav>
  <section id="yard" aria-label="All layouts" class="${ids.length < 3 ? 'few' : ''}">
    <div class="lead"><h2>${ids.length} layouts from above</h2><div class="metre">1 metre</div><div id="eras" class="segments" role="group" aria-label="Era"></div></div>
    <div id="wall">${all
      .map(
        (c) =>
          `<button type="button" class="field" data-to="${c.id}" data-livery="${c.id}" data-era="${c.era}" style="${width(c)}"><span>${c.art.top ? `<img loading="lazy" src="${c.art.top}" alt="" style="view-transition-name:above-${c.id}">` : icon('pencil')}</span><span class="facts"><b>${c.title}</b><span>${c.place}</span><span>${measure(c)}</span></span></button>`,
      )
      .join('')}<button type="button" class="field fresh" data-design><span>${icon('add')}</span><span class="facts"><b>Design with AI</b><span>From your own drawing</span></span></button></div>
  </section>`;
  document.body.append(root);

  const $ = <E extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<E>(selector)!;
  const every = <E extends HTMLElement = HTMLElement>(selector: string) => [
    ...root.querySelectorAll<E>(selector),
  ];
  const train = $('#coaches'),
    shelf = $('#shelf > div'),
    coaches = every('.coach');
  const inYard = () => root.classList.contains('yard');
  const inHash = () => stops.find((id) => '#' + id === location.hash);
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
  function mark(id: string) {
    current = id;
    for (const b of every('#shelf [data-to]')) {
      const active = b.dataset.to === id;
      b.setAttribute('aria-current', String(active));
      if (active)
        shelf.scrollTo({
          left: b.offsetLeft - (shelf.clientWidth - b.offsetWidth) / 2,
          behavior: calm ? 'instant' : 'smooth',
        });
    }
    // Only a layout with scenery has a catalog.
    const shown = coachOf[id]?.stage === 'finished' ? id : 'falkenried';
    $<HTMLAnchorElement>('#open-catalog').href = layoutUrl(shown, 'build');
  }
  function go(id: string, behavior: ScrollBehavior = calm ? 'instant' : 'smooth') {
    const coach = coaches[stops.indexOf(id)];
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
    trackPage(yard ? 'layouts' : 'home');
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
    if (to) go(to);
  };
  $('#wall').onclick = (e) => {
    const to = (e.target as Element).closest<HTMLElement>('[data-to]')?.dataset.to;
    if (!to) return;
    current = to;
    openYard(false);
  };
  window.addEventListener('popstate', () => {
    current = inHash() ?? current;
    show(new URLSearchParams(location.search).has('layouts'));
  });

  const eras = [...new Set(all.map((c) => c.era).filter(Boolean))];
  $('#eras').hidden = ids.length < filterFrom;
  for (const era of ['All', ...eras]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = era;
    b.setAttribute('aria-pressed', String(era === 'All'));
    b.onclick = () =>
      change(() => {
        for (const other of every('#eras button')) other.setAttribute('aria-pressed', String(other === b));
        for (const field of every('.field')) field.hidden = era !== 'All' && field.dataset.era !== era;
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
        target.classList.toggle('front', intersectionRatio >= half);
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
          const id = (target as HTMLElement).dataset.coach!;
          if (id === current) continue;
          mark(id);
          remember(false);
        }
      }
    },
    { root: train, threshold: half },
  );
  for (const video of every<HTMLVideoElement>('video'))
    video.onplaying = () => video.classList.add('playing');

  // The table turns through ready-made pictures. They load when a pointer or
  // the keyboard first reaches it.
  for (const handle of every('.turn')) {
    const id = handle.closest<HTMLElement>('.coach')!.dataset.coach!;
    const picture = handle.parentElement!.querySelector('img')!;
    const urls = coachOf[id].art.turns,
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
  const design = async () => (await import('./design.ts')).openDesign(root);
  for (const b of every('[data-design]')) b.onclick = design;
  for (const b of every('[data-more]'))
    b.onclick = async () => (await import('./manage.ts')).manage(root, b.dataset.more!);
  const file = $<HTMLInputElement>('#layout-file');
  $('#open-file').onclick = () => file.click();
  file.onchange = async () => {
    const [picked] = file.files ?? [];
    file.value = '';
    if (!picked) return;
    const { openFile } = await import('../project/store.ts');
    try {
      const id = await openFile(picked);
      track('layout_file', { action: 'opened' });
      const { draft } = (await (await import('../project/store.ts')).load(id))!;
      const ready = draft?.track && draft.approved === draft.track.revision && Object.keys(draft.files).length;
      location.assign(layoutUrl(id, ready ? 'run' : 'track'));
    } catch (e) {
      $('#file-reply').textContent = (e as Error).message;
    }
  };
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (root.querySelector('ui-dialog-content[data-open]')) return;
    if (inYard()) {
      if (e.key === 'Escape') openYard(false);
      return;
    }
    const next = stops[stops.indexOf(current) + ({ ArrowRight: 1, ArrowLeft: -1 }[e.key] ?? NaN)];
    if (!next) return;
    e.preventDefault();
    go(next);
  });
  window.addEventListener('resize', () => {
    if (!inYard()) go(current, 'instant');
  });
  show(query.has('layouts'));
  for (const coach of coaches) watch.observe(coach);
  if (query.has('design')) void design();
}
