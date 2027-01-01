// The models of the layout stand free in front of its table, on the color of the layout. One line
// below chooses the kind, finds a model and leads on to everything and to the catalog. The names of
// all trains and the one that is being put together, coupled and at one scale, stand at the very front.
import { typeOf, wordsMatch } from '../catalog/facets.ts';
import { stillOf } from '../catalog/stills.ts';
import { tile, type Draw } from '../catalog/tile.ts';
import { typeName, typeRank } from '../catalog/types.ts';
import { catalog, isVehicle, type Category } from '../railway/catalog.ts';
import type { Choice } from '../railway/choices.ts';
import { hasEngine, type Copy, type Formation } from '../railway/layout.ts';
import type { Frame } from '../render/photographer.ts';
import { icon } from './icons.ts';
import { $ } from './workspace.ts';

export const kinds = ['Trains', 'Buildings', 'People'] as const;
export type Kind = (typeof kinds)[number];
export const kindOf = ({ model }: { model: Choice['model'] }): Kind => (isVehicle(model) ? 'Trains' : (catalog[model].kind as Kind));
// A phone lying on its side has little height.
const low = () => innerHeight < 541;
export const phone = () => innerWidth < 760 || low();
const order: readonly Category[] = ['Locomotives', 'Wagons', 'Buildings', 'People'];

export interface Type {
  name: string;
  choices: Choice[];
}
// Models in the order of their types: what was made for this layout comes first in each.
export function byType(choices: readonly Choice[]): Type[] {
  const groups = new Map<string, Type & { rank: number }>();
  for (const c of choices) {
    const { kind } = catalog[c.model],
      type = typeOf(c),
      key = kind + type;
    if (!groups.has(key)) groups.set(key, { name: typeName(kind, type), choices: [], rank: order.indexOf(kind) * 100 + typeRank(kind, type) });
    groups.get(key)!.choices.push(c);
  }
  const all = [...groups.values()].sort((a, b) => a.rank - b.rank);
  for (const g of all) {
    const [first] = g.choices,
      { kind } = catalog[first.model];
    g.name = typeName(kind, typeOf(first), !all.some((o) => o !== g && catalog[o.choices[0].model].kind === kind));
  }
  return all;
}
const escaped = (text: string) => new Option(text).innerHTML;

export interface TrainName {
  id: string;
  name: string;
  color: string;
}
interface Hooks {
  // Everything at hand, all trains on the table, and the one that is being put together
  choices: () => Choice[];
  trains: () => readonly TrainName[];
  train: () => Formation;
  pick: (train: string) => void;
  start: () => void;
  scrap: (train: string) => void;
  chosen: () => string | undefined;
  // A model was clicked, or pulled off the row
  take: (choice: Choice, e: PointerEvent | MouseEvent, pulled: boolean) => void;
  // A vehicle joins the train, at its end if it doesn't matter where
  couple: (choice: Choice, at?: number) => void;
  move: (car: Copy, to: number) => void;
  select: (id: string) => void;
  look: (choice: Choice) => void;
  everything: () => void;
  catalog: (kind?: Category, text?: string) => void;
  // The front takes more or less of the page than before.
  changed: () => void;
}

export class Front {
  kind: Kind = 'Buildings';
  private type = '';
  private text = '';
  private fresh = new Set<string>();
  private hooks: Hooks;
  private title: string;
  private pictures: Draw;
  private root = $('front');
  private row = $('row');
  private coupled = $('coupled');
  private line = $('line');
  private frames = new Map<string, Frame>();
  private cars: { id: string; button: HTMLButtonElement; middle: number }[] = [];
  private find = document.createElement('input');

  renamed(title: string) {
    this.title = title;
  }
  constructor(title: string, pictures: Draw, hooks: Hooks) {
    this.title = title;
    this.pictures = pictures;
    this.hooks = hooks;
    const { row, line, find } = this;
    Object.assign(find, { type: 'search', id: 'find-model', placeholder: 'Find a model', autocomplete: 'off' });
    find.setAttribute('aria-label', 'Find a model');
    find.oninput = () => {
      this.text = find.value;
      this.draw();
    };
    line.onclick = (e) => {
      const b = (e.target as Element).closest('button');
      if (!b) return;
      const { kind, type, does } = b.dataset;
      if (kind) this.show(kind as Kind);
      else if (type !== undefined) {
        this.type = type;
        this.draw();
      } else if (does === 'everything') hooks.everything();
      else if (does === 'catalog') hooks.catalog();
    };
    for (const [id, by] of [
      ['row-back', -1],
      ['row-on', 1],
    ] as const)
      $(id).onclick = () => row.scrollBy({ left: by * row.clientWidth * 0.7, behavior: 'smooth' });
    row.addEventListener('scroll', () => this.nudges(), { passive: true });
    this.root.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) row.scrollLeft += e.deltaY;
      },
      { passive: true },
    );
    this.pull();
    this.shunt();
    let width = 0;
    new ResizeObserver(() => {
      if (this.root.clientWidth === width) return;
      width = this.root.clientWidth;
      if (width) this.draw(true);
    }).observe(this.root);
  }
  // The part of the page that the models cover, without the soft edge above them. The train takes a
  // moment to grow to its height.
  get high() {
    return this.root.offsetHeight - this.coupled.offsetHeight + this.trainHigh - 14;
  }
  private trainHigh = 0;
  // The train that was drawn last
  private drawn = '';
  show(kind: Kind) {
    Object.assign(this, { kind, type: '', text: '' });
    this.find.value = '';
    this.draw();
  }
  get searching() {
    return !!this.text;
  }
  clear() {
    this.text = this.find.value = '';
    this.draw();
  }
  focus() {
    this.find.focus();
  }
  // Models that came from the catalog just now
  welcome(ids: Iterable<string>) {
    this.fresh = new Set(ids);
    const last = this.hooks.choices().findLast((c) => this.fresh.has(c.id));
    if (!last) return this.draw();
    this.show(kindOf(last));
    this.row.querySelector(`[data-entry="${CSS.escape(last.id)}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  isFresh(id: string) {
    return this.fresh.has(id);
  }
  choose(id?: string) {
    for (const { id: car, button } of this.cars) button.setAttribute('aria-pressed', String(car === id));
  }
  private shown(all: readonly Choice[]) {
    if (this.text) return all.filter((c) => wordsMatch(c, this.text));
    return all.filter((c) => kindOf(c) === this.kind && (!this.type || typeOf(c) === this.type));
  }

  draw(keep = false) {
    const { row, line, root } = this,
      all = this.hooks.choices(),
      small = phone(),
      trains = this.kind === 'Trains' && !this.text,
      high = low() ? (trains ? 42 : 62) : trains ? (small ? 62 : 84) : small ? 104 : 142,
      list = byType(this.shown(all)).flatMap((g) => g.choices),
      was = row.scrollLeft;
    root.dataset.kind = trains ? 'Trains' : '';
    root.style.setProperty('--h', high + 'px');
    row.replaceChildren(...list.map((c) => this.tile(c, high)));
    if (!list.length) this.nothing();
    row.classList.toggle('few', row.scrollWidth <= row.clientWidth + 2);
    row.scrollLeft = keep ? was : 0;

    const count = (kind: Kind) => all.filter((c) => kindOf(c) === kind).length;
    const types = this.text ? [] : byType(all.filter((c) => kindOf(c) === this.kind));
    const pressed = (on: boolean) => ` aria-pressed="${on}"`;
    const left = `<div class="kinds" role="group" aria-label="Kind of model">${kinds
      .map((k) => `<button type="button" data-kind="${k}"${pressed(k === this.kind && !this.text)}>${k}<small>${count(k)}</small></button>`)
      .join('')}</div>${
      types.length > 1
        ? `<div class="types" role="group" aria-label="Type"><button type="button" data-type=""${pressed(!this.type)}>All</button>${types
            .map(({ name, choices }) => {
              const type = typeOf(choices[0]);
              return `<button type="button" data-type="${type}"${pressed(this.type === type)}>${name}<small>${choices.length}</small></button>`;
            })
            .join('')}</div>`
        : ''
    }`;
    const focused = document.activeElement === this.find;
    line.innerHTML = `${left}<span class="gap"></span><label class="find">${icon('search')}</label>
      <button type="button" class="pill" data-does="everything" title="Everything for ${escaped(this.title)}">${icon('up')}<span>All ${all.length}</span></button>
      <button type="button" class="pill full" data-does="catalog" title="Add models from the catalog">${icon('add')}<span>From the catalog</span></button>`;
    const label = line.querySelector('.find')!;
    label.classList.toggle('filled', !!this.text);
    label.append(this.find);
    if (focused) this.find.focus();
    const more = line.querySelector<HTMLElement>('.types');
    more?.classList.toggle('long', more.scrollWidth > more.clientWidth + 2);
    more?.querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    this.drawTrain(trains);
    this.nudges();
    this.hooks.changed();
  }
  private tile(choice: Choice, high: number) {
    const root = tile(choice, high, this.pictures),
      button = root.querySelector('button')!,
      more = document.createElement('button');
    root.classList.toggle('new', this.fresh.has(choice.id));
    more.type = 'button';
    more.className = 'about';
    more.title = 'About ' + choice.name;
    more.setAttribute('aria-label', more.title);
    more.innerHTML = icon('info');
    more.onclick = () => this.hooks.look(choice);
    root.append(more);
    button.onclick = (e) => {
      if (this.pulled) return void (this.pulled = false);
      if (isVehicle(choice.model)) this.hooks.couple(choice);
      else this.hooks.take(choice, e, false);
    };
    return root;
  }
  private nothing() {
    const note = document.createElement('div'),
      look = document.createElement('button'),
      { text } = this;
    note.className = 'nothing';
    note.append(text ? `Nothing for this layout matches “${text}”.` : `There are no ${this.kind.toLowerCase()} for this layout yet.`);
    look.type = 'button';
    look.className = 'pill rim';
    look.textContent = 'Look in the catalog';
    look.onclick = () => this.hooks.catalog(text || this.kind === 'Trains' ? undefined : (this.kind as Category), text);
    note.append(look);
    this.row.append(note);
  }
  private nudges() {
    const { scrollLeft: at, scrollWidth, clientWidth } = this.row;
    $('row-back').hidden = at < 20;
    $('row-on').hidden = at > scrollWidth - clientWidth - 20;
  }

  // A model can also be pulled up onto the table. Sideways the row scrolls.
  private pulled = false;
  private pull() {
    let press: { id: string; x: number; y: number; pointer: number } | undefined;
    this.row.addEventListener('pointerdown', (e) => {
      const root = (e.target as Element).closest<HTMLElement>('.model');
      this.pulled = false;
      press = root && !e.button && e.isPrimary && !(e.target as Element).closest('.about') ? { id: root.dataset.entry!, x: e.clientX, y: e.clientY, pointer: e.pointerId } : undefined;
    });
    window.addEventListener('pointermove', (e) => {
      if (!press || press.pointer !== e.pointerId) return;
      const choice = this.hooks.choices().find((c) => c.id === press!.id),
        up = press.y - e.clientY,
        far = Math.hypot(up, e.clientX - press.x);
      if (!choice) return;
      if (isVehicle(choice.model)) {
        if (far < 12 || e.pointerType !== 'mouse') return;
        press = undefined;
        this.pulled = true;
        this.lead(choice, e);
      } else if (up > 14 && up > Math.abs(e.clientX - press.x) * 0.7) {
        press = undefined;
        this.pulled = true;
        this.hooks.take(choice, e, true);
      }
    });
    for (const end of ['pointerup', 'pointercancel'])
      window.addEventListener(end, () => {
        press = undefined;
        // The click that ends a pull doesn't count. A key pressed later does.
        window.setTimeout(() => (this.pulled = false));
      });
    this.row.addEventListener('dragstart', (e) => e.preventDefault());
  }

  // ---- The train

  private drawTrain(on: boolean) {
    const { coupled } = this;
    this.cars = [];
    if (!on) {
      this.trainHigh = 0;
      this.drawn = '';
      coupled.style.height = '0';
      coupled.replaceChildren();
      return;
    }
    const { id, cars } = this.hooks.train(),
      names = this.drawNames(id),
      width = this.root.clientWidth,
      small = phone(),
      chosen = this.hooks.chosen();
    const views = cars.map((car) => {
      // Nobody has photographed a vehicle from its other side.
      const still = car.turned ? undefined : stillOf(car, 'train'),
        frame = still?.frame ?? this.frames.get(kindOfPicture(car)) ?? rough(catalog[car.model].length);
      return { car, still, frame };
    });
    // The words behind the train need their room. On a phone they are left out.
    const wide = width >= 760,
      words = wide && !hasEngine(cars) ? 200 : 60;
    const length = views.reduce((sum, { frame }) => sum + frame.box[2], 0),
      k = Math.min(low() ? 0.18 : small ? 0.34 : 0.62, (width - (wide ? Math.max(250, words + 90) : 90)) / length);
    let x = 0,
      y = 0,
      tall = 0;
    const spots = views.map(({ frame }) => {
      const [bx, by, fx, fy] = frame.ends!,
        at = { x: x - fx * k, y: y - fy * k };
      // The front of a vehicle is on the left. The next one stands behind it.
      x += (bx - fx + 5) * k;
      y += (by - fy) * k;
      tall = Math.max(tall, frame.box[3] * k);
      return at;
    });
    const high = Math.ceil(tall + Math.max(0, -y) + (low() ? 20 : 30)) + names,
      left = (width - x - words) / 2;
    this.trainHigh = high;
    coupled.style.height = high + 'px';
    const old = new Map([...coupled.querySelectorAll<HTMLButtonElement>('.car')].map((b) => [b.dataset.car!, b]));
    // A car that joins the train rolls in. The train as a whole is just there.
    const joining = this.drawn === id;
    this.drawn = id;
    views.forEach(({ car, frame, still }, i) => {
      const [bx, by, bw, bh] = frame.box,
        known = old.get(car.id);
      const button = known ?? document.createElement('button');
      old.delete(car.id);
      if (!known) {
        button.type = 'button';
        button.dataset.car = car.id;
        button.append(new Image());
        coupled.append(button);
      }
      const img = button.querySelector('img')!,
        name = catalog[car.model].name;
      button.className = 'car' + (known || !joining ? '' : ' in');
      button.title = name + (cars.length > 1 ? ': drag it to another place' : '');
      button.setAttribute('aria-label', name);
      button.setAttribute('aria-pressed', String(car.id === chosen));
      const px = (v: number) => v.toFixed(1) + 'px';
      Object.assign(button.style, {
        zIndex: String(60 - i),
        left: px(left + spots[i].x + bx * k),
        top: px(high - 14 + spots[i].y + by * k),
        width: px(bw * k),
        height: px(bh * k),
      });
      img.alt = '';
      img.draggable = false;
      Object.assign(img.style, { width: px(frame.w * k), height: px(frame.h * k), left: px(-bx * k), top: px(-by * k) });
      const finish = JSON.stringify([car.model, car.color, car.weather, car.number, car.paints, car.patina, car.wear, car.turned]);
      if (button.dataset.finish !== finish) {
        button.dataset.finish = finish;
        const put = (url?: string) => url && button.dataset.finish === finish && (img.src = url);
        if (still?.same) void still.url().then(put);
        else
          void this.pictures(car, 'train').then(({ url, frame }) => {
            put(url);
            const kind = kindOfPicture(car);
            if (still || this.frames.has(kind)) return;
            this.frames.set(kind, frame);
            this.draw(true);
          }, console.warn);
      }
      this.cars.push({ id: car.id, button, middle: left + spots[i].x + (bx + bw / 2) * k });
    });
    for (const gone of old.values()) gone.remove();
    let tail = coupled.querySelector<HTMLElement>('.tail');
    if (!tail) {
      tail = document.createElement('span');
      tail.className = 'tail';
      coupled.append(tail);
    }
    tail.textContent = hasEngine(cars) ? cars.length + ' in the train' : 'It needs an engine to run';
    tail.style.left = left + x + 20 + 'px';
    tail.style.top = high - 40 + y + 'px';
  }
  // The names of all trains, above the cars of the one that was picked. Returns their height.
  private drawNames(picked: string) {
    const { coupled, hooks } = this,
      trains = hooks.trains(),
      high = low() ? 38 : 46;
    let list = coupled.querySelector<HTMLElement>('.trains');
    if (!list) {
      list = document.createElement('div');
      list.className = 'trains';
      list.setAttribute('role', 'group');
      list.setAttribute('aria-label', 'Trains on the layout');
      coupled.prepend(list);
    }
    const at = document.activeElement instanceof HTMLElement && list.contains(document.activeElement) ? document.activeElement.dataset : undefined;
    list.style.height = high + 'px';
    list.innerHTML =
      trains
        .map(({ id, name, color }) => `<button type="button" data-train="${id}" aria-pressed="${id === picked}"><i style="--c:${color}"></i>${escaped(name)}</button>`)
        .join('') +
      `<button type="button" class="plus" data-does="start" title="Put another train on the track">${icon('add')}New train</button>` +
      (trains.length > 1 ? `<button type="button" class="off" data-does="scrap" title="Take this whole train off the table">Remove train</button>` : '');
    if (at) list.querySelector<HTMLElement>(at.train ? `[data-train="${at.train}"]` : `[data-does="${at.does}"]`)?.focus();
    list.querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    return high;
  }
  // Where the chosen vehicle stands in front, for the tag above it
  car(id: string) {
    return this.cars.find((c) => c.id === id)?.button;
  }
  private gap(x: number) {
    const at = this.cars.findIndex((c) => x < c.middle);
    return at < 0 ? this.cars.length : at;
  }
  private mark(at?: number) {
    let mark = this.coupled.querySelector<HTMLElement>('.joint');
    if (at === undefined) return void mark?.remove();
    if (!mark) {
      mark = document.createElement('span');
      mark.className = 'joint';
      this.coupled.append(mark);
    }
    const before = this.cars[at - 1]?.button;
    mark.style.left = (before ? before.offsetLeft + before.offsetWidth + 1 : this.cars[0].button.offsetLeft - 5) + 'px';
  }
  // Drag a vehicle within the train
  private shunt() {
    const { coupled } = this;
    let drag: { id: string; x: number; button: HTMLElement; on: boolean } | undefined,
      moved = false;
    coupled.addEventListener('pointerdown', (e) => {
      const button = (e.target as Element).closest<HTMLElement>('.car');
      moved = false;
      if (button && !e.button && e.isPrimary) drag = { id: button.dataset.car!, x: e.clientX, button, on: false };
    });
    coupled.addEventListener('pointermove', (e) => {
      if (!drag || this.cars.length < 2) return;
      if (!drag.on && Math.abs(e.clientX - drag.x) < 7) return;
      if (!drag.on) drag.button.setPointerCapture(e.pointerId);
      drag.on = moved = true;
      drag.button.style.translate = e.clientX - drag.x + 'px -8px';
      this.mark(this.gap(e.clientX));
    });
    const drop = (e: PointerEvent) => {
      const last = drag;
      drag = undefined;
      if (!last?.on) return;
      last.button.style.translate = '';
      this.mark();
      if (e.type === 'pointercancel') return;
      const from = this.cars.findIndex((c) => c.id === last.id),
        gap = this.gap(e.clientX),
        to = gap > from ? gap - 1 : gap,
        car = this.hooks.train().cars.find((c) => c.id === last.id);
      if (car && to !== from) this.hooks.move(car, to);
    };
    coupled.addEventListener('pointerup', drop);
    coupled.addEventListener('pointercancel', drop);
    coupled.addEventListener('dragstart', (e) => e.preventDefault());
    coupled.addEventListener('click', (e) => {
      const { train, does } = (e.target as Element).closest<HTMLElement>('.trains button')?.dataset ?? {};
      if (train) return this.hooks.pick(train);
      if (does === 'start') return this.hooks.start();
      if (does === 'scrap') return this.hooks.scrap(this.hooks.train().id);
      const button = (e.target as Element).closest<HTMLElement>('.car');
      if (button && !moved) this.hooks.select(button.dataset.car!);
    });
  }
  // A vehicle from the row follows the pointer to its place in the train.
  private lead(choice: Choice, start: PointerEvent) {
    const ghost = tile(choice, 84, this.pictures);
    ghost.classList.add('ghost');
    document.body.append(ghost);
    const inside = (e: PointerEvent) => {
      const box = this.coupled.getBoundingClientRect();
      return box.height > 0 && e.clientY > box.top - 20 && e.clientY < box.bottom + 20;
    };
    const follow = (e: PointerEvent) => {
      ghost.style.translate = `${e.clientX - ghost.offsetWidth / 2}px ${e.clientY - 70}px`;
      this.mark(inside(e) ? this.gap(e.clientX) : undefined);
    };
    const end = (e: PointerEvent) => {
      window.removeEventListener('pointermove', follow);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      ghost.remove();
      this.mark();
      if (e.type === 'pointerup' && inside(e)) this.hooks.couple(choice, this.gap(e.clientX));
    };
    window.addEventListener('pointermove', follow);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    follow(start);
  }
}
const kindOfPicture = ({ model, turned }: Formation['cars'][number]) => model + (turned ? ' turned' : '');
// The picture of a vehicle that nobody has photographed yet
function rough(length: number): Frame {
  const w = length * 29 + 60,
    h = 170;
  return { w, h, box: [30, 30, length * 29, 110], cut: [0, 0], per: 30, size: [length, 4, 3], ends: [w - 30, 130, 30, 140] };
}
