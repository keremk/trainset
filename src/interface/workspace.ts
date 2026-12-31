import { brand } from './layouts.ts';
import { activeProject } from '../railway/projects.ts';
import { modal, modalHead, picker, slider } from './controls.ts';
import { reachable } from '../ai/apps.ts';
import { seasonNames, seasons } from '../railway/season.ts';
import { icon, type Icon } from './icons.ts';
import { privacyLinks } from '../analytics/analytics.ts';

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
        <ui-menu id="season-menu"><ui-menu-content class="pop season-menu" align="end" side-offset="8">
          <ui-menu-radio-group>${seasonNames
            .map((name) => `<ui-menu-radio-item value="${name}">${icon(seasons[name].icon)}<span>${seasons[name].name}<small>${seasons[name].about}</small></span></ui-menu-radio-item>`)
            .join('')}</ui-menu-radio-group>
        </ui-menu-content></ui-menu>`;

export function workspace() {
  const root = document.createElement('div');
  root.id = 'workshop';
  root.hidden = true;
  root.innerHTML = `
    <div class="bar build-header">
      <div class="plate">${brand(activeProject(new URLSearchParams(location.search)), 'build')}</div>
      <div class="switch" aria-label="Mode" role="group">
        <button id="build-tab" aria-pressed="true" title="Return to the layout">Build</button>
        <button id="run-tab" aria-pressed="false" title="Run the train (B)">Run</button>
        <button id="play-tab" aria-pressed="false" title="Drive the trains yourself">Play</button>
      </div>
      <div class="bar-tools">
        <button class="track-view" data-track title="Preview the track without scenery">Track plan</button>
        <button id="open-catalog" class="word" title="Every model there is">Catalog</button>
        ${ask('ask-table', 'the models on the table')}
        ${seasonMenu()}
        ${button('build-light', 'sun', 'Switch to dusk')}${button('undo', 'undo', 'Undo')}${button('redo', 'redo', 'Redo')}${button('build-help', 'help', 'Builder controls')}
      </div>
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
    )}
    ${modal(
      'build-guide',
      `${modalHead('Build your layout', 'close-guide', 'Close help')}
      <p>The models for this layout stand in front of the table. Take one and the ground where it fits lights up. <b>From the catalog</b> brings more models.</p>
      <h3>Look around</h3>
      <dl>
        <div><dt>Turn the table</dt><dd>Drag, or Q and E</dd></div>
        <div><dt>Move over the table</dt><dd>W A S D, or right-drag</dd></div>
        <div><dt>Zoom</dt><dd>Scroll or pinch</dd></div>
        <div><dt>Whole table / chosen model</dt><dd>0 / Home</dd></div>
      </dl>
      <h3>On the table</h3>
      <dl>
        <div><dt>Choose a model</dt><dd>Click it</dd></div>
        <div><dt>Move it</dt><dd><b>Move</b> or M, then click its new place</dd></div>
        <div><dt>Move it a little</dt><dd>Arrow keys, then Enter</dd></div>
        <div><dt>Turn it</dt><dd>R or Shift + R, or its round handle</dd></div>
        <div><dt>Take it off</dt><dd>Delete</dd></div>
        <div><dt>Choose nothing</dt><dd>Click open ground, or Escape</dd></div>
      </dl>
      <h3>From the front</h3>
      <dl>
        <div><dt>Take a model</dt><dd>Click it, or pull it up</dd></div>
        <div><dt>Put it down / back</dt><dd>Click or Enter / Escape</dd></div>
        <div><dt>Look around with it</dt><dd>Drag, scroll or W A S D</dd></div>
      </dl>
      <h3>Trains</h3>
      <dl>
        <div><dt>Choose a train</dt><dd>Click its name under Trains, or the train on the table</dd></div>
        <div><dt>Couple an engine or a car</dt><dd>Click it, or drag it to its place</dd></div>
        <div><dt>Swap one</dt><dd><b>Take off</b>, then click another</dd></div>
        <div><dt>Turn one round</dt><dd>R</dd></div>
        <div><dt>Change the order</dt><dd>Drag it within the train</dd></div>
        <div><dt>Another train</dt><dd><b>New train</b>, then click the lit track</dd></div>
      </dl>
      ${reachable ? `<h3>Ask AI</h3><p><b>Ask AI</b> on a model, a train or in the bar opens Claude, ChatGPT or Codex next to this window. Say there what should change. It appears here, and you decide what stays.</p>` : ''}
      <h3>Everything else</h3>
      <dl>
        <div><dt>Find a model</dt><dd>/</dd></div>
        <div><dt>Season</dt><dd><b>Season</b> in the bar, for the whole table: dry, autumn, snow or just rained</dd></div>
        <div><dt>Undo / redo</dt><dd>⌘ or Ctrl + Z<br>Add Shift to redo</dd></div>
        <div><dt>Build / Run</dt><dd>B</dd></div>
      </dl>
      <p>Changes save in this browser.</p>
      <p>H0 models are visual approximations. Dimensions and fit are unverified.</p>
      <div class="actions"><button id="reset-layout" class="plain">Restore starting layout</button></div>
      ${privacyLinks()}`,
    )}`;
  document.body.append(root);
  return root;
}
