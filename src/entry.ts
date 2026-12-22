import './interface/livery.css';
import { activeProject, projects } from './railway/projects.ts';
import { initialLayout, readTrain } from './railway/layout.ts';
import { switchView } from './interface/layouts.ts';

const query = new URLSearchParams(location.search);
// Links into a layout carry at least one of these. Any other address,
// including one with a campaign tag, is the start page.
const views =
  'layout track build run model place car view s cam frame front route pending reverse speed still clean dusk fullres adaptive';
const inside = !query.has('layouts') && views.split(' ').some((name) => query.has(name));
const id = activeProject(query),
  project = projects[id];
const boot = document.getElementById('boot')!;
document.documentElement.dataset.livery = id;

async function theme(load: Promise<{ default: string }>) {
  const style = document.createElement('style');
  style.textContent = (await load).default;
  document.head.append(style);
}
async function openStart() {
  document.documentElement.classList.add('at-start');
  document.getElementById('railway')!.remove();
  document.getElementById('desk')!.remove();
  const [{ start }] = await Promise.all([
    import('./start/start.ts'),
    theme(import('./start/start.css?inline')),
  ]);
  start(query);
  boot.remove();
}
async function openTrack() {
  document.title = project.title + ' track plan — Layout Yard';
  const [{ study }] = await Promise.all([
    import('./track/study.ts'),
    theme(import('./track/study.css?inline')),
  ]);
  const base = initialLayout([], project.service);
  let train = base.train;
  try {
    train = readTrain(localStorage.getItem(project.rules.key), base, project.rules);
  } catch {
    /* private mode */
  }
  study({
    id,
    single: project.track === 'single',
    train,
    scenery: (d, speed, framing) =>
      switchView(id, false, {
        front: d.front,
        route: d.route.name,
        pending: d.pending,
        direction: d.direction,
        still: !d.playing,
        speed,
        framing,
      }),
  });
}
async function openLayout() {
  document.title = project.title + ' — Layout Yard';
  const [app] = await Promise.all([import('./main.ts'), theme(import('./interface/app.css?inline'))]);
  app.launch();
}
if (inside) boot.innerHTML = project.title + '<small>Setting up the layout…</small>';
document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = inside
  ? getComputedStyle(document.documentElement).getPropertyValue('--body')
  : '#262b28';
(inside ? (query.has('track') ? openTrack() : openLayout()) : openStart()).catch((e) => {
  console.error(e);
  boot.textContent = 'Unable to open the railway. Please reload this page.';
});
