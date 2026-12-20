import { catalog, isVehicle, isEngine, modelIds } from '../railway/catalog.ts';
import {
  millimetres,
  original,
  trainLength,
  type Copy,
  type Item,
  type Edit,
  type Workshop,
} from '../railway/layout.ts';
import { dimensions } from '../world/plots.ts';
import type { Studio } from '../render/studio.ts';
import type { Portraits } from '../render/portraits.ts';
import { icon } from './icons.ts';
import { $ } from './workspace.ts';

const swatches = {
  black: [0x242522, 'Coal black'],
  green: [0x21432d, 'Forest green'],
  wine: [0x78292c, 'Burgundy'],
  navy: [0x203d59, 'Railway blue'],
  cream: [0xe6d6ad, 'Cream'],
  oxide: [0x9b3b22, 'Oxide red'],
  ochre: [0xcc9034, 'Ochre'],
  sage: [0x77836a, 'Sage'],
  stone: [0xb19d83, 'Sandstone'],
} as const;
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
export const modelName = (item: Item) => catalog[item.model].name;
export function choiceList(office: Workshop) {
  return [
    ...modelIds.map((model) => ({ ...original(model), name: catalog[model].name, id: model })),
    ...office.current.variants,
  ];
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
  private saved = '';
  private target?: Copy;
  private at?: number;
  private variant?: string;
  private pending?: () => void;
  private past: Item[] = [];
  private future: Item[] = [];
  private weather = $<HTMLInputElement>('weather');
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
    this.weather.oninput = () => this.change({ weather: +this.weather.value }, true);
    this.number.oninput = () => this.change({ number: this.number.value }, true);
    this.weather.onchange = this.number.onchange = () => (this.editing = false);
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
        this.saved = JSON.stringify(this.draft);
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
          (all.findIndex((o) => o.id === (this.variant ?? this.draft.model)) + 1) % all.length;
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
    if (
      JSON.stringify(this.draft) !== this.saved &&
      JSON.stringify(this.draft) !== JSON.stringify(this.start)
    ) {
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

  private editing = false;
  private change(properties: Partial<Item>, continuous = false) {
    if (Object.entries(properties).every(([key, value]) => this.draft[key as keyof Item] === value))
      return;
    if (!this.editing || !continuous) this.past.push(this.draft);
    this.editing = continuous;
    this.draft = { ...this.draft, ...properties };
    this.future = [];
    this.update();
  }
  step(redo: boolean) {
    const from = redo ? this.future : this.past,
      to = redo ? this.past : this.future;
    const change = from.pop();
    if (change) {
      to.push(this.draft);
      this.editing = false;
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
    this.weather.value = String(item.weather);
    this.weather.style.setProperty('--pos', item.weather + '%');
    const custom = $<HTMLInputElement>('pick-color');
    custom.value = hex(item.color);
    let known = false;
    for (const node of document.querySelectorAll<HTMLButtonElement>('#colors button')) {
      const active = +node.value === item.color;
      node.setAttribute('aria-pressed', String(active));
      known ||= active;
    }
    custom.parentElement!.classList.toggle('picked', !known);
    custom.parentElement!.style.setProperty('--color', known ? 'transparent' : hex(item.color));
    this.studio.set(item);
    this.hooks.redraw();
  }

  private colors() {
    const model = this.draft.model,
      kind = catalog[model].kind;
    const factory = this.db.base.scenery.find(
      (site) => site.id === (this.draft.style ?? this.target?.id),
    );
    const palette: Array<readonly [number, string]> = [
      [factory?.color ?? catalog[model].color, 'Factory color'],
    ];
    const { cream, navy, wine, green, black, ochre, sage, stone, oxide } = swatches;
    if (kind === 'Locomotives') palette.push(black, wine, navy, green, oxide);
    else if (kind === 'Buildings') palette.push(sage, stone, cream);
    else if (kind === 'People') palette.push(ochre, green, wine);
    else palette.push(cream, green, navy, oxide);
    const colors = $('colors');
    colors.replaceChildren();
    const seen = new Set<number>();
    for (const [color, label] of palette) {
      if (seen.has(color)) continue;
      const b = document.createElement('button');
      b.title = label + ' · ' + hex(color);
      b.setAttribute('aria-label', label);
      b.value = String(color);
      b.style.setProperty('--color', hex(color));
      b.onclick = () => this.change({ color });
      colors.append(b);
      seen.add(color);
      if (seen.size === 4) break;
    }
    const label = document.createElement('label');
    label.title = 'Custom color';
    label.innerHTML = icon('palette') + '<input type="color" id="pick-color" aria-label="Custom color">';
    colors.append(label);
    const input = label.querySelector('input')!;
    input.oninput = () => this.change({ color: parseInt(input.value.slice(1), 16) }, true);
    input.onchange = () => (this.editing = false);
  }

  private others() {
    const list = $('other-models'),
      kind = catalog[this.draft.model].kind;
    list.replaceChildren();
    const choices = choiceList(this.db).filter(
      (o) => catalog[o.model].kind === kind && o.id !== (this.variant ?? this.draft.model),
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
    this.start = this.draft = {
      model: item.model,
      ...(item.style ? { style: item.style } : {}),
      color: item.color,
      weather: item.weather,
      number: item.number,
    };
    this.saved = '';
    this.past = [];
    this.future = [];
    this.editing = false;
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
    $('model-name').textContent = item.name ?? spec.name;
    $('trail').textContent =
      (staticCopy || target === item ? 'On layout' : 'Catalog') + '    /    ' + kind;
    $('paint-label').textContent =
      kind === 'Buildings'
        ? 'Wall color'
        : kind === 'People'
          ? 'Clothing color'
          : item.model === 'timber'
            ? 'Stake color'
            : 'Body color';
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
    this.colors();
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
      spec.description +
      '</p><dl>' +
      rows.map(([a, b]) => '<div><dt>' + a + '</dt><dd>' + b + '</dd></div>').join('') +
      '</dl><p>Approximate dimensions. Fit with real products is unverified.</p>';
    this.tab(true);
    this.update();
    this.others();
    document.querySelector('.inspector')!.scrollTop = 0;
    $('orbit-surface').focus({ preventScroll: true });
  }
}
