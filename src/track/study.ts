// The track of a layout without its scenery: its train runs along the chosen route.
import { keyboardTaken, slides, type UiDialogElement, type UiSliderElement } from '../interface/controls.ts';
import { icon, type Icon } from '../interface/icons.ts';
import { Drive, freight, mm } from './drive.ts';
import { fitNotes } from './notes.ts';
import { labelAt, preview, type View } from './scene.ts';
import panel from './panel.html?raw';
import { vehicles, type Formation, type Rails } from '../railway/layout.ts';
import { projects } from '../railway/projects.ts';
import type { Track } from './network.ts';
import { configure, setStart, serviceSpeed } from './running.ts';
import { scale } from '../railway/line.ts';
import type { Handoff } from '../interface/plan.ts';

// The choice of the camera stands in the strip over the track.
export const cameras = `<button data-view="table" aria-pressed="true">Table</button><button data-view="plan" aria-pressed="false">From above</button><button data-view="side" aria-pressed="false">Side</button><button data-view="follow" aria-pressed="false">Follow</button>`;

export function study(root: HTMLElement, options?: {
  // The first one that uses the timetable's rails runs here. Trains on other loops keep it company.
  trains: readonly Formation[];
  track: Track;
  // Kilometres per hour of this layout's train
  speed: number;
  id: string;
}) {
  root.insertAdjacentHTML('beforeend', panel);
  const get = (id: string) => root.querySelector<HTMLElement>('#track-' + id)!;
  const drive = new Drive(options?.track);
  const { track } = drive;
  get('routes').insertAdjacentHTML(
    'beforeend',
    track.routes
      .map(({ id, name }, i) => `<button data-route="${id}" aria-pressed="${!i}">${name}</button>`)
      .join(''),
  );
  const canvas = root.querySelector<HTMLCanvasElement>('#track-canvas')!;
  const dialog = get('fit') as UiDialogElement;
  const position = get('position') as UiSliderElement;
  const views = root.querySelectorAll<HTMLButtonElement>('[data-view]');
  const routes = root.querySelectorAll<HTMLButtonElement>('[data-route]');
  slides(get('routes'));
  const tracks: Record<string, Rails> = options ? projects[options.id].rules.tracks : {},
    main = Object.values(tracks)[0]?.share,
    train = options ? (options.trains.find(({ stand }) => !stand || tracks[stand.on]?.share === main) ?? options.trains[0]).cars : vehicles(freight);
  configure(drive, train);
  const query = new URLSearchParams(location.search);
  const speed = serviceSpeed(query, options?.speed ?? 49);
  if (options) drive.front = track.start;
  let dirty = true,
    show = false,
    previous = '',
    previousStatus = '';
  const pressed = (el: HTMLElement, value: boolean) => el.setAttribute('aria-pressed', String(value));
  root.querySelectorAll<HTMLElement>('[data-icon]').forEach((el) => {
    el.innerHTML = icon(el.dataset.icon as Icon);
  });
  let study: ReturnType<typeof preview>;
  try {
    study = preview(canvas, drive, train, options && projects[options.id], options?.trains);
  } catch (error) {
    get('error').hidden = false;
    throw error;
  }

  const metres = [track.extent.x, track.extent.z].map((side) => ((2 * side) / scale).toFixed(2)).join(' × ') + ' m',
    space = track.single ? ' ' : ' \u00a0 ';
  get('plan-name').textContent = track.title;
  root.querySelector('.title p')!.textContent = metres + space + '·' + space + track.summary;
  get('fit').querySelector('ui-dialog-title')!.textContent = track.title;
  get('fit').querySelector('.modal-head')!.insertAdjacentHTML('afterend', fitNotes(track));
  canvas.setAttribute(
    'aria-label',
    track.title + ' model railway. Drag to orbit. Use scroll or pinch to zoom.',
  );
  // A level loop has no heights to draw and a lone route nothing to choose.
  const levels = [0, 1].map((top) => {
    const heights = track.runs.flatMap((run) =>
      Array.from({ length: 101 }, (_, i) => track.sample(run, (run.length * i) / 100).y),
    );
    return Math[top ? 'max' : 'min'](...heights);
  });
  const level = levels[1] - levels[0] < 0.1;
  if (level) root.querySelector('.profile-heading .label')!.textContent = 'Distance';
  root.querySelector<HTMLElement>('.routes')!.hidden = track.routes.length < 2;
  root.querySelector<HTMLElement>('#notes')!.onclick = () => (dialog.open = true);

  // What the scenery handed over, and whether somebody has moved or stopped the train since then
  let given: Handoff | undefined,
    moved = false,
    stopped = false;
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
      drive.select(btn.dataset.route!);
      moved = true;
      // On a phone the row of routes scrolls.
      btn.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      dirty = true;
    };
  });
  get('home').onclick = () => changeView('table');
  get('path').onclick = () => trace(!show);
  get('start').onclick = () => {
    drive.restart();
    moved = true;
    dirty = true;
  };
  get('reverse').onclick = () => {
    drive.reverse();
    moved = true;
    dirty = true;
  };
  get('speed').onclick = () => {
    drive.pace = drive.pace === 1 ? 2 : drive.pace === 2 ? 0.5 : 1;
    get('speed').textContent = drive.pace + '×';
  };
  function toggle() {
    drive.playing = !drive.playing;
    moved = stopped = true;
    dirty = true;
  }
  get('play').onclick = toggle;
  let reading = '';
  position.format = () => reading;
  position.addEventListener('valuechange', (e) => {
    drive.playing = false;
    drive.seek(Number(e.detail.value) / 10000);
    moved = stopped = true;
    dirty = true;
  });
  window.addEventListener('keydown', (event) => {
    if (!running || keyboardTaken(event) || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault();
      toggle();
    }
    if (event.code === 'KeyR') get('reverse').click();
    if (event.code === 'Digit0') get('home').click();
    if (event.key === 'Escape') study.unpick();
  });

  const axis = (h: number) =>
    level ? 30 : 53 - ((h - levels[0]) * 46) / (levels[1] - levels[0]);
  function line() {
    const d = Array.from(
      { length: 501 },
      (_, i) => i * 2 + ',' + axis(drive.route.at((i * drive.route.length) / 500).y).toFixed(2),
    ).join(' L');
    get('line').setAttribute('d', 'M' + d);
    get('area').setAttribute('d', 'M' + d + ' L1000,60 H0 Z');
  }
  function where() {
    if (drive.wait) return drive.front > track.shared ? 'At the buffer stop' : 'Clear of the points';
    let s = drive.front;
    const run = drive.route.path.find((run) => s <= run.length || ((s -= run.length), false));
    return (
      (run && labelAt(run, run.line.places, s)) ??
      track.routes.find((r) => r.id === drive.route.name)!.name
    );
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
    const grade = p.grade * drive.direction * 100;
    const slope =
      Math.abs(grade) < 0.05
        ? 'Level'
        : (grade > 0 ? 'Up ' : 'Down ') + Math.abs(grade).toFixed(1) + '%';
    const measure = level
      ? (front / 1000).toFixed(2) + ' m · Level'
      : Math.round(p.y) + ' mm · ' + slope;
    get('readout').textContent = measure;
    reading = level ? measure : (front / 1000).toFixed(2) + ' metres, ' + measure;
    position.value = Math.round(fraction * 10000);
    const marker = get('marker');
    marker.style.left = 100 * fraction + '%';
    marker.firstElementChild!.setAttribute('style', 'top:' + (axis(p.y) * 100) / 60 + '%');
    const label = where();
    if (label !== previousStatus) {
      get('location').textContent = label;
      previousStatus = label;
    }
    const status = drive.pending
      ? 'Next · ' + track.routes.find((r) => r.id === drive.pending)!.name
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
  let last = performance.now(),
    running = false;
  function frame(now: number) {
    if (!running) return;
    const dt = (now - last) / 1000;
    last = now;
    const playing = drive.playing && !dialog.open && !document.hidden;
    if (playing) drive.step(dt);
    if (playing || dirty) update();
    study.draw(show, dirty || playing);
    dirty = false;
    requestAnimationFrame(frame);
  }
  function run(on: boolean) {
    if (running === on) return;
    running = on;
    if (!on) return;
    dirty = true;
    // At once, so that a page that fades in never shows where the train was before
    frame((last = performance.now()));
    // The route of the train is in view, also where the row scrolls.
    const row = get('routes'),
      now = row.querySelector('[aria-pressed=true]')?.getBoundingClientRect(),
      { left, width } = row.getBoundingClientRect();
    if (now && row.scrollWidth > row.clientWidth) row.scrollLeft += now.left + now.width / 2 - left - width / 2;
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
  run(true);
  return {
    drive,
    run,
    // The train stands where it is in the scenery now.
    take(at: Handoff) {
      const { front, route, pending, direction, paused, speed } = (given = at);
      moved = stopped = false;
      drive.select(route);
      drive.restart();
      drive.seek(front / drive.route.length);
      drive.pending = undefined;
      if (pending) drive.select(pending);
      drive.direction = direction;
      drive.playing = !paused && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      drive.limit = drive.speed = (speed * mm) / 3.6;
      dirty = true;
    },
    // Where the scenery's train goes on. Somebody who only looked at the plan has not moved it.
    give(): Handoff | undefined {
      if (!moved) return;
      moved = false;
      return {
        front: drive.front,
        route: drive.route.name,
        pending: drive.pending,
        direction: drive.direction,
        paused: stopped ? !drive.playing : !!given?.paused,
        speed: given?.speed ?? speed,
      };
    },
  };
}
