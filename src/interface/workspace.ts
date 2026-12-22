import { brand } from './layouts.ts';
import { activeProject } from '../railway/projects.ts';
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
        <div>${brand(activeProject(new URLSearchParams(location.search)))}</div>
      </div>
      <div class="switch" aria-label="Mode" role="group">
        <button id="build-tab" aria-pressed="true" title="Return to the layout">${icon('build')}Build</button>
        <button id="run-tab" aria-pressed="false" title="Run the train (B)">${icon('run')}Run</button>
      </div>
      <div class="edit-tools">
        <button class="track-view" data-track title="Preview track without scenery" aria-label="Preview track">${icon('cab')}<span>Track</span></button>
        ${button('enter-placement', 'addScenery', 'Place scenery', 'Place scenery')}${button('place-light', 'sun', 'Switch to dusk')}${button('undo', 'undo', 'Undo')}${button('redo', 'redo', 'Redo')}${button('build-help', 'help', 'Builder controls')}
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
    <div id="place-view" hidden>
      <div id="plot-toolbar" role="group" aria-label="Scenery actions" hidden>
        <strong id="plot-name"></strong>
        ${button('move-site', 'move', 'Move', 'Move')}
        ${button('turn-site', 'rotate', 'Rotate')}
        ${button('accept-site', 'done', 'Place', 'Place')}
        ${button('edit-site', 'edit', 'Edit')}
        ${button('duplicate-site', 'copy', 'Duplicate')}
        ${button('remove-site', 'delete', 'Remove from layout')}
        ${button('cancel-site', 'close', 'Cancel placement')}
        <div id="plot-warning" hidden><span id="plot-problem" role="status"></span><button id="find-space">Find space</button></div>
      </div>
      ${button('rotation-handle', 'handle', 'Drag to rotate')}
      <section id="scenery-shelf" aria-label="Scenery catalog">
        <div class="plot-nav">
          ${button('exit-placement', 'back', 'Back to layout', 'Back to layout')}
          <span id="place-hint"></span>
          <div class="plot-cameras">
            ${button('overview', 'overview', 'View whole layout')}
            ${button('focus-site', 'target', 'Focus on selection')}
          </div>
        </div>
        <div class="shelf-top">
          <h2>Catalog</h2>
          <div id="shelf-categories" role="group" aria-label="Catalog categories">
            <button data-kind="Locomotives">Locomotives</button>
            <button data-kind="Wagons">Wagons</button>
            <button data-kind="Buildings">Buildings</button>
            <button data-kind="People">People</button>
          </div>
          <label id="plot-filter" hidden>${icon('search')}<input type="search" id="find-scenery" aria-label="Find scenery" placeholder="Find a model" autocomplete="off"></label>
          ${button('search-shelf', 'search', 'Search catalog')}
          ${button('collapse-shelf', 'down', 'Collapse catalog')}
        </div>
        <div id="place-items"></div>
        ${button('prev-sites', 'prev', 'Previous models')}${button('next-sites', 'next', 'More models')}
      </section>
      <span class="sr-only" role="status" id="place-status"></span>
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
              <span id="sheen-heading">Sheen</span><div id="sheens" role="group" aria-labelledby="sheen-heading"></div>
            </div>
            <div class="control wear">
              <div class="finish-heading"><label for="weather">Weathering</label><output id="wear-amount" for="weather"></output></div>
              <div class="wear-line"><select id="patina" aria-label="Weathering effect"></select>
                <input id="weather" type="range" min="0" max="100" step="1">
              </div>
            </div>
            <label id="number-control" class="control">Number
              <input id="model-number" type="text" maxlength="12" spellcheck="false" autocomplete="off">
            </label>
          </div>
          <div id="details-pane" hidden></div>
          <p id="edit-warning" role="alert" hidden></p>
        </div>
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
    <dialog id="preset-dialog" aria-labelledby="preset-title">
      <div class="dialog-row"><h2 id="preset-title">Finish presets</h2>${button('close-presets', 'close', 'Close presets')}</div>
      <p id="preset-note"></p>
      <div id="preset-choices"></div>
    </dialog>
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
      <div class="dialog-row"><h2 id="guide-title">Build your layout</h2>${button('close-guide', 'close', 'Close help')}</div>
      <p>Pick a model in the catalog or choose <b>On layout</b> to edit a specific copy. Tap a part to paint it. Double-tap to zoom in, then drag with two fingers or hold Shift and drag to pan. Home resets the view.</p>
      <dl>
        <div><dt>Select a car</dt><dd>Click the scene or train strip</dd></div>
        <div><dt>Insert a wagon</dt><dd>+ or drag from the catalog</dd></div>
        <div><dt>Reorder a wagon</dt><dd>Drag it or use its menu</dd></div>
        <div><dt>Place scenery</dt><dd>P or Place on layout</dd></div>
        <div><dt>Move a model</dt><dd>Drag it or tap a spot</dd></div>
        <div><dt>Turn / nudge</dt><dd>R or Shift + R / arrow keys</dd></div>
        <div><dt>Place a preview</dt><dd>Place or Enter</dd></div>
        <div><dt>Whole table / focus</dt><dd>0 / Home</dd></div>
        <div><dt>Undo / redo</dt><dd>⌘ or Ctrl + Z<br>Add Shift to redo</dd></div>
        <div><dt>Return / cancel</dt><dd>Escape</dd></div>
        <div><dt>Build / Run</dt><dd>B</dd></div>
      </dl>
      <p>Select a building or person to move, rotate, duplicate, edit or remove it. Changes save in this browser.</p>
      <p>H0 models are visual approximations. Dimensions and fit are unverified.</p>
      <button id="reset-layout" class="under">Restore starting layout</button>
    </dialog>`;
  document.body.append(root);
  return root;
}
