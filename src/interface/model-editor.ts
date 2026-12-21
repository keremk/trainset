import { catalog, isVehicle, isEngine } from '../railway/catalog.ts';
import { catalogChoices, catalogKey, modelDescription, modelName } from '../railway/choices.ts';
import {
  millimetres,
  copyItem,
  trainLength,
  type Copy,
  type Item,
  type Edit,
  type Workshop,
} from '../railway/layout.ts';
import { dimensions } from '../world/plots.ts';
import type { Studio } from '../render/studio.ts';
import type { Portraits } from '../render/portraits.ts';
import { FinishControls } from './finish-controls.ts';
import { sameFinish } from '../railway/finish.ts';
import { $ } from './workspace.ts';

export function choiceList(office: Workshop) {
  return [...catalogChoices(), ...office.current.variants];
}
interface Callbacks {
  redraw: () => void;
  close: (edit?: Edit) => void;
  toast: (message: string) => void;
  place: (item: Item) => void;
}

export class ModelEditor {
  private db: Workshop;
  private studio: Studio;
  private portraits: Portraits;
  private hooks: Callbacks;
  private draft!: Item;
  private start!: Item;
  private saved?: Item;
  private target?: Copy;
  private at?: number;
  private variant?: string;
  private pending?: () => void;
  private past: Item[] = [];
  private future: Item[] = [];
  private controls: FinishControls;
  private number = $<HTMLInputElement>('model-number');
  private name = $<HTMLInputElement>('variant-name');
  private save = $<HTMLDialogElement>('save-dialog');
  private discard = $<HTMLDialogElement>('discard-dialog');

  constructor(db: Workshop, studio: Studio, portraits: Portraits, hooks: Callbacks) {
    this.db = db;
    this.studio = studio;
    this.portraits = portraits;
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
    $('stay').onclick = () => this.discard.close();
    $('discard').onclick = () => {
      this.discard.close();
      this.pending?.();
    };
    const end = () => {
      this.editing = undefined;
    };
    this.controls = new FinishControls(studio, portraits, {
      change: (item, field) => this.change(item, field),
      select: () => this.tab(true),
      draw: hooks.redraw,
      end,
    });
    this.number.oninput = () => this.change({ ...this.draft, number: this.number.value }, 'number');
    this.number.onchange = end;
    $('save-variant').onclick = () => {
      this.name.value = modelName(this.draft) + ' · ' + (this.db.current.variants.length + 1);
      $('save-error').hidden = true;
      this.save.showModal();
      this.name.select();
    };
    $('close-save').onclick = () => this.save.close();
    this.save.querySelector('form')!.onsubmit = (e) => {
      e.preventDefault();
      try {
        this.db.commit({ type: 'save', item: this.draft, name: this.name.value });
        this.saved = this.draft;
        this.save.close();
        this.hooks.toast('Saved “' + this.name.value.trim() + '” to My variants');
        this.others();
      } catch (error) {
        $('save-error').textContent = (error as Error).message;
        $('save-error').hidden = false;
      }
    };
    $('forget-variant').onclick = () =>
      this.leave(() => hooks.close({ type: 'forget', id: this.variant! }));
    $('more-models').onclick = () => {
      const el = $('other-models'),
        rest = el.scrollWidth - el.scrollLeft - el.clientWidth;
      if (el.scrollWidth <= el.clientWidth + 1) {
        const all = choiceList(this.db).filter(
          (o) => catalog[o.model].kind === catalog[this.draft.model].kind,
        );
        const next =
          (all.findIndex((o) => o.id === (this.variant ?? catalogKey(this.draft))) + 1) % all.length;
        const button = Array.from(el.querySelectorAll('button')).find(
          (b) => b.dataset.entry === all[next].id,
        );
        button?.click();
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
    if ((!this.saved || !sameFinish(this.draft, this.saved)) && !sameFinish(this.draft, this.start)) {
      this.pending = action;
      this.discard.showModal();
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
      return {
        type: this.target.model === this.draft.model ? 'finish' : 'replace',
        id: this.target.id,
        item: this.draft,
      };
    }
    if (!isVehicle(this.draft.model)) return undefined;
    return { type: 'insert', at: this.at ?? this.db.current.train.length, item: this.draft };
  }

  private editing?: string;
  private change(item: Item, field?: string) {
    if (sameFinish(item, this.draft)) return;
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
    }
  }

  private update() {
    const item = this.draft;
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
    const choices = choiceList(this.db).filter(
      (o) => catalog[o.model].kind === kind && o.id !== (this.variant ?? catalogKey(this.draft)),
    );
    $('other-heading').textContent = 'Other ' + (kind === 'People' ? 'figures' : kind.toLowerCase());
    for (const other of choices) {
      const b = document.createElement('button');
      b.innerHTML = '<img alt=""><span></span>';
      b.dataset.entry = other.id;
      b.querySelector('span')!.textContent = other.name;
      b.title = other.name;
      b.onclick = () =>
        this.leave(() => {
          const target = this.db.current.train.find((c) => c.id === this.target?.id);
          this.open(other, target, this.at);
        });
      this.portraits.fill(b.querySelector('img')!, other);
      list.append(b);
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
    this.variant = item.id?.startsWith('variant-') ? item.id : undefined;
    this.start = this.draft = copyItem(item);
    this.saved = undefined;
    this.past = [];
    this.future = [];
    this.editing = undefined;
    const staticCopy = target && this.db.current.scenery.includes(target);
    if (isEngine(item.model)) target = this.db.current.train[0];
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
    const edit = this.command();
    const applying = edit?.type === 'finish';
    $('editing').textContent = !edit
      ? 'Add to my layout'
      : applying
        ? 'Editing this ' + noun
        : edit.type === 'insert'
          ? 'Add to my train'
          : 'Replace ' + (isEngine(item.model) ? 'locomotive' : modelName(target!).toLowerCase());
    $('model-name').textContent = item.name ?? modelName(item);
    $('trail').textContent =
      (staticCopy || target === item ? 'On layout' : 'Catalog') + '    /    ' + kind;
    $('number-control').hidden = !isVehicle(item.model);
    const apply = $<HTMLButtonElement>('apply-model');
    apply.textContent = !edit
      ? 'Place on layout'
      : applying
        ? 'Apply to this ' + noun
        : edit.type === 'insert'
          ? 'Add to train'
          : 'Replace ' + (isEngine(item.model) ? 'locomotive' : modelName(target!).toLowerCase());
    $('forget-variant').hidden = !this.variant;
    this.studio.open(this.draft, target?.id);
    this.controls.open(this.draft);
    const rows = [
      ['Scale', 'H0 · 1:87'],
      ['Source', 'Falkenried original'],
    ];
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
      const changed = edit && this.db.preview(edit);
      if (changed && 'length' in spec)
        rows.push(['Train after edit', millimetres(trainLength(changed.train))]);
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
      '</dl><p>Approximate dimensions. Fit with real products is unverified.</p>';
    this.tab(true);
    this.update();
    this.others();
    $('edit-fields').scrollTop = 0;
    $('orbit-surface').focus({ preventScroll: true });
  }
}
