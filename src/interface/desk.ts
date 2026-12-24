import { RouteService, placed, topSpeed, unit } from '../track/running.ts';
import { brand, connectBrand } from './layouts.ts';
import {
  keyboardTaken,
  modal,
  modalHead,
  movesSlider,
  options,
  picker,
  slider as makeSlider,
  type UiDialogElement,
  type UiSelectElement,
  type UiSliderElement,
} from './controls.ts';
import { activeProject, projects } from '../railway/projects.ts';
import { Movement, length, stationStart, track, type Car, type Frame } from '../railway/line.ts';
import { viewsFor, type View } from '../render/navigation.ts';
import { icon, viewIcon, type Icon } from './icons.ts';
import type { RailwaySound } from '../sound/player.ts';
import type { Graphics } from '../render/resolution.ts';
import { signalFor } from '../sound/mix.ts';
import { privacyLinks, track as count } from '../analytics/analytics.ts';

const names: Record<string, string> = { free: 'Orbit', follow: 'Follow', cab: 'Cab', layout: 'Layout' };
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
const help = (views: number) => [
  ['Orbit the view', 'Drag'],
  ['Zoom', 'Scroll or pinch'],
  ['Pan the board', 'Right drag or two fingers'],
  ['Inspect a detail', 'Double click or tap twice'],
  ['Move freely', 'W A S D'],
  ['Build and edit models', 'B'],
  ['Change camera', '1 – ' + Math.min(9, views)],
  ['Follow another car', '←   →'],
  ['Pause / resume', 'Space'],
  ['Change speed', '↑   ↓'],
  ['Reverse', 'R'],
  ['Sound on / off', 'M'],
  ['Whistle or horn', 'T'],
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
    sound: RailwaySound;
    graphics: Graphics;
    quality: (mode: Graphics) => void;
    light: (dusk: boolean) => void;
    lens: (on: boolean) => void;
    key: (code: string, down: boolean) => void;
    seek: (s: number) => void;
    build: () => void;
    track: () => void;
  },
  initial = { dusk: false, clean: false },
) {
  const root = $('desk');
  const { sound } = hooks;
  const service = motion instanceof RouteService ? motion : undefined;
  const drive = service?.drive;
  const id = activeProject(new URLSearchParams(location.search));
  const { cameras } = projects[id].look,
    views = viewsFor(cameras),
    top = topSpeed(projects[id].speed);
  const shot = (view: View) => cameras.shots.find((s) => s.id === view);
  const title = (view: View) => names[view] ?? shot(view)!.name;
  root.innerHTML = `
 <header>
   <div class="bar">
     <div class="plate">${brand(id, 'run')}</div>
     <div class="switch" role="group" aria-label="Mode">
       <button id="enter-build" aria-pressed="false" title="Build (B)">Build</button>
       <button aria-pressed="true" title="Running the train">Run</button>
     </div>
     <div class="bar-tools">
       <button class="track-view" data-track title="Preview the track without scenery">Track plan</button>
       ${button('sound', 'muted', 'Turn on sound (M)')}
       ${button('signal', 'horn', 'Sound the horn (T)')}
       ${button('daylight', 'sun', 'Switch to dusk (L)')}
       ${button('aperture', 'focus', 'Turn off miniature focus (F)')}
       ${button('help', 'help', 'Controls (?)')}
       ${button('hide', 'hidden', 'Hide controls (H)')}
       ${button('full', 'expand', 'Full screen')}
     </div>
   </div>
   <div id="subject" hidden>
      ${button('previous', 'prev', 'Follow previous car (←)')}
      <span id="carname" aria-live="polite"></span>
      ${button('next', 'next', 'Follow next car (→)')}
   </div>
   <button id="bring" hidden></button>
 </header>
 <footer>
   <div class="transport panel">
    ${button('play', 'pause', 'Pause train (Space)')}
    <div class="speed">
      <div class="reading"><b id="speed"></b> km/h <span id="direction"></span></div>
      ${makeSlider('slider', 'Train speed in kilometres per hour', 1, top, motion.speed)}
    </div>
    ${button('reverse', 'reverse', 'Reverse train (R)')}
   </div>
   <nav class="cameras panel" aria-label="Camera views">
     ${views.map((v, i) => '<button data-cam="' + v + '" title="' + title(v) + (i < 9 ? ' (' + (i + 1) + ')' : '') + '">' + viewIcon(v) + '<span>' + title(v) + '</span></button>').join('')}
   </nav>
   <div class="map panel">
    <svg id="map" viewBox="-84 -44 168 88" aria-label="Click to place the train on the route">
      <path class="line" d="M-14 -33q5 0 10 4t10 3h26" stroke-width="1.6"/>
      <rect class="line" x="-72" y="-33" width="144" height="66" rx="33" stroke-width="2.5"/>
      <rect class="stop" x="-3" y="21" width="18" height="5" rx="1"/>
      <path class="line" d="M-27 21v19m-4-19v19" stroke-width="2"/>
      <g id="dots"></g>
    </svg>
    <button id="restart" title="Return train to station (Home)" aria-label="Return train to station (Home)">${icon('reset')}</button>
   </div>
   <div id="tip" role="status"></div>
 </footer>
 ${button('restore', 'show', 'Show controls (H)')}
 ${modal(
   'guide',
   `${modalHead('Controls', 'dismiss', 'Close')}
   <div class="sound-mix">
     <button id="mix-toggle" class="plain"></button>
     <div>Trains ${makeSlider('train-volume', 'Train volume', 0, 100, 80)}</div>
     <div>Scenery ${makeSlider('scenery-volume', 'Scenery volume', 0, 100, 55)}</div>
   </div>
   <div class="graphics">
     <strong id="graphics-label">Graphics</strong>
     <div class="segments" role="group" aria-labelledby="graphics-label" aria-describedby="graphics-hint">
       <button id="graphics-auto">Auto</button>
       <button id="graphics-smoother">Smoother</button>
       <button id="graphics-detail">More detail</button>
     </div>
     <div id="graphics-hint" aria-live="polite"></div>
   </div>
   <p id="route-help">Click the route map to place the train anywhere on the loop. Use the arrows around the car name to follow a different wagon.</p>
   <dl>${help(views.length)
     .map(([action, key]) => '<div><dt>' + action + '</dt><dd>' + key + '</dd></div>')
     .join('')}</dl>
   <p>Double-click a car to follow it. Double-click a detail on that car to keep it in view as it moves. In Cab, drag to look around. Choose Follow again to return to the locomotive.</p>
   ${privacyLinks()}`,
 )}`;
  connectBrand(root, id, 'run', (url) => location.assign(url), hooks.track);
  let trace: SVGPathElement | undefined;
  let active = '';
  let lastDirection = motion.direction;
  let choice: UiSelectElement | undefined;
  if (service && drive) {
    const map = $('map'),
      { track } = drive,
      { x, z } = track.extent,
      toScene = placed(track);
    // Leave room at the edge for the dots.
    const [w, h] = [Math.round(x + 7.3), Math.round(z + 5.97)];
    map.setAttribute('viewBox', [-w, -h, 2 * w, 2 * h].join(' '));
    map.setAttribute('aria-label', 'Click to move the train along the selected route');
    const parts = track.runs.map((run) => {
      const n = Math.ceil(run.length / 35);
      return (
        'M' +
        Array.from({ length: n + 1 }, (_, i) => {
          const p = toScene(track.sample(run, (i * run.length) / n));
          return p.x.toFixed(2) + ' ' + p.z.toFixed(2);
        }).join('L')
      );
    });
    map.innerHTML =
      '<path class="line" stroke-width="2.8" d="' +
      parts.join('') +
      '"/><path id="active-route" stroke-width="3.4"/><g id="dots"></g>';
    trace = $<SVGPathElement & HTMLElement>('active-route');
    const shell = map.parentElement!;
    shell.classList.add('route-panel');
    shell.insertAdjacentHTML(
      'afterbegin',
      '<div class="run-route"' + (track.routes.length < 2 ? ' hidden' : '') + '><span id="route-state">Route</span>' +
        picker('run-route', 'Train route', options(track.routes.map((r) => [r.id, r.name] as [string, string])), drive.route.name) +
        '</div>',
    );
    choice = $<UiSelectElement>('run-route');
    choice.addEventListener('valuechange', (e) => {
      drive.select(e.detail.value as string);
      tell(
        drive.pending
          ? 'Route changes when the last car clears the points'
          : track.routes.find((r) => r.id === drive.route.name)!.name,
        3000,
      );
      updateRoute();
    });
    $('restart').title = 'Go to approach (Home)';
    $('restart').setAttribute('aria-label', 'Go to approach');
    if (track.routes.length > 1) $('route-help').textContent =
      'Choose a route by the map. Route changes wait for all cars to clear the switches. Use the reset arrow to go straight to the approach. Click the map to move the train. Both sidings end at buffer stops and reverse automatically.';
  }
  function updateRoute() {
    if (!service || !drive || !choice) return;
    const token = [drive.route.name, drive.pending, !!drive.wait].join('/');
    if (active !== token) {
      active = token;
      choice.value = drive.pending ?? drive.route.name;
      $('route-state').textContent = drive.pending ? 'Next route' : drive.wait ? 'Reversing' : 'Route';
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
  const slider = $<UiSliderElement>('slider'),
    guide = $<UiDialogElement>('guide');
  const cams = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-cam]'));
  // With many views the bar scrolls between its neighbors, also with a mouse wheel.
  const bar = root.querySelector<HTMLElement>('.cameras')!;
  bar.addEventListener(
    'wheel',
    (e) => {
      if (bar.scrollWidth <= bar.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      bar.scrollLeft += e.deltaY;
    },
    { passive: false },
  );
  const dots: SVGCircleElement[] = [];
  function setStock(cars: Car[]) {
    stock = cars;
    const engine = cars[0];
    const whistle = engine.kind === 'Locomotives' && signalFor(engine.sound) !== 'horn';
    const signal = $('signal');
    signal.title = whistle ? 'Blow the whistle (T)' : 'Sound the horn (T)';
    signal.setAttribute('aria-label', signal.title);
    while (dots.length > stock.length) dots.pop()!.remove();
    while (dots.length < stock.length) {
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.id = 'dot' + dots.length;
      dot.setAttribute('r', dots.length ? '2.7' : '5.3');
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
    hooks.seek(shot(current)!.train!.at);
    hooks.change(current);
  };
  root.classList.toggle('hidden', initial.clean);
  root.classList.toggle('clean', initial.clean);
  // Leave pointer commands independent of native Space activation for keyboard users.
  root.addEventListener('mousedown', (event) => {
    if (
      event.target instanceof Element &&
      event.target.closest('button') &&
      !event.target.closest('.picker, .project-switch') &&
      !keyboardTaken()
    ) {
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
  function showSound() {
    const on = sound.enabled;
    changeButton('sound', on ? 'sound' : 'muted', on ? 'Mute sound (M)' : 'Turn on sound (M)');
    $('sound').setAttribute('aria-pressed', String(on));
    $('mix-toggle').textContent = on ? 'Mute sound' : 'Enable sound';
    $<HTMLButtonElement>('signal').disabled = !on || motion.paused;
  }
  sound.notice = (message) => {
    showSound();
    tell(message, 4000);
  };
  $('sound').onclick = $('mix-toggle').onclick = () => {
    const on = sound.enabled;
    sound.toggle();
    showSound();
    if (sound.enabled && !on) count('sound_turned_on', {});
    if (sound.enabled !== on)
      tell(on ? 'Sound off' : motion.paused ? 'Sound on when the train runs' : 'Sound on · Adjust volume in Controls (?)');
  };
  $('signal').onclick = () => sound.signal();
  for (const [id, channel] of [['train-volume', 'trains'], ['scenery-volume', 'scenery']] as const) {
    const control = $<UiSliderElement>(id);
    const key = 'layoutyard.volume.' + channel;
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null && Number(saved) >= 0 && Number(saved) <= 100) {
        control.value = Number(saved);
        sound[channel] = Number(saved) / 100;
      }
    } catch { /* The mix still works without storage. */ }
    control.addEventListener('valuechange', (event) => {
      const value = Number(event.detail.value);
      sound[channel] = value / 100;
      try {
        localStorage.setItem(key, String(value));
      } catch { /* Keep the volume for this session. */ }
    });
  }
  function sync() {
    showSound();
    changeButton(
      'play',
      motion.paused ? 'play' : 'pause',
      (motion.paused ? 'Resume' : 'Pause') + ' train (Space)',
    );
    $('speed').textContent = String(motion.speed);
    slider.value = motion.speed;
    $('direction').textContent = motion.paused ? 'Paused' : motion.direction > 0 ? '' : 'Reverse';
    $('reverse').setAttribute('aria-pressed', String(motion.direction < 0));
  }
  $('play').onclick = () => {
    motion.paused = !motion.paused;
    sync();
  };
  slider.addEventListener('valuechange', (e) => {
    motion.speed = Number(e.detail.value);
    sync();
  });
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
    tell(projects[id].title);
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
  const hints = {
    auto: 'Adjusts detail as the train runs.',
    smoother: 'Shows less distant detail for smoother motion.',
    detail: 'Keeps fine detail. Motion may be less smooth.',
  };
  const modes = Object.keys(hints) as Graphics[];
  function showGraphics(mode: Graphics) {
    for (const choice of modes) $('graphics-' + choice).setAttribute('aria-pressed', String(mode === choice));
    $('graphics-hint').textContent = hints[mode];
  }
  showGraphics(hooks.graphics);
  for (const mode of modes)
    $('graphics-' + mode).onclick = () => {
      hooks.quality(mode);
      showGraphics(mode);
    };
  $('help').onclick = () => (guide.open = true);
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
    if (e.defaultPrevented || root.hidden || keyboardTaken(e)) return;
    if (e.altKey || e.ctrlKey || e.metaKey || movesSlider(slider, e)) return;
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
      motion.speed = Math.max(1, Math.min(top, motion.speed + (e.key === 'ArrowUp' ? 2 : -2) * (top > 100 ? 2 : 1)));
      sync();
      return;
    }
    if (e.repeat) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      hooks.change('follow', subject + (e.key === 'ArrowRight' ? 1 : -1));
      return;
    }
    const command = (
      {
        Space: 'play',
        KeyB: 'enter-build',
        KeyR: 'reverse',
        KeyM: 'sound',
        KeyT: 'signal',
        KeyH: 'hide',
        KeyL: 'daylight',
        KeyF: 'aperture',
        Home: 'restart',
        Slash: 'help',
      } as Record<string, string>
    )[e.code];
    if (command) {
      e.preventDefault();
      $(command).click();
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
      const place = shot(v)?.train;
      $('bring').hidden = !place;
      $('bring').textContent = place?.label ?? '';
      $('subject').hidden = v !== 'follow';
      $('carname').textContent = stock[car].name === 'Tank engine' ? 'Locomotive' : stock[car].name;
      for (const c of cams) {
        c.setAttribute('aria-pressed', String(c.dataset.cam === v));
        if (c.dataset.cam === v && bar.scrollWidth > bar.clientWidth)
          bar.scrollTo({ left: c.offsetLeft - (bar.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' });
      }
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
