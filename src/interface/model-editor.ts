import { catalog, isVehicle, listed, type ModelId } from '../railway/catalog.ts';
import { catalogKey, layoutChoices, modelDescription, modelName } from '../railway/choices.ts';
import {
  allCars,
  millimetres,
  copyItem,
  trainLength,
  trainOf,
  type Copy,
  type Item,
  type Edit,
  type Workshop,
} from '../railway/layout.ts';
import { creations, isCreation } from '../catalog/creations.ts';
import { setOf } from '../catalog/sets.ts';
import type { LayoutModels } from '../catalog/layout-models.ts';
import { tile, type Draw } from '../catalog/tile.ts';
import { productNote, productOf } from '../maerklin/products.ts';
import { dimensions } from '../world/plots.ts';
import { setTitle } from '../railway/projects.ts';
import type { Studio } from '../render/studio.ts';
import { FinishControls } from './finish-controls.ts';
import { sameFinish } from '../railway/finish.ts';
import { ageAll } from '../railway/stories.ts';
import { options, type UiDialogElement, type UiSelectElement } from './controls.ts';
import { $ } from './workspace.ts';

interface Callbacks {
  redraw: () => void;
  close: (edit?: Edit) => void;
  toast: (message: string) => void;
  place: (item: Item) => void;
  // How a vehicle joins the train that is being put together
  couple: (item: Item, at?: number) => Edit;
  forget: (id: string) => void;
  ready: (model: string, then: () => void) => void;
  // Under a name, in My creations. The catalog may first have to get the shape itself.
  save: (item: Item, name: string) => Promise<string>;
  // Where another shape fits in the place of this copy
  site: (item: Item, copy: Copy) => Copy['pose'];
  // The owner has changed the model here.
  changed: (item: Item) => void;
  // Hand the model over to an AI app.
  ask: (item: Item, target?: Copy) => void;
}

const escaped = (text: string) => new Option(text).innerHTML;

export class ModelEditor {
  private db: Workshop;
  private studio: Studio;
  private draw: Draw;
  private hooks: Callbacks;
  private draft!: Item;
  private start!: Item;
  private saved?: Item;
  private target?: Copy;
  private at?: number;
  private variant?: string;
  private pending?: () => void;
  // Who else on the table gets the weathering of this model
  private reach = $<UiSelectElement>('reach');
  private groups: { name: string; label: string; items: Copy[] }[] = [];
  private scope = 'one';
  private noun = '';
  private past: Item[] = [];
  private future: Item[] = [];
  private controls: FinishControls;
  private number = $<HTMLInputElement>('model-number');
  private name = $<HTMLInputElement>('variant-name');
  private save = $<UiDialogElement>('save-dialog');
  private discard = $<UiDialogElement>('discard-dialog');

  private models: LayoutModels;
  constructor(db: Workshop, models: LayoutModels, studio: Studio, draw: Draw, hooks: Callbacks) {
    this.db = db;
    this.models = models;
    this.studio = studio;
    this.draw = draw;
    this.hooks = hooks;
    $('back-to-layout').onclick = () => this.leave(() => hooks.close());
    $('finish-tab').onclick = () => this.tab(true);
    $('details-tab').onclick = () => this.tab(false);
    $('zoom-in').onclick = () => studio.zoom(0.8);
    $('zoom-out').onclick = () => studio.zoom(1.25);
    $('frame-model').onclick = () => studio.reset();
    $('spin-model').onclick = () => studio.turn();
    $('apply-model').onclick = () => {
      const command = this.command();
      if (command) hooks.close(command);
      else hooks.place(this.draft);
    };
    $('stay').onclick = () => (this.discard.open = false);
    $('discard').onclick = () => {
      this.discard.open = false;
      this.pending?.();
    };
    this.reach.addEventListener('valuechange', (e) => this.reached(String(e.detail.value)));
    const end = () => {
      this.editing = undefined;
    };
    this.controls = new FinishControls(studio, draw, {
      change: (item, field) => this.change(item, field),
      select: () => this.tab(true),
      draw: hooks.redraw,
      end,
    });
    this.number.oninput = () => this.change({ ...this.draft, number: this.number.value }, 'number');
    this.number.onchange = end;
    $('ask-model').onclick = () => hooks.ask(this.draft, this.copy);
    $('save-variant').onclick = () => {
      this.name.value = modelName(this.draft) + ' · ' + (creations.list().length + 1);
      $('save-error').hidden = true;
      this.save.open = true;
    };
    this.name.onfocus = () => this.name.select();
    this.save.querySelector('form')!.onsubmit = async (e) => {
      e.preventDefault();
      try {
        this.models.add(await hooks.save(this.draft, this.name.value));
        this.saved = this.draft;
        this.save.open = false;
        this.hooks.toast('“' + this.name.value.trim() + '” is now in My creations, for every layout');
        this.others();
      } catch (error) {
        $('save-error').textContent = (error as Error).message;
        $('save-error').hidden = false;
      }
    };
    $('forget-variant').onclick = () =>
      this.leave(() => {
        hooks.close();
        hooks.forget(this.variant!);
      });
    $('more-models').onclick = () => {
      const el = $('other-models'),
        rest = el.scrollWidth - el.scrollLeft - el.clientWidth;
      if (el.scrollWidth <= el.clientWidth + 1) {
        const all = layoutChoices(this.db, this.models).filter(
          (o) => catalog[o.model].kind === catalog[this.draft.model].kind,
        );
        const next =
          (all.findIndex((o) => o.id === (this.variant ?? catalogKey(this.draft))) + 1) % all.length;
        el.querySelector<HTMLElement>(`[data-entry="${CSS.escape(all[next].id)}"] button`)?.click();
      } else
        el.scrollTo({
          left: rest > 3 ? el.scrollLeft + el.clientWidth * 0.86 : 0,
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
    };
    $('orbit-surface').onkeydown = (event) => {
      const cam = studio.camera,
        center = studio.controls.target;
      const key = event.key;
      if (key === '+' || key === '=') studio.zoom(0.8);
      else if (key === '-') studio.zoom(1.25);
      else if (key === 'Home') studio.reset();
      else if (key.startsWith('Arrow')) {
        studio.turn(false);
        const point = cam.position.sub(center),
          axis = cam.up.clone();
        if (key === 'ArrowUp' || key === 'ArrowDown') axis.cross(point).normalize();
        point.applyAxisAngle(axis, key === 'ArrowLeft' || key === 'ArrowUp' ? -0.13 : 0.13).add(center);
        studio.controls.update();
      } else return;
      event.preventDefault();
    };
  }
  leave(action: () => void) {
    // What an AI app does here goes on without the bench, and waits for an answer.
    if (!this.asking && (!this.saved || !sameFinish(this.draft, this.saved)) && !sameFinish(this.draft, this.start)) {
      this.pending = action;
      this.discard.open = true;
    } else action();
  }
  private tab(finish: boolean) {
    $('finish-tab').setAttribute('aria-pressed', String(finish));
    $('details-tab').setAttribute('aria-pressed', String(!finish));
    $('finish-pane').hidden = !finish;
    $('details-pane').hidden = finish;
  }

  private command(): Edit | undefined {
    if (this.target) {
      const { id, model } = this.target;
      if (model !== this.draft.model) return { type: 'replace', id, item: this.draft };
      const others = this.group?.items.filter((c) => c.id !== id);
      return { type: 'finish', id, item: this.draft, ...(others ? { others: ageAll(others, this.draft) } : {}) };
    }
    if (!isVehicle(this.draft.model)) return undefined;
    return this.hooks.couple(this.draft, this.at);
  }

  // ---- With an AI app
  asking = false;
  get item() {
    return this.draft;
  }
  get copy() {
    return this.target && this.db.current.scenery.concat(allCars(this.db.current)).find((c) => c.id === this.target!.id);
  }
  // The copies that look like the one on the table that is being changed
  get alike(): Copy[] {
    const { copy } = this;
    if (!copy) return [];
    return (copy.pose || !isVehicle(copy.model) ? this.db.current.scenery.filter((c) => c.pose || c.id === copy.id) : (allCars(this.db.current) as Copy[])).filter((c) => c.model === copy.model);
  }
  remake(all = false): Edit {
    const { draft, copy } = this,
      others = all ? this.alike.filter((c) => c.id !== copy!.id) : [],
      ages = ageAll(others, draft);
    const as = (c: Copy, item: Item) => {
      const { number: _, style: __, ...rest } = copyItem(item),
        same = c.model === item.model;
      return {
        item: { ...rest, number: c === copy ? item.number : same ? c.number : item.number, ...(same && c.style ? { style: c.style } : {}) },
        ...(same || !c.pose ? {} : { pose: this.hooks.site(item, c) }),
      };
    };
    return {
      type: 'remake',
      items: Object.fromEntries([
        [copy!.id, as(copy!, draft)],
        ...others.map((c) => {
          const { wear: _, ...paint } = draft,
            wear = ages[c.id];
          return [c.id, as(c, { ...paint, ...(wear ? { wear } : {}) })];
        }),
      ]),
    };
  }
  // What the AI app has made of the model. It lights up where it's new, and undo takes it back.
  receive(item: Item, parts?: readonly string[]) {
    this.change(item);
    const { studio } = this;
    let from = 0;
    cancelAnimationFrame(this.glowing);
    const glow = (now: number) => {
      from ||= now;
      const t = Math.min(1, (now - from) / 1500);
      if (!$('model-view').hidden && studio.shows) {
        studio.finish.light(t < 1 ? Math.sin(Math.PI * Math.sqrt(t)) : 0, parts);
        studio.set(this.face(this.draft));
        this.hooks.redraw();
      }
      if (t < 1) this.glowing = requestAnimationFrame(glow);
    };
    this.glowing = requestAnimationFrame(glow);
  }
  private glowing = 0;
  // For as long as a button is held down
  compare(item?: Item) {
    const { studio, draft } = this,
      shown = item ?? draft;
    cancelAnimationFrame(this.glowing);
    if (studio.finish.base.model !== shown.model) studio.swap(shown, this.target?.id, true);
    studio.finish.light(0);
    studio.set(this.face(shown));
    this.hooks.redraw();
  }
  // With the stains that this copy has on the table
  private face(item: Item): Item {
    return this.target ? ({ ...item, id: this.target.id } as Item) : item;
  }
  saveAs() {
    $('save-variant').click();
  }

  private get group() {
    return this.groups.find((g) => g.name === this.scope);
  }
  // Whom the weathering can go to along with this model
  private gather() {
    const { target, draft } = this,
      { current } = this.db,
      { kind } = catalog[draft.model];
    this.groups = [];
    if (target && target.model === draft.model) {
      const cars = allCars(current),
        train = trainOf(current, target.id)?.cars ?? [],
        houses = current.scenery.filter((c) => catalog[c.model].kind === 'Buildings'),
        add = (name: string, label: string, items: Copy[]) => {
          if (items.length > 1 && !this.groups.some((g) => g.items.length === items.length)) this.groups.push({ name, label: `${label} · ${items.length}`, items });
        };
      if (isVehicle(draft.model)) {
        add('train', 'This whole train', train);
        add('trains', 'All trains', cars);
      } else {
        const same = current.scenery.filter((c) => c.model === draft.model);
        add('same', 'All like this one', same);
        if (kind === 'Buildings') add('kind', 'All buildings', houses);
        else add('kind', 'Everyone on the table', current.scenery.filter((c) => catalog[c.model].kind === 'People'));
      }
      if (kind !== 'People') add('all', 'All trains and buildings', [...cars, ...houses]);
    }
    this.reach.querySelector('ui-select-content')!.innerHTML = options([
      ['one', `Only this ${this.noun}`],
      ...this.groups.map((g) => [g.name, g.label] as const),
    ]);
    this.reach.value = 'one';
    $('reach-control').hidden = !this.groups.length;
    this.reached('one');
  }
  private reached(scope: string) {
    this.scope = scope;
    const { group } = this;
    $('reach-note').hidden = !group;
    if (this.groups.length) $('apply-model').textContent = group ? `Apply to ${group.items.length} models` : `Apply to this ${this.noun}`;
  }

  private editing?: string;
  private change(item: Item, field?: string) {
    if (sameFinish(item, this.draft)) return;
    this.alter(item, field);
    this.hooks.changed(item);
  }
  private alter(item: Item, field?: string) {
    if (!field || this.editing !== field) this.past.push(this.draft);
    this.editing = field;
    this.draft = item;
    this.future = [];
    this.update();
  }
  step(redo: boolean) {
    const from = redo ? this.future : this.past,
      to = redo ? this.past : this.future;
    const change = from.pop();
    if (change) {
      to.push(this.draft);
      this.editing = undefined;
      this.draft = change;
      this.update();
      this.hooks.changed(change);
    }
  }

  // An AI app can give the model another shape. Undo then brings the earlier one back.
  private shape?: ModelId;
  private update() {
    const item = this.draft;
    if (this.shape !== item.model) {
      this.shape = item.model;
      this.studio.swap(item, this.target?.id);
      this.controls.open(item, this.target?.id);
      $('model-name').textContent = modelName(item);
      $('number-control').hidden = !isVehicle(item.model) || listed.has(item.model);
      this.gather();
      this.about();
    }
    $<HTMLButtonElement>('undo').disabled = !this.past.length;
    $<HTMLButtonElement>('redo').disabled = !this.future.length;
    $('reference').textContent = (item.number ? 'No. ' + item.number + '  ·  ' : '') + 'H0';
    if (this.number.value !== item.number) this.number.value = item.number;
    this.controls.sync(item);
  }

  private others() {
    const list = $('other-models'),
      kind = catalog[this.draft.model].kind;
    list.replaceChildren();
    const choices = layoutChoices(this.db, this.models).filter(
      (o) => catalog[o.model].kind === kind && o.id !== (this.variant ?? catalogKey(this.draft)),
    );
    $('other-heading').textContent = 'Other ' + (kind === 'People' ? 'figures' : kind.toLowerCase());
    for (const other of choices) {
      const t = tile(other, 78, this.draw);
      t.querySelector('button')!.onclick = () =>
        this.leave(() => {
          const target = allCars(this.db.current).find((c) => c.id === this.target?.id);
          this.hooks.ready(other.model, () => this.open(other, target, this.at));
        });
      list.append(t);
    }
    list.scrollLeft = 0;
    this.resize();
  }
  resize() {
    const list = $('other-models');
    const next = $('more-models');
    next.style.visibility = list.childElementCount ? 'visible' : 'hidden';
    next.title = list.scrollWidth > list.clientWidth + 1 ? 'Browse more models' : 'Inspect next model';
    next.setAttribute('aria-label', next.title);
  }

  open(item: Item & { id?: string; name?: string }, target?: Copy, at?: number) {
    const spec = catalog[item.model];
    this.at = at;
    this.variant = item.id && isCreation(item.id) ? item.id : undefined;
    this.start = this.draft = copyItem(item);
    this.saved = undefined;
    this.past = [];
    this.future = [];
    this.editing = undefined;
    const staticCopy = target && this.db.current.scenery.includes(target);
    this.target = target;
    const kind = spec.kind;
    const noun =
      kind === 'Locomotives'
        ? 'engine'
        : kind === 'People'
          ? 'figure'
          : kind === 'Buildings'
            ? 'building'
            : item.model === 'coach'
              ? 'coach'
              : 'wagon';
    this.noun = noun;
    this.groups = [];
    // With an AI app there are other buttons, and it may have made another shape.
    const edit = this.asking && target ? ({ type: 'finish', id: target.id, item: this.draft } as const) : this.command();
    const applying = edit?.type === 'finish';
    $('editing').textContent = !edit
      ? 'Paint this model'
      : applying
        ? 'Editing this ' + noun
        : edit.type === 'insert'
          ? 'Paint this model'
          : 'Replace ' + modelName(target!);
    $('model-name').textContent = item.name ?? modelName(item);
    // Models from files have no plate for a number of your own.
    $('number-control').hidden = !isVehicle(item.model) || listed.has(item.model);
    const apply = $<HTMLButtonElement>('apply-model');
    apply.textContent = !edit
      ? 'Place on the layout'
      : applying
        ? 'Apply to this ' + noun
        : edit.type === 'insert'
          ? 'Add to the train'
          : 'Replace ' + modelName(target!);
    $('forget-variant').hidden = !this.variant;
    $('trail').textContent = (staticCopy ? 'On the table' : target && target.id === item.id ? 'In the train' : 'Your models') + '    /    ' + kind;
    this.shape = item.model;
    this.studio.open(this.draft, target?.id);
    this.controls.open(this.draft, target?.id);
    this.gather();
    this.about();
    this.tab(true);
    this.update();
    this.others();
    $('edit-fields').scrollTop = 0;
    $('orbit-surface').focus({ preventScroll: true });
  }
  // Its size, and whether it fits where it should go
  private about() {
    const { draft: item, target } = this,
      spec = catalog[item.model],
      apply = $<HTMLButtonElement>('apply-model'),
      rows = [
      ['Scale', 'H0 · 1:87'],
      ['From', escaped(setTitle(setOf(item.model)))],
    ];
    const product = productOf(item.model);
    if (product)
      rows.push(['Article', product.article], ['Railway', product.railway], ['Era', product.era]);
    if ('length' in spec)
      rows.splice(
        1,
        0,
        ['Length', millimetres(spec.length)],
        ['Wheelbase', millimetres(spec.wheelbase)],
        ['Gauge', '16.5 mm'],
      );
    else {
      const [width, depth] = dimensions(item.model);
      rows.splice(1, 0, ['Footprint', millimetres(width) + ' × ' + millimetres(depth)]);
    }
    apply.disabled = false;
    $('edit-warning').hidden = true;
    try {
      const edit = this.asking && target ? this.remake() : this.command(),
        changed = edit && this.db.preview(edit),
        train = changed && (edit.type === 'insert' ? changed.trains.find((t) => t.id === edit.train) : trainOf(changed, target?.id ?? ''));
      if (train) rows.push(['Train after edit', millimetres(trainLength(train.cars))]);
    } catch (error) {
      $('edit-warning').hidden = false;
      $('edit-warning').textContent = (error as Error).message;
      apply.disabled = true;
    }
    $('details-pane').innerHTML =
      '<p>' +
      modelDescription(item) +
      '</p><dl>' +
      rows.map(([a, b]) => '<div><dt>' + a + '</dt><dd>' + b + '</dd></div>').join('') +
      '</dl>' +
      (product ? productNote(product) : '<p>Approximate dimensions. Fit with real products is unverified.</p>');
  }
}
