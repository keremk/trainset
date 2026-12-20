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

export function workspace() {
  const root = document.createElement('div');
  root.id = 'workshop';
  root.hidden = true;
  root.innerHTML = `
    <div class="build-header">
      <div class="build-brand"><div class="crest">${icon('steam')}</div>
        <div><h1>Falkenried</h1><p>Trainset <span></span> H0 &nbsp;1:87</p></div>
      </div>
      <div class="switch" aria-label="Mode" role="group">
        <button id="build-tab" aria-pressed="true" title="Return to the layout">${icon('build')}Build</button>
        <button id="run-tab" aria-pressed="false" title="Run the train (B)">${icon('run')}Run</button>
      </div>
      <div class="edit-tools">
        ${button('undo', 'undo', 'Undo')}${button('redo', 'redo', 'Redo')}${button('build-help', 'help', 'Builder controls')}
      </div>
    </div>
    <div id="board-view">
      <aside class="library" aria-label="Model library">
        <div class="library-tabs" role="group" aria-label="Browse">
          <button id="catalog-tab" aria-pressed="true">Catalog</button>
          <button id="layout-tab" aria-pressed="false">On layout</button>
        </div>
        <div id="intent" hidden><span></span>${button('stop-intent', 'close', 'Cancel selection')}</div>
        <div class="filters">
          <label class="find">${icon('search')}<input type="search" id="find-model" placeholder="Find a model" aria-label="Find a model" autocomplete="off"></label>
          <label class="filter-kind"><select id="category" aria-label="Model category">
            <option>All models</option><option>Locomotives</option><option>Wagons</option><option>Buildings</option><option>People</option><option>My variants</option>
          </select>${icon('down')}</label>
        </div>
        <div id="collection"></div>
      </aside>
      <div id="board-window">
        <div id="car-tools" hidden></div>
        <div id="car-menu" hidden></div>
      </div>
      <div class="train-strip" aria-label="My train" role="group">
        <div class="train-title"><strong>My train</strong><small id="span" hidden></small></div>
        <div id="lineup"></div>
        ${button('append', 'add', 'Add a wagon')}
      </div>
    </div>
    <div id="model-view" hidden>
      <div id="model-window">
        <div id="orbit-surface" tabindex="0" role="region" aria-label="Model viewer. Drag to turn, scroll to zoom, or use arrow keys."></div>
        <div class="breadcrumbs">${button('back-to-layout', 'back', 'Back to layout', 'Back to layout')}<span id="trail"></span></div>
        <div class="viewer-controls">
          ${button('spin-model', 'turn', 'Turn model automatically')}${button('zoom-in', 'zoomIn', 'Zoom in')}${button('zoom-out', 'zoomOut', 'Zoom out')}${button('frame-model', 'target', 'Reset model view')}
        </div>
      </div>
      <aside class="inspector" aria-label="Model settings">
        <p id="editing"></p>
        <h2 id="model-name"></h2>
        <p id="reference"></p>
        <div class="inspect-tabs" role="group" aria-label="Model information">
          <button id="finish-tab" aria-pressed="true">Finish</button><button id="details-tab" aria-pressed="false">Details</button>
        </div>
        <div id="finish-pane">
          <div class="control"><span id="paint-label">Body color</span><div id="colors" role="group" aria-labelledby="paint-label"></div></div>
          <label class="control wear">Weathering
            <input id="weather" type="range" min="0" max="100" step="1">
          </label>
          <label id="number-control" class="control">Number
            <input id="model-number" type="text" maxlength="12" spellcheck="false" autocomplete="off">
          </label>
          <label id="site-control" class="control" hidden>On layout<select id="choose-site"></select></label>
        </div>
        <div id="details-pane" hidden></div>
        <p id="edit-warning" role="alert" hidden></p>
        <div class="commit-actions">
          <button id="apply-model" class="primary"></button>
          <button id="save-variant" class="under">Save as variant</button>
          <button id="forget-variant" class="under" hidden>Remove variant</button>
        </div>
      </aside>
      <div class="alternatives"><h3 id="other-heading"></h3><div id="other-models"></div>${button('more-models', 'next', 'Browse more models')}</div>
    </div>
    <div id="builder-toast" role="status" hidden></div>
    <p id="storage-warning" role="alert" hidden></p>
    <dialog id="save-dialog" aria-labelledby="save-title">
      <form><div class="dialog-row"><h2 id="save-title">Save as variant</h2>${button('close-save', 'close', 'Cancel saving')}</div>
        <p>This creates a reusable catalog model. Existing copies stay as they are.</p>
        <label class="control">Variant name<input id="variant-name" type="text" required maxlength="32" autocomplete="off"></label>
        <p id="save-error" role="alert" hidden></p><button class="primary" type="submit">Save variant</button>
      </form>
    </dialog>
    <dialog id="discard-dialog" aria-labelledby="discard-title">
      <h2 id="discard-title">Leave this edit?</h2>
      <p>Your changes to this model haven't been applied.</p>
      <div class="dialog-row"><button id="discard">Discard changes</button><button id="stay" class="primary" autofocus>Keep editing</button></div>
    </dialog>
    <dialog id="build-guide" aria-labelledby="guide-title">
      <div class="dialog-row"><h2 id="guide-title">Build your train</h2>${button('close-guide', 'close', 'Close help')}</div>
      <p>Pick a model in the catalog to turn it around and customize its finish. Choose <b>On layout</b> to find a specific copy.</p>
      <dl>
        <div><dt>Select a car</dt><dd>Click the scene or train strip</dd></div>
        <div><dt>Insert a wagon</dt><dd>+ or drag from the catalog</dd></div>
        <div><dt>Reorder a wagon</dt><dd>Drag it or use its menu</dd></div>
        <div><dt>Undo / redo</dt><dd>⌘ or Ctrl + Z<br>Add Shift to redo</dd></div>
        <div><dt>Return / cancel</dt><dd>Escape</dd></div>
        <div><dt>Build / Run</dt><dd>B</dd></div>
      </dl>
      <p>Edits and variants save in this browser. Buildings, figures and the parked timber wagon have fixed positions.</p>
      <p>H0 models are visual approximations. Dimensions and fit are unverified.</p>
      <button id="reset-layout" class="under">Restore starting layout</button>
    </dialog>`;
  document.body.append(root);
  return root;
}
