import '../../src/interface/livery.css';
import '../../src/track/study.css';
import { cameras, study } from '../../src/track/study.ts';

document.body.innerHTML = `<header class="bar"><div class="plate"><b class="brand">Layout Yard</b></div><div class="bar-tools"></div></header>
  <main id="plan" data-tab="track"><div class="strip" id="plan-strip"><div id="track-views" role="group" aria-label="View">${cameras}</div><hr><button type="button" id="notes">Fit notes</button></div></main>`;
const { drive } = study(document.querySelector('#plan')!);
// The standalone study keeps its short freight train. When hosted in the
// development server, let visitors try the same plan with their Swiss train.
if (location.protocol !== 'file:') {
  const open = document.createElement('button');
  open.id = 'try-bernina';
  open.textContent = 'Try Bernina Pass →';
  open.title = 'Preview this route with the Bernina Pass train in Layout Yard';
  open.onclick = () => {
    const url = new URL('/', location.href);
    url.searchParams.set('layout', 'bernina');
    url.searchParams.set('track', '');
    url.searchParams.set('route', drive.route.name);
    url.searchParams.set('front', drive.front.toFixed(5));
    if (!drive.playing) url.searchParams.set('still', '');
    if (drive.direction < 0) url.searchParams.set('reverse', '');
    location.href = url.href;
  };
  document.querySelector('.bar-tools')!.append(open);
}
