// The header of a layout: its name with what can be done to it, its three modes, and the view. The
// pages that belong to no layout have theirs in site-header.ts.
import '@ui-sdk/web/popover';
import type { UiPopoverElement } from '@ui-sdk/web/popover';
import type { Kept } from '../project/store.ts';
import { projects, type OpenProject } from '../railway/projects.ts';
import type { Choice, Choices } from './choices.ts';
import { keyboardTaken, modal, modalHead, slider, type UiDialogElement, type UiMenuElement, type UiSliderElement } from './controls.ts';
import { icon, type Icon } from './icons.ts';
import { layoutUrl, nameNow, startPage } from './layouts.ts';
import { logo } from './logo.ts';

export type Mode = 'play' | 'build' | 'plan';
const modes: [Mode, string, string][] = [
  ['play', 'Play', 'Run the trains (P)'],
  ['build', 'Build', 'Change the trains and the scenery (B)'],
  ['plan', 'Plan', 'See the track and its parts'],
];
const rail = '<div class="rail"><i></i></div>';
// On a phone the menus of the header come up from the bottom.
export const upright = matchMedia('(max-width: 560px)');

const row = (name: string, label: string, choices: [string, string][], part: string) =>
  `<div class="set ${part}"><span id="set-${name}">${label}</span><div class="segments" role="group" aria-labelledby="set-${name}">${choices
    .map(([value, text]) => `<button type="button" id="${name}-${value}" data-set="${name}" data-value="${value}">${text}</button>`)
    .join('')}</div></div>`;
const action = (id: string, image: Icon, text: string, part: string, key = '') =>
  `<button type="button" id="${id}" class="entry ${part}">${icon(image)}<span>${text}</span>${key && `<kbd>${key}</kbd>`}</button>`;

export interface HeadHooks {
  mode: (mode: Mode) => void;
  // Go to another page, once nothing is left unsaved
  leave: (url: string) => void;
  help: () => void;
  // Put everything back to how the layout began
  restore: () => void;
}
export interface Head {
  readonly root: HTMLElement;
  // Show which mode is on.
  mark(mode: Mode): void;
  // The first change has made the owner's own copy.
  become(kept: Kept): void;
  // How far loading has come, from 0 to 1. Without a number nothing loads.
  load(share?: number, seconds?: number): void;
  say(text: string, time?: number): void;
  // Hide everything that lies over the railway
  bare(on?: boolean): void;
  close(): void;
}

export function header(project: OpenProject, kept: Kept | undefined, choices: Choices, hooks: HeadHooks): Head {
  const { id } = project,
    root = document.createElement('header');
  root.className = 'bar';
  root.id = 'top';
  root.innerHTML = `
    <div class="plate">
      <a class="home" aria-label="Layout Yard, all layouts">${logo}</a>
      <a class="crumb">Layouts</a><span class="slash" aria-hidden="true">/</span>
      <h1><ui-menu-trigger for="layout-menu"><button type="button" class="layout-name"><span><b></b><small></small></span>${icon('down')}</button></ui-menu-trigger></h1>
      <ui-menu id="layout-menu"><ui-menu-content class="pop" align="start" side-offset="20"></ui-menu-content></ui-menu>
      <span class="tag"></span>
    </div>
    <div class="switch" role="group" aria-label="Mode">${modes
      .map(([mode, name, hint]) => `<button type="button" id="mode-${mode}" data-mode="${mode}" title="${hint}">${name}</button>`)
      .join('')}</div>
    <div class="bar-tools">
      <button type="button" id="sound" class="in-play" aria-pressed="false" disabled>${icon('muted')}</button>
      <ui-popover-trigger for="view-menu"><button type="button" id="open-view" class="in-play in-build">${icon('sliders')}<span>View</span></button></ui-popover-trigger>
      <button type="button" id="open-help" title="Help (?)" aria-label="Help">${icon('help')}</button>
    </div>
    ${rail}
    <ui-popover id="view-menu"><ui-popover-content class="pop view-menu" align="end" side-offset="20" initial-focus="content" hidden>
      <ui-popover-title>View</ui-popover-title>
      ${row('light', 'Light', [['day', 'Day'], ['dusk', 'Dusk']], 'in-play in-build')}
      ${row('graphics', 'Graphics', [['auto', 'Auto'], ['smoother', 'Smooth'], ['detail', 'Detail']], 'in-play in-build')}
      ${row('animation', 'Animation', [['auto', 'Auto'], ['off', 'Off'], ['less', 'Less'], ['full', 'Full']], 'in-play')}
      <p id="view-hint" class="in-play in-build" aria-live="polite"></p>
      <hr class="in-play">
      <div class="set in-play"><span>Trains</span>${slider('train-volume', 'Train volume', 0, 100, choices.now.trains)}</div>
      <div class="set in-play"><span>Scenery</span>${slider('scenery-volume', 'Scenery volume', 0, 100, choices.now.scenery)}</div>
      <hr class="in-play">
      <button type="button" id="aperture" class="entry in-play" aria-pressed="true">${icon('focus')}<span>Miniature focus</span><kbd>F</kbd><i class="knob"></i></button>
      ${action('hide', 'hidden', 'Hide controls', 'in-play', 'H')}
      ${action('full', 'expand', 'Full screen', 'in-play in-build')}
      ${action('view-help', 'help', 'Help', 'on-phone')}
    </ui-popover-content></ui-popover>`;
  const tip = document.createElement('div');
  tip.id = 'tip';
  tip.setAttribute('role', 'status');
  const shown = document.createElement('button');
  Object.assign(shown, { id: 'restore', type: 'button', title: 'Show controls (H)', innerHTML: icon('show') });
  shown.setAttribute('aria-label', 'Show controls (H)');
  const more = document.createElement('div');
  more.id = 'head-dialogs';
  document.body.append(root, tip, shown, more);
  const $ = <E extends HTMLElement = HTMLElement>(q: string) => root.querySelector<E>(q)!;
  const menu = $<UiMenuElement>('#layout-menu'),
    view = $<UiPopoverElement>('#view-menu');
  const sheets = () => {
    for (const el of [menu, view]) el.setAttribute('presentation', upright.matches ? 'sheet' : 'popover');
  };
  sheets();
  upright.addEventListener('change', sheets);

  // ---- The layout

  let owned = kept,
    copy: { id: string; title: string } | undefined;
  const title = () => projects[nameNow(id)].title;
  const item = (value: string, image: Icon, text: string, kind = '') => `<ui-menu-item value="${value}"${kind && ` class="${kind}"`}>${icon(image)}${text}</ui-menu-item>`;
  const line = '<ui-menu-separator></ui-menu-separator>';
  function draw() {
    const now = nameNow(id),
      name = $('.layout-name'),
      draft = owned?.draft,
      from = owned?.copy && projects[owned.copy.from]?.title;
    name.querySelector('b')!.textContent = title();
    name.title = title();
    name.querySelector('small')!.textContent = owned ? (owned.copy ? 'Your copy' : 'Your layout') : 'Starter';
    for (const a of root.querySelectorAll<HTMLAnchorElement>('.home, .crumb')) a.href = startPage(now);
    const tag = $('.tag');
    tag.textContent = owned ? 'Yours' : 'Starter';
    tag.classList.toggle('starter', !owned);
    const about = owned
      ? (from ? `Your copy of ${from}.` : draft?.by ? `Made with ${draft.by}.` : 'Your own layout.') + ' Kept in this browser.'
      : 'A starter. Your first change makes your own copy.';
    menu.querySelector('ui-menu-content')!.innerHTML =
      `<p class="about">${about}</p>${line}` +
      (owned
        ? item('rename', 'pencil', 'Rename…') + item('export', 'export', 'Export layout') + item('restore', 'reset', 'Restore starting layout…') + line + item('delete', 'delete', 'Delete layout…', 'remove')
        : copy
          ? item('open', 'next', 'Open your copy')
          : item('build', 'next', 'Change it in Build'));
  }
  draw();
  // A starter says whether there is a copy already.
  if (!kept)
    void import('../project/copies.ts')
      .then(({ copiesOf }) => copiesOf(id))
      .then(([last]) => {
        if (!last || owned) return;
        copy = { id: last.id, title: last.copy.title };
        draw();
      })
      .catch(console.warn);
  root.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('.home, .crumb');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    hooks.leave(a.getAttribute('href')!);
  });
  const manage = () => import('../start/manage.ts');
  menu.addEventListener('action', ({ detail: { value } }) => {
    const now = nameNow(id);
    if (value === 'rename') rename();
    if (value === 'export') void manage().then((m) => m.exportOwn(now, (text) => say(text, 9000)));
    if (value === 'restore') restore();
    if (value === 'delete') void manage().then((m) => m.askDelete(more, now));
    if (value === 'open') hooks.leave(layoutUrl(copy!.id, 'play'));
    if (value === 'build') hooks.mode('build');
  });
  const dialog = (name: string, content: string, focus: string) => {
    more.innerHTML = modal(name, content, focus);
    const box = more.querySelector<UiDialogElement>('#' + name)!;
    box.open = true;
    return box;
  };
  function rename() {
    const box = dialog(
      'rename',
      `<form>${modalHead('Rename layout', 'close-rename', 'Close')}
        <label class="control">Name<input id="new-name" class="field-text" type="text" required maxlength="60" autocomplete="off"></label>
        <p class="warning" role="alert" hidden></p>
        <div class="actions"><button class="primary" type="submit">Rename</button></div></form>`,
      '#new-name',
    );
    const input = box.querySelector<HTMLInputElement>('#new-name')!,
      fault = box.querySelector<HTMLElement>('[role=alert]')!;
    input.value = title();
    box.querySelector('form')!.onsubmit = async (e) => {
      e.preventDefault();
      const wish = input.value.trim().replace(/[<>&"]/g, '');
      if (!wish) return;
      try {
        owned = await (await manage()).renameOwn(nameNow(id), wish);
      } catch (e) {
        console.warn(e);
        fault.textContent = 'This browser could not save the name. Free some space and try again.';
        fault.hidden = false;
        return;
      }
      const before = title();
      projects[nameNow(id)].title = wish;
      document.title = document.title.replace(before, () => wish);
      window.dispatchEvent(new CustomEvent('renamed', { detail: owned }));
      draw();
      box.open = false;
    };
  }
  function restore() {
    const box = dialog(
      'start-over',
      `<ui-dialog-title>Restore the starting layout?</ui-dialog-title>
      <ui-dialog-description><p>The trains, the scenery and the season go back to how this layout began. Undo in Build brings your changes back as long as this page is open.</p></ui-dialog-description>
      <div class="actions"><button type="button" id="keep-layout" class="plain">Keep it as it is</button><button type="button" id="restore-now" class="primary">Restore</button></div>`,
      '#keep-layout',
    );
    box.querySelector<HTMLElement>('#keep-layout')!.onclick = () => (box.open = false);
    box.querySelector<HTMLElement>('#restore-now')!.onclick = () => {
      box.open = false;
      hooks.restore();
    };
  }

  // ---- The modes

  const switches = [...root.querySelectorAll<HTMLButtonElement>('.switch button')];
  for (const b of switches) b.onclick = () => hooks.mode(b.dataset.mode as Mode);
  // After a click here the keys still belong to the railway, so Space stops the train. What opens a
  // list keeps the focus, and so does everybody who works with the keys alone.
  root.addEventListener('mousedown', (e) => {
    const railway = document.getElementById('railway'),
      button = (e.target as Element).closest('button');
    if (!button || !railway || button.closest('.layout-name, #open-view, .pop, ui-dialog') || keyboardTaken()) return;
    e.preventDefault();
    // The plan has no railway to focus. Its own keys need only that no button holds them.
    if (railway.hidden) (document.activeElement as HTMLElement | null)?.blur();
    else railway.focus({ preventScroll: true });
  });

  // ---- The view

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hints: Partial<Record<keyof Choice, Record<string, string>>> = {
    graphics: {
      auto: 'Graphics adjust as the trains run.',
      smoother: 'Less distant detail, for smoother motion.',
      detail: 'Keeps fine detail. Motion may be less smooth.',
    },
    animation: {
      auto: calm ? 'Your device asks for less motion, so the scenery stands still.' : 'Everything moves, and eases off if the picture gets slow.',
      off: 'The scenery stands still. Trains still run.',
      less: 'Less snow, smoke and petals. Things far away stand still.',
      full: 'Everything moves, also far away.',
    },
  };
  const press = (q: string, on: (b: HTMLButtonElement) => boolean) => {
    for (const b of root.querySelectorAll<HTMLButtonElement>(q)) b.setAttribute('aria-pressed', String(on(b)));
  };
  function drawView(name?: keyof Choice) {
    const { now } = choices;
    press('[data-set=light]', (b) => (b.dataset.value === 'dusk') === now.dusk);
    press('[data-set=graphics]', (b) => b.dataset.value === now.graphics);
    press('[data-set=animation]', (b) => b.dataset.value === now.animation);
    press('#aperture', () => now.focus);
    const hint = name && hints[name]?.[String(now[name])];
    if (hint) $('#view-hint').textContent = hint;
  }
  drawView();
  choices.follow(drawView);
  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-set]'))
    b.onclick = () => {
      const { set, value } = b.dataset as { set: string; value: never };
      if (set === 'light') choices.set('dusk', value === 'dusk');
      else {
        choices.set(set as 'graphics' | 'animation', value);
        drawView(set as 'graphics');
      }
    };
  view.addEventListener('openchange', (e) => {
    if (e.detail.value) $('#view-hint').textContent = '';
  });
  for (const [name, channel] of [['train-volume', 'trains'], ['scenery-volume', 'scenery']] as const)
    $<UiSliderElement>('#' + name).addEventListener('valuechange', (e) => choices.set(channel, Number(e.detail.value)));
  $('#aperture').onclick = () => choices.set('focus', !choices.now.focus);
  $('#hide').onclick = () => {
    view.open = false;
    bare();
  };
  shown.onclick = () => bare(false);
  const full = $('#full');
  if (!document.fullscreenEnabled) full.hidden = true;
  full.onclick = async () => {
    view.open = false;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      say('Full screen is unavailable in this browser');
    }
  };
  document.addEventListener('fullscreenchange', () => {
    const on = !!document.fullscreenElement;
    full.innerHTML = icon(on ? 'shrink' : 'expand') + `<span>${on ? 'Leave full screen' : 'Full screen'}</span>`;
  });
  $('#open-help').onclick = hooks.help;
  $('#view-help').onclick = () => {
    view.open = false;
    hooks.help();
  };
  function bare(on = !document.body.classList.contains('bare')) {
    document.body.classList.remove('clean');
    document.body.classList.toggle('bare', on);
    document.getElementById('railway')?.focus({ preventScroll: true });
  }

  // ---- What just happened

  let timer = 0;
  function say(text: string, time = 2100) {
    clearTimeout(timer);
    tip.textContent = text;
    tip.classList.toggle('visible', !!text);
    timer = window.setTimeout(() => tip.classList.remove('visible'), time);
  }
  const progress = $('.rail i');
  return {
    root,
    mark(mode) {
      document.body.dataset.mode = mode;
      for (const b of switches) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    },
    become(now) {
      owned = now;
      draw();
    },
    load(share, seconds = 0.3) {
      root.classList.toggle('loading', share !== undefined);
      progress.style.transitionDuration = seconds + 's';
      progress.style.transform = `scaleX(${share ?? 1})`;
    },
    say,
    bare,
    close() {
      menu.open = view.open = false;
    },
  };
}
