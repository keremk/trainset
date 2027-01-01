// The catalog as a page of its own, at /?catalog. It belongs to no layout. The visitor says which
// layout the models are for.
import { modal, modalHead, type UiDialogElement } from '../interface/controls.ts';
import { icon } from '../interface/icons.ts';
import { catalogPage as address, layoutUrl } from '../interface/layouts.ts';
import { yardHeader } from '../interface/site-header.ts';
import { privacyLinks } from '../analytics/analytics.ts';
import { installThemes } from '../project/theme.ts';
import { isVehicle } from '../railway/catalog.ts';
import { projects } from '../railway/projects.ts';
import { CatalogBrowser } from './browser.ts';
import { creationsKey } from './creations.ts';
import { lastPlace, places as readPlaces, rememberPlace, type Place } from './targets.ts';
import type { Draw } from './tile.ts';

const escaped = (text: string) => new Option(text).innerHTML;
const helpText = `
  <p>Every engine, wagon, building and person. All of them work on every layout.</p>
  <dl>
    <div><dt>Find a model</dt><dd>Type a name or a maker, or pick a kind in the list</dd></div>
    <div><dt>See it close up</dt><dd>Click it, then drag to turn it</dd></div>
    <div><dt>Choose a layout</dt><dd>Says where the models go that you add</dd></div>
    <div><dt>Build it</dt><dd>Opens that layout with your models in front of the table</dd></div>
  </dl>
  ${privacyLinks()}`;

export async function catalogPage(query: URLSearchParams) {
  document.documentElement.classList.add('at-catalog');
  const { places, themes } = await readPlaces();
  installThemes([...Object.values(projects), ...themes], projects.falkenried.theme);
  let goal: Place | undefined = places.find(({ id }) => id === (query.get('for') ?? lastPlace()));

  const root = document.createElement('div');
  root.className = 'yard';
  root.id = 'catalog';
  root.dataset.livery = 'yard';
  root.innerHTML = `
  ${yardHeader('catalog')}
  <div class="finder">
    <button type="button" class="pill rim choose"></button>
    <a class="pill full build"></a>
  </div>
  ${modal('where', modalHead('Which layout?', 'close-where', 'Close') + '<p>The models you add will be at hand when you build this layout. You can change it at any time.</p><div id="tables"></div>')}`;
  root.querySelector<HTMLElement>('#open-help')!.onclick = () => {
    if (!root.querySelector('#catalog-help')) root.insertAdjacentHTML('beforeend', modal('catalog-help', modalHead('The catalog', 'close-help', 'Close') + helpText));
    root.querySelector<UiDialogElement>('#catalog-help')!.open = true;
  };
  const chip = root.querySelector<HTMLButtonElement>('.choose')!,
    build = root.querySelector<HTMLAnchorElement>('.build')!,
    where = root.querySelector<UiDialogElement>('#where')!;

  function drawGoal() {
    chip.innerHTML = `<span>${goal ? 'Adding to ' + escaped(goal.title) : 'Choose a layout'}</span>${icon('down')}`;
    chip.title = goal ? 'Add to another layout' : 'Choose the layout that you want to add models to';
    build.hidden = !goal;
    if (!goal) return;
    build.href = layoutUrl(goal.id, 'build');
    build.textContent = 'Build it';
    build.title = 'Build ' + goal.title;
  }
  let answer: ((picked: boolean) => void) | undefined;
  function ask() {
    root.querySelector('#tables')!.replaceChildren(
      ...places.map((place) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-pressed', String(place === goal));
        b.innerHTML = `<span>${place.picture ? `<img src="${place.picture}" alt="">` : icon('layout')}</span><b>${escaped(place.title)}</b><small>${escaped(place.place)}</small>`;
        b.onclick = () => {
          goal = place;
          rememberPlace(place.id);
          drawGoal();
          browser.update();
          const done = answer;
          answer = undefined;
          where.open = false;
          done?.(true);
        };
        return b;
      }),
    );
    where.open = true;
    return new Promise<boolean>((resolve) => (answer = resolve));
  }
  where.addEventListener('openchange', (e) => {
    if (e.detail.value) return;
    answer?.(false);
    answer = undefined;
  });
  chip.onclick = () => void ask();

  let paint: Promise<Draw> | undefined;
  const browser = new CatalogBrowser({
    target: () => goal,
    ask,
    changed: drawGoal,
    draw: async (...args) => (await (paint ??= import('./painter.ts').then(({ painter }) => painter())))(...args),
    use: (choice) => ({
      label: isVehicle(choice.model) ? 'Add to the train' : 'Place on the layout',
      run: async () => {
        if (!goal && !(await ask())) return;
        goal!.models.add(choice.id);
        location.assign(`${layoutUrl(goal!.id, 'build')}&place=${encodeURIComponent(goal!.models.name(choice.id))}`);
      },
    }),
    opened: (choice) => history.replaceState(null, '', address(choice?.id)),
  });
  root.querySelector('.choose')!.before(browser.field);
  root.append(browser.root);
  document.body.append(root);
  drawGoal();
  browser.read();
  const wanted = query.get('catalog');
  if (wanted) browser.openById(wanted);

  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || root.querySelector('ui-dialog-content[data-open], ui-select-content[data-open]')) return;
    if (e.key === 'Escape' && browser.back()) e.preventDefault();
    if (e.key === '/' && !(e.target instanceof HTMLInputElement)) {
      e.preventDefault();
      browser.focus();
    }
  });
  window.addEventListener('catalogchange', () => {
    browser.read();
    drawGoal();
  });
  // The layout is open in another tab, too.
  window.addEventListener('storage', (e) => {
    if (e.key === creationsKey) browser.read();
    for (const { models } of places) models.read();
    drawGoal();
    browser.update();
  });
}
