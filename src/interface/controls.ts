// UI SDK runs the controls that are hard to get right: drop-downs, menus,
// dialogs and sliders. Their parts are styled in livery.css. Everything else
// in the interface is plain markup.
import '@ui-sdk/web/dialog';
import '@ui-sdk/web/menu';
import '@ui-sdk/web/select';
import '@ui-sdk/web/slider';
import { icon } from './icons.ts';

export type { UiDialogElement } from '@ui-sdk/web/dialog';
export type { UiMenuElement } from '@ui-sdk/web/menu';
export type { UiSelectElement } from '@ui-sdk/web/select';
export type { UiSliderElement } from '@ui-sdk/web/slider';

// Open a dialog with `element.open = true`. Escape, a press outside and any
// button wrapped in ui-dialog-close shut it.
export const modal = (id: string, content: string, focus = 'content') =>
  `<ui-dialog id="${id}"><ui-dialog-backdrop hidden></ui-dialog-backdrop>` +
  `<ui-dialog-content class="modal" initial-focus="${focus}" hidden>${content}</ui-dialog-content></ui-dialog>`;

export const modalHead = (title: string, id: string, label: string) =>
  `<div class="modal-head"><ui-dialog-title>${title}</ui-dialog-title><ui-dialog-close>` +
  `<button type="button" id="${id}" title="${label}" aria-label="${label}">${icon('close')}</button>` +
  `</ui-dialog-close></div>`;

export const options = (list: ReadonlyArray<readonly [value: string, label: string]>) =>
  list.map(([value, label]) => `<ui-select-item value="${value}">${label}</ui-select-item>`).join('');

export const picker = (id: string, label: string, content = '', value = '') =>
  `<ui-select id="${id}"${value && ` value="${value}"`}><ui-select-trigger>` +
  `<button type="button" class="picker" aria-label="${label}"><ui-select-value></ui-select-value>${icon('down')}</button>` +
  `</ui-select-trigger><ui-select-content class="pop" side-offset="6">${content}</ui-select-content></ui-select>`;

export const slider = (id: string, label: string, min: number, max: number, value = min) =>
  `<ui-slider id="${id}" min="${min}" max="${max}" step="1" value="${value}"><ui-slider-control><ui-slider-track>` +
  `<ui-slider-indicator></ui-slider-indicator><ui-slider-thumb aria-label="${label}"></ui-slider-thumb>` +
  `</ui-slider-track></ui-slider-control></ui-slider>`;

// A row that scrolls sideways fades out where it goes on.
export function slides(row: HTMLElement) {
  row.classList.add('slides');
  const look = () => {
    row.classList.toggle('before', row.scrollLeft > 6);
    row.classList.toggle('after', row.scrollLeft < row.scrollWidth - row.clientWidth - 6);
  };
  row.addEventListener('scroll', look, { passive: true });
  new ResizeObserver(look).observe(row);
}

// The railway has single-key shortcuts. Leave the keyboard to an open dialog,
// menu or list, and to a drop-down with focus, where typing picks an option.
export const keyboardTaken = (e?: KeyboardEvent) =>
  !!document.querySelector('dialog[open], :is(ui-dialog-content, ui-menu-content, ui-popover-content, ui-select-content)[data-open]') ||
  (e?.target instanceof Element && !!e.target.closest('ui-select, ui-menu-trigger, ui-menu'));

const stepping = /^(Arrow|Page|Home|End)/;
export const movesSlider = (slider: Element, e: KeyboardEvent) =>
  e.target instanceof Node && slider.contains(e.target) && stepping.test(e.key);
