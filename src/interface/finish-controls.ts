import type { Studio } from '../render/studio.ts';
import type { Portraits } from '../render/portraits.ts';
import { presetsFor } from '../railway/presets.ts';
import { catalog, isEngine } from '../railway/catalog.ts';
import { original, type Item } from '../railway/layout.ts';
import {
  paintColor,
  repaint,
  sameFinish,
  sheens,
  treatments,
  type Part,
  type Patina,
} from '../railway/finish.ts';
import {
  options,
  type UiDialogElement,
  type UiSelectElement,
  type UiSliderElement,
} from './controls.ts';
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
  clay: [0xbd6035, 'Clay'],
  slate: [0x484c50, 'Slate'],
  copper: [0x4a7263, 'Verdigris'],
  birch: [0xbe9067, 'Birch'],
  walnut: [0x5c3625, 'Walnut'],
  brass: [0xcb984b, 'Brass'],
  silver: [0xbbbbaf, 'Nickel'],
  peach: [0xf2c5a0, 'Peach'],
  honey: [0xbb805b, 'Honey'],
  umber: [0x815039, 'Umber'],
  brown: [0x593426, 'Deep brown'],
} as const;
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const paintButton = (text: string) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  return b;
};

type Events = {
  change: (item: Item, group?: string) => void;
  end: () => void;
  draw: () => void;
  select: () => void;
};

export class FinishControls {
  private studio: Studio;
  private events: Events;
  private item!: Item;
  private factory!: Item;
  private current!: Part;
  private comparing = false;
  private buttons = new Map<Part, HTMLButtonElement>();
  private weather = $<UiSliderElement>('weather');
  private effect = $<UiSelectElement>('patina');
  private code = $<HTMLInputElement>('color-code');
  private compare = $<HTMLButtonElement>('compare-finish');
  private reset = $<HTMLButtonElement>('reset-finish');

  constructor(studio: Studio, portraits: Portraits, events: Events) {
    this.studio = studio;
    this.events = events;
    const dialog = $<UiDialogElement>('preset-dialog');
    $('finish-presets').onclick = () => {
      const { parts } = studio.finish;
      const group = $('preset-choices');
      group.replaceChildren();
      const kind = catalog[this.item.model].kind;
      const pictures: Array<[HTMLImageElement, Item]> = [];
      $('preset-note').textContent =
        'Choose a starting point, then fine-tune each part. ' +
        (kind === 'People'
          ? 'The figure keeps its skin tone.'
          : kind === 'Buildings'
            ? 'Undo restores your previous finish.'
            : 'Your running number stays the same.');
      for (const { name, detail, item } of presetsFor(this.item, parts)) {
        const button = paintButton('');
        const stand = document.createElement('span'),
          image = new Image();
        stand.className = 'case';
        stand.append(image);
        image.alt = '';
        const title = document.createElement('strong'),
          note = document.createElement('span');
        title.textContent = name;
        note.textContent = detail;
        button.append(stand, title, note);
        button.onclick = () => {
          dialog.open = false;
          events.change(item);
        };
        group.append(button);
        pictures.push([image, item]);
      }
      dialog.open = true;
      // Portraits are drawn only for pictures on screen, so let the dialog open first.
      requestAnimationFrame(() => pictures.forEach(([image, item]) => portraits.fill(image, item)));
    };
    this.weather.format = (amount) => this.effect.value + ' ' + amount + '%';
    this.weather.addEventListener('valuechange', (e) =>
      events.change({ ...this.item, weather: Number(e.detail.value) }, 'weather'),
    );
    this.weather.addEventListener('valuecommit', events.end);
    this.effect.addEventListener('valuechange', (e) => {
      const patina = e.detail.value as Patina;
      const next: Item = { ...this.item, weather: this.item.weather || 45, patina };
      if (patina === treatments(next.model)[0]) delete next.patina;
      events.change(next);
    });
    this.code.oninput = () => {
      const partial = this.code.value.trim().replace(/^#/, '');
      this.code.setAttribute('aria-invalid', String(!/^[a-f0-9]{0,6}$/i.test(partial)));
    };
    this.code.onchange = () => {
      let value = this.code.value.trim().replace(/^#/, '');
      if (/^[0-9a-f]{3}$/i.test(value)) value = [...value].map((c) => c + c).join('');
      if (/^[0-9a-f]{6}$/i.test(value)) this.paint(parseInt(value, 16));
      this.code.value = hex(paintColor(this.item, this.current));
    };
    this.code.onfocus = () => this.code.select();
    this.code.onblur = () => this.code.removeAttribute('aria-invalid');
    this.code.onkeydown = (e) => {
      if (e.key === 'Escape') {
        this.code.value = hex(paintColor(this.item, this.current));
        e.stopPropagation();
      }
      if (e.key === 'Enter' || e.key === 'Escape') this.code.blur();
    };
    this.reset.onclick = () => events.change(this.factory);
    this.compare.onclick = () => {
      this.comparing = !this.comparing;
      this.display();
    };
    for (const value of [undefined, ...sheens]) {
      const button = paintButton(value ?? 'Auto');
      button.title = value ?? 'Use the original sheen for this part';
      button.value = value ?? '';
      button.onclick = () => events.change(repaint(this.item, this.current, { sheen: value }));
      $('sheens').append(button);
    }
    const surface = $('orbit-surface');
    let tap: PointerEvent | undefined, previous: PointerEvent | undefined;
    surface.addEventListener('pointerdown', (e) => {
      tap = e.isPrimary && !e.button && !e.shiftKey && !e.ctrlKey && !e.metaKey ? e : undefined;
    });
    surface.addEventListener('pointermove', (e) => {
      if (tap && Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > 5) tap = undefined;
    });
    surface.addEventListener('pointercancel', () => (tap = undefined));
    surface.addEventListener('pointerup', (e) => {
      if (!tap || tap.pointerId !== e.pointerId) return;
      tap = undefined;
      const box = surface.getBoundingClientRect();
      const pick = studio.pick(
        (2 * (e.clientX - box.x)) / box.width - 1,
        1 - (2 * (e.clientY - box.y)) / box.height,
      );
      if (!pick) {
        previous = undefined;
        return;
      }
      if (
        previous &&
        e.timeStamp - previous.timeStamp < 360 &&
        Math.hypot(previous.clientX - e.clientX, previous.clientY - e.clientY) < 12
      ) {
        previous = undefined;
        studio.inspect(pick.point);
        return;
      }
      previous = e;
      if (!pick.part) return;
      events.select();
      this.pick(pick.part);
      $('edit-fields').scrollTop = 0;
    });
  }

  open(item: Item) {
    this.item = item;
    const { parts, base } = this.studio.finish;
    this.factory = {
      ...original(item.model),
      color: base.color,
      ...(item.style ? { style: item.style } : {}),
    };
    this.current = parts[0];
    this.buttons.clear();
    const group = $('paint-parts');
    group.replaceChildren();
    for (const part of parts) {
      const b = paintButton(part.label);
      b.dataset.part = part.id;
      b.onclick = () => this.pick(part);
      group.append(b);
      this.buttons.set(part, b);
    }
    this.effect.querySelector('ui-select-content')!.innerHTML = options(
      treatments(item.model).map((name) => [name, name]),
    );
    this.palette();
  }

  private pick(part: Part) {
    this.events.end();
    this.current = part;
    this.palette();
    this.sync(this.item);
  }
  private paint(color: number, group?: string) {
    this.events.change(repaint(this.item, this.current, { color }), group);
  }
  private display() {
    this.compare.setAttribute('aria-pressed', String(this.comparing));
    this.compare.querySelector('span')!.textContent = this.comparing ? 'Show edits' : 'Show original';
    this.studio.set(this.comparing ? this.factory : this.item);
    this.events.draw();
  }

  sync(item: Item) {
    this.item = item;
    this.comparing = false;
    const same = sameFinish(item, this.factory);
    this.reset.disabled = same;
    this.compare.hidden = same;
    for (const [part, b] of this.buttons) {
      b.setAttribute('aria-pressed', String(this.current === part));
      b.style.setProperty('--swatch', hex(paintColor(item, part)));
    }
    const label = this.current.label;
    $('paint-label').textContent =
      this.current.id === 'skin' ? label : label.replace(/([^s])s$/, '$1') + ' color';
    $('sheen-control').hidden = this.current.id === 'skin';
    for (const button of document.querySelectorAll<HTMLButtonElement>('#sheens button'))
      button.setAttribute(
        'aria-pressed',
        String(button.value === (item.paints?.[this.current.id]?.sheen ?? '')),
      );
    const color = paintColor(item, this.current);
    const custom = $<HTMLInputElement>('pick-color');
    this.code.value = custom.value = hex(color);
    let known = false;
    for (const node of document.querySelectorAll<HTMLButtonElement>('#colors button')) {
      const active = +node.value === color;
      node.setAttribute('aria-pressed', String(active));
      known ||= active;
    }
    custom.parentElement!.classList.toggle('picked', !known);
    custom.parentElement!.style.setProperty('--color', known ? 'transparent' : hex(color));
    this.effect.value = item.patina ?? treatments(item.model)[0];
    this.weather.value = item.weather;
    $('wear-amount').textContent = item.weather + '%';
    this.display();
  }

  private palette() {
    const { model } = this.item;
    const kind = catalog[model].kind;
    const options: Array<readonly [number, string]> = [[this.current.color, 'Factory color']];
    const {
      black,
      green,
      wine,
      navy,
      cream,
      oxide,
      ochre,
      sage,
      stone,
      clay,
      slate,
      copper,
      birch,
      walnut,
      brass,
      silver,
      peach,
      honey,
      umber,
      brown,
    } = swatches;
    if (this.current.id === 'skin') options.push(peach, honey, umber, brown, stone);
    else if (this.current.id === 'roof') options.push(slate, clay, copper, stone, black);
    else if (this.current.id === 'trim' && kind === 'Buildings')
      options.push(walnut, cream, green, birch, slate);
    else if (this.current.id === 'trim') options.push(silver, brass, black, oxide, cream);
    else if (this.current.id === 'gear') options.push(black, oxide, green, slate, brass);
    else if (isEngine(model)) options.push(black, wine, navy, green, oxide);
    else if (kind === 'Buildings') options.push(sage, stone, cream, clay, green);
    else if (kind === 'People') options.push(ochre, green, wine, navy, cream);
    else options.push(cream, green, navy, oxide, slate);
    const colors = $('colors');
    colors.replaceChildren();
    const seen = new Set<number>();
    for (const [color, label] of options) {
      if (seen.has(color)) continue;
      const button = paintButton('');
      button.title = label + ' · ' + hex(color);
      button.setAttribute('aria-label', label);
      button.value = String(color);
      button.style.setProperty('--color', hex(color));
      button.onclick = () => this.paint(color);
      colors.append(button);
      seen.add(color);
      if (seen.size === 5) break;
    }
    const label = document.createElement('label');
    label.title = 'Custom color';
    label.innerHTML = icon('palette') + '<input type="color" id="pick-color" aria-label="Custom color">';
    colors.append(label);
    const input = label.querySelector('input')!;
    input.oninput = () => this.paint(parseInt(input.value.slice(1), 16), 'paint');
    input.onchange = this.events.end;
  }
}
