// Build: the table in full view, and the models for this layout in front of it. A drag always looks
// around. A click chooses what stands on the table, or puts down the model in the hand.
import { Matrix4, type Scene, type WebGLRenderer } from 'three';
import { reachable } from '../ai/apps.ts';
import { Assistant } from '../ai/assistant.ts';
import { track } from '../analytics/analytics.ts';
import { ensure, isReady } from '../catalog/bodies.ts';
import { ModelCard, type Action } from '../catalog/card.ts';
import { LayoutModels, localPaint, modelsName } from '../catalog/layout-models.ts';
import { creations, creationsKey, isCreation } from '../catalog/creations.ts';
import { drafted, setOf } from '../catalog/sets.ts';
import { forgetModel, isShopModel } from '../catalog/shop.ts';
import type { Answer, Look } from '../project/messages.ts';
import type { CatalogOverlay } from '../catalog/overlay.ts';
import { catalog, isEngine, isVehicle, type Category } from '../railway/catalog.ts';
import { choiceList, layoutChoices, modelName, type Choice } from '../railway/choices.ts';
import { trainColor, trainNames } from '../railway/driver.ts';
import { allCars, hasEngine, leadOf, original, trainOf, type Copy, type Edit, type Formation, type Item, type Layout, type Stand, type Workshop } from '../railway/layout.ts';
import type { Point } from '../railway/line.ts';
import { isSeason, seasons, type Season } from '../railway/season.ts';
import { activeProject, firstBuilding, projects } from '../railway/projects.ts';
import type { Traffic } from '../railway/traffic.ts';
import type { Navigation } from '../render/navigation.ts';
import { isPerson, type Spot } from '../render/open-ground.ts';
import { Portraits } from '../render/portraits.ts';
import { Stage, type Free } from '../render/stage.ts';
import { Studio } from '../render/studio.ts';
import type { ModelLibrary } from '../vehicles/library.ts';
import { dimensions, type Plots, type Survey } from '../world/plots.ts';
import { keyboardTaken, type UiDialogElement, type UiMenuElement } from './controls.ts';
import { Everything } from './everything.ts';
import { Front, kindOf, phone } from './front.ts';
import { picture, scaleOf } from '../catalog/tile.ts';
import { icon, type Icon } from './icons.ts';
import { connectBrand } from './layouts.ts';
import { ModelEditor } from './model-editor.ts';
import { NewTrain } from './new-train.ts';
import { $, workspace } from './workspace.ts';

interface Actions {
  resize: () => void;
  run: (selected: string, playing: boolean) => void;
  track: () => void;
  // Where the browser keeps something of this layout. It changes when a starter becomes the owner's copy.
  saveAs: (name: string) => string;
  // The season that the landscape was built in
  built: Season;
  // The first other season needs a moment.
  prepareSeason: () => Promise<void>;
  show: (layout: Layout, invalid?: string) => void;
  // Draw the table again, with new shadows if something moved
  redraw: (shadows?: boolean) => void;
  // For an AI app: a picture of the table or of one model as it's painted, and what is wrong with a new shape
  picture: (wish: Look, item?: Item) => Promise<Answer>;
  faults: (item: Item) => Promise<string[]>;
}
// The model in the hand
interface Held {
  item: Copy;
  name: string;
  // The piece that is being moved. Otherwise it's a new one.
  moving?: Copy;
  yaw: number;
  spots?: Spot[];
  at?: Survey;
  // Held by a pressed pointer: pulled out of the row, or turned by its handle
  drag?: 'pull' | 'turn';
  // The arrow keys move it, until the pointer really goes somewhere else.
  keys?: { x: number; y: number } | true;
}
interface Act {
  label: string;
  image?: Icon;
  run: () => void;
}
// The place of a vehicle that was taken off
interface Vacancy {
  train: string;
  at: number;
  kind: Category;
  turned: boolean;
  // The whole train went with it, and stood here.
  stand?: Stand;
}
const preview = 'preview',
  step = Math.PI / 12,
  // What stays of the front while a model is in the hand
  aside = 64;
const turned = (yaw: number) => Math.atan2(Math.sin(yaw), Math.cos(yaw));

export class Builder {
  private root = workspace();
  private window = $('board-window');
  private db: Workshop;
  private hooks: Actions;
  private canvas: HTMLCanvasElement;
  private nav: Navigation;
  private plots: Plots;
  private stage: Stage;
  private front: Front;
  private everything: Everything;
  private card: ModelCard;
  private editor: ModelEditor;
  private assistant: Assistant;
  private portraits: Portraits;
  // The models at hand for this layout, and the catalog of everything over it
  private models: LayoutModels;
  private overlay?: Promise<CatalogOverlay>;
  private title: string;
  private tag = $('tag');
  private handle = $('rotation-handle');
  private label = $('label');
  private guide = $<UiDialogElement>('build-guide');
  private ghost = document.createElement('div');
  // The chosen piece or vehicle, and whether its tag belongs above the train in front
  private selected?: string;
  private inFront = false;
  private held?: Held;
  // The train that is being put together, and a new one on its way to the track
  private trainId = '';
  private traffic: Traffic;
  private starting: NewTrain;
  private names?: readonly string[];
  // Whether the camera shows the whole table, as opposed to one part of it
  private whole = true;
  // The camera came closer by itself, and goes back when the model is down.
  private home = false;
  readonly studio: Studio;
  inspecting = false;
  get active() {
    return !this.root.hidden;
  }
  get viewport() {
    return this.inspecting ? $('model-window') : this.window;
  }

  constructor(
    db: Workshop,
    scene: Scene,
    renderer: WebGLRenderer,
    nav: Navigation,
    traffic: Traffic,
    library: ModelLibrary,
    plots: Plots,
    hooks: Actions,
  ) {
    this.db = db;
    this.hooks = hooks;
    this.nav = nav;
    this.plots = plots;
    this.traffic = traffic;
    this.canvas = renderer.domElement;
    const id = activeProject(new URLSearchParams(location.search));
    this.title = projects[id].title;
    this.names = projects[id].names;
    const { draw } = (this.portraits = new Portraits(renderer, library));
    let storage: Pick<Storage, 'getItem' | 'setItem'> | undefined;
    try {
      const local = localStorage;
      storage = {
        getItem: (name) => local.getItem(hooks.saveAs(name)),
        setItem: (name, value) => local.setItem(hooks.saveAs(name), value),
      };
    } catch {
      /* private mode */
    }
    const models = (this.models = new LayoutModels(db.rules.key, db.rules.set, storage, db.rules));
    models.count(db.current);
    this.stage = new Stage(scene, this.canvas, nav, traffic, library, plots);
    this.starting = new NewTrain(db, traffic, this.stage, {
      say: (text, acts) => this.say(text, acts),
      redraw: () => hooks.redraw(),
      put: (item, { stand }) => this.commit({ type: 'add', item, stand }),
      ended: () => {
        this.canvas.classList.remove('holding');
        this.showTag();
      },
    });
    this.studio = new Studio($('orbit-surface'), library, scene.environment, projects[id].bench);
    const shop = (kind?: Category, text?: string) => void this.openCatalog(kind, text);
    this.front = new Front(this.title, draw, {
      choices: () => layoutChoices(db, models),
      trains: () => this.trainList,
      train: () => {
        const { id } = this.train;
        return this.table.trains.find((t) => t.id === id)!;
      },
      pick: (train) => this.pickTrain(train),
      start: () => this.startTrain(),
      scrap: (train) => this.commit({ type: 'scrap', id: train }),
      chosen: () => this.selected,
      take: (choice, e, pulled) => this.take(choice, e, pulled),
      couple: (choice, at) => this.couple(choice, at),
      move: (car, to) => this.commit({ type: 'move', id: car.id, to }),
      select: (car) => this.select(this.selected === car ? undefined : car, true),
      look: (choice) => this.look(choice),
      everything: () => this.showEverything(true),
      catalog: shop,
      changed: () => this.settle(),
    });
    this.everything = new Everything(draw, {
      choices: () => layoutChoices(db, models),
      fresh: (choice) => this.front.isFresh(choice.id),
      look: (choice) => this.look(choice),
      catalog: shop,
      close: () => this.showEverything(false),
    });
    this.card = new ModelCard($('board-view'), draw, {
      actions: (choice) => this.actions(choice),
      closed: () => this.canvas.focus({ preventScroll: true }),
    });
    this.editor = new ModelEditor(db, models, this.studio, draw, {
      close: (edit) => this.exitViewer(edit),
      place: (item) => {
        this.exitViewer();
        this.take({ ...item, id: preview, name: modelName(item) });
      },
      couple: (item, at) => this.coupling(item, at),
      forget: (id) => this.forget(id),
      redraw: hooks.redraw,
      toast: (s) => this.say(s),
      ready: (model, then) => this.ready(model, then),
      save: (item, name) => this.assistant.save(item, name),
      site: (item, copy) => this.siteFor(item, copy),
      changed: (item) => this.assistant.edited(item),
      ask: (item, target) => this.assistant.askBench(item, target),
    });
    const { title: layout, place, era, scene: { ...made } } = projects[id];
    this.assistant = new Assistant({
      root: this.root,
      key: () => hooks.saveAs(db.rules.key),
      rules: db.rules,
      about: { layout, place, era },
      files: 'files' in made ? (made.files as Record<string, string>) : undefined,
      editor: this.editor,
      current: () => db.current,
      trains: () => this.trainList,
      active: () => this.active,
      benched: () => this.inspecting,
      bench: (item, target) => this.inspect(item as Copy, target),
      leaveBench: () => this.exitViewer(),
      show: () => {
        this.show();
        this.front.draw(true);
        this.showTag();
        hooks.redraw();
      },
      news: (ids) => this.stage.announce(this.everyCopy.filter((c) => ids.includes(c.id)), () => hooks.redraw(false)),
      commit: (edit) => this.commit(edit),
      put: (item) => {
        if (isVehicle(item.model)) return this.exitViewer(this.coupling(item));
        this.exitViewer();
        this.take({ ...item, id: preview, name: modelName(item) });
      },
      bring: (choice) => {
        models.add(choice.id);
        this.front.show(kindOf(choice));
        this.bring(choice);
      },
      say: (text, acts, time) => this.say(text, acts, time),
      resize: hooks.resize,
      settle: () => this.settle(),
      picture: hooks.picture,
      faults: hooks.faults,
    });
    $('ask-table').onclick = () => {
      this.putBack(true);
      if (this.inspecting) this.editor.leave(() => (this.exitViewer(), this.assistant.askTable()));
      else this.assistant.askTable(this.front.kind === 'Trains' ? this.train : undefined);
    };
    this.ghost.className = 'ghost';
    document.body.append(this.ghost);
    // Models of the owner's other layouts can arrive while this page is open.
    window.addEventListener('catalogchange', () => this.active && !this.inspecting && this.redrawModels());
    // The catalog page can add models from another tab.
    window.addEventListener('storage', (e) => {
      if (e.key !== null && e.key !== hooks.saveAs(modelsName(db.rules.key)) && e.key !== creationsKey) return;
      models.read();
      if (this.active) this.redrawModels();
      void this.overlay?.then((o) => o.update());
    });
    $('run-tab').onclick = () => this.leave();
    $('play-tab').onclick = () => this.leave(true);
    $('build-tab').onclick = () => (this.inspecting ? this.editor.leave(() => this.exitViewer()) : this.back());
    $('open-catalog').onclick = () => this.beforeSwitch(() => shop());
    $('build-light').onclick = () => {
      $('daylight').click();
      this.light();
    };
    $('whole-table').onclick = () => this.seeTable();
    const menu = $('season-menu') as UiMenuElement;
    $('season').addEventListener('click', () => void hooks.prepareSeason());
    menu.querySelector('ui-menu-radio-group')!.addEventListener('valuechange', (e) => {
      // The mark follows the layout, which may refuse.
      e.preventDefault();
      menu.open = false;
      const { value } = e.detail;
      if (!isSeason(value) || value === this.season) return;
      this.putBack(true);
      this.commit({ type: 'season', season: value === hooks.built ? undefined : value });
      // The first time takes a moment on a large layout.
      const words = 'The season is changing…',
        slow = window.setTimeout(() => this.say(words, [], 20_000), 600);
      void hooks.prepareSeason().then(() => {
        clearTimeout(slow);
        if ($('say').textContent === words) this.say();
      });
    });
    $('undo').onclick = () => this.history(false);
    $('redo').onclick = () => this.history(true);
    $('build-help').onclick = () => {
      $<HTMLButtonElement>('reset-layout').hidden = this.inspecting;
      this.guide.open = true;
    };
    $('reset-layout').onclick = () => {
      this.guide.open = false;
      this.commit({ type: 'reset' });
    };
    // Fonts and names can change the size of the tag while the scene stands still.
    new ResizeObserver(() => this.update()).observe(this.tag);
    document.addEventListener('keydown', (e) => this.hotkeys(e));
    this.gestures();
    connectBrand(
      this.root,
      id,
      'build',
      (url) => this.beforeSwitch(() => location.assign(url)),
      hooks.track,
      () => 'build',
      () => this.beforeSwitch(() => shop()),
    );
  }

  // ---- Coming and going

  // What the first change to a layout of the app does, and what it has done
  aboutCopies(last?: { title: string; open: () => void }) {
    if (!this.active || this.db.canUndo || this.held) return;
    if (last) this.say(`You have your own copy of this layout: ${last.title}`, [{ label: 'Open it', run: last.open }], 9000);
    else this.say('Your first change makes your own copy. The starter stays as it is.', [], 6000);
  }
  becameCopy(title: string) {
    this.title = title;
    this.assistant.renamed();
    this.news = `This is your own copy now: ${title}`;
    if (this.active && $('say').hidden) this.say();
  }
  open(modelId?: string | null, placeId?: string | null) {
    this.root.hidden = false;
    this.stock();
    this.light();
    this.selected = undefined;
    this.whole = true;
    this.home = false;
    this.hooks.resize();
    this.warning();
    this.refresh();
    this.stage.frame(this.free(), true);
    // An AI app may have gone on in the meantime.
    this.show();
    this.assistant.draw();
    const find = (id: string) => choiceList(this.db).find((c) => c.id === id);
    const model = modelId && find(modelId),
      place = placeId != null && find(placeId || firstBuilding(this.db.rules));
    if (model) this.inspect(model);
    else if (place) {
      this.models.add(place.id);
      this.front.show(kindOf(place));
      this.bring(place);
    } else if (!this.greeted)
      this.say(touch() ? 'Drag to look around   ·   Tap a model to choose it' : 'Drag to look around   ·   W A S D to move   ·   Click a model to choose it', [], 5200);
    this.greeted = true;
    this.canvas.classList.add('building');
  }
  private greeted = false;
  beforeSwitch(action: () => void) {
    const proceed = () => {
      if (this.inspecting) this.exitViewer();
      this.putBack(true);
      this.card.close();
      action();
    };
    if (this.inspecting) this.editor.leave(proceed);
    else proceed();
  }
  private leave(playing = false) {
    this.beforeSwitch(() => {
      const { chosen: item } = this,
        chosen = item && !item.pose ? item.id : this.train.cars[0].id;
      this.showEverything(false);
      this.select();
      this.hover();
      this.root.hidden = true;
      this.canvas.classList.remove('building');
      this.stage.mark();
      this.stage.follow();
      // The trains run as the owner has them, without what waits for an answer.
      this.hooks.show(this.db.current);
      this.assistant.draw();
      this.hooks.run(chosen, playing);
    });
  }
  // One step back, whatever is open
  private back() {
    if (this.card.active) this.card.close();
    else if (this.starting.active) this.starting.cancel();
    else if (this.held) this.putBack();
    else if (this.everything.active) this.showEverything(false);
    else if (this.front.searching) this.front.clear();
    else if (this.selected) this.select();
  }
  private get season(): Season {
    return this.db.current.season ?? this.hooks.built;
  }
  private light() {
    const button = $('build-light'),
      { title, innerHTML } = $('daylight');
    button.title = title;
    button.setAttribute('aria-label', title);
    button.innerHTML = innerHTML;
  }
  private showEverything(on: boolean) {
    if (on === this.everything.active) return;
    if (on) {
      this.putBack(true);
      this.select();
      this.say();
      this.everything.open();
    } else this.everything.close();
    this.root.classList.toggle('browsing', on);
    $('front').inert = on;
  }

  // ---- The view

  // The part of the canvas that nothing covers. The front steps aside for a model in the hand.
  private free(front = this.front.high): Free {
    const { clientWidth: right, clientHeight: h } = this.window,
      tools = this.root.querySelector<HTMLElement>('.bar-tools')!.getBoundingClientRect(),
      below = Math.max(0, tools.bottom - this.window.getBoundingClientRect().top, this.inspecting ? 0 : this.assistant.high - this.window.getBoundingClientRect().top);
    return { left: 0, right: Math.max(right - this.assistant.covered, right * 0.4), top: below + 8, bottom: Math.max(h - front, h * 0.5) };
  }
  private get overview() {
    return this.whole && !this.nav.cameraAdjusted;
  }
  // The front has another height, or the window another size.
  private settle(quick = false) {
    if (!this.active || this.inspecting) return;
    if (this.overview) this.stage.frame(this.free(this.held && !this.quiet ? aside : undefined), quick);
    this.update();
    this.hooks.redraw(false);
  }
  private seeTable() {
    this.whole = true;
    // With the model down, the front takes its room again.
    this.home = !!this.held;
    this.stage.frame(this.free(this.held ? aside : undefined));
    this.hooks.redraw();
  }
  private seeSelection() {
    const pose = this.piece?.pose;
    if (!pose) return this.seeTable();
    this.whole = false;
    this.stage.approach(pose, this.free(), this.near(this.piece!));
    this.hooks.redraw();
  }
  // How far away a model is seen well
  private near(item: Item) {
    return isPerson(item) ? 46 : Math.max(70, Math.max(...dimensions(item.model as never)) * 4.2);
  }
  // From the whole table, come closer to where the model in the hand can stand. Someone who has moved
  // the camera keeps their own view.
  private come() {
    const { held } = this;
    if (!held || this.quiet || !this.overview) return;
    this.home = true;
    const person = isPerson(held.item);
    if (!person && !phone()) return this.stage.frame(this.free(aside));
    if (!held.spots?.length) return;
    this.whole = false;
    this.stage.approach(nearest(held.spots, this.nav.aim.center), this.free(aside), this.near(held.item) * (person ? 1.25 : 1.1));
  }
  private goHome() {
    const { home } = this;
    this.home = false;
    // The camera stays with someone who has taken it on the way.
    if (!home || this.nav.cameraAdjusted) return;
    this.whole = true;
    this.stage.frame(this.free());
  }

  // ---- A model in the hand

  // Held only by its handle: the camera and the front stay as they are.
  private get quiet() {
    return this.held?.drag === 'turn';
  }
  private pointer?: { x: number; y: number; down: boolean };
  // Where the pointer is, whatever it's doing
  private mouse?: { x: number; y: number };
  // The last thing that was taken off. What comes next often goes there, and stands the way it stood.
  private gone?: { piece: Copy } | { car: Vacancy };
  private take(choice: Choice, e?: MouseEvent, pulled = false) {
    if (e) this.pointer = { x: e.clientX, y: e.clientY, down: pulled };
    this.ready(choice.model, () => {
      const hand = e instanceof PointerEvent && e.pointerType !== 'touch' && !!(e.detail || pulled);
      this.hold({ item: { ...choice, id: preview }, name: choice.name, yaw: this.gone && 'piece' in this.gone && kindOf(this.gone.piece) === kindOf(choice) ? this.gone.piece.pose!.yaw : 0, drag: pulled && this.pointer?.down ? 'pull' : undefined, keys: e && !e.detail && !pulled ? (this.mouse ?? true) : undefined });
      if ((hand || pulled) && this.pointer) this.follow(this.pointer.x, this.pointer.y);
    });
  }
  private hold(held: Held) {
    this.putBack(true);
    const { moving } = held;
    this.held = held;
    this.stage.mark();
    this.stage.hold(held.item);
    if (moving) {
      const { table } = this;
      this.hooks.show({ ...table, scenery: table.scenery.filter((c) => c.id !== moving.id) });
    }
    this.root.classList.toggle('carrying', !this.quiet);
    this.canvas.classList.toggle('holding', !this.quiet);
    this.hover();
    this.showTag();
    if (!this.quiet) {
      this.select();
      this.canvas.focus({ preventScroll: true });
      this.guideHand();
      this.come();
    }
    if (held.drag !== 'turn') this.search(true);
    this.hooks.redraw();
  }
  // What to do with the model in the hand, and the ways to turn it without a keyboard
  private guideHand(text?: string) {
    const { held } = this;
    if (!held || this.quiet) return;
    const { name, keys } = held;
    this.say(
      text ?? (keys ? `${name}: arrow keys move it, Enter puts it down` : `${name}: ${touch() ? 'tap' : 'click'} where it should stand`),
      [
        { label: 'Turn it left (R)', image: 'left', run: () => this.turn() },
        { label: 'Turn it right (Shift + R)', image: 'right', run: () => this.turn(true) },
        { label: 'Put back', run: () => this.putBack() },
      ],
    );
  }
  private get others() {
    const id = this.held?.moving?.id;
    return this.db.current.scenery.filter((c) => c.id !== id);
  }
  private search(first = false) {
    const held = this.held!,
      { yaw } = held,
      // Only a new model may start in another direction. Then its owner turns it.
      anyway = first && !held.moving;
    this.stage.ground.search(held.item, this.db.current.scenery, yaw, anyway, (spots) => {
      if (this.held !== held || held.yaw !== yaw) return;
      held.spots = spots;
      if (!spots.length && anyway) {
        this.putBack();
        return this.say(`There is no open ground for ${held.name} on this layout`);
      }
      if (spots.length) held.yaw = spots[0].yaw;
      this.stage.open(held.item, spots);
      this.come();
      if (held.keys) {
        held.at ??= this.survey(nearest(spots, this.nav.aim.center));
        this.carry();
      } else if (this.pointer && (held.at || held.drag)) this.follow(this.pointer.x, this.pointer.y);
      this.hooks.redraw();
    });
  }
  private survey({ x, z, yaw }: Spot) {
    return this.plots.inspect(this.held!.item, this.others, x, z, yaw);
  }
  private carry() {
    const { at } = this.held!;
    this.stage.carry(at?.pose, !!at?.issue);
    this.canvas.classList.toggle('blocked', !!at?.issue);
    this.hooks.redraw();
  }
  // The model stands on the ground under the pointer, red where it has no room.
  private follow(x: number, y: number) {
    const held = this.held!,
      { item, yaw, drag } = held;
    this.pointer = { x, y, down: !!drag };
    this.nav.camera.updateMatrixWorld();
    this.seen.copy(this.nav.camera.matrixWorld);
    // Over the header or the models in front it's off the table.
    const { top, bottom } = this.window.getBoundingClientRect(),
      over = y < top || y > bottom - (drag ? 130 : aside + 6);
    const p = over ? undefined : this.stage.point(x, y),
      on = p && this.stage.onTable(p) ? p : undefined;
    held.at = on && this.survey(this.stage.ground.near(item, this.db.current.scenery, held.spots ?? [], on, yaw) ?? { ...on, yaw });
    this.lift(on || touch() ? undefined : { x, y });
    this.carry();
  }
  private seen = new Matrix4();
  // The table moves under a pointer that rests, and the model stays with the pointer. While a drag
  // turns the table, the model stays where it is.
  private keepUp() {
    const { held, pointer, nav } = this;
    if (!held?.at || held.keys || !pointer || this.press?.far || held.drag === 'turn' || touch()) return;
    nav.camera.updateMatrixWorld();
    const { elements } = nav.camera.matrixWorld;
    if (this.seen.elements.some((v, i) => Math.abs(v - elements[i]) > 1e-4)) this.follow(pointer.x, pointer.y);
  }
  // Beside the table a picture of the model follows the pointer.
  private lift(at?: { x: number; y: number }) {
    const { ghost, held } = this;
    if (!at || !held) return void ghost.replaceChildren();
    if (!ghost.childElementCount)
      ghost.append(picture(held.item, (frame) => scaleOf(held.item, frame, 120), this.portraits.draw, { lazy: false }));
    ghost.style.translate = `${at.x - ghost.offsetWidth / 2}px ${at.y - ghost.offsetHeight * 0.8}px`;
  }
  private put() {
    const { held } = this;
    if (!held) return;
    if (!held.at || held.at.issue) {
      const why = held.at ? `no room there. ${held.at.issue}` : '';
      if (this.quiet || (held.drag && !held.at)) {
        this.putBack();
        return this.say(why && `${held.name} went back: ${why}`);
      }
      held.drag = undefined;
      return why ? this.guideHand(`${held.name}: ${why}`) : undefined;
    }
    const { pose } = held.at,
      { moving, item } = held;
    if (phone() && !this.quiet) this.home = false;
    this.release();
    if (moving) this.commit({ type: 'relocate', id: moving.id, pose });
    else this.commit({ type: 'place', item, pose });
    this.goHome();
  }
  private putBack(quiet = false) {
    const { held } = this;
    this.starting.cancel();
    if (!held) return;
    this.release();
    if (held.moving) {
      this.show();
      this.select(held.moving.id);
    }
    if (!quiet) this.goHome();
    else this.home = false;
    this.hooks.redraw();
  }
  private release() {
    this.held = undefined;
    this.stage.ground.stop();
    this.stage.hold();
    this.stage.carry();
    this.stage.open();
    this.stage.mark();
    this.lift();
    this.root.classList.remove('carrying');
    this.canvas.classList.remove('holding', 'blocked');
    this.say();
  }
  private move(piece: Copy, e?: MouseEvent) {
    this.pointer = undefined;
    this.hold({ item: piece, name: this.nameOf(piece), moving: piece, yaw: piece.pose!.yaw, keys: e && !e.detail ? (this.mouse ?? true) : undefined });
    // It stays in its place until the pointer is over the table.
    this.held!.at = this.survey(piece.pose!);
    this.carry();
  }
  private nudge(dx: number, dz: number) {
    const held = this.held!,
      from = held.at?.pose ?? held.moving?.pose;
    if (!from) return;
    held.keys = this.mouse ?? true;
    const e = this.nav.camera.matrixWorld.elements,
      a = Math.atan2(-e[2], e[0]);
    held.at = this.survey({ x: from.x + dx * Math.cos(a) + dz * Math.sin(a), z: from.z - dx * Math.sin(a) + dz * Math.cos(a), yaw: from.yaw });
    this.lift();
    this.carry();
  }
  private turn(backwards = false) {
    const by = backwards ? -step : step,
      { held, piece, chosen } = this;
    if (!held && chosen && !piece) return void this.commit({ type: 'turn', id: chosen.id });
    if (held) {
      held.yaw = turned((held.at?.pose.yaw ?? held.yaw) + by);
      held.spots = undefined;
      const pose = held.at?.pose;
      if (pose) held.at = this.survey({ ...pose, yaw: held.yaw });
      this.carry();
      this.guideHand();
      this.search();
    } else if (piece?.pose) {
      const { x, z, yaw } = piece.pose,
        { issue, pose } = this.plots.inspect(piece, this.db.current.scenery.filter((c) => c !== piece), x, z, turned(yaw + by));
      if (issue) this.say(`${this.nameOf(piece)} has no room to turn there`);
      else this.commit({ type: 'relocate', id: piece.id, pose });
    }
  }

  // ---- The pointer on the table

  // The button or finger that is down on the table, and whether it has gone far enough to look around
  private press?: { pointer: number; x: number; y: number; far: boolean };
  private get busy() {
    return !this.active || this.inspecting || this.everything.active || this.card.active;
  }
  // A drag looks around, whatever is under it and in the hand. Only a click means a model or a place.
  private gestures() {
    const { canvas, stage, handle } = this;
    canvas.addEventListener('pointerdown', (e) => {
      if (this.busy || e.button) return;
      // A second finger moves the camera, and what the first one began is no click.
      this.press = e.isPrimary ? { pointer: e.pointerId, x: e.clientX, y: e.clientY, far: false } : undefined;
    });
    window.addEventListener('pointermove', (e) => {
      this.mouse = { x: e.clientX, y: e.clientY };
      this.over = e.pointerType === 'mouse' && e.target === canvas;
      if (this.busy) return;
      const mine = this.press?.pointer === e.pointerId ? this.press : undefined;
      if (mine && !mine.far && Math.hypot(e.clientX - mine.x, e.clientY - mine.y) > (e.pointerType === 'mouse' ? 5 : 9)) {
        mine.far = true;
        this.hover();
      }
      const { held, starting } = this;
      if (starting.active) {
        if (e.pointerType === 'mouse' && !e.buttons && e.target === canvas) starting.follow(e.clientX, e.clientY);
        return;
      }
      if (!held) return void (e.buttons || this.lookUnder());
      if (held.drag === 'turn') return;
      // Not while the table turns, on the way to a button, or with another finger or button in use
      if (!held.drag && (mine || e.buttons || (e.target as Element).closest?.('#say, .bar, #whole-table'))) return;
      if (typeof held.keys === 'object' && Math.hypot(e.clientX - held.keys.x, e.clientY - held.keys.y) < 28) return;
      if (held.keys) {
        held.keys = undefined;
        this.guideHand();
      }
      this.follow(e.clientX, e.clientY);
    });
    window.addEventListener('pointerup', (e) => {
      if (this.pointer) this.pointer.down = false;
      const last = this.press?.pointer === e.pointerId ? this.press : undefined;
      if (last) this.press = undefined;
      if (this.busy) return;
      const { held } = this;
      if (held?.drag === 'turn') return;
      if (held?.drag) return this.put();
      if (!last) return;
      if (this.starting.active) return last.far ? undefined : this.starting.put(e.clientX, e.clientY);
      if (held) {
        if (!held.keys && !(last.far && e.pointerType === 'touch')) this.follow(e.clientX, e.clientY);
        return last.far ? undefined : this.put();
      }
      if (!last.far) this.select(stage.hit(e.clientX, e.clientY));
      this.lookUnder();
    });
    window.addEventListener('pointercancel', () => {
      this.press = undefined;
      if (this.held?.drag) this.putBack();
    });
    window.addEventListener('blur', () => {
      this.press = undefined;
      if (this.held?.drag) this.putBack();
    });
    canvas.addEventListener('pointerleave', () => {
      this.over = false;
      this.lookUnder();
    });

    // The handle beside a piece turns it.
    let grab: { x: number; y: number; angle: number; far: boolean } | undefined;
    const bearing = (e: PointerEvent) => {
      const { x, y, z } = (this.held?.moving ?? this.piece)!.pose!,
        p = stage.point(e.clientX, e.clientY, y);
      return p ? Math.atan2(p.x - x, p.z - z) : 0;
    };
    handle.onpointerdown = (e) => {
      if (e.button || !e.isPrimary || !this.piece?.pose) return;
      grab = { x: e.clientX, y: e.clientY, angle: bearing(e), far: false };
      handle.setPointerCapture(e.pointerId);
    };
    handle.onpointermove = (e) => {
      if (!grab || (!grab.far && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 4)) return;
      const { piece } = this;
      if (!grab.far && piece) this.hold({ item: piece, name: this.nameOf(piece), moving: piece, yaw: piece.pose!.yaw, drag: 'turn' });
      grab.far = true;
      const { held } = this;
      if (!held?.moving) return;
      const { x, z, yaw } = held.moving.pose!,
        unit = Math.PI / (e.shiftKey ? 180 : 36);
      held.at = this.survey({ x, z, yaw: turned(yaw + Math.round((bearing(e) - grab.angle) / unit) * unit) });
      this.carry();
    };
    handle.onpointerup = () => {
      if (grab?.far) this.put();
    };
    handle.onclick = (e) => {
      if (!grab?.far || !e.detail) this.turn(e.shiftKey);
      grab = undefined;
    };
  }
  // Whether the mouse is over the table, and what it points at there
  private over = false;
  private pointed?: string;
  private looks = 0;
  // Once per frame, and always for the latest place
  private lookUnder() {
    this.looks ||= requestAnimationFrame(() => {
      this.looks = 0;
      if (!this.active || this.press?.far) return;
      this.hover(this.over && !this.busy && !this.held && !this.starting.active && this.mouse ? this.stage.hit(this.mouse.x, this.mouse.y) : undefined);
    });
  }
  // An outline and the name say what a click would choose.
  private hover(id?: string) {
    if (id === this.selected) id = undefined;
    this.canvas.style.cursor = id ? 'pointer' : '';
    if (id === this.pointed) return;
    this.pointed = id;
    const item = this.find(id),
      { label } = this;
    this.stage.reachFor(item);
    label.hidden = !item;
    if (item) {
      label.textContent = this.nameOf(item);
      this.placeLabel(item);
    }
    this.hooks.redraw(false);
  }
  private placeLabel(item: Copy) {
    const { label } = this,
      top = this.stage.top(item);
    if (!top) return;
    const half = label.offsetWidth / 2 + 8;
    label.style.left = Math.round(Math.max(half, Math.min(this.window.clientWidth - half, top.x))) + 'px';
    label.style.top = Math.round(Math.max(label.offsetHeight + 8, top.y - 8)) + 'px';
    // Not behind the actions of what is chosen
    const [name, tag] = [label, this.tag].map((el) => el.getBoundingClientRect());
    if (!this.tag.hidden && name.left < tag.right && name.right > tag.left && name.top < tag.bottom && name.bottom > tag.top)
      label.style.top = parseFloat(label.style.top) + (tag.top - name.bottom - 4) + 'px';
  }

  // ---- What is chosen

  private find(id?: string): Copy | undefined {
    const { scenery } = this.db.current;
    return id === undefined ? undefined : (scenery.find((c) => c.id === id && c.pose) ?? allCars(this.db.current).find((c) => c.id === id));
  }
  private get piece() {
    return this.db.current.scenery.find((c) => c.id === this.selected && c.pose);
  }
  private get chosen(): Copy | undefined {
    return this.find(this.selected);
  }
  // The layout as it looks now, with what an AI app has changed and nobody has decided yet
  private get table() {
    return this.assistant.layout(this.db.current);
  }
  private show() {
    this.hooks.show(this.table);
  }
  private get everyCopy(): Copy[] {
    const { scenery } = this.db.current;
    return [...scenery.filter((c) => c.pose), ...allCars(this.db.current)];
  }
  // Where another shape of a piece can stand: in its place, or a step beside it
  private siteFor(item: Item, { id, pose }: Copy) {
    const others = this.db.current.scenery.filter((c) => c.id !== id),
      { x, z, yaw } = pose!,
      here = this.plots.inspect(item, others, x, z, yaw),
      { issue, pose: at } = here.issue ? this.plots.suggest(item, others, pose, yaw) : here;
    if (issue) throw Error('It has no room there. Keep it as a new model, and place it where it fits.');
    return at;
  }
  private nameOf(item: Item) {
    return modelName(item);
  }
  private select(id?: string, front = false) {
    const was = this.selected;
    this.selected = id;
    this.inFront = front;
    // A click on a train opens it for coupling, and its cars come to the front.
    const train = id === undefined ? undefined : trainOf(this.db.current, id);
    if (train && (train.id !== this.train.id || this.front.kind !== 'Trains')) {
      if (train.id !== this.train.id) this.gone = undefined;
      this.trainId = train.id;
      if (this.front.kind === 'Trains') this.front.draw(true);
      else if (!this.front.searching) this.front.show('Trains');
    }
    if (was !== id && !this.held) this.say();
    if (id !== undefined && id === this.pointed) this.hover();
    this.showTag();
    if (was !== id) this.front.choose(id);
    this.hooks.redraw(false);
  }
  private showTag() {
    const { tag, chosen, handle, piece } = this;
    const busy = !!this.held || this.starting.active;
    if (!busy) this.stage.mark(chosen);
    this.markTrain();
    handle.hidden = !piece || busy;
    tag.hidden = !chosen || busy;
    if (tag.hidden) return;
    const item = chosen!,
      cars = trainOf(this.db.current, item.id)?.cars ?? [],
      i = cars.findIndex((c) => c.id === item.id);
    type Tag = { label: string; word?: string; image?: Icon; run: (e: MouseEvent) => void; main?: boolean; off?: boolean; spare?: boolean };
    const paint: Tag = { label: 'Paint', word: 'Paint', run: () => this.inspect(item, item) },
      ask: Tag[] = reachable ? [{ label: 'Let an AI app change it', word: 'Ask AI', image: 'spark', run: () => this.assistant.askCopy(item) }] : [],
      off: Tag = { label: 'Take off', word: 'Take off', run: () => this.commit({ type: 'remove', id: item.id }) };
    const tools: Tag[] = item.pose
      ? [
          { label: 'Move (M)', word: 'Move', main: true, run: (e) => this.move(item, e) },
          { label: 'Turn it left (R)', image: 'left', run: () => this.turn() },
          { label: 'Turn it right (Shift + R)', image: 'right', spare: true, run: () => this.turn(true) },
          paint,
          ...ask,
          off,
        ]
      : [
          paint,
          ...ask,
          ...(cars.length > 1
            ? ([
                { label: 'Move forward in the train', image: 'back', off: !i, run: () => this.commit({ type: 'move', id: item.id, to: i - 1 }) },
                { label: 'Move back in the train', image: 'forward', off: i === cars.length - 1, run: () => this.commit({ type: 'move', id: item.id, to: i + 1 }) },
              ] satisfies Tag[])
            : []),
          { label: 'Turn it round (R)', image: 'reverse', run: () => this.turn() },
          off,
        ];
    const name = document.createElement('b');
    name.textContent = this.nameOf(item);
    tag.replaceChildren(
      name,
      ...tools.map(({ label, word, image, run, main, off, spare }) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.title = label;
        b.disabled = !!off;
        b.classList.toggle('go', !!main);
        b.classList.toggle('spare', !!spare);
        if (word && image) b.innerHTML = icon(image) + `<span>${word}</span>`;
        else if (word) b.textContent = word;
        else {
          b.setAttribute('aria-label', label);
          b.innerHTML = icon(image!);
        }
        b.onclick = run;
        return b;
      }),
    );
    this.update();
  }
  // The tag stays above what is chosen.
  update() {
    const { tag, handle, chosen } = this;
    if (this.inspecting || !this.active) return;
    $('whole-table').hidden = this.overview;
    this.keepUp();
    this.keepName();
    if (!chosen || this.held) return;
    const w = this.window.clientWidth,
      free = this.free(),
      half = tag.offsetWidth / 2 + 8,
      car = this.inFront ? this.front.car(chosen.id) : undefined;
    let x: number,
      y: number,
      seen = true,
      foot: { x: number; y: number } | undefined;
    if (car) {
      const box = car.getBoundingClientRect(),
        base = this.window.getBoundingClientRect();
      [x, y] = [box.x + box.width / 2 - base.x, box.y - base.y - 6];
    } else {
      const top = this.stage.top(chosen);
      if (!top) return void (tag.hidden = handle.hidden = true);
      [x, y] = [top.x, Math.min(top.y - 12, free.bottom - 8)];
      foot = top.foot;
      seen = top.foot.visible && top.foot.y < free.bottom + 20;
    }
    tag.style.visibility = seen ? '' : 'hidden';
    tag.style.left = Math.round(Math.max(half, Math.min(w - half, x))) + 'px';
    tag.style.top = Math.round(Math.max(free.top + tag.offsetHeight + (phone() ? 24 : 0), y)) + 'px';
    if (chosen.pose) {
      const { x, y, visible } = this.stage.corner(chosen),
        // Beside a small figure far away there would be no room for it.
        from = foot ?? { x, y },
        far = Math.hypot(x - from.x, y - from.y),
        out = far ? Math.max(1, 38 / far) : 1,
        // and not half behind the actions either
        low = Math.max(from.y + (y - from.y) * out, parseFloat(tag.style.top) + 25);
      handle.style.left = from.x + (x - from.x) * out + 'px';
      handle.style.top = low + 'px';
      handle.style.visibility = visible && seen && low < free.bottom - 10 ? '' : 'hidden';
    }
  }
  // The table moves under a pointer that rests, and the name belongs to what is under it now.
  private keepName() {
    const { nav, watched } = this;
    if (this.held || !this.over) return;
    const { elements } = nav.camera.matrixWorld;
    if (watched.elements.every((v, i) => Math.abs(v - elements[i]) < 1e-4)) return;
    watched.copy(nav.camera.matrixWorld);
    const item = this.find(this.pointed);
    if (item) this.placeLabel(item);
    this.lookUnder();
  }
  private watched = new Matrix4();
  resize(w: number, h: number) {
    if (this.inspecting) {
      this.studio.resize(w, h);
      this.editor.resize();
    } else this.settle(true);
  }

  // ---- The trains

  // The one that is being put together
  private get train(): Formation {
    const { trains } = this.db.current;
    return trains.find((t) => t.id === this.trainId) ?? trains[0];
  }
  private get trainList() {
    const { trains } = this.db.current;
    return trainNames(trains, this.db.base, this.names).map((name, i) => ({ id: trains[i].id, name, color: trainColor(i) }));
  }
  private pickTrain(id: string) {
    this.putBack(true);
    if (id !== this.train.id) this.gone = undefined;
    this.trainId = id;
    this.select();
    this.front.draw(true);
    this.showTag();
    this.hooks.redraw(false);
  }
  // Lines along the train that is open for coupling, when there is more than one to mix up
  private markTrain() {
    const { trains } = this.db.current,
      i = trains.indexOf(this.train),
      on = this.front.kind === 'Trains' && trains.length > 1 && !this.held && !this.starting.active;
    this.stage.follow(on ? this.traffic.trainOf(this.train.id) : undefined, trainColor(i));
  }
  // Another train begins with an engine like the one that pulls this train.
  private startTrain(item?: Item) {
    this.putBack(true);
    this.card.close();
    this.showEverything(false);
    const engines = [this.train, ...this.db.current.trains].flatMap(({ cars }) => (hasEngine(cars) ? [cars[leadOf(cars)].model] : [])),
      model = item?.model ?? engines[0] ?? layoutChoices(this.db, this.models).find((c) => isEngine(c.model))?.model ?? 'tank';
    this.ready(model, () => {
      this.select();
      this.hover();
      if (this.front.kind !== 'Trains') this.front.show('Trains');
      this.starting.hold(item ?? original(model));
      this.canvas.classList.toggle('holding', this.starting.active);
      // The arrow keys and Enter are for the train now.
      this.canvas.focus({ preventScroll: true });
      this.showTag();
      if (this.starting.active && !this.whole) this.seeTable();
    });
  }
  // Where a vehicle joins: in the place of one that was just taken off, or else at the end. An
  // engine goes to the front of cars that have none.
  private coupling(item: Item, at?: number): Edit {
    const { id, cars } = this.train,
      gone = this.gone && 'car' in this.gone ? this.gone.car : undefined;
    if (at === undefined && gone?.kind === catalog[item.model].kind) {
      if (gone.stand) return { type: 'add', item, stand: gone.stand, turned: gone.turned };
      if (gone.train === id) return { type: 'insert', train: id, at: Math.min(gone.at, cars.length), item, turned: gone.turned };
    }
    return { type: 'insert', train: id, at: at ?? (isEngine(item.model) && !hasEngine(cars) ? 0 : cars.length), item };
  }
  private couple(choice: Choice, at?: number) {
    if (!isVehicle(choice.model)) return;
    // A new train waits for its place. This one stands there instead.
    if (this.starting.active)
      return this.ready(choice.model, () => {
        if (this.starting.active) this.starting.hold(choice);
        this.canvas.focus({ preventScroll: true });
      });
    this.ready(choice.model, () => {
      const engine = isEngine(choice.model),
        back = engine && hasEngine(this.train.cars),
        cmd = this.coupling(choice, at),
        swapped = at === undefined && !!this.gone && 'car' in this.gone && this.gone.car.kind === catalog[choice.model].kind;
      this.showEverything(false);
      // An engine is chosen right away, because it may have to be turned.
      this.inFront = true;
      const done = this.commit(cmd, !engine);
      if (!done) return;
      if (this.front.kind !== 'Trains' || this.front.searching) this.front.show('Trains');
      const car = this.find(this.selected),
        turned = engine && car && 'turned' in car;
      this.say(
        choice.name +
          (swapped ? ' took its place' : back ? ' joined the train' + (turned ? ', facing back. R turns it.' : '') : engine ? ' pulls the train' : ' joined the train'),
      );
    });
  }

  // ---- One model, everything and the catalog

  private look(choice: Choice) {
    this.putBack(true);
    this.say();
    this.card.open(choice);
  }
  // What can be done with a model on its card
  private actions(choice: Choice): Action[] {
    const { models } = this,
      painted = isCreation(choice.id),
      foreign = !localPaint(choice.id) && models.has(choice.id) && (painted || setOf(choice.model) !== drafted);
    return [
      {
        label: isVehicle(choice.model) ? 'Add to the train' : 'Place on the layout',
        main: true,
        run: () => {
          this.card.close();
          this.showEverything(false);
          models.add(choice.id);
          this.front.show(kindOf(choice));
          this.bring(choice);
        },
      },
      ...(isEngine(choice.model)
        ? [
            {
              label: 'Start a new train',
              run: () => {
                models.add(choice.id);
                this.startTrain(choice);
              },
            },
          ]
        : []),
      { label: 'Paint', run: () => (this.card.close(), this.inspect(choice)) },
      ...(reachable ? [{ label: 'Ask AI', run: () => (this.card.close(), this.ready(choice.model, () => this.assistant.askChoice(choice))) }] : []),
      ...(foreign && !models.copies(choice.id)
        ? [
            {
              label: 'Remove from this layout',
              quiet: true,
              run: () => {
                models.remove(choice.id);
                this.card.close();
                this.redrawModels();
                this.say(`${choice.name} is still in the catalog`);
              },
            },
          ]
        : []),
      ...(painted ? [{ label: 'Delete this painted model', quiet: true, run: () => (this.card.close(), this.forget(choice.id)) }] : []),
      ...(!painted && isShopModel(choice.id) && !this.everyCopy.some((c) => c.model === choice.model) ? [{ label: 'Delete this model', quiet: true, run: () => (this.card.close(), void this.forgetShape(choice)) }] : []),
    ];
  }
  // A finish that the owner saved leaves the catalog. What is painted that way keeps its paint.
  private forget(id: string) {
    const local = localPaint(id), here = !local && this.models.has(id);
    try {
      const restore = local ? this.models.forgetPaint(id) : creations.forget(id);
      // Copies on the table keep their paint.
      this.models.count(this.db.current);
      if (here) this.models.remove(id);
      this.redrawModels();
      if (restore)
        this.say('The painted model was deleted', [
          {
            label: 'Undo',
            run: () => {
              restore();
              if (here) this.models.add(id);
              this.models.count(this.db.current);
              this.redrawModels();
              this.say('It’s back');
            },
          },
        ], 5200);
    } catch (error) {
      this.say((error as Error).message);
    }
  }
  // A model that an AI app made. A layout that has one on its table couldn't open without it, and
  // Undo here may bring one back.
  private async forgetShape({ model, name }: Choice) {
    if (this.db.remembers(model) || usedElsewhere(model)) return this.say(`${name} is in use. Take it off every table first.`);
    const here = this.models.has(model),
      restore = await forgetModel(model).catch(() => undefined);
    if (!restore) return this.say('This model couldn’t be deleted');
    if (here) this.models.remove(model);
    this.redrawModels();
    this.say(`${name} was deleted`, [{ label: 'Undo', run: () => void restore().then(() => {
      if (here) this.models.add(model);
      this.redrawModels();
      this.say('It’s back');
    }) }], 5200);
  }
  // The most direct way to have a model on the layout
  private bring(choice: Choice) {
    if (isVehicle(choice.model)) this.couple(choice);
    else this.take(choice);
  }
  async openCatalog(kind?: Category, text?: string) {
    const { models, db, title } = this,
      news = () => layoutChoices(db, models).filter((c) => !this.known.has(c.id));
    this.overlay ??= import('../catalog/overlay.ts').then(
      ({ CatalogOverlay }) =>
        new CatalogOverlay({
          target: { title, models },
          added: () => news().length,
          draw: this.portraits.draw,
          use: (choice) => ({
            label: isVehicle(choice.model) ? 'Add to the train' : 'Place on the layout',
            run: () => {
              this.front.show(kindOf(choice));
              this.bring(choice);
            },
          }),
          closed: () => {
            const added = news();
            if (added.length) this.front.welcome(added.map((c) => c.id));
            else this.redrawModels();
          },
        }),
    );
    // Offline, the page may have lost the way to its files.
    const overlay = await this.overlay.catch(() => undefined);
    if (!overlay) {
      this.overlay = undefined;
      return this.say('The catalog didn’t load. Please try again.');
    }
    if (!this.active || overlay.active) return;
    this.putBack(true);
    this.say();
    this.showEverything(false);
    models.count(db.current);
    this.known = new Set(layoutChoices(db, models).map((c) => c.id));
    overlay.open({ kind: kind ?? '', text: text ?? '' });
  }
  // What was at hand before the catalog opened
  private known = new Set<string>();
  // Models came or went, and nothing else has changed.
  private redrawModels() {
    this.front.draw(true);
    if (this.everything.active) this.everything.draw();
  }
  // What stands on the layout belongs to its models, and stays when the last copy leaves.
  private stock() {
    this.models.count(this.db.current);
    this.models.keepUsed();
  }

  // The shape of a model from another layout is made the first time it's needed. That takes a
  // moment. Whatever is asked for last wins.
  private asked = 0;
  private ready(model: string, then: () => void) {
    const turn = ++this.asked;
    if (isReady(model)) return then();
    const slow = window.setTimeout(() => this.say('Getting the model…'), 400);
    void ensure([model]).then(() => {
      window.clearTimeout(slow);
      if (turn === this.asked && this.active) then();
    });
  }

  // ---- Painting

  private inspect(item: Copy & { name?: string }, target?: Copy) {
    this.ready(item.model, () => {
      const copy = target && (this.find(target.id) ?? target),
        // What an AI app has made of it so far
        now = copy && (this.assistant.joinedItem(item, copy) ?? this.assistant.over(copy));
      this.ready((now ?? item).model, () => this.view(now && item === target ? { ...item, ...now, id: copy!.id } : item, copy));
    });
  }
  private view(item: Copy & { name?: string }, target?: Copy) {
    this.putBack(true);
    this.say();
    this.showEverything(false);
    this.inspecting = true;
    this.root.classList.add('viewing');
    $('model-view').hidden = false;
    $('board-view').hidden = true;
    this.hooks.resize();
    this.editor.open(item, target);
    this.hooks.redraw();
  }
  private exitViewer(cmd?: Edit) {
    this.studio.close();
    this.inspecting = false;
    this.root.classList.remove('viewing');
    $('model-view').hidden = true;
    $('board-view').hidden = false;
    this.hooks.resize();
    this.assistant.benchClosed();
    this.show();
    this.refresh();
    if (cmd) this.commit(cmd);
    this.canvas.focus({ preventScroll: true });
  }

  // ---- Changes

  private commit(cmd: Edit, quiet = false) {
    const before = this.db.current,
      home = cmd.type === 'remove' ? trainOf(before, cmd.id) : undefined,
      stand = home && this.traffic.standOf(home.id),
      list = this.trainList;
    try {
      this.db.commit(cmd);
    } catch (error) {
      this.show();
      this.refresh();
      this.say((error as Error).message);
      return false;
    }
    this.stock();
    const layout = this.db.current;
    this.gone = cmd.type === 'remove' ? this.vacancy(cmd.id, before, stand) : undefined;
    const news = allCars(layout).find((c) => !allCars(before).some((o) => o.id === c.id));
    if (news) this.trainId = trainOf(layout, news.id)!.id;
    track('layout_edited', { what: cmd.type });
    const inFront = this.front.kind === 'Trains' && this.inFront;
    if (cmd.type === 'place') this.selected = layout.scenery.at(-1)!.id;
    else if (cmd.type === 'remove' || cmd.type === 'reset' || cmd.type === 'scrap') this.selected = undefined;
    else if (cmd.type === 'insert' || cmd.type === 'add') this.selected = quiet ? this.selected : news?.id;
    else if (cmd.type === 'remake') {
      // A building with another shape is a new piece in the same place.
      const at = before.scenery.findIndex((c) => c.id === this.selected);
      if (at >= 0) this.selected = layout.scenery[at].id;
    } else if (cmd.type !== 'season') this.selected = cmd.id;
    this.inFront = inFront && cmd.type !== 'add' && !!this.selected && allCars(layout).some((c) => c.id === this.selected);
    this.assistant.tableChanged();
    this.show();
    this.refresh();
    if (quiet) return true;
    const name = (id: string) => {
      const item = [...before.scenery, ...allCars(before)].find((c) => c.id === id);
      return item ? this.nameOf(item) : 'It';
    };
    const undo = [{ label: 'Undo', run: () => this.history(false) }];
    if (cmd.type === 'remove') {
      const rest = home && layout.trains.find((t) => t.id === home.id);
      this.say(
        `${name(cmd.id)} is off the ${rest ? 'train' : 'table'}` + (rest && hasEngine(home.cars) && !hasEngine(rest.cars) ? '. The cars stay parked until they get an engine.' : ''),
        undo,
        5200,
      );
    } else if (cmd.type === 'scrap') this.say(`${list.find((t) => t.id === cmd.id)?.name ?? 'The train'} is off the table`, undo, 5200);
    else if (cmd.type === 'add')
      this.say(
        this.traffic.atTurntable(cmd.stand.on)
          ? isVehicle(cmd.item.model) && isEngine(cmd.item.model)
            ? `${this.nameOf(cmd.item)} is at the turntable. Start it in Run and it goes out by itself.`
            : `${this.nameOf(cmd.item)} stands at the turntable. It needs an engine.`
          : cmd.stand.on.startsWith('line:') ? `${this.nameOf(cmd.item)} waits on this siding in Run. In Play you can drive it.` : `${this.nameOf(cmd.item)} is on the track. Click a car to couple it.`,
        [],
        4600,
      );
    else if (cmd.type === 'finish') this.say('New paint is on');
    else if (cmd.type === 'remake') {
      const n = Object.keys(cmd.items).length;
      this.say(n === 1 ? 'The change is on your table' : `The changes to ${n} models are on your table`, undo, 5200);
    }
    else if (cmd.type === 'replace') this.say(`${name(cmd.id)} was replaced`);
    else if (cmd.type === 'reset') this.say('The layout is as it came');
    return true;
  }
  // What went, so that the next model can take its place
  private vacancy(id: string, before: Layout, stand?: Stand): Builder['gone'] {
    const piece = before.scenery.find((c) => c.id === id && c.pose);
    if (piece) return { piece };
    const home = trainOf(before, id);
    if (!home) return;
    const at = home.cars.findIndex((c) => c.id === id),
      { model, turned } = home.cars[at];
    return {
      car: { train: home.id, at, kind: catalog[model].kind, turned: !!turned, ...(home.cars.length > 1 ? {} : { stand }) },
    };
  }
  private history(redo: boolean) {
    if (this.inspecting) return this.editor.step(redo);
    this.putBack(true);
    if (redo ? !this.db.canRedo : !this.db.canUndo) return;
    const { scenery: before, trains } = this.db.current;
    this.gone = undefined;
    if (redo) this.db.redo();
    else this.db.undo();
    this.stock();
    const layout = this.db.current;
    this.assistant.tableChanged();
    this.show();
    // An undone move or a restored piece is chosen, even after a deletion.
    const changed = layout.scenery.filter((s) => s.pose && !before.includes(s));
    if (changed.length === 1) this.selected = changed[0].id;
    if (![...layout.scenery, ...allCars(layout)].some((c) => c.id === this.selected)) this.selected = undefined;
    // The train that has changed comes to the front.
    const other = layout.trains.find((t) => !trains.includes(t));
    if (other) this.trainId = other.id;
    this.refresh();
    this.say(redo ? 'Done again' : 'Undone');
  }
  private refresh() {
    this.hover();
    this.front.draw(true);
    if (this.everything.active) this.everything.draw();
    this.showTag();
    const { season } = this,
      choice = $('season'),
      title = 'Season: ' + seasons[season].name;
    if (choice.title !== title) {
      choice.title = title;
      choice.setAttribute('aria-label', title);
      choice.innerHTML = icon(seasons[season].icon);
      $('season-menu').querySelector('ui-menu-radio-group')!.setAttribute('value', season);
    }
    $<HTMLButtonElement>('undo').disabled = !this.db.canUndo;
    $<HTMLButtonElement>('redo').disabled = !this.db.canRedo;
    this.warning();
    this.hooks.redraw();
  }

  // ---- Words

  private hush = 0;
  // What waits until the message before it was read
  private news = '';
  private say(text = '', acts: readonly Act[] = [], time = acts.length ? 0 : 2600) {
    const el = $('say');
    window.clearTimeout(this.hush);
    if (!text && !this.held && !this.starting.active) [text, time, this.news] = [this.news, 5200, ''];
    el.hidden = !text;
    if (!text) return;
    const words = document.createElement('span');
    words.textContent = text;
    el.replaceChildren(
      words,
      ...acts.map(({ label, image, run }) => {
        const b = document.createElement('button');
        b.type = 'button';
        if (image) {
          b.title = label;
          b.setAttribute('aria-label', label);
          b.innerHTML = icon(image);
        } else b.textContent = label;
        b.onclick = run;
        return b;
      }),
    );
    if (time) this.hush = window.setTimeout(() => this.say(), time);
  }
  private warning() {
    $('storage-warning').hidden = !this.db.warning;
    $('storage-warning').textContent = this.db.warning;
  }

  private hotkeys(e: KeyboardEvent) {
    if (e.defaultPrevented || !this.active || keyboardTaken(e)) return;
    const { key, code } = e,
      typing = e.target instanceof HTMLInputElement && ['search', 'text'].includes(e.target.type);
    const done = (run: () => void) => {
      e.preventDefault();
      run();
    };
    if (key === 'Escape') {
      if (typing) (e.target as HTMLElement).blur();
      return done(() => (this.inspecting ? this.editor.leave(() => this.exitViewer()) : this.back()));
    }
    if (typing) return;
    if ((e.metaKey || e.ctrlKey) && code === 'KeyZ') return done(() => this.history(e.shiftKey));
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (code === 'KeyB' && !e.repeat) return done(() => this.leave());
    if (key === '?') return done(() => $('build-help').click());
    if (this.inspecting || this.card.active) return;
    if (key === '/' && !e.repeat) return done(() => (this.everything.active ? this.everything.focus() : (this.putBack(), this.front.focus())));
    if (this.everything.active) return;
    const { held, chosen, piece, starting } = this,
      button = e.target instanceof HTMLButtonElement;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE'].includes(code)) return done(() => this.nav.key(code, true));
    if (code === 'KeyM' && piece && !held && !e.repeat) return done(() => this.move(piece));
    if (code === 'KeyR' && !e.repeat) return done(() => this.turn(e.shiftKey));
    if (code === 'KeyL' && !e.repeat) return done(() => $('build-light').click());
    if (key === '0') return done(() => this.seeTable());
    if (key === 'Home' && !button) return done(() => this.seeSelection());
    if (starting.active) {
      if (key === 'Enter' && !button) return done(() => starting.put());
      if (key.startsWith('Arrow') && !button)
        return done(() => starting.step(key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0, key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0, this.mouse));
      return;
    }
    if (key === 'Enter' && held && !button) return done(() => this.put());
    if ((key === 'Delete' || key === 'Backspace') && chosen && !held && !e.repeat)
      return done(() => this.commit({ type: 'remove', id: chosen.id }));
    if (key.startsWith('Arrow') && (held || piece)) {
      // In the row of models the arrows move the focus, as anywhere else.
      if (button && !held) return;
      done(() => {
        if (!held) this.move(piece!);
        const by = (e.shiftKey ? 0.05 : isPerson(this.held!.item) ? 0.15 : 0.55) as number;
        this.nudge((key === 'ArrowRight' ? by : key === 'ArrowLeft' ? -by : 0), key === 'ArrowDown' ? by : key === 'ArrowUp' ? -by : 0);
      });
    }
  }
}
// In a saved layout or a finish, but not only among the models at hand
function usedElsewhere(model: string) {
  try {
    return Object.keys(localStorage).some((key) => !key.endsWith(modelsName('')) && localStorage.getItem(key)!.includes(JSON.stringify(model)));
  } catch {
    return false;
  }
}
const touch = () => matchMedia('(hover: none)').matches;
const nearest = (spots: readonly Spot[], { x, z }: Point) =>
  spots.reduce((best, s) => (Math.hypot(s.x - x, s.z - z) < Math.hypot(best.x - x, best.z - z) ? s : best));
