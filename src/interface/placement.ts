import { firstBuilding } from '../railway/projects.ts';
import type * as T from 'three';
import { catalog, isScenery, type Category } from '../railway/catalog.ts';
import { original, type Workshop, type Item, type Copy, type Edit } from '../railway/layout.ts';
import type { Point } from '../railway/line.ts';
import { type Plots, type Survey } from '../world/plots.ts';
import type { Navigation } from '../render/navigation.ts';
import type { ModelLibrary } from '../vehicles/library.ts';
import type { Portraits } from '../render/portraits.ts';
import { PlacementView } from '../render/placement.ts';
import { modelName, type Choice } from '../railway/choices.ts';
import { SceneryShelf } from './scenery-shelf.ts';
import { siteGestures } from './site-gestures.ts';
import { $ } from './workspace.ts';
import { icon } from './icons.ts';

const draftId = 'preview';
const turn = Math.PI / 12;
const angle = (yaw: number) => Math.atan2(Math.sin(yaw), Math.cos(yaw));
interface Hooks {
  enter: () => void;
  exit: (id?: string, category?: Category) => void;
  commit: (command: Edit) => void;
  edit: (item: Copy) => void;
  show: (items: Copy[], invalid?: string) => void;
  redraw: () => void;
  canDrop: () => boolean;
}

export class Placement {
  private db: Workshop;
  private plots: Plots;
  private view: PlacementView;
  private shelf: SceneryShelf;
  private controls = $('plot-toolbar');
  private root = $('workshop');
  private handle = $('rotation-handle');
  private hooks: Hooks;
  private current?: Copy;
  private draft?: Copy;
  private dragged?: Choice;
  private problem = '';
  private choice?: string;
  private nav: Navigation;
  private normalId?: string;
  private cameraMode: 'overview' | 'model' | 'station' = 'model';
  private aspect = 0;
  private canvas: HTMLCanvasElement;
  private get shown() {
    return this.draft ?? this.current;
  }
  get active() {
    return !$('place-view').hidden;
  }
  get previewing() {
    return !!this.draft;
  }
  get selectedId() {
    return this.current?.id;
  }
  private get enabled() {
    return this.active && !this.root.classList.contains('viewing');
  }

  constructor(
    db: Workshop,
    plots: Plots,
    scene: T.Scene,
    canvas: HTMLCanvasElement,
    nav: Navigation,
    library: ModelLibrary,
    portraits: Portraits,
    hooks: Hooks,
  ) {
    this.db = db;
    this.plots = plots;
    this.canvas = canvas;
    this.nav = nav;
    this.hooks = hooks;
    const view = (this.view = new PlacementView(scene, canvas, nav, library, plots));
    this.shelf = new SceneryShelf(db, portraits, {
      choose: (item) => this.add(item),
      navigate: (kind) => this.close(kind),
      resize: () => hooks.redraw(),
      drag: (node, choice) => this.draggable(node, choice),
    });
    siteGestures(canvas, view, {
      active: () => this.enabled,
      draft: () => this.draft,
      selected: () => this.current,
      move: (x, z, yaw) => this.move(x, z, yaw),
      pick: (id) => this.select(id),
      begin: (id) => {
        if (this.draft?.id === id) return;
        this.select(id);
        this.beginMove();
      },
      rotate: (back) => this.rotate(back),
    });
    canvas.addEventListener('dragover', (e) => {
      if (!this.dragged || !hooks.canDrop()) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    });
    canvas.addEventListener('drop', (e) => {
      if (!this.dragged || !hooks.canDrop()) return;
      e.preventDefault();
      const p = view.point(e.clientX, e.clientY);
      if (p) this.add(this.dragged, p);
      this.dragged = undefined;
    });
    document.addEventListener('dragend', () => {
      this.dragged = undefined;
    });
    $('enter-placement').onclick = () => this.add(original(firstBuilding(this.db.rules)));
    $('exit-placement').onclick = () => this.close();
    $('overview').onclick = () => {
      this.frame(true);
      this.focus();
    };
    $('focus-site').onclick = () => {
      this.frame();
      this.focus();
    };
    $('find-space').onclick = () => {
      const c = this.draft;
      if (!c?.pose) return;
      const result = this.plots.suggest(
        c,
        this.db.current.scenery.filter((s) => s.id !== c.id),
        c.pose,
        c.pose.yaw,
      );
      if (result.issue) {
        $('plot-problem').textContent = 'No clear spot found';
        return;
      }
      this.stage(result);
      if (!this.view.fits(this.controls, this.shelf.root)) this.frame();
      this.focus();
    };
    $('turn-site').onclick = (e) => this.rotate(e.shiftKey);
    $('move-site').onclick = () => this.beginMove();
    $('cancel-site').onclick = () => this.cancel();
    $('accept-site').onclick = () => this.accept();
    $('edit-site').onclick = () => {
      if (this.current) hooks.edit(this.current);
    };
    $('duplicate-site').onclick = () => {
      if (this.current) this.duplicate(this.current);
    };
    $('remove-site').onclick = () => this.remove();
    $('place-light').onclick = () => {
      $('daylight').click();
      this.light();
    };
    $('turn-site').title = 'Rotate 15° (R) · Shift to reverse';
    this.handle.title = 'Drag to rotate, or click for 15°';
    $('focus-site').title = 'Focus on selection (Home)';
    $('overview').title = 'View whole layout (0)';
  }

  draggable(node: HTMLElement, choice: Choice) {
    node.draggable = true;
    node.ondragstart = (e) => {
      if (!e.dataTransfer) return;
      this.dragged = choice;
      e.dataTransfer.effectAllowed = 'copy';
      e.dataTransfer.setData('text/plain', choice.name);
    };
  }
  private light() {
    const button = $('place-light');
    button.title = $('daylight').title;
    button.setAttribute('aria-label', button.title);
    button.innerHTML = $('daylight').innerHTML;
  }
  private open(item: Copy) {
    if (this.active) return;
    this.view.save();
    this.aspect = 0;
    $('place-view').hidden = false;
    $('board-view').hidden = true;
    this.root.classList.add('placing');
    $('build-tab').innerHTML = icon('tools') + 'Build';
    this.light();
    this.hooks.enter();
    this.shelf.open(item);
  }
  private frame(wide = false, station = false) {
    this.cameraMode = wide ? 'overview' : station ? 'station' : 'model';
    this.aspect = this.nav.camera.aspect;
    this.view.frame(this.shown, wide, station);
    this.hooks.redraw();
  }
  private focus() {
    this.canvas.focus({ preventScroll: true });
  }
  add(item: Item & { id?: string }, spot?: Point, copy?: Copy) {
    if (!isScenery(item.model)) return;
    const wasOpen = this.active;
    const before = this.shown;
    const old = before?.pose;
    const sameKind = before && catalog[before.model].kind === catalog[item.model].kind;
    const near = copy?.pose ?? (sameKind ? old : undefined);
    const yaw = near?.yaw ?? 0;
    const preview = { ...item, id: draftId };
    const result = spot
      ? this.plots.inspect(item, this.db.current.scenery, spot.x, spot.z, 0)
      : this.plots.suggest(item, this.db.current.scenery, near, yaw);
    this.open(preview);
    this.choice = item.id?.startsWith('variant-') ? item.id : undefined;
    this.draft = preview;
    this.stage(result);
    const fit = this.view.fits(this.controls, this.shelf.root);
    const changeScale = before ? !sameKind : catalog[item.model].kind === 'People';
    if (!wasOpen || (!spot && this.cameraMode !== 'overview' && (!fit || changeScale)))
      this.frame(false, !wasOpen && !spot && !copy);
    this.focus();
  }
  duplicate(item: Copy) {
    this.current = item;
    this.add(item, undefined, item);
  }
  start(item: Copy, rotate = false) {
    if (!item.pose) return;
    this.open(item);
    this.current = item;
    this.beginMove();
    if (rotate) this.rotate(false);
    this.frame();
  }
  private beginMove() {
    if (!this.current?.pose) return;
    this.draft = { ...this.current };
    this.choice = undefined;
    this.problem = '';
    this.refresh();
    this.focus();
  }
  private select(id?: string) {
    this.draft = undefined;
    this.problem = '';
    this.choice = undefined;
    this.current = this.db.current.scenery.find((c) => c.id === id && c.pose);
    if (this.current) this.normalId = this.current.id;
    this.refresh();
  }
  private stage(result: Survey) {
    if (!this.draft) return;
    this.problem = result.issue;
    this.draft = { ...this.draft, pose: result.pose };
    const { scenery } = this.db.current;
    const preview = this.draft;
    this.hooks.show(
      preview.id === draftId
        ? [...scenery, preview]
        : scenery.map((c) => (c.id === preview.id ? preview : c)),
      this.problem ? preview.id : undefined,
    );
    this.refresh();
  }
  private move(x: number, z: number, yaw: number) {
    const c = this.draft;
    if (!c) return;
    this.stage(this.plots.inspect(c, this.db.current.scenery, x, z, angle(yaw), c.id));
  }
  private rotate(backwards: boolean) {
    const immediate = !this.draft;
    if (immediate) this.beginMove();
    const p = this.draft?.pose;
    if (!p) return;
    this.move(p.x, p.z, p.yaw + (backwards ? -turn : turn));
    if (immediate && !this.problem) this.accept();
    this.focus();
  }
  private accept() {
    if (!this.draft?.pose || this.problem) return;
    const pose = this.draft.pose;
    if (this.draft.id === draftId) this.hooks.commit({ type: 'place', item: this.draft, pose });
    else if (this.current?.pose === pose) this.cancel();
    else this.hooks.commit({ type: 'relocate', id: this.draft.id, pose });
    this.focus();
  }
  private remove() {
    if (this.draft) this.cancel();
    else if (this.current) this.hooks.commit({ type: 'remove', id: this.current.id });
  }
  cancel() {
    const previous = this.draft ? this.current?.id : undefined;
    if (this.draft) this.hooks.show(this.db.current.scenery);
    this.select(previous);
    this.focus();
  }
  close(category?: Category) {
    if (!this.active) return;
    if (this.draft) this.hooks.show(this.db.current.scenery);
    const id = this.current?.id ?? this.normalId;
    this.current = this.draft = undefined;
    this.choice = this.normalId = undefined;
    this.problem = '';
    this.view.show();
    $('place-view').hidden = true;
    $('board-view').hidden = false;
    this.root.classList.remove('placing');
    this.canvas.classList.remove('positioning', 'carrying');
    $('build-tab').innerHTML = icon('build') + 'Build';
    this.view.restore();
    this.hooks.exit(id, category);
    this.focus();
  }

  // Reconcile after a confirmed edit, undo, redo or a return from the inspector.
  sync(id?: string) {
    this.shelf.draw();
    this.select(id);
  }

  private refresh() {
    const item = this.shown;
    const pending = !!this.draft;
    if (pending) $('builder-toast').hidden = true;
    this.shelf.mark(item, this.choice);
    this.view.show(item, !!this.problem);
    this.handle.hidden = this.controls.hidden = !item;
    $('focus-site').hidden = !item;
    this.canvas.classList.toggle('positioning', pending);
    this.hooks.redraw();
    $('place-hint').textContent = !item
      ? 'Choose a model below or select one on the layout'
      : pending
        ? 'Drag the model or tap a spot'
        : 'Drag to move';
    if (!item) return;
    const name = this.db.current.variants.find((v) => v.id === this.choice)?.name ?? modelName(item);
    $('plot-name').textContent = name;
    this.controls.classList.toggle('preview', pending);
    this.controls.classList.toggle('blocked', !!this.problem);
    for (const id of ['move-site', 'edit-site', 'duplicate-site', 'remove-site']) $(id).hidden = pending;
    const apply = $<HTMLButtonElement>('accept-site');
    apply.hidden = !pending;
    apply.disabled = !!this.problem;
    apply.textContent = this.draft?.id === draftId ? 'Place' : 'Apply';
    apply.title = apply.textContent + ' (Enter)';
    apply.setAttribute('aria-label', apply.textContent);
    $('cancel-site').title = pending ? 'Cancel placement' : 'Deselect';
    $('cancel-site').setAttribute('aria-label', $('cancel-site').title);
    $('plot-warning').hidden = !this.problem;
    $('plot-problem').textContent = this.problem;
    $('place-status').textContent =
      name +
      (pending ? ', preview. Use arrow keys to move, R to turn, Enter to confirm.' : ', selected');
    this.update();
  }
  update() {
    if (this.enabled)
      this.view.position(this.controls, this.handle, this.shelf.root, this.cameraMode === 'overview');
  }
  resize() {
    this.shelf.resize();
    if (
      this.enabled &&
      this.aspect &&
      !this.nav.cameraAdjusted &&
      Math.abs(this.nav.camera.aspect - this.aspect) > 0.01
    )
      this.frame(this.cameraMode === 'overview', this.cameraMode === 'station');
    this.update();
  }
  key(e: KeyboardEvent) {
    const k = e.key;
    if (k === 'Escape') {
      if (!$('plot-filter').hidden) this.shelf.filter(false);
      else if (this.draft) this.cancel();
      else this.close();
    } else if (e.target instanceof HTMLInputElement) return;
    else if (k === '/' && !e.repeat) this.shelf.filter(true);
    else if (e.code === 'KeyR') this.rotate(e.shiftKey);
    else if (e.code === 'KeyL' && !e.repeat) $('place-light').click();
    else if (k === 'Home') this.frame();
    else if (k === '0') this.frame(true);
    else if (k === 'Enter' && this.draft && !(e.target instanceof HTMLButtonElement)) this.accept();
    else if ((k === 'Delete' || k === 'Backspace') && !e.repeat) this.remove();
    else if (k.startsWith('Arrow') && this.shown?.pose) {
      if (!this.draft) this.beginMove();
      const p = this.draft!.pose!;
      const camera = this.nav.camera.matrixWorld.elements;
      const a = Math.atan2(-camera[2], camera[0]);
      const step = e.shiftKey ? 0.05 : catalog[this.draft!.model].kind === 'People' ? 0.15 : 0.55;
      const u = (k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0) * step;
      const v = (k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0) * step;
      this.move(p.x + u * Math.cos(a) + v * Math.sin(a), p.z - u * Math.sin(a) + v * Math.cos(a), p.yaw);
    } else return;
    e.preventDefault();
  }
}
