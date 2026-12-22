import { activeProject, projects, trackPlans } from './railway/projects.ts';
import { initialLayout, readTrain } from './railway/layout.ts';
import { layouts, switchView } from './interface/layouts.ts';
import './interface/layouts.css';
const query = new URLSearchParams(location.search);
const id = activeProject(query),
  project = projects[id];
document.title =
  'Layout Yard — ' +
  (query.has('track') ? trackPlans[project.track].title : project.title) +
  ' Model Railway';
document.getElementById('boot')!.firstChild!.textContent = project.title;
async function start() {
  const style = document.createElement('style');
  if (query.has('track')) {
    const [{ study }, theme] = await Promise.all([
      import('./track/study.ts'),
      import('./track/study.css?inline'),
    ]);
    style.textContent = theme.default;
    document.head.append(style);
    const base = initialLayout([], project.service);
    let train = base.train;
    try {
      train = readTrain(localStorage.getItem(project.rules.key), base, project.rules);
    } catch {
      /* private mode */
    }
    study({
      title: project.title,
      single: project.track === 'single',
      train,
      choose: () => layouts(id),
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
  } else {
    const [app, theme] = await Promise.all([import('./main.ts'), import('./interface/app.css?inline')]);
    style.textContent = theme.default;
    document.head.append(style);
    app.launch();
    if (query.has('layouts')) layouts(id);
  }
}
start().catch((e) => {
  console.error(e);
  const boot = document.getElementById('boot');
  if (boot) boot.textContent = 'Unable to open the railway. Please reload this page.';
});
