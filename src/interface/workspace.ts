import { modal, modalHead, picker, slider } from './controls.ts';
import { reachable } from '../ai/apps.ts';
import { seasonNames, seasons } from '../railway/season.ts';
import { icon, type Icon } from './icons.ts';

export const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
export const button = (id: string, image: Icon, label: string, word = '') =>
  '<button type="button" id="' +
  id +
  '" title="' +
  label +
  '" aria-label="' +
  label +
  '">' +
  icon(image) +
  (word ? '<span>' + word + '</span>' : '') +
  '</button>';

// In the offline file the buttons stay out of sight.
const ask = (id: string, what: string) =>
  button(id, 'spark', 'Let Claude, ChatGPT or Codex change ' + what, 'Ask AI').replace('<button', reachable ? '<button' : '<button hidden');

const seasonMenu = () =>
  `<ui-menu-trigger for="season-menu">${button('season', 'tree', 'Season of the table')}</ui-menu-trigger>
        <ui-menu id="season-menu"><ui-menu-content class="pop season-menu" align="center" side-offset="8">
          <ui-menu-radio-group>${seasonNames
            .map((name) => `<ui-menu-radio-item value="${name}">${icon(seasons[name].icon)}<span>${seasons[name].name}<small>${seasons[name].about}</small></span></ui-menu-radio-item>`)
            .join('')}</ui-menu-radio-group>
        </ui-menu-content></ui-menu>`;

export function workspace() {
  const root = document.createElement('div');
  root.id = 'workshop';
  root.hidden = true;
  root.innerHTML = `
    <div class="over" id="build-strip" role="toolbar" aria-label="Tools for the table">
      ${button('undo', 'undo', 'Undo')}${button('redo', 'redo', 'Redo')}<hr>
      ${seasonMenu()}${ask('ask-table', 'the models on the table')}
    </div>
    <div id="board-view">
      <div id="board-window"></div>
      <section id="front" aria-label="Models for this layout">
        ${button('row-back', 'prev', 'Back')}${button('row-on', 'next', 'More models')}
        <div class="row" id="row"></div>
        <div id="coupled" role="group" aria-label="The train"></div>
        <div class="line" id="line"></div>
      </section>
      <div id="tag" role="group" aria-label="What to do with the chosen model" hidden></div>
      ${button('rotation-handle', 'handle', 'Drag to turn')}
      <div id="label" aria-hidden="true" hidden></div>
      ${button('whole-table', 'expand', 'See the whole table (0)')}
      <section id="everything" class="sheet" aria-label="Everything for this layout" inert></section>
    </div>
    <div id="model-view" hidden>
      <div id="model-window">
        <div id="orbit-surface" tabindex="0" role="region" aria-label="Model viewer. Drag or use arrows to turn, shift-drag to pan, scroll to zoom. Select a part to paint it, double-tap to zoom in. Home resets the view."></div>
        <div class="breadcrumbs">${button('back-to-layout', 'back', 'Back to layout', 'Back to layout')}<span id="trail"></span></div>
        <div class="compare-view"><span class="paint-hint">Select a part · Double-tap to zoom</span>
          <button id="compare-finish" aria-pressed="false" title="Compare with the factory finish">${icon('show')}<span>Show original</span></button>
        </div>
        <div class="viewer-controls">
          ${button('spin-model', 'turn', 'Turn model automatically')}${button('zoom-in', 'zoomIn', 'Zoom in')}${button('zoom-out', 'zoomOut', 'Zoom out')}${button('frame-model', 'target', 'Reset model view')}
        </div>
      </div>
      <aside class="inspector" aria-label="Model settings">
        <div id="edit-fields">
          <p id="editing"></p>
          <h2 id="model-name"></h2>
          <p id="reference"></p>
          <div class="inspect-tabs" role="group" aria-label="Model information">
            <button id="finish-tab" aria-pressed="true">Finish</button><button id="details-tab" aria-pressed="false">Details</button>
            ${ask('ask-model', 'this model')}
          </div>
          <div id="finish-pane">
            <div class="control part-control">
              <div class="finish-heading"><span id="parts-heading">Parts</span>
                <button id="finish-presets" aria-haspopup="dialog" title="Preview coordinated finishes">${icon('palette')}Presets</button>
                <button id="reset-finish" title="Restore all factory colors, weathering and lettering">${icon('reset')}Reset all</button>
              </div>
              <div id="paint-parts" role="group" aria-labelledby="parts-heading"></div>
            </div>
            <div class="control color-control">
              <div class="finish-heading"><span id="paint-label"></span><input id="color-code" aria-label="Hex color" type="text" spellcheck="false" maxlength="7" autocomplete="off"></div>
              <div id="colors" role="group" aria-labelledby="paint-label"></div>
            </div>
            <div class="control" id="sheen-control">
              <span id="sheen-heading">Sheen</span><div id="sheens" class="segments" role="group" aria-labelledby="sheen-heading"></div>
            </div>
            <div class="control wear">
              <div class="finish-heading"><span id="wear-heading">Weathering</span>
                <button id="new-stains" title="The same story with other stains">${icon('replay')}New stains</button>
              </div>
              <div id="stories" role="group" aria-labelledby="wear-heading"></div>
              <p id="story-about"></p>
              <div class="wear-line"><span>Age</span>${slider('age', 'Age', 0, 100)}<output id="age-amount"></output></div>
              <div id="layers" role="group" aria-label="Layers of weathering"></div>
              <div id="layer-control" class="wear-line" hidden><span id="layer-name"></span>${slider('layer-amount', 'How much of this layer', 1, 100)}<button id="layer-off">Remove</button></div>
              <div id="reach-control"><span>Weather</span>${picker('reach', 'What gets this weathering')}</div>
              <p id="reach-note" hidden>Each gets its own stains and a slightly different age. Paint and numbers stay as they are.</p>
            </div>
            <label id="number-control" class="control">Number
              <input id="model-number" class="field-text" type="text" maxlength="12" spellcheck="false" autocomplete="off">
            </label>
          </div>
          <div id="details-pane" hidden></div>
          <p id="edit-warning" role="alert" hidden></p>
        </div>
        <div class="commit-actions">
          <button id="apply-model" class="primary"></button>
          <button id="save-variant" class="plain">Save as variant</button>
          <button id="forget-variant" class="warning" hidden>Remove variant</button>
        </div>
      </aside>
      <div class="alternatives"><h2 id="other-heading"></h2><div id="other-models"></div>${button('more-models', 'next', 'Browse more models')}</div>
    </div>
    <div id="say" role="status" hidden></div>
    <p id="storage-warning" role="alert" hidden></p>
    ${modal(
      'preset-dialog',
      `${modalHead('Finish presets', 'close-presets', 'Close presets')}
      <p id="preset-note"></p>
      <div id="preset-choices"></div>`,
    )}
    ${modal(
      'save-dialog',
      `<form>${modalHead('Save as variant', 'close-save', 'Cancel saving')}
        <p>It joins <b>My creations</b> in the catalog, for all your layouts. What stands on the table stays as it is.</p>
        <label class="control">Variant name<input id="variant-name" class="field-text" type="text" required maxlength="32" autocomplete="off"></label>
        <p id="save-error" class="warning" role="alert" hidden></p>
        <div class="actions"><button class="primary" type="submit">Save variant</button></div>
      </form>`,
      '#variant-name',
    )}
    ${modal(
      'discard-dialog',
      `<ui-dialog-title>Leave this edit?</ui-dialog-title>
      <ui-dialog-description><p>Your changes to this model haven't been applied.</p></ui-dialog-description>
      <div class="actions"><button id="stay" class="primary">Keep editing</button><button id="discard" class="plain">Discard changes</button></div>`,
      '#stay',
    )}`;
  document.body.append(root);
  return root;
}
