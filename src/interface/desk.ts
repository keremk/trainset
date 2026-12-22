import { MountainService, unit, world } from '../track/running.ts';
import { routeNames, runs, onLink, type RouteId } from '../track/plan.ts';
import { brand } from './layouts.ts';
import { activeProject, projects } from '../railway/projects.ts';
import { Movement, length, stationStart, track, type Car, type Frame } from '../railway/line.ts';
import { viewsFor, type View } from '../render/navigation.ts';
import { icon, type Icon } from './icons.ts';

const names = {
  free: 'Orbit',
  follow: 'Follow',
  cab: 'Cab',
  platform: 'Station',
  bridge: 'Bridge',
  layout: 'Layout',
  piste: 'Ski run',
};
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const button = (id: string, name: Icon, title: string) =>
  '<button id="' +
  id +
  '" class="round" title="' +
  title +
  '" aria-label="' +
  title +
  '">' +
  icon(name) +
  '</button>';
const help = (mountain: boolean) => [
  ['Orbit the view', 'Drag'],
  ['Zoom', 'Scroll or pinch'],
  ['Pan the board', 'Right drag or two fingers'],
  ['Inspect a detail', 'Double click or tap twice'],
  ['Move freely', 'W A S D'],
  ['Build and edit models', 'B'],
  ['Change camera', '1 – ' + viewsFor(mountain).length],
  ['Follow another car', '←   →'],
  ['Pause / resume', 'Space'],
  ['Change speed', '↑   ↓'],
  ['Reverse', 'R'],
  ['Switch lighting', 'L'],
  ['Toggle focus effect', 'F'],
  ['Hide / show controls', 'H'],
  ['Back to the station', 'Home'],
];

export function desk(
  motion: Movement,
  stock: Car[],
  hooks: {
    change: (v: View, car?: number) => void;
    light: (dusk: boolean) => void;
    lens: (on: boolean) => void;
    key: (code: string, down: boolean) => void;
    seek: (s: number) => void;
    build: () => void;
  },
  initial = { dusk: false, clean: false },
) {
  const root = $('desk');
  const service = motion instanceof MountainService ? motion : undefined;
  const drive = service?.drive;
  const views = viewsFor(!!service);
  root.innerHTML = `
 <header>
   <div id="brand"><div class="crest">${icon('steam')}</div><div>${brand(activeProject(new URLSearchParams(location.search)))}</div></div>
   <div id="subject" hidden>
      ${button('previous', 'prev', 'Follow previous car (←)')}
      <span id="carname" aria-live="polite"></span>
      ${button('next', 'next', 'Follow next car (→)')}
   </div>
   <button id="bring" hidden></button>
   <div class="tools">
     <button class="track-view" data-track title="Preview track without scenery" aria-label="Preview track">${icon('cab')}<span>Track</span></button>
     <button id="enter-build" aria-label="Build" title="Build (B)">${icon('build')}<span>Build</span></button>
     ${button('daylight', 'sun', 'Switch to dusk (L)')}
     ${button('aperture', 'focus', 'Turn off miniature focus (F)')}
     ${button('help', 'help', 'Controls (?)')}
     ${button('hide', 'hidden', 'Hide controls (H)')}
     ${button('full', 'expand', 'Full screen')}
   </div>
 </header>
 <footer>
   <div class="transport panel">
    ${button('play', 'pause', 'Pause train (Space)')}
    <div class="speed">
      <label for="slider"><b id="speed"></b> km/h <span id="direction"></span></label>
      <input id="slider" aria-label="Train speed in kilometres per hour" type="range" min="1" max="60" step="1" value="${motion.speed}">
    </div>
    ${button('reverse', 'reverse', 'Reverse train (R)')}
   </div>
   <nav class="cameras panel" aria-label="Camera views">
     ${views.map((v, i) => '<button data-cam="' + v + '" title="' + names[v] + ' (' + (i + 1) + ')">' + icon(v) + '<span>' + names[v] + '</span></button>').join('')}
   </nav>
   <div class="map panel">
    <svg id="map" viewBox="-84 -44 168 88" aria-label="Click to place the train on the route">
      <path d="M-14 -33q5 0 10 4t10 3h26" fill="none" stroke="#fff9" stroke-width="1.6"/>
      <rect x="-72" y="-33" width="144" height="66" rx="33" fill="none" stroke="#fffa" stroke-width="2.5"/>
      <rect x="-3" y="21" width="18" height="5" rx="1" fill="#fffa"/>
      <path d="M-27 21v19m-4-19v19" stroke="#fffa" stroke-width="2"/>
      <g id="dots"></g>
    </svg>
    <button id="restart" title="Return train to station (Home)" aria-label="Return train to station (Home)">${icon('reset')}</button>
   </div>
 </footer>
 ${button('restore', 'show', 'Show controls (H)')}
 <div id="tip" role="status"></div>
 <dialog id="guide">
   <div class="guide-head"><h2>Controls</h2>${button('dismiss', 'close', 'Close')}</div>
   <p>Click the route map to place the train anywhere on the loop. Use the arrows around the car name to follow a different wagon.</p>
   <dl>${help(!!service)
     .map(([action, key]) => '<div><dt>' + action + '</dt><dd>' + key + '</dd></div>')
     .join('')}</dl>
   <p>Double-click a car to follow it. Double-click a detail on that car to keep it in view as it moves. In Cab, drag to look around. Choose Follow again to return to the locomotive.</p>
 </dialog>`;
  let trace: SVGPathElement | undefined;
  let active = '';
  let lastDirection = motion.direction;
  let choice: HTMLSelectElement | undefined;
  if (service && drive) {
    const map = $('map');
    map.setAttribute('viewBox', '-103 -76 206 152');
    map.setAttribute('aria-label', 'Click to move the train along the selected route');
    const parts = Object.values(runs).map((run) => {
      const n = Math.ceil(run.length / 35);
      return (
        'M' +
        Array.from({ length: n + 1 }, (_, i) => {
          const p = world(onLink(run, (i * run.length) / n));
          return p.x.toFixed(2) + ' ' + p.z.toFixed(2);
        }).join('L')
      );
    });
    map.innerHTML =
      '<path fill="none" stroke="#fff9" stroke-width="2.8" d="' +
      parts.join('') +
      '"/><path id="active-route" fill="none" stroke="#ffca68" stroke-width="3"/><g id="dots"></g>';
    trace = $<SVGPathElement & HTMLElement>('active-route');
    const shell = map.parentElement!;
    shell.classList.add('route-panel');
    shell.insertAdjacentHTML(
      'afterbegin',
      '<label class="run-route"><span>Route</span><select id="run-route" aria-label="Train route">' +
        Object.entries(routeNames)
          .map(([id, title]) => '<option value="' + id + '">' + title + '</option>')
          .join('') +
        '</select>' +
        icon('down') +
        '</label>',
    );
    choice = $<HTMLSelectElement>('run-route');
    choice.value = drive.route.name;
    choice.onchange = () => {
      drive.select(choice!.value as RouteId);
      tell(
        drive.pending
          ? 'Route changes when the last car clears the points'
          : routeNames[drive.route.name],
        3000,
      );
      updateRoute();
    };
    $('restart').title = 'Go to approach (Home)';
    $('restart').setAttribute('aria-label', 'Go to approach');
    $('guide').querySelector('p')!.textContent =
      'Choose a route by the map. Route changes wait for all cars to clear the switches. Use the reset arrow to go straight to the approach. Click the map to move the train. Both sidings end at buffer stops and reverse automatically.';
  }
  function updateRoute() {
    if (!service || !drive || !choice) return;
    const token = [drive.route.name, drive.pending, !!drive.wait].join('/');
    if (active !== token) {
      active = token;
      choice.value = drive.pending ?? drive.route.name;
      choice.previousElementSibling!.textContent = drive.pending
        ? 'Next route'
        : drive.wait
          ? 'Reversing'
          : 'Route';
      const n = 296;
      trace!.setAttribute(
        'd',
        'M' +
          Array.from({ length: n + 1 }, (_, i) => {
            const p = service.path((drive.route.length * unit * i) / n);
            return p.x.toFixed(2) + ' ' + p.z.toFixed(2);
          }).join('L'),
      );
    }
    if (lastDirection !== motion.direction) {
      lastDirection = motion.direction;
      sync();
    }
  }
  const slider = $<HTMLInputElement>('slider'),
    guide = $<HTMLDialogElement>('guide');
  const cams = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-cam]'));
  const dots: SVGCircleElement[] = [];
  function setStock(cars: Car[]) {
    stock = cars;
    while (dots.length > stock.length) dots.pop()!.remove();
    while (dots.length < stock.length) {
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.id = 'dot' + dots.length;
      dot.setAttribute('r', dots.length ? '2.7' : '5.3');
      dot.setAttribute('fill', dots.length ? '#fff3d4' : '#ffbf57');
      document.getElementById('dots')!.append(dot);
      dots.push(dot);
    }
  }
  setStock(stock);
  $('enter-build').onclick = hooks.build;
  let dusk = initial.dusk,
    focus = true,
    timer = 0,
    subject = 0;
  let current: View = 'follow';
  $('bring').onclick = () => {
    hooks.seek(service ? (current === 'bridge' ? 119 : 764) : current === 'bridge' ? 67 : 31);
    hooks.change(current);
  };
  root.classList.toggle('hidden', initial.clean);
  root.classList.toggle('clean', initial.clean);
  // Leave pointer commands independent of native Space activation for keyboard users.
  root.addEventListener('mousedown', (event) => {
    if (event.target instanceof Element && event.target.closest('button') && !guide.open) {
      event.preventDefault();
      $('railway').focus({ preventScroll: true });
    }
  });
  $('previous').onclick = () => hooks.change('follow', subject - 1);
  $('next').onclick = () => hooks.change('follow', subject + 1);
  function tell(s: string, duration = 2100) {
    const el = $('tip');
    window.clearTimeout(timer);
    el.textContent = s;
    el.classList.add('visible');
    timer = window.setTimeout(() => el.classList.remove('visible'), duration);
  }
  function changeButton(id: string, name: Icon, label: string) {
    const btn = $(id);
    btn.innerHTML = icon(name);
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }
  function sync() {
    changeButton(
      'play',
      motion.paused ? 'play' : 'pause',
      (motion.paused ? 'Resume' : 'Pause') + ' train (Space)',
    );
    $('speed').textContent = String(motion.speed);
    slider.value = String(motion.speed);
    slider.style.setProperty('--pos', ((motion.speed - 1) / 59) * 100 + '%');
    $('direction').textContent = motion.paused ? 'Paused' : motion.direction > 0 ? '' : 'Reverse';
    $('reverse').setAttribute('aria-pressed', String(motion.direction < 0));
  }
  $('play').onclick = () => {
    motion.paused = !motion.paused;
    sync();
  };
  slider.oninput = () => {
    motion.speed = +slider.value;
    sync();
  };
  $('reverse').onclick = () => {
    motion.direction *= -1;
    sync();
    tell(motion.direction === -1 ? 'Reverse' : 'Forward');
  };
  $('restart').onclick = () => {
    if (service) {
      const paused = service.paused;
      service.approach();
      service.paused = paused;
      hooks.seek(service.distance);
      sync();
      hooks.change('follow');
      tell('Station approach');
      return;
    }
    hooks.seek(stationStart);
    hooks.change('follow');
    tell(projects[activeProject(new URLSearchParams(location.search))].title);
  };
  function setLight() {
    hooks.light(dusk);
    changeButton(
      'daylight',
      dusk ? 'moon' : 'sun',
      dusk ? 'Switch to daylight (L)' : 'Switch to dusk (L)',
    );
  }
  setLight();
  $('daylight').onclick = () => {
    dusk = !dusk;
    setLight();
    tell(dusk ? 'Blue hour' : 'Afternoon light');
  };
  $('aperture').onclick = () => {
    focus = !focus;
    hooks.lens(focus);
    $('aperture').setAttribute('aria-pressed', String(focus));
    changeButton(
      'aperture',
      'focus',
      focus ? 'Turn off miniature focus (F)' : 'Turn on miniature focus (F)',
    );
    tell(focus ? 'Miniature focus' : 'Deep focus');
  };
  $('aperture').setAttribute('aria-pressed', 'true');
  $('help').onclick = () => guide.showModal();
  $('dismiss').onclick = () => guide.close();
  guide.addEventListener('click', (e) => {
    if (e.target === guide) {
      const r = guide.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        guide.close();
    }
  });
  function toggle() {
    root.classList.remove('clean');
    root.classList.toggle('hidden');
    $('railway').focus({ preventScroll: true });
  }
  $('hide').onclick = $('restore').onclick = toggle;
  if (!document.fullscreenEnabled) $('full').hidden = true;
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      tell('Full screen unavailable in this browser');
    }
  };
  document.addEventListener('fullscreenchange', () =>
    changeButton(
      'full',
      document.fullscreenElement ? 'shrink' : 'expand',
      document.fullscreenElement ? 'Exit full screen' : 'Full screen',
    ),
  );
  cams.forEach((c) => (c.onclick = () => hooks.change(c.dataset.cam as View)));
  const svg = document.querySelector<SVGSVGElement>('#map')!;
  svg.addEventListener('pointerdown', (e) => {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const hit = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    let closest = Infinity,
      s = 0;
    const span = drive ? drive.route.length * unit : length;
    for (let i = 0; i < span; i += 0.25) {
      const p = service ? service.path(i) : track(i),
        d = Math.hypot(p.x - hit.x, p.z - hit.y);
      if (d < closest) {
        closest = d;
        s = i;
      }
    }
    hooks.seek(s);
  });
  svg.parentElement!.title = 'Click the loop to move the train';
  window.addEventListener('keydown', (e) => {
    if (e.target === choice || document.querySelector('#layouts[open]')) return;
    if (e.defaultPrevented || root.hidden || guide.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target === slider && e.key.startsWith('Arrow')) return;
    if (
      e.code === 'Space' &&
      e.target instanceof HTMLButtonElement &&
      e.target.matches(':focus-visible')
    )
      return;
    const n = Number(e.key);
    if (n >= 1 && n <= views.length) {
      hooks.change(views[n - 1]);
      return;
    }
    if (['KeyW', 'KeyS', 'KeyA', 'KeyD'].includes(e.code)) {
      hooks.key(e.code, true);
      return;
    }
    if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      motion.speed = Math.max(1, Math.min(60, motion.speed + (e.key === 'ArrowUp' ? 2 : -2)));
      sync();
      return;
    }
    if (e.repeat) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      hooks.change('follow', subject + (e.key === 'ArrowRight' ? 1 : -1));
      return;
    }
    const id = (
      {
        Space: 'play',
        KeyB: 'enter-build',
        KeyR: 'reverse',
        KeyH: 'hide',
        KeyL: 'daylight',
        KeyF: 'aperture',
        Home: 'restart',
        Slash: 'help',
      } as Record<string, string>
    )[e.code];
    if (id) {
      e.preventDefault();
      $(id).click();
    }
    if (e.key === 'Escape' && root.classList.contains('hidden')) toggle();
  });
  window.addEventListener('keyup', (e) => hooks.key(e.code, false));
  sync();
  return {
    setStock,
    sync,
    view(v: View, car: number) {
      subject = car;
      current = v;
      $('bring').hidden = v !== 'bridge' && v !== 'platform';
      $('bring').textContent = v === 'bridge' ? 'Place train on bridge' : 'Place train at station';
      $('subject').hidden = v !== 'follow';
      $('carname').textContent = stock[car].name === 'Tank engine' ? 'Locomotive' : stock[car].name;
      for (const c of cams) c.setAttribute('aria-pressed', String(c.dataset.cam === v));
    },
    update(frames: Frame[]) {
      if (service) updateRoute();
      frames.forEach((f, i) =>
        dots[i].setAttribute('transform', 'translate(' + f.x.toFixed(2) + ' ' + f.z.toFixed(2) + ')'),
      );
    },
    welcome() {
      tell(
        matchMedia('(pointer:coarse)').matches
          ? 'Drag to orbit   ·   Pinch to zoom'
          : 'Drag to orbit   ·   Scroll to zoom   ·   Space to pause',
        4300,
      );
    },
  };
}
