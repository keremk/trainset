import { catalog, isEngine, isVehicle } from '../railway/catalog.ts';
import { trainLength, millimetres, type Vehicle, type Item, type Edit } from '../railway/layout.ts';
import type { Portraits } from '../render/portraits.ts';
import { $, button } from './workspace.ts';

interface Hooks {
  select: (id: string) => void;
  insert: (at: number) => void;
  commit: (edit: Edit) => void;
}

export class TrainStrip {
  private root = $('lineup');
  private cars: Vehicle[] = [];
  private portraits: Portraits;
  private hooks: Hooks;
  private dragged?: { id?: string; item: Item };
  private dropAt = 1;
  constructor(portraits: Portraits, hooks: Hooks) {
    this.portraits = portraits;
    this.hooks = hooks;
    $('append').onclick = () => hooks.insert(this.cars.length);
    this.root.ondragover = (e) => {
      if (!this.dragged) return;
      e.preventDefault();
      const bounds = this.root.getBoundingClientRect();
      if (e.clientX < bounds.x + 24) this.root.scrollLeft -= 16;
      if (e.clientX > bounds.right - 24) this.root.scrollLeft += 16;
      const engine = isEngine(this.dragged.item.model);
      let at = this.cars.length;
      const nodes = Array.from(this.root.children) as HTMLElement[];
      for (let i = 1; i < nodes.length; i++) {
        const r = nodes[i].getBoundingClientRect();
        if (e.clientX < r.x + r.width * 0.5) {
          at = i;
          break;
        }
      }
      this.dropAt = engine ? 0 : at;
      nodes.forEach((node, i) => {
        node.classList.toggle('drop-before', i === this.dropAt);
        node.classList.toggle('drop-after', i === nodes.length - 1 && at === nodes.length && !engine);
      });
    };
    this.root.ondrop = (e) => {
      if (!this.dragged) return;
      e.preventDefault();
      const { id, item } = this.dragged,
        at = this.dropAt;
      this.end();
      if (id) {
        const from = this.cars.findIndex((c) => c.id === id);
        const to = from < at ? at - 1 : at;
        if (from > 0 && to !== from) hooks.commit({ type: 'move', id, to });
      } else if (isEngine(item.model)) hooks.commit({ type: 'replace', item, id: this.cars[0].id });
      else hooks.commit({ type: 'insert', item, at });
    };
    this.root.ondragleave = (e) => {
      if (!this.root.contains(e.relatedTarget as Node | null)) this.clear();
    };
    document.addEventListener('dragend', () => this.end());
  }
  private clear() {
    for (const n of this.root.children) n.classList.remove('drop-before', 'drop-after');
  }
  private end() {
    this.dragged = undefined;
    this.clear();
    this.root.classList.remove('dragging');
  }
  draggable(el: HTMLElement, item: Item, id?: string) {
    if (!isVehicle(item.model) || (isEngine(item.model) && id)) return;
    el.draggable = true;
    el.ondragstart = (e) => {
      if (!e.dataTransfer) return;
      this.dragged = { id, item };
      e.dataTransfer.effectAllowed = id ? 'move' : 'copy';
      e.dataTransfer.setData('text/plain', catalog[item.model].name);
      this.root.classList.add('dragging');
    };
  }
  draw(train: Vehicle[], selected: string, previewing: boolean) {
    this.cars = train;
    const prev = this.root.scrollLeft;
    this.root.replaceChildren();
    const count = train.length + (train.length === 1 ? ' vehicle' : ' vehicles');
    $('span').textContent = previewing ? millimetres(trainLength(train)) : count;
    $('append').title = 'Add a wagon · Train length ' + millimetres(trainLength(train));
    $<HTMLButtonElement>('append').disabled = previewing;
    const total = train.reduce((n, car) => n + catalog[car.model].length, 0);
    train.forEach((car, i) => {
      const part = catalog[car.model],
        slot = document.createElement('div');
      slot.className = 'slot';
      slot.style.setProperty('--fraction', (part.length / total) * 100 + '%');
      slot.style.setProperty('--length', String(part.length));
      const el = document.createElement('button');
      el.className = 'side-view';
      el.dataset.id = car.id;
      el.dataset.model = car.model;
      el.setAttribute('aria-pressed', String(selected === car.id));
      el.setAttribute('aria-label', part.name + ', position ' + (i + 1));
      el.title = part.name + ' · ' + car.number + (i ? ' · Drag to rearrange' : '');
      el.innerHTML = '<img alt="" draggable="false">';
      this.portraits.fill(el.querySelector('img')!, car, true);
      el.onclick = () => this.hooks.select(car.id);
      if (!previewing) {
        this.draggable(el, car, car.id);
        el.onkeydown = (e) => {
          if (!e.altKey || !i || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
          e.preventDefault();
          const to = i + (e.key === 'ArrowRight' ? 1 : -1);
          if (to > 0 && to < train.length) {
            this.hooks.commit({ type: 'move', id: car.id, to });
            this.root.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
          }
        };
      }
      slot.append(el);
      this.root.append(slot);
      if (i && !previewing) {
        slot.insertAdjacentHTML(
          'beforeend',
          button('gap-' + i, 'add', 'Insert wagon before ' + part.name),
        );
        $('gap-' + i).onclick = () => this.hooks.insert(i);
      }
    });
    this.root.scrollLeft = prev;
    const active = this.root.querySelector<HTMLButtonElement>('[aria-pressed=true]');
    if (active) {
      const outer = this.root.getBoundingClientRect(),
        r = active.getBoundingClientRect();
      if (r.x < outer.x) this.root.scrollLeft -= outer.x - r.x + 10;
      else if (r.right > outer.right) this.root.scrollLeft += r.right - outer.right + 10;
    }
  }
}
