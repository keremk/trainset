import { icon, type Icon } from '../interface/icons.ts';
import { Drive, freight, mm } from './drive.ts';
import {
  closure,
  inventory,
  levels,
  previewYaw,
  routeNames,
  runs,
  bridge,
  steepestGrade,
  type RouteId,
} from './plan.ts';
import { preview, type View } from './scene.ts';

import panel from './panel.html?raw';
import { initialLayout, type Vehicle } from '../railway/layout.ts';
import { configure, oval, setStart, serviceSpeed } from './running.ts';

export function study(options?: {
  train: Vehicle[];
  single: boolean;
  title: string;
  scenery: (drive: Drive, speed: number, framing?: number[]) => void;
  choose: () => void;
}) {
  document.body.innerHTML = panel;
  const get = (id: string) => document.getElementById(id)!;
  const canvas = get('railway') as HTMLCanvasElement;
  const dialog = get('fit') as HTMLDialogElement;
  const position = get('position') as HTMLInputElement;
  const views = document.querySelectorAll<HTMLButtonElement>('[data-view]');
  const routes = document.querySelectorAll<HTMLButtonElement>('[data-route]');
  const drive = new Drive(options?.single ? oval : undefined);
  const train = options?.train ?? initialLayout([], freight).train;
  configure(drive, train);
  const query = new URLSearchParams(location.search);
  const speed = serviceSpeed(query, drive.single ? 20 : 49);
  if (options) {
    document.body.classList.add('in-app');
    const brand = document.querySelector<HTMLElement>('.brand')!;
    const back = document.createElement('button');
    back.id = 'choose-layout';
    back.innerHTML = icon('layout') + 'Layouts';
    back.onclick = options.choose;
    brand.replaceWith(back);
    document.querySelector<HTMLElement>('.dept')!.textContent = options.title + '  /  Track';
    const open = document.createElement('button');
    open.id = 'show-scenery';
    open.innerHTML = icon('platform') + 'Show scenery';
    open.onclick = () => options.scenery(drive, speed, study.framing);
    get('notes').after(open);
    if (!drive.single) drive.front = 1518;
  }
  let dirty = true,
    show = false,
    previous = '',
    previousStatus = '';
  const pressed = (el: HTMLElement, value: boolean) => el.setAttribute('aria-pressed', String(value));
  document.querySelectorAll<HTMLElement>('[data-icon]').forEach((el) => {
    el.innerHTML = icon(el.dataset.icon as Icon);
  });
  let study: ReturnType<typeof preview>;
  try {
    study = preview(canvas, drive, train);
  } catch (error) {
    get('error').hidden = false;
    throw error;
  }

  const items = inventory(true);
  get('counts').textContent =
    'Our trace counts ' +
    items.total +
    ' pieces. The printed list totals 89. We traced ' +
    items.counts[24107] +
    ' short 24107 curves where the list gives seven. Our proposed crossover replaces two straights with four pieces, bringing this preview to ' +
    inventory().total +
    '.';
  get('gap').textContent =
    'The nominal end gap is ' +
    closure.gap.toFixed(1) +
    ' mm. Small rotations of up to ' +
    previewYaw.toFixed(4) +
    '° at individual joints close the display path only.';
  get('grade').textContent =
    'Rail heights and slopes are estimates. The proposed ' +
    (levels.high - levels.low) +
    ' mm level difference leaves about ' +
    (levels.high - levels.low - 18) +
    ' mm below the upper deck at the central crossing. The steepest ramp is ' +
    (100 * steepestGrade()).toFixed(1) +
    '%. Vehicle clearance and climbing ability need checking.';
  if (drive.single) {
    document.querySelector('h1')!.textContent = 'Single Loop';
    canvas.setAttribute(
      'aria-label',
      'Single Loop model railway. Drag to orbit. Use scroll or pinch to zoom.',
    );
    document.querySelector('.profile-heading .label')!.textContent = 'Distance';
    document.querySelector('.title p')!.textContent = '1.84 × 1.06 m  ·  Continuous loop';
    document.querySelector<HTMLElement>('.routes')!.hidden = true;
    get('fit').querySelector('h2')!.textContent = 'Single Loop';
    get('fit')
      .querySelectorAll('p,h3,ul')
      .forEach((el) => el.remove());
    get('fit').querySelector('.label')!.textContent = 'Falkenried   /   Track';
    get('fit').insertAdjacentHTML(
      'beforeend',
      '<p>Falkenried uses a continuous oval with a 379 mm radius. The siding behind the station is decorative and appears only with scenery.</p><p>This track was drawn as a continuous curve. It has no verified parts list. Select the track to inspect positions along the loop.</p>',
    );
  }
  get('notes').onclick = () => dialog.showModal();
  get('close').onclick = () => dialog.close();

  function trace(on: boolean) {
    show = on;
    pressed(get('path'), on);
    dirty = true;
  }
  function changeView(next: View) {
    study.change(next);
    views.forEach((v) => pressed(v, v.dataset.view === next));
    if (next === 'plan') trace(true);
    if (next === 'table') trace(false);
    dirty = true;
  }
  views.forEach((btn) => {
    btn.onclick = () => changeView(btn.dataset.view as View);
  });
  routes.forEach((btn) => {
    btn.onclick = () => {
      drive.select(btn.dataset.route as RouteId);
      dirty = true;
    };
  });
  get('home').onclick = () => changeView('table');
  get('path').onclick = () => trace(!show);
  get('start').onclick = () => {
    drive.restart();
    dirty = true;
  };
  get('reverse').onclick = () => {
    drive.reverse();
    dirty = true;
  };
  get('speed').onclick = () => {
    drive.pace = drive.pace === 1 ? 2 : drive.pace === 2 ? 0.5 : 1;
    get('speed').textContent = drive.pace + '×';
  };
  function toggle() {
    drive.playing = !drive.playing;
    dirty = true;
  }
  get('play').onclick = toggle;
  position.oninput = () => {
    drive.playing = false;
    drive.seek(Number(position.value) / 10000);
    dirty = true;
  };
  window.addEventListener('keydown', (event) => {
    if (
      dialog.open ||
      document.querySelector('#layouts[open]') ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.repeat
    )
      return;
    if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault();
      toggle();
    }
    if (event.code === 'KeyR') get('reverse').click();
    if (event.code === 'Digit0') get('home').click();
  });

  const axis = (h: number) =>
    drive.single ? 30 : 53 - ((h - levels.low) * 46) / (levels.high - levels.low);
  function line() {
    const d = Array.from(
      { length: 501 },
      (_, i) => i * 2 + ',' + axis(drive.route.at((i * drive.route.length) / 500).y).toFixed(2),
    ).join(' L');
    get('line').setAttribute('d', 'M' + d);
    get('area').setAttribute('d', 'M' + d + ' L1000,60 H0 Z');
  }
  function where() {
    if (drive.single) return 'Single Loop';
    if (drive.wait && drive.front > runs.pass.length) return 'At the buffer stop';
    if (drive.wait) return 'Clear of the points';
    if (drive.front > runs.pass.length) {
      if (drive.route.name !== 'bypass' && drive.front < runs.pass.length + runs.arrival.length)
        return 'Station approach';
      if (drive.route.name === 'transfer') {
        const start = runs.pass.length + runs.arrival.length + runs.station.length;
        if (drive.front < start) return 'Station line';
        if (drive.front > start + runs.transfer.length) return 'Passing loop';
      }
      return routeNames[drive.route.name];
    }
    if (drive.front < bridge.start) return 'West bend';
    if (drive.front < bridge.end) return 'Viaduct';
    if (drive.front < 2490) return 'East bend';
    if (drive.front < 4460) return 'Lower line';
    if (drive.front < 7100) return 'Ridge line';
    return 'Station approach';
  }
  function update() {
    const { route, front } = drive;
    if (previous !== route.name) {
      line();
      previous = route.name;
      dirty = true;
    }
    const p = route.at(front);
    const fraction = front / route.length;
    position.value = String(Math.round(fraction * 10000));
    const grade = p.grade * drive.direction * 100;
    const slope =
      Math.abs(grade) < 0.05
        ? 'Level'
        : (grade > 0 ? 'Up ' : 'Down ') + Math.abs(grade).toFixed(1) + '%';
    const measure = drive.single
      ? (front / 1000).toFixed(2) + ' m · Level'
      : Math.round(p.y) + ' mm · ' + slope;
    get('readout').textContent = measure;
    position.setAttribute(
      'aria-valuetext',
      drive.single ? measure : (front / 1000).toFixed(2) + ' metres, ' + measure,
    );
    const marker = get('marker');
    marker.style.left = 100 * fraction + '%';
    marker.firstElementChild!.setAttribute('style', 'top:' + (axis(p.y) * 100) / 60 + '%');
    const label = where();
    if (label !== previousStatus) {
      get('location').textContent = label;
      previousStatus = label;
    }
    const status = drive.pending
      ? 'Next · ' + routeNames[drive.pending]
      : !drive.playing
        ? 'Paused'
        : drive.wait
          ? 'Reversing shortly'
          : (drive.direction > 0 ? 'Forward' : 'Backing up') +
            ' · ' +
            (route.closed ? (route.length / 1000).toFixed(2) + ' m lap' : 'Shuttle');
    if (get('status').textContent !== status) get('status').textContent = status;
    if (
      dirty ||
      drive.wait ||
      drive.pending ||
      get('reverse').getAttribute('aria-pressed') !== String(drive.direction < 0)
    ) {
      const play = get('play');
      const verb = drive.playing ? 'Pause' : 'Play';
      if (play.getAttribute('aria-label') !== verb || !play.querySelector('svg')) {
        play.setAttribute('aria-label', verb);
        play.innerHTML = '<i>' + icon(drive.playing ? 'pause' : 'play') + '</i>';
      }
      pressed(get('reverse'), drive.direction < 0);
      routes.forEach((b) => {
        pressed(b, b.dataset.route === route.name);
        b.classList.toggle('pending', b.dataset.route === drive.pending);
      });
    }
  }
  let last = performance.now();
  function frame(now: number) {
    const dt = (now - last) / 1000;
    last = now;
    const playing =
      drive.playing && !dialog.open && !document.hidden && !document.querySelector('#layouts[open]');
    if (playing) drive.step(dt);
    if (playing || dirty) update();
    study.draw(show, dirty || playing);
    dirty = false;
    requestAnimationFrame(frame);
  }
  // Share a test run without touching a saved project. Accept only the named
  // routes and cameras present in this study.
  setStart(drive, query);
  if (options) drive.limit = drive.speed = (speed * mm) / 3.6;
  views.forEach((v) => {
    if (v.dataset.view === query.get('view')) changeView(v.dataset.view as View);
  });
  if (query.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches)
    drive.playing = false;
  requestAnimationFrame(frame);
  return drive;
}
