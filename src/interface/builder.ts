// Build: the table in full view, and the models for this layout in front of it. A drag always looks
// around. A click chooses what stands on the table, or puts down the model in the hand.
import { Matrix4, type Scene, type WebGLRenderer } from 'three';
import { track } from '../analytics/analytics.ts';
import { ensure, isReady } from '../catalog/bodies.ts';
import { ModelCard, type Action } from '../catalog/card.ts';
import { LayoutModels, modelsName } from '../catalog/layout-models.ts';
import { drafted, setOf } from '../catalog/sets.ts';
import type { CatalogOverlay } from '../catalog/overlay.ts';
import { isEngine, isVehicle, type Category } from '../railway/catalog.ts';
import { choiceList, layoutChoices, modelName, type Choice } from '../railway/choices.ts';
import type { Copy, Edit, Item, Layout, Workshop } from '../railway/layout.ts';
import type { Point } from '../railway/line.ts';
import { activeProject, firstBuilding, projects } from '../railway/projects.ts';
import type { Navigation } from '../render/navigation.ts';
import { isPerson, type Spot } from '../render/open-ground.ts';
import { Portraits } from '../render/portraits.ts';
import { Stage, type Free } from '../render/stage.ts';
import { Studio } from '../render/studio.ts';
import type { ModelLibrary } from '../vehicles/library.ts';
import type { Train } from '../vehicles/train.ts';
import { dimensions, type Plots, type Survey } from '../world/plots.ts';
import { keyboardTaken, type UiDialogElement } from './controls.ts';
import { Everything } from './everything.ts';
import { Front, kindOf, phone } from './front.ts';
import { picture, scaleOf } from '../catalog/tile.ts';
import { icon, type Icon } from './icons.ts';
import { connectBrand } from './layouts.ts';
import { ModelEditor } from './model-editor.ts';
import { $, workspace } from './workspace.ts';

interface Actions {
  resize: () => void;
  run: (selected: string, playing: boolean) => void;
  track: () => void;
  show: (layout: Layout, invalid?: string) => void;
  // Draw the table again, with new shadows if something moved
  redraw: (shadows?: boolean) => void;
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
    train: Train,
    library: ModelLibrary,
    plots: Plots,
    hooks: Actions,
  ) {
    this.db = db;
    this.hooks = hooks;
    this.nav = nav;
    this.plots = plots;
    this.canvas = renderer.domElement;
    const id = activeProject(new URLSearchParams(location.search));
    this.title = projects[id].title;
    const { draw } = (this.portraits = new Portraits(renderer, library));
    let storage: Storage | undefined;
    try {
      storage = localStorage;
    } catch {
      /* private mode */
    }
    const models = (this.models = new LayoutModels(db.rules.key, db.rules.set, storage));
    models.count(db.current);
    this.stage = new Stage(scene, this.canvas, nav, train, library, plots);
    this.studio = new Studio($('orbit-surface'), library, scene.environment, projects[id].bench);
    const catalog = (kind?: Category, text?: string) => void this.openCatalog(kind, text);
    this.front = new Front(this.title, draw, {
      choices: () => layoutChoices(db, models),
      train: () => db.current.train,
      chosen: () => this.selected,
      take: (choice, e, pulled) => this.take(choice, e, pulled),
      couple: (choice, at) => this.couple(choice, at),
      move: (car, to) => this.commit({ type: 'move', id: car.id, to }),
      select: (car) => this.select(this.selected === car ? undefined : car, true),
      look: (choice) => this.look(choice),
      everything: () => this.showEverything(true),
      catalog,
      changed: () => this.settle(),
    });
    this.everything = new Everything(draw, {
      choices: () => layoutChoices(db, models),
      fresh: (choice) => this.front.isFresh(choice.id),
      look: (choice) => this.look(choice),
      catalog,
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
      redraw: hooks.redraw,
      toast: (s) => this.say(s),
      ready: (model, then) => this.ready(model, then),
    });
    this.ghost.className = 'ghost';
    document.body.append(this.ghost);
    // Models of the owner's other layouts can arrive while this page is open.
    window.addEventListener('catalogchange', () => this.active && !this.inspecting && this.redrawModels());
    // The catalog page can add models from another tab.
    window.addEventListener('storage', (e) => {
      if (e.key !== null && e.key !== modelsName(db.rules.key)) return;
      models.read();
      if (this.active) this.redrawModels();
      void this.overlay?.then((o) => o.update());
    });
    $('run-tab').onclick = () => this.leave();
    $('play-tab').onclick = () => this.leave(true);
    $('build-tab').onclick = () => (this.inspecting ? this.editor.leave(() => this.exitViewer()) : this.back());
    $('open-catalog').onclick = () => this.beforeSwitch(() => catalog());
    $('build-light').onclick = () => {
      $('daylight').click();
      this.light();
    };
    $('whole-table').onclick = () => this.seeTable();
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
      () => this.beforeSwitch(() => catalog()),
    );
  }

  // ---- Coming and going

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
      const chosen = this.selected ?? this.db.current.train[0].id;
      this.showEverything(false);
      this.select();
      this.hover();
      this.root.hidden = true;
      this.canvas.classList.remove('building');
      this.stage.mark();
      this.hooks.run(chosen, playing);
    });
  }
  // One step back, whatever is open
  private back() {
    if (this.card.active) this.card.close();
    else if (this.held) this.putBack();
    else if (this.everything.active) this.showEverything(false);
    else if (this.front.searching) this.front.clear();
    else if (this.selected) this.select();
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
      below = Math.max(0, tools.bottom - this.window.getBoundingClientRect().top);
    return { left: 0, right, top: below + 8, bottom: Math.max(h - front, h * 0.5) };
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
  private gone?: Copy;
  private take(choice: Choice, e?: MouseEvent, pulled = false) {
    if (e) this.pointer = { x: e.clientX, y: e.clientY, down: pulled };
    this.ready(choice.model, () => {
      const hand = e instanceof PointerEvent && e.pointerType !== 'touch' && !!(e.detail || pulled);
      this.hold({ item: { ...choice, id: preview }, name: choice.name, yaw: this.gone && kindOf(this.gone) === kindOf(choice) ? this.gone.pose!.yaw : 0, drag: pulled && this.pointer?.down ? 'pull' : undefined, keys: e && !e.detail && !pulled ? (this.mouse ?? true) : undefined });
      if ((hand || pulled) && this.pointer) this.follow(this.pointer.x, this.pointer.y);
    });
  }
  private hold(held: Held) {
    this.putBack(true);
    const { moving } = held;
    this.held = held;
    this.stage.mark();
    this.stage.hold(held.item);
    if (moving) this.hooks.show({ ...this.db.current, scenery: this.others });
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
    if (!held) return;
    this.release();
    if (held.moving) {
      this.hooks.show(this.db.current);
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
      { held, piece } = this;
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
      const { held } = this;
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
      this.hover(this.over && !this.busy && !this.held && this.mouse ? this.stage.hit(this.mouse.x, this.mouse.y) : undefined);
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
    const { scenery, train } = this.db.current;
    return id === undefined ? undefined : (scenery.find((c) => c.id === id && c.pose) ?? train.find((c) => c.id === id));
  }
  private get piece() {
    return this.db.current.scenery.find((c) => c.id === this.selected && c.pose);
  }
  private get chosen(): Copy | undefined {
    return this.find(this.selected);
  }
  private nameOf(item: Item) {
    return modelName(item);
  }
  private select(id?: string, front = false) {
    const was = this.selected;
    this.selected = id;
    this.inFront = front;
    if (was !== id && !this.held) this.say();
    if (id !== undefined && id === this.pointed) this.hover();
    this.showTag();
    if (was !== id) this.front.choose(id);
    this.hooks.redraw(false);
  }
  private showTag() {
    const { tag, chosen, handle, piece } = this;
    if (!this.held) this.stage.mark(chosen);
    handle.hidden = !piece || !!this.held;
    tag.hidden = !chosen || !!this.held;
    if (tag.hidden) return;
    const item = chosen!,
      train = this.db.current.train,
      i = train.findIndex((c) => c.id === item.id);
    type Tag = { label: string; word?: string; image?: Icon; run: (e: MouseEvent) => void; main?: boolean; off?: boolean; spare?: boolean };
    const paint: Tag = { label: 'Paint', word: 'Paint', run: () => this.inspect(item, item) },
      off: Tag = { label: 'Take off', word: 'Take off', run: () => this.commit({ type: 'remove', id: item.id }) };
    const tools: Tag[] = item.pose
      ? [
          { label: 'Move (M)', word: 'Move', main: true, run: (e) => this.move(item, e) },
          { label: 'Turn it left (R)', image: 'left', run: () => this.turn() },
          { label: 'Turn it right (Shift + R)', image: 'right', spare: true, run: () => this.turn(true) },
          paint,
          off,
        ]
      : i > 0
        ? [
            paint,
            { label: 'Move forward in the train', image: 'back', off: i === 1, run: () => this.commit({ type: 'move', id: item.id, to: i - 1 }) },
            { label: 'Move back in the train', image: 'forward', off: i === train.length - 1, run: () => this.commit({ type: 'move', id: item.id, to: i + 1 }) },
            off,
          ]
        : [paint];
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
        if (word) b.textContent = word;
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

  // ---- The train

  private couple(choice: Choice, at = this.db.current.train.length) {
    if (!isVehicle(choice.model)) return;
    this.ready(choice.model, () => {
      const { train } = this.db.current,
        engine = isEngine(choice.model);
      this.showEverything(false);
      const done = this.commit(engine ? { type: 'replace', id: train[0].id, item: choice } : { type: 'insert', at, item: choice }, true);
      if (!done) return;
      if (this.front.kind !== 'Trains' || this.front.searching) this.front.show('Trains');
      this.say(choice.name + (engine ? ' pulls the train' : ' joined the train'));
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
      own = choice.id.startsWith('variant-') || models.has(choice.id),
      foreign = own && !choice.id.startsWith('variant-') && setOf(choice.model) !== drafted;
    return [
      {
        label: isVehicle(choice.model) ? (isEngine(choice.model) ? 'Let it pull the train' : 'Add to the train') : 'Place on the layout',
        main: true,
        run: () => {
          this.card.close();
          this.showEverything(false);
          models.add(choice.id);
          this.front.show(kindOf(choice));
          this.bring(choice);
        },
      },
      { label: 'Paint', run: () => (this.card.close(), this.inspect(choice)) },
      ...(choice.id.startsWith('variant-')
        ? [{ label: 'Delete this painted model', quiet: true, run: () => (this.card.close(), this.commit({ type: 'forget', id: choice.id })) }]
        : foreign && !models.copies(choice.id)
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
    ];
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
            label: isVehicle(choice.model) ? (isEngine(choice.model) ? 'Let it pull the train' : 'Add to the train') : 'Place on the layout',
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
    this.ready(item.model, () => this.view(item, target));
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
    this.refresh();
    if (cmd) this.commit(cmd);
    this.canvas.focus({ preventScroll: true });
  }

  // ---- Changes

  private commit(cmd: Edit, quiet = false) {
    const before = this.db.current;
    try {
      this.db.commit(cmd);
    } catch (error) {
      this.hooks.show(this.db.current);
      this.refresh();
      this.say((error as Error).message);
      return false;
    }
    this.stock();
    const layout = this.db.current;
    this.gone = cmd.type === 'remove' ? before.scenery.find((c) => c.id === cmd.id && c.pose) : undefined;
    track('layout_edited', { what: cmd.type });
    const inFront = this.front.kind === 'Trains' && this.inFront;
    if (cmd.type === 'place') this.selected = layout.scenery.at(-1)!.id;
    else if (cmd.type === 'remove' || cmd.type === 'reset') this.selected = undefined;
    else if (cmd.type === 'insert' && !quiet) this.selected = layout.train[cmd.at].id;
    else if (cmd.type === 'relocate' || cmd.type === 'finish' || cmd.type === 'move') this.selected = cmd.id;
    this.inFront = inFront && !!this.selected && layout.train.some((c) => c.id === this.selected);
    this.hooks.show(layout);
    this.refresh();
    if (quiet) return true;
    const name = (id: string) => {
      const item = [...before.scenery, ...before.train].find((c) => c.id === id);
      return item ? this.nameOf(item) : 'It';
    };
    if (cmd.type === 'remove') this.say(`${name(cmd.id)} is off the ${before.train.some((c) => c.id === cmd.id) ? 'train' : 'table'}`, [{ label: 'Undo', run: () => this.history(false) }], 5200);
    else if (cmd.type === 'finish') this.say('New paint is on');
    else if (cmd.type === 'replace') this.say(`${name(cmd.id)} was replaced`);
    else if (cmd.type === 'forget') this.say('The painted model was deleted');
    else if (cmd.type === 'reset') this.say('The layout is as it came');
    return true;
  }
  private history(redo: boolean) {
    if (this.inspecting) return this.editor.step(redo);
    this.putBack(true);
    if (redo ? !this.db.canRedo : !this.db.canUndo) return;
    const before = this.db.current.scenery;
    this.gone = undefined;
    if (redo) this.db.redo();
    else this.db.undo();
    this.stock();
    const layout = this.db.current;
    this.hooks.show(layout);
    // An undone move or a restored piece is chosen, even after a deletion.
    const changed = layout.scenery.filter((s) => s.pose && !before.includes(s));
    if (changed.length === 1) this.selected = changed[0].id;
    if (![...layout.scenery, ...layout.train].some((c) => c.id === this.selected)) this.selected = undefined;
    this.refresh();
    this.say(redo ? 'Done again' : 'Undone');
  }
  private refresh() {
    this.hover();
    this.front.draw(true);
    if (this.everything.active) this.everything.draw();
    this.showTag();
    $<HTMLButtonElement>('undo').disabled = !this.db.canUndo;
    $<HTMLButtonElement>('redo').disabled = !this.db.canRedo;
    this.warning();
    this.hooks.redraw();
  }

  // ---- Words

  private hush = 0;
  private say(text = '', acts: readonly Act[] = [], time = acts.length ? 0 : 2600) {
    const el = $('say');
    window.clearTimeout(this.hush);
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
    if (time) this.hush = window.setTimeout(() => (el.hidden = true), time);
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
    const { held, chosen, piece } = this,
      button = e.target instanceof HTMLButtonElement;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE'].includes(code)) return done(() => this.nav.key(code, true));
    if (code === 'KeyM' && piece && !held && !e.repeat) return done(() => this.move(piece));
    if (code === 'KeyR' && !e.repeat) return done(() => this.turn(e.shiftKey));
    if (code === 'KeyL' && !e.repeat) return done(() => $('build-light').click());
    if (key === '0') return done(() => this.seeTable());
    if (key === 'Home' && !button) return done(() => this.seeSelection());
    if (key === 'Enter' && held && !button) return done(() => this.put());
    if ((key === 'Delete' || key === 'Backspace') && chosen && !held && !e.repeat)
      return chosen.pose || this.db.current.train[0] !== chosen ? done(() => this.commit({ type: 'remove', id: chosen.id })) : undefined;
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
const touch = () => matchMedia('(hover: none)').matches;
const nearest = (spots: readonly Spot[], { x, z }: Point) =>
  spots.reduce((best, s) => (Math.hypot(s.x - x, s.z - z) < Math.hypot(best.x - x, best.z - z) ? s : best));
