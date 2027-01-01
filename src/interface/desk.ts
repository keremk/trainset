import { unit } from '../track/running.ts';
import { board as makeBoard } from './board.ts';
import type { Choices } from './choices.ts';
import type { Head } from './header.ts';
import { dials } from './turntable.ts';
import { keyboardTaken, movesSlider, slider as makeSlider, slides, type UiSliderElement } from './controls.ts';
import type { OpenProject } from '../railway/projects.ts';
import { trainColor, type Driver } from '../railway/driver.ts';
import type { CrashReport } from '../play/play.ts';
import type { Signalling } from '../play/signalling.ts';
import type { Points, Signal } from '../play/yard.ts';
import type { Bridge, Wish } from '../play/bridge.ts';
import { viewsFor, type View } from '../render/navigation.ts';
import { icon, viewIcon, type Icon } from './icons.ts';
import type { RailwaySound } from '../sound/player.ts';
import { signalFor } from '../sound/mix.ts';
import { track as count } from '../analytics/analytics.ts';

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
// The trains on the track, however they are driven now
export interface Fleet {
  readonly drivers: readonly Driver[];
  readonly selected: number;
  // Whether the player sets the points and signals, or they set themselves
  readonly manual: boolean;
  // Whether the whole table stands still until somebody starts a train
  readonly still: boolean;
  // Whether the selected train has the timetable for itself
  readonly timetabled: boolean;
  // The route of the timetable, and the one that follows as soon as the points are clear
  readonly route?: { name: string; next?: string; over?: readonly string[] };
}

export function desk(
  project: OpenProject,
  fleet: Fleet,
  signals: Signalling,
  head: Head,
  choices: Choices,
  hooks: {
    select: (train: number) => void;
    manual: (on: boolean) => void;
    points: (p: Points) => void;
    signal: (s: Signal) => void;
    swing: (bridge: Bridge, wish: Wish) => void;
    // Stop every train, or start them all again once none of them runs.
    halt: (on: boolean) => void;
    // Put all trains back to the start.
    restart: () => void;
    again: () => void;
    restore: () => void;
    change: (v: View, car?: number) => void;
    sound: RailwaySound;
    key: (code: string, down: boolean) => void;
    seek: (s: number) => void;
  },
) {
  const root = $('desk');
  const { sound } = hooks,
    tell = head.say;
  const { cameras } = project.look,
    views = viewsFor(cameras);
  const driver = () => fleet.drivers[fleet.selected];
  const shot = (view: View) => cameras.shots.find((s) => s.id === view);
  const title = (view: View) => names[view] ?? shot(view)!.name;
  root.innerHTML = `
 <div id="signs" hidden></div>
 <div id="subject" hidden>
    ${button('previous', 'prev', 'Follow previous car (←)')}
    <span id="carname" aria-live="polite"></span>
    ${button('next', 'next', 'Follow next car (→)')}
 </div>
 <button id="bring" hidden></button>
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
     ${button('signal', 'horn', 'Sound the horn (T)')}
     ${button('board-toggle', 'points', 'Track board')}
    </div>
   </div>
   <nav class="cameras panel" aria-label="Camera views">
     ${views.map((v, i) => '<button data-cam="' + v + '" title="' + title(v) + (i < 9 ? ' (' + (i + 1) + ')' : '') + '">' + viewIcon(v) + '<span>' + title(v) + '</span></button>').join('')}
   </nav>
   <div class="map panel">
    <div class="signals"><b id="signals-label">Signals</b>
      <div class="segments" role="group" aria-labelledby="signals-label">
        <button id="signals-auto" title="The signals keep the trains apart (G)">Automatic</button>
        <button id="signals-manual" title="You set the points and signals (G)">Manual</button>
      </div>
    </div>
    <div class="board-head">
      <div class="run-route"><span id="route-state">Route</span><b id="route-name"></b></div>
      <button id="halt"></button>
      <button id="restart" title="Put all trains back to the start (Home)" aria-label="Put all trains back to the start (Home)">${icon('reset')}</button>
    </div>
    <svg id="map"></svg>
    <div id="turntable" role="group" aria-label="Turntable" hidden></div>
   </div>
   <div id="crash" class="panel" role="status" hidden>
     <div><b id="crash-title"></b><span id="crash-detail"></span></div>
     <button id="crash-again">${icon('replay')}<span>Watch again</span></button>
     <button id="crash-restore" class="primary">Put the trains back</button>
   </div>
 </footer>`;
  const map = root.querySelector<HTMLElement>('.map')!,
    small = matchMedia('(max-width: 560px), (max-height: 540px)');
  const plan = makeBoard(document.querySelector<SVGSVGElement>('#map')!, signals, {
    points: hooks.points,
    signal: hooks.signal,
    small: () => small.matches,
    swing(bridge, wish) {
      if (!small.matches) return hooks.swing(bridge, wish);
      tables.show(bridge);
      map.classList.add('dial');
    },
    train: (i) => hooks.select(i),
    line(x, z) {
      if (fleet.manual) return;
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
  const tables = dials($('turntable'), signals, hooks.swing, () => map.classList.remove('dial'));
  let lastDirection = driver().direction,
    routeShown = '';
  function updateRoute() {
    const { route, manual } = fleet,
      { course, note, direction } = driver();
    plan.update(course.route, route?.over);
    tables.update();
    const shown = [route?.name, route?.next, note, manual, fleet.selected].join('/');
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
  const slider = $<UiSliderElement>('slider');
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
  slides(bar);
  // One button for every train, with its color on the board
  let tabs: { node: HTMLButtonElement; now: HTMLElement; shown: string }[] = [];
  function setTrains() {
    const { drivers, selected, manual } = fleet;
    root.classList.toggle('manual', manual);
    for (const [name, on] of [['auto', !manual], ['manual', manual]] as const) $('signals-' + name).setAttribute('aria-pressed', String(on));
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
    plan.trains(drivers, selected, manual);
    tables.trains(drivers);
    slider.max = driver().top;
    const { engine } = driver().train,
      whistle = !!engine && signalFor(engine.sound) !== 'horn',
      signal = $('signal');
    signal.title = whistle ? 'Blow the whistle (T)' : 'Sound the horn (T)';
    signal.setAttribute('aria-label', signal.title);
    // Another train may stand still, or have a name of its own.
    routeShown = '';
    sync();
  }
  const status = (d: Driver) =>
    d.note || (!d.running && d.now < 1 ? (fleet.manual ? 'Stopped' : 'Paused') : Math.round(fleet.manual ? d.now : d.speed) + ' km/h');
  function showTabs() {
    tabs.forEach((tab, i) => {
      const d = fleet.drivers[i],
        shown = status(d);
      if (tab.shown === shown) return;
      tab.shown = tab.now.textContent = shown;
      tab.node.classList.toggle('waits', !!d.note);
    });
  }
  for (const [name, on] of [['auto', false], ['manual', true]] as const) $('signals-' + name).onclick = () => on !== fleet.manual && hooks.manual(on);
  const moving = () => fleet.drivers.some((d) => d.running);
  $('halt').onclick = () => {
    hooks.halt(moving());
    sync();
  };
  $('crash-again').onclick = hooks.again;
  $('crash-restore').onclick = hooks.restore;
  $('board-toggle').onclick = () => {
    const open = root.classList.toggle('board-open');
    $('board-toggle').setAttribute('aria-pressed', String(open));
  };
  let subject = 0;
  let current: View = 'follow';
  $('bring').onclick = () => {
    hooks.seek(shot(current)!.train!.at);
    hooks.change(current);
  };
  // Leave pointer commands independent of native Space activation for keyboard users. The points,
  // signals and turntable tracks on the board are drawn, and take Space for themselves as well.
  root.addEventListener('mousedown', (event) => {
    if (
      event.target instanceof Element &&
      event.target.closest('button, [role=button]') &&
      !keyboardTaken()
    ) {
      event.preventDefault();
      $('railway').focus({ preventScroll: true });
    }
  });
  $('previous').onclick = () => hooks.change('follow', subject - 1);
  $('next').onclick = () => hooks.change('follow', subject + 1);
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
    $<HTMLButtonElement>('signal').disabled = !on || fleet.still || !driver().train.engine;
  }
  sound.notice = (message) => {
    showSound();
    tell(message, 4000);
  };
  $('sound').onclick = () => {
    const on = sound.enabled;
    sound.toggle();
    showSound();
    if (sound.enabled && !on) count('sound_turned_on', {});
    if (sound.enabled !== on)
      tell(on ? 'Sound off' : fleet.still ? 'Sound on when the train runs' : 'Sound on · The volume is under View');
  };
  $('signal').onclick = () => sound.signal();
  // While the player moves the speed control, its number counts and not the train's.
  let sliding = 0,
    wasRunning = false;
  function showSpeed() {
    const { speed, now, note, running, direction } = driver(),
      wish = !fleet.manual || performance.now() < sliding || (!running && !note && now < 1);
    const texts = {
      speed: String(Math.round(wish ? speed : now)),
      direction: fleet.manual
        ? note || (running || now > 1 ? (direction > 0 ? '' : 'Reverse') : 'Stopped')
        : !running ? 'Paused' : direction > 0 ? '' : 'Reverse',
    };
    for (const [id, text] of Object.entries(texts)) if ($(id).textContent !== text) $(id).textContent = text;
  }
  function sync() {
    const { running, name, speed, direction } = driver(),
      { manual } = fleet;
    wasRunning = running;
    showSound();
    if (manual) changeButton('play', running ? 'stop' : 'play', (running ? 'Stop ' : 'Start ') + name + ' (Space)');
    else
      changeButton(
        'play',
        running ? 'pause' : 'play',
        (running ? 'Pause ' : 'Resume ') +
          (fleet.drivers.length < 2 ? 'train' : fleet.still ? 'all trains' : name) +
          ' (Space)',
      );
    $('play').classList.toggle('stops', manual && running);
    slider.value = speed;
    showSpeed();
    showTabs();
    $('reverse').setAttribute('aria-pressed', String(direction < 0));
    showHalt();
  }
  let halts: boolean | undefined;
  function showHalt() {
    const on = moving();
    if (halts === on) return;
    halts = on;
    $('halt').textContent = on ? 'Stop all' : 'Start all';
    $('halt').title = on ? 'Stop all trains (X)' : 'Start all trains (X)';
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
  cams.forEach((c) => (c.onclick = () => hooks.change(c.dataset.cam as View)));
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || root.hidden || root.inert || keyboardTaken(e)) return;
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
    const run = (
      {
        Space: () => $('play').click(),
        KeyG: () => hooks.manual(!fleet.manual),
        KeyR: () => $('reverse').click(),
        KeyX: () => $('halt').click(),
        KeyM: () => $('sound').click(),
        KeyT: () => $('signal').click(),
        KeyH: () => head.bare(),
        KeyL() {
          choices.set('dusk', !choices.now.dusk);
          tell(choices.now.dusk ? 'Blue hour' : 'Afternoon light');
        },
        KeyF() {
          choices.set('focus', !choices.now.focus);
          tell(choices.now.focus ? 'Miniature focus' : 'Sharp all over');
        },
        Home: () => $('restart').click(),
      } as Record<string, () => void>
    )[e.code];
    if (run) {
      e.preventDefault();
      run();
    }
  });
  window.addEventListener('keyup', (e) => hooks.key(e.code, false));
  setTrains();
  return {
    setTrains,
    sync,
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
      $('bring').hidden = !place || fleet.manual || !fleet.timetabled;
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
      showHalt();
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
