import { unit } from '../track/running.ts';
import { board as makeBoard } from './board.ts';
import { brand, connectBrand } from './layouts.ts';
import { dials } from './turntable.ts';
import {
  keyboardTaken,
  modal,
  modalHead,
  movesSlider,
  slider as makeSlider,
  type UiDialogElement,
  type UiSliderElement,
} from './controls.ts';
import { activeProject, projects } from '../railway/projects.ts';
import { trainColor, type Driver } from '../railway/driver.ts';
import type { CrashReport } from '../play/play.ts';
import type { Signalling } from '../play/signalling.ts';
import type { Points, Signal } from '../play/yard.ts';
import type { Bridge, Wish } from '../play/bridge.ts';
import { viewsFor, type View } from '../render/navigation.ts';
import { icon, viewIcon, type Icon } from './icons.ts';
import type { RailwaySound } from '../sound/player.ts';
import type { Graphics } from '../render/resolution.ts';
import { animations, type Animation } from '../motion/level.ts';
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
const help = (views: number, tables: boolean) => [
  ['Orbit the view', 'Drag'],
  ['Zoom', 'Scroll or pinch'],
  ['Pan the board', 'Right drag or two fingers'],
  ['Inspect a detail', 'Double click or tap twice'],
  ['Move freely', 'W A S D'],
  ['Build / Play', 'B / P'],
  ['Change camera', '1 – ' + Math.min(9, views)],
  ['Next train', 'N'],
  ['Follow another car', '←   →'],
  ['Start / stop', 'Space'],
  ['Stop all trains in Play', 'X'],
  ['Change speed', '↑   ↓'],
  ['Reverse', 'R'],
  ...(tables ? [['Turntable to the next track', ',   .'], ['Turntable half round', 'U']] : []),
  ['Sound on / off', 'M'],
  ['Whistle or horn', 'T'],
  ['Switch lighting', 'L'],
  ['Toggle focus effect', 'F'],
  ['Hide / show controls', 'H'],
  ['Back to the start', 'Home'],
];

// The trains on the track, however they are driven now
export interface Fleet {
  readonly drivers: readonly Driver[];
  readonly selected: number;
  // Whether the player drives, or the timetable does
  readonly playing: boolean;
  // Whether the whole table stands still until somebody starts a train
  readonly still: boolean;
  readonly auto: boolean;
  // Whether the selected train has the timetable for itself
  readonly timetabled: boolean;
  // The route of the timetable, and the one that follows as soon as the points are clear
  readonly route?: { name: string; next?: string; over?: readonly string[] };
}

export function desk(
  fleet: Fleet,
  signals: Signalling,
  hooks: {
    select: (train: number) => void;
    play: (on: boolean) => void;
    points: (p: Points) => void;
    signal: (s: Signal) => void;
    swing: (bridge: Bridge, wish: Wish) => void;
    auto: (on: boolean) => void;
    halt: () => void;
    // Put the selected train, or in Play all of them, back to the start.
    restart: () => void;
    again: () => void;
    restore: () => void;
    change: (v: View, car?: number) => void;
    sound: RailwaySound;
    graphics: Graphics;
    quality: (mode: Graphics) => void;
    animation: Animation;
    // Whether the system asks for less motion
    calm: boolean;
    animate: (mode: Animation) => void;
    light: (dusk: boolean) => void;
    lens: (on: boolean) => void;
    key: (code: string, down: boolean) => void;
    seek: (s: number) => void;
    build: () => void;
    track: () => void;
    catalog: () => void;
  },
  initial = { dusk: false, clean: false },
) {
  const root = $('desk');
  const { sound } = hooks;
  const id = activeProject(new URLSearchParams(location.search));
  const { cameras } = projects[id].look,
    views = viewsFor(cameras);
  const driver = () => fleet.drivers[fleet.selected];
  const shot = (view: View) => cameras.shots.find((s) => s.id === view);
  const title = (view: View) => names[view] ?? shot(view)!.name;
  root.innerHTML = `
 <div id="signs" hidden></div>
 <header>
   <div class="bar">
     <div class="plate">${brand(id, 'run')}</div>
     <div class="switch" role="group" aria-label="Mode">
       <button id="enter-build" aria-pressed="false" title="Build (B)">Build</button>
       <button id="enter-run" title="Trains run to a timetable">Run</button>
       <button id="enter-play" title="Drive the trains yourself (P)">Play</button>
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
   <div class="cab">
    <div id="trains" class="panel" role="group" aria-label="Train to control"></div>
    <div class="transport panel">
     ${button('play', 'pause', 'Pause train (Space)')}
     <div class="speed">
       <div class="reading"><b id="speed"></b> km/h <span id="direction"></span></div>
       ${makeSlider('slider', 'Train speed in kilometres per hour', 1, driver().top, driver().speed)}
     </div>
     ${button('reverse', 'reverse', 'Reverse train (R)')}
     ${button('board-toggle', 'points', 'Track board')}
    </div>
   </div>
   <nav class="cameras panel" aria-label="Camera views">
     ${views.map((v, i) => '<button data-cam="' + v + '" title="' + title(v) + (i < 9 ? ' (' + (i + 1) + ')' : '') + '">' + viewIcon(v) + '<span>' + title(v) + '</span></button>').join('')}
   </nav>
   <div class="map panel">
    <div class="board-head">
      <div class="run-route"><span id="route-state">Route</span><b id="route-name"></b></div>
      <button id="auto" class="toggle" aria-pressed="false" title="Signals keep the trains apart by themselves"><i></i>Auto signals</button>
      <button id="halt" title="Stop all trains (X)">Stop all</button>
      <button id="restart">${icon('reset')}</button>
    </div>
    <svg id="map"></svg>
    <div id="turntable" role="group" aria-label="Turntable" hidden></div>
   </div>
   <div id="crash" class="panel" role="status" hidden>
     <div><b id="crash-title"></b><span id="crash-detail"></span></div>
     <button id="crash-again">${icon('replay')}<span>Watch again</span></button>
     <button id="crash-restore" class="primary">Put the trains back</button>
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
     <div id="graphics-hint" class="hint" aria-live="polite"></div>
   </div>
   <div class="graphics">
     <strong id="animation-label">Animation</strong>
     <div class="segments" role="group" aria-labelledby="animation-label" aria-describedby="animation-hint">
       <button id="animation-auto">Auto</button>
       <button id="animation-off">Off</button>
       <button id="animation-less">Less</button>
       <button id="animation-full">Full</button>
     </div>
     <div id="animation-hint" class="hint" aria-live="polite"></div>
   </div>
   <p id="route-help">Choose a train above the speed, or tap one in the scene. In Run, tap the track board to move it${
     projects[id].line.routes.length > 1 ? ', or tap points on it to change the route' : ''
   }. Trains on the same track go the same way, and signals keep them apart. In Play you drive every train, and set the points and signals. Trains can crash there.${
     signals.yard.bridges.length ? ' Tap a track beside a turntable to send its bridge there, or tap the bridge to turn it half round.' : ''
   }</p>
   <dl>${help(views.length, !!signals.yard.bridges.length)
     .map(([action, key]) => '<div><dt>' + action + '</dt><dd>' + key + '</dd></div>')
     .join('')}</dl>
   <p>Double-click a car to follow it. Double-click a detail on that car to keep it in view as it moves. In Cab, drag to look around. Choose Follow again to return to the locomotive.</p>
   ${privacyLinks()}`,
 )}`;
  connectBrand(root, id, 'run', (url) => location.assign(url), hooks.track, () => (fleet.playing ? 'play' : 'run'), hooks.catalog);
  const plan = makeBoard(document.querySelector<SVGSVGElement>('#map')!, signals, {
    points: hooks.points,
    signal: hooks.signal,
    swing: hooks.swing,
    train: (i) => hooks.select(i),
    line(x, z) {
      if (fleet.playing) return;
      // The place on the selected train's own rails that is nearest to the finger
      const { route } = driver().course,
        length = route.length * unit;
      let closest = Infinity,
        s = 0;
      for (let i = 0; i < length; i += 0.25) {
        const p = signals.frame(route.at(i / unit)),
          d = Math.hypot(p.x - x, p.z - z);
        if (d < closest) {
          closest = d;
          s = i;
        }
      }
      hooks.seek(s);
    },
  });
  const tables = dials($('turntable'), signals, hooks.swing);
  let lastDirection = driver().direction,
    routeShown = '';
  function updateRoute() {
    const { route, playing } = fleet,
      { course, note, direction } = driver();
    plan.update(course.route, route?.over);
    tables.update();
    const shown = [route?.name, route?.next, note, playing, fleet.selected].join('/');
    if (routeShown !== shown) {
      routeShown = shown;
      $('route-state').textContent = route?.next ? 'Next route' : note || (route ? 'Route' : 'Track');
      $('route-name').textContent = route ? (route.next ?? route.name) : driver().name;
    }
    if (lastDirection !== direction) {
      lastDirection = direction;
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
  // One button for every train, with its color on the board
  let tabs: { node: HTMLButtonElement; now: HTMLElement; shown: string }[] = [];
  function setTrains() {
    const { drivers, selected, playing } = fleet;
    root.classList.toggle('playing', playing);
    for (const [name, on] of [['run', !playing], ['play', playing]] as const)
      $('enter-' + name).setAttribute('aria-pressed', String(on));
    $('trains').hidden = drivers.length < 2;
    $('trains').innerHTML = drivers
      .map(
        (_, i) =>
          `<button data-train="${i}" aria-pressed="${i === selected}" style="--train:${trainColor(i)}"><i></i><span><b></b><small></small></span></button>`,
      )
      .join('');
    tabs = [...$('trains').querySelectorAll<HTMLButtonElement>('button')].map((node, i) => {
      node.querySelector('b')!.textContent = drivers[i].name;
      node.title = 'Control ' + drivers[i].name + ' (N for the next train)';
      node.onclick = () => hooks.select(i);
      return { node, now: node.querySelector('small')!, shown: '' };
    });
    tabs[selected]?.node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    plan.trains(drivers, selected, playing);
    tables.trains(drivers);
    slider.max = driver().top;
    const { engine } = driver().train,
      whistle = !!engine && signalFor(engine.sound) !== 'horn',
      signal = $('signal');
    signal.title = whistle ? 'Blow the whistle (T)' : 'Sound the horn (T)';
    signal.setAttribute('aria-label', signal.title);
    $('auto').hidden = $('halt').hidden = !playing;
    root.querySelector<HTMLElement>('.run-route')!.hidden = playing;
    const back = playing ? 'Put all trains back to the start (Home)' : fleet.timetabled ? home : 'Let the train go forward (Home)';
    $('restart').title = back;
    $('restart').setAttribute('aria-label', back);
    // Another train may stand still, or have a name of its own.
    routeShown = '';
    sync();
  }
  const home = projects[id].line.single ? 'Return train to station (Home)' : 'Go to approach (Home)';
  const status = (d: Driver) =>
    d.note || (!d.running && d.now < 1 ? (fleet.playing ? 'Stopped' : 'Paused') : Math.round(fleet.playing ? d.now : d.speed) + ' km/h');
  function showTabs() {
    tabs.forEach((tab, i) => {
      const d = fleet.drivers[i],
        shown = status(d);
      if (tab.shown === shown) return;
      tab.shown = tab.now.textContent = shown;
      tab.node.classList.toggle('waits', !!d.note);
    });
  }
  $('enter-build').onclick = hooks.build;
  $('enter-run').onclick = () => fleet.playing && hooks.play(false);
  $('enter-play').onclick = () => !fleet.playing && hooks.play(true);
  $('auto').onclick = () => {
    hooks.auto(!fleet.auto);
    sync();
    tell(fleet.auto ? 'Signals stop trains before they meet' : 'Signals stay green until you tap them', 3200);
  };
  $('halt').onclick = () => {
    hooks.halt();
    sync();
  };
  $('crash-again').onclick = hooks.again;
  $('crash-restore').onclick = hooks.restore;
  $('board-toggle').onclick = () => {
    const open = root.classList.toggle('board-open');
    $('board-toggle').setAttribute('aria-pressed', String(open));
  };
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
  // Leave pointer commands independent of native Space activation for keyboard users. The points,
  // signals and turntable tracks on the board are drawn, and take Space for themselves as well.
  root.addEventListener('mousedown', (event) => {
    if (
      event.target instanceof Element &&
      event.target.closest('button, [role=button]') &&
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
    $<HTMLButtonElement>('signal').disabled = !on || fleet.still || !driver().train.engine;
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
      tell(on ? 'Sound off' : fleet.still ? 'Sound on when the train runs' : 'Sound on · Adjust volume in Controls (?)');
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
  // While the player moves the speed control, its number counts and not the train's.
  let sliding = 0,
    wasRunning = false;
  function showSpeed() {
    const { speed, now, note, running, direction } = driver(),
      wish = !fleet.playing || performance.now() < sliding || (!running && !note && now < 1);
    const texts = {
      speed: String(Math.round(wish ? speed : now)),
      direction: fleet.playing
        ? note || (running || now > 1 ? (direction > 0 ? '' : 'Reverse') : 'Stopped')
        : !running ? 'Paused' : direction > 0 ? '' : 'Reverse',
    };
    for (const [id, text] of Object.entries(texts)) if ($(id).textContent !== text) $(id).textContent = text;
  }
  function sync() {
    const { running, name, speed, direction } = driver(),
      { playing } = fleet;
    wasRunning = running;
    showSound();
    if (playing) changeButton('play', running ? 'stop' : 'play', (running ? 'Stop ' : 'Start ') + name + ' (Space)');
    else
      changeButton(
        'play',
        running ? 'pause' : 'play',
        (running ? 'Pause ' : 'Resume ') +
          (fleet.drivers.length < 2 ? 'train' : fleet.still ? 'all trains' : name) +
          ' (Space)',
      );
    $('play').classList.toggle('stops', playing && running);
    slider.value = speed;
    showSpeed();
    showTabs();
    $('reverse').setAttribute('aria-pressed', String(direction < 0));
    $('auto').setAttribute('aria-pressed', String(fleet.auto));
  }
  $('play').onclick = () => {
    const { parked } = driver();
    if (parked) return tell(parked, 4600);
    driver().running = !driver().running;
    sync();
  };
  slider.addEventListener('valuechange', (e) => {
    sliding = performance.now() + 900;
    driver().speed = Number(e.detail.value);
    sync();
  });
  $('reverse').onclick = () => {
    const { parked, together, name } = driver();
    if (parked) return tell(parked, 4600);
    driver().direction *= -1;
    sync();
    tell(
      (together ? 'All trains on this track: ' : fleet.drivers.length > 1 ? name + ': ' : '') +
        (driver().direction === -1 ? 'Reverse' : 'Forward'),
    );
  };
  $('restart').onclick = () => {
    hooks.restart();
    sync();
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
  const moves: Record<Animation, string> = {
    auto: hooks.calm
      ? 'Your device asks for less motion, so the scenery stands still.'
      : 'Moves everything, and eases off if the picture gets slow.',
    off: 'The scenery stands still. Trains still run.',
    less: 'Less snow, smoke and petals. Things far away stand still.',
    full: 'Everything moves, also far away.',
  };
  function showAnimation(mode: Animation) {
    for (const choice of animations) $('animation-' + choice).setAttribute('aria-pressed', String(mode === choice));
    $('animation-hint').textContent = moves[mode];
  }
  showAnimation(hooks.animation);
  for (const mode of animations)
    $('animation-' + mode).onclick = () => {
      hooks.animate(mode);
      showAnimation(mode);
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
      const { top, speed } = driver();
      sliding = performance.now() + 900;
      driver().speed = Math.max(1, Math.min(top, speed + (e.key === 'ArrowUp' ? 2 : -2) * (top > 100 ? 2 : 1)));
      sync();
      return;
    }
    if (e.repeat) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      hooks.change('follow', subject + (e.key === 'ArrowRight' ? 1 : -1));
      return;
    }
    if (e.code === 'KeyN' && fleet.drivers.length > 1) {
      e.preventDefault();
      hooks.select((fleet.selected + 1) % fleet.drivers.length);
      return;
    }
    const turn = ({ Comma: 'back', Period: 'next', KeyU: 'half' } as Record<string, Wish>)[e.code];
    if (turn && tables.bridge) {
      e.preventDefault();
      hooks.swing(tables.bridge, turn);
      return;
    }
    if (e.code === 'KeyP') {
      e.preventDefault();
      hooks.play(!fleet.playing);
      return;
    }
    const command = (
      {
        Space: 'play',
        KeyB: 'enter-build',
        KeyR: 'reverse',
        ...(fleet.playing && { KeyX: 'halt' }),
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
  setTrains();
  return {
    setTrains,
    sync,
    tell,
    shake: plan.shake,
    crashed(on: boolean) {
      if (root.classList.contains('crashed') !== on) root.classList.toggle('crashed', on);
    },
    card(report?: CrashReport) {
      $('crash').hidden = !report;
      if (!report) return;
      $('crash-title').textContent = report.title;
      $('crash-detail').textContent = report.detail;
    },
    view(v: View, car: number) {
      subject = car;
      current = v;
      const place = shot(v)?.train;
      $('bring').hidden = !place || fleet.playing || !fleet.timetabled;
      $('bring').textContent = place?.label ?? '';
      $('subject').hidden = v !== 'follow';
      const { stock } = driver().train;
      $('carname').textContent = stock[car].name === 'Tank engine' ? 'Locomotive' : stock[car].name;
      for (const c of cams) {
        c.setAttribute('aria-pressed', String(c.dataset.cam === v));
        if (c.dataset.cam === v && bar.scrollWidth > bar.clientWidth)
          bar.scrollTo({ left: c.offsetLeft - (bar.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' });
      }
    },
    update() {
      updateRoute();
      // Trains also stop by themselves, for example after a crash.
      if (wasRunning !== driver().running) sync();
      showSpeed();
      showTabs();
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
