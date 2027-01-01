// The start page: a train of coaches, one for each layout. It shows finished
// pictures and clips, so it never loads the 3D scenes.
import { layoutUrl, startPage, type View } from '../interface/layouts.ts';
import { icon } from '../interface/icons.ts';
import { opening, type Opening } from '../interface/opening.ts';
import { yardHeader } from '../interface/site-header.ts';
import { recognize } from '../project/connected.ts';
import type { Kept } from '../project/store.ts';
import { open, projects, starters, tableSize } from '../railway/projects.ts';
import type { UiDialogElement } from '../interface/controls.ts';
import { artwork, type Artwork } from './media.ts';
import { sketchToTrack } from './sketch.ts';
import { privacyLinks, trackPage } from '../analytics/analytics.ts';

// Where to crop the window, how large the table stands under it, and whether
// the window band has its own color and belt line.
const framing: Record<keyof typeof starters, { focus: number; zoom: number; belt?: boolean }> = {
  lapland: { focus: 50, zoom: 0.95, belt: true },
  falkenried: { focus: 62, zoom: 1.16 },
  bernina: { focus: 46, zoom: 1, belt: true },
  kyoto: { focus: 50, zoom: 0.98, belt: true },
  montana: { focus: 50, zoom: 0.98, belt: true },
  'falkenried-1945': { focus: 50, zoom: 0.98, belt: true },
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
  // Made with an AI app or imported, and kept in this browser. Without a draft there is nothing to export.
  own?: 'layout' | 'empty';
  kept?: Kept;
  damaged?: boolean;
  // The owner's own copies of this starter
  copies?: { id: string; title: string }[];
}
const drawnTrack = 'drawn';

// Eras are worth filtering only once there is a yard full of layouts.
const filterFrom = 6;
const front = 7,
  step = 4;

const helpText = `
  <p>Each coach is a complete H0 model railway. Pick one along the bottom, or choose <b>All layouts</b> to see them side by side at the same scale.</p>
  <dl>
    <div><dt>Play</dt><dd>Ride along, drive the trains and set the points and signals</dd></div>
    <div><dt>Build</dt><dd>Change the train, paint models and place scenery</dd></div>
    <div><dt>Plan</dt><dd>See the bare track, its parts and what they cost</dd></div>
    <div><dt>Catalog</dt><dd>See every model. All of them work on every layout</dd></div>
    <div><dt>Turn a layout</dt><dd>Drag the table, or use ← and → on it</dd></div>
    <div><dt>Next coach</dt><dd>Scroll sideways, or use ← and →</dd></div>
    <div><dt>Design with AI</dt><dd>Turn your own drawing into a layout with Claude, ChatGPT or Codex</dd></div>
    <div><dt>Yours</dt><dd>The ones you made or imported, and your copies of the starters. Export one as a zip file, then import it in any browser</dd></div>
    <div><dt>Your own copy</dt><dd>Change a starter in Build, and it becomes your own layout. The starter stays as it is</dd></div>
  </dl>
  <p>This browser keeps your layouts.</p>
  ${privacyLinks()}`;

const starterCoach = (id: keyof typeof starters): Coach => {
  const { title, description, place, era, track } = projects[id];
  const base = { id, title, description, place, era, track: track.title, size: tableSize(projects[id]) };
  return { ...base, art: artwork(id), ...framing[id], stage: 'finished' };
};
// The owner's layouts, newest first: copies of starters, and those that an AI app made. Reading them needs the track
// code, so people without any never load it.
async function ownCoaches(): Promise<Coach[]> {
  const { list } = await import('../project/store.ts');
  const all = await list();
  if (!all.length) return [];
  all.forEach(recognize);
  const [{ compose }, { planPicture }, { isCopy, projectOf }] = await Promise.all([
    import('../project/draft.ts'),
    import('../track/drawing.ts'),
    import('../project/copies.ts'),
  ]);
  return all.flatMap((own): Coach[] => {
    const { id, draft, pictures } = own;
    const nothing = { still: '', turns: [], top: '', thumb: '' };
    const waiting: Coach = {
      ...{ id, kept: own, own: draft || own.copy ? 'layout' : 'empty', title: own.copy?.title ?? draft?.title ?? 'New layout', place: draft?.setting?.place ?? '', era: '' },
      description: 'Your AI app is working on the first track. It appears here as soon as it’s ready.',
      ...{ art: nothing, focus: 50, zoom: 1, stage: 'waiting' },
    };
    try {
      if (isCopy(own)) {
        const { from } = own.copy,
          project = open(projectOf(own)),
          { title, description, place, era, track } = project,
          // Until it has pictures of its own, it looks like the starter.
          art = pictures ? { still: pictures.window, turns: [pictures.table], top: pictures.top, thumb: pictures.top } : artwork(from);
        projects[id] = project;
        return [
          {
            ...{ id, title, description, place, era, art, kept: own, own: 'layout', stage: 'finished', track: track.title, size: tableSize(project) },
            ...framing[from as keyof typeof starters],
            ...(pictures ? { focus: 50, zoom: 1.05 } : {}),
          },
        ];
      }
      if (!draft?.track) return [waiting];
      const project = open(compose(draft));
      const approved = draft.approved === draft.track.revision,
        built = project.scene.kind === 'made',
        stage: Stage = built ? (pictures ? 'finished' : 'built') : approved ? 'approved' : 'proposed';
      const drawn = project.line.single ? '' : planPicture(project.line as Parameters<typeof planPicture>[0]);
      const { title, description, place, era, track } = project;
      projects[id] = project;
      return [
        {
          ...{ id, kept: own, own: 'layout', title, place, era, stage, track: track.title, size: tableSize(project) },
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
      return [{ ...waiting, damaged: true, description: 'We couldn’t open this layout. You can still export it or delete it.' }];
    }
  });
}

// A layout opens in the page of the coach that it was picked from, behind this picture.
export type Enter = (id: string, address: string, curtain: Opening, leave: () => void) => void;

export async function start(query: URLSearchParams, enter: Enter) {
  const gone = new AbortController(),
    { signal } = gone;
  const root = document.createElement('div');
  root.id = 'start';
  const own = await ownCoaches();
  const all = [...own, ...(Object.keys(starters) as (keyof typeof starters)[]).map(starterCoach)];
  for (const starter of all) if (!starter.own) starter.copies = own.filter(({ id }) => projects[id]?.from === starter.id);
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
  const across = ({ size = [2.4, 1.2] }: Coach) => size[0] + 0.023;
  const width = (c: Coach) => `--table:${across(c).toFixed(3)}`;
  root.style.setProperty('--widest', Math.max(...all.map(across)).toFixed(3));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const owner = ({ id, title, own }: Coach) =>
    own
      ? `<div class="owner"><span class="tag">Yours</span>${
          own === 'layout'
            ? `<button type="button" data-export="${id}" aria-label="Export layout: ${title}">${icon('export')}<span>Export<span> layout</span></span></button>`
            : ''
        }<button type="button" data-delete="${id}" aria-label="Delete layout: ${title}">${icon('delete')}Delete</button></div>`
      : '';

  const above = (c: Coach) =>
    `<button type="button" data-to="${c.id}" data-livery="${c.id}" style="${width(c)}">${c.art.thumb ? `<img src="${c.art.thumb}" alt="" style="view-transition-name:above-${c.id}">` : icon('pencil')}<span>${c.title}</span></button>`;
  const group = (name: string, coaches: Coach[]) =>
    `<div class="group" role="group" aria-label="${name}"><b aria-hidden="true">${name}</b><div>${coaches.map(above).join('')}</div></div>`;

  root.innerHTML = `
  ${yardHeader('layouts')}
  <main id="coaches">${all
    .map((coach) => {
      const { id, title, description, place, era, track, art, focus, zoom, belt, stage } = coach;
      const { clip, turns } = art,
        lazy = id === ids[0] ? '' : ' loading="lazy"';
      const [main, to] = (
        {
          finished: ['Play', 'play'],
          built: ['Play', 'play'],
          approved: ['Plan', 'track'],
          proposed: ['Look at the track', 'track'],
          waiting: ['Open', 'track'],
        } satisfies Record<Stage, [string, View]> as Record<Stage, [string, View]>
      )[stage];
      const href = coach.damaged ? '' : `href="${layoutUrl(id, to)}"`;
      const links =
        stage === 'finished' || stage === 'built'
          ? `<a href="${layoutUrl(id, 'build')}">Build</a><a href="${layoutUrl(id, 'track')}">Plan</a>`
          : stage === 'waiting'
            ? ''
            : `<a href="${layoutUrl(id, 'parts')}">Parts and budget</a>`;
      const facts = [
        place && era ? [place, era] : place && ['Place', place],
        track && ['Track', track],
        coach.size && ['Table', measure(coach)],
      ].filter((f) => !!f);
      return `<section class="coach${belt ? ' belt' : ''}" data-coach="${id}" data-livery="${id}" aria-label="${title}">
      <div class="side"><a class="glass" ${href} aria-label="${main}: ${title}" style="--focus:${focus}%">
        ${stage === 'finished' ? `<img src="${art.still}" alt=""${lazy}>` : `<span class="baize">${stage === 'waiting' ? sketchToTrack() : `<img src="${turns[0]}" alt="">`}</span>`}
        ${clip ? `<video data-src="${clip}" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video>` : ''}
      </a></div>
      <div class="below">
        ${coach.own ? owner(coach) : '<div class="owner"><span class="tag starter">Starter</span></div>'}
        <h2${title.length > 13 ? ' class="long"' : ''}>${title}</h2>
        <p>${description}</p>
        <dl>${facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
        ${coach.damaged ? '' : `<div class="go"><a class="main" ${href}>${main}</a>${links}</div>`}
        ${coach.copies?.length ? `<p class="copies">Your ${coach.copies.length > 1 ? 'copies' : 'copy'}: ${coach.copies.map((c) => `<a href="${startPage(c.id)}">${c.title}</a>`).join(', ')}</p>` : ''}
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
        <div class="go"><button type="button" class="main" data-design>Design with AI</button><button type="button" data-import>Import a layout</button></div>
      </div>
    </section></main>
  <nav id="shelf" aria-label="Layouts from above">
    <div>${
      own.length ? group('Yours', own) + group('Starters', all.slice(own.length)) : all.map(above).join('')
    }<button type="button" class="fresh" data-to="${fresh}">${icon('add')}<span>New</span></button></div>
    <button type="button" id="open-yard"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 4h11v7H3zM17 4h4v7h-4zM3 14h6v6H3zM12 14h9v6h-9z"/></svg>All layouts</button>
  </nav>
  <section id="yard" aria-label="All layouts" class="${ids.length < 3 ? 'few' : ''}">
    <div class="lead"><button type="button" id="leave-yard" aria-label="Back to the train" title="Back to the train">${icon('back')}</button><h2>${ids.length} layouts from above</h2><button type="button" data-import>Import a layout</button><div class="metre">1 metre</div><div id="eras" class="segments" role="group" aria-label="Era"></div></div>
    <div id="wall">${all
      .map(
        (c) =>
          `<div class="plot" data-livery="${c.id}" data-era="${c.era}" style="${width(c)}">${owner(c)}<button type="button" class="field" data-to="${c.id}"><span>${c.art.top ? `<img loading="lazy" src="${c.art.top}" alt="" style="view-transition-name:above-${c.id}">` : icon('pencil')}</span><span class="facts"><b>${c.title}</b><span>${c.place}</span><span>${measure(c)}</span></span></button></div>`,
      )
      .join('')}<div class="plot fresh"><button type="button" class="field" data-design><span>${icon('add')}</span><span class="facts"><b>Design with AI</b><span>From your own drawing</span></span></button></div></div>
  </section>
  <p id="file-reply" role="status"></p>
  <input type="file" id="layout-file" accept=".zip,.json,application/zip,application/json" hidden>`;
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
  }
  // A pick is there at once, so the next click belongs to the coach that was picked.
  function go(id: string, arrives = !calm) {
    const coach = coaches[stops.indexOf(id)],
      back = stops.indexOf(id) < stops.indexOf(current);
    train.scrollTo({
      left: coach === coaches.at(-1) ? train.scrollWidth : coach.offsetLeft - coaches[0].offsetLeft,
      behavior: 'instant',
    });
    if (id === current) return;
    mark(id);
    remember(false);
    if (!arrives) return;
    coach.animate([{ opacity: 0.25, transform: `translateX(${back ? -56 : 56}px)` }, { opacity: 1, transform: 'none' }], {
      duration: 260,
      easing: 'cubic-bezier(.2,.8,.2,1)',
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
      go(current, false);
    }
  }
  function openYard(yard: boolean) {
    if (yard === inYard()) return;
    change(() => show(yard));
    remember(yard, true);
  }
  $('#open-yard').onclick = () => openYard(true);
  $('#leave-yard').onclick = () => openYard(false);
  // The logo and "Layouts" lead to the train of coaches, which is this page.
  for (const a of every('.home, .pages [aria-current]'))
    a.onclick = (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      openYard(false);
    };
  train.addEventListener('click', (e) => {
    const coach = (e.target as Element).closest<HTMLElement>('.coach'),
      id = coach?.dataset.coach;
    if (!id) return;
    // The edge of the next coach only brings it to the front.
    if (id !== current) {
      e.preventDefault();
      e.stopPropagation();
      return go(id);
    }
    const link = (e.target as Element).closest<HTMLAnchorElement>('.glass, .go a'),
      address = link?.getAttribute('href');
    if (!address || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || coachOf[id].stage === 'waiting') return;
    e.preventDefault();
    depart(coach, address);
  }, { capture: true });
  // The window grows, or the table is lifted out, and the layout loads behind it.
  function depart(coach: HTMLElement, address: string) {
    const id = coach.dataset.coach!,
      { focus, kept } = coachOf[id],
      asked = new URLSearchParams(address),
      video = coach.querySelector<HTMLVideoElement>('video.playing');
    document.documentElement.dataset.livery = id;
    watch.disconnect();
    gone.abort();
    root.inert = true;
    root.classList.add('leaves');
    const curtain = opening(projects[id], asked.has('play') ? 'play' : asked.has('build') ? 'build' : 'plan', kept, {
      glass: coach.querySelector('.glass')!.getBoundingClientRect(),
      table: coach.querySelector('.table img')?.getBoundingClientRect(),
      clip: video ?? undefined,
      focus: focus / 100,
    });
    enter(id, address, curtain, () => {
      // The clip in the window goes on in the opening. The others are done.
      for (const { src } of every<HTMLVideoElement>('video')) if (src.startsWith('blob:')) URL.revokeObjectURL(src);
      root.remove();
    });
  }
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
  }, { signal });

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
        for (const plot of every('.plot')) plot.hidden = era !== 'All' && plot.dataset.era !== era;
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
      const response = await fetch(src, { signal });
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
  // What happened to a file. It goes away by itself.
  let quiet = 0;
  const say = (text: string) => {
    clearTimeout(quiet);
    $('#file-reply').textContent = text;
    quiet = window.setTimeout(() => ($('#file-reply').textContent = ''), 12_000);
  };
  const manage = () => import('./manage.ts');
  for (const b of every('[data-export]')) b.onclick = async () => (await manage()).exportOwn(b.dataset.export!, say);
  for (const b of every('[data-delete]')) b.onclick = async () => (await manage()).askDelete(root, b.dataset.delete!);
  const file = $<HTMLInputElement>('#layout-file');
  for (const b of every('[data-import]')) b.onclick = () => file.click();
  file.onchange = async () => {
    const [picked] = file.files ?? [];
    file.value = '';
    if (picked) await (await manage()).importOwn(picked, say);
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
  }, { signal });
  window.addEventListener('resize', () => {
    if (!inYard()) go(current, false);
  }, { signal });
  show(query.has('layouts'));
  for (const coach of coaches) watch.observe(coach);
  if (query.has('design')) void design();
}
