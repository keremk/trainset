import type { Studio } from '../render/studio.ts';
import { picture, type Draw } from '../catalog/tile.ts';
import { presetsFor } from '../railway/presets.ts';
import { catalog, isEngine } from '../railway/catalog.ts';
import { original, type Item } from '../railway/layout.ts';
import {
  coatsFor,
  coatsOf,
  paintColor,
  repaint,
  sameFinish,
  seedOf,
  seeds,
  sheens,
  weathered,
  type Coat,
  type Part,
} from '../railway/finish.ts';
import { defaultAge, layered, ownLayers, storiesFor, storyOf, tell, type Story } from '../railway/stories.ts';
import type { UiDialogElement, UiSliderElement } from './controls.ts';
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

// New buttons in the place of the old ones. The keyboard stays on the one with the same words.
function fill(group: HTMLElement, ...buttons: HTMLButtonElement[]) {
  const name = (b: Element | null) => b?.firstChild?.textContent,
    held = group.contains(document.activeElement) ? name(document.activeElement) : undefined;
  group.replaceChildren(...buttons);
  if (held !== undefined) (buttons.find((b) => name(b) === held) ?? buttons[0])?.focus({ preventScroll: true });
}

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
  // The copy on the table, whose stains the bench shows
  private id?: string;
  private age = $<UiSliderElement>('age');
  // What the Age slider tells while the model is clean
  private story!: Story;
  private layer?: Coat;
  private adding = false;
  private amount = $<UiSliderElement>('layer-amount');
  private code = $<HTMLInputElement>('color-code');
  private compare = $<HTMLButtonElement>('compare-finish');
  private reset = $<HTMLButtonElement>('reset-finish');

  constructor(studio: Studio, draw: Draw, events: Events) {
    this.studio = studio;
    this.events = events;
    const dialog = $<UiDialogElement>('preset-dialog');
    $('finish-presets').onclick = () => {
      const { parts } = studio.finish;
      const group = $('preset-choices');
      group.replaceChildren();
      const kind = catalog[this.item.model].kind;
      $('preset-note').textContent =
        'Choose a starting point, then fine-tune each part. ' +
        (kind === 'People'
          ? 'The figure keeps its skin tone.'
          : kind === 'Buildings'
            ? 'Undo restores your previous finish.'
            : 'Your running number stays the same.');
      for (const { name, detail, item } of presetsFor(this.item, parts)) {
        const button = paintButton('');
        const stand = document.createElement('span');
        stand.className = 'pic';
        stand.append(picture(item, ({ box }) => Math.min(164 / box[2], 92 / box[3]), draw, { lazy: false }));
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
      }
      dialog.open = true;
    };
    this.age.format = (age) => 'Age ' + age;
    this.age.addEventListener('valuechange', (e) => {
      const age = Number(e.detail.value);
      this.change(tell(this.story, age, ownLayers(this.item), this.item.wear?.seed), 'age');
    });
    this.amount.format = (n) => `${this.layer} ${n}`;
    this.amount.addEventListener('valuechange', (e) => {
      if (this.layer) this.change(layered(this.item, this.layer, Number(e.detail.value)), 'layer');
    });
    for (const s of [this.age, this.amount]) s.addEventListener('valuecommit', events.end);
    $('layer-off').onclick = () => {
      if (this.layer) this.change(layered(this.item, this.layer, 0));
    };
    $('new-stains').onclick = () => {
      const { wear } = this.item;
      if (wear) this.change({ ...wear, seed: (seedOf({ ...this.item, id: this.id }) + 31) % seeds });
    };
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

  open(item: Item, id?: string) {
    this.item = item;
    this.id = id;
    this.layer = undefined;
    this.adding = false;
    this.story = storyOf(item.model, item.wear?.story) ?? storiesFor(item.model)[0];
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
  private change(wear: Item['wear'], group?: string) {
    this.events.change(weathered(this.item, wear), group);
  }
  private weathering() {
    const { item } = this,
      { wear } = item,
      layers = coatsOf(item),
      names = Object.keys(layers) as Coat[],
      stories = storiesFor(item.model),
      told = storyOf(item.model, wear?.story);
    if (told) this.story = told;
    const button = (text: string, pressed: boolean, run: () => void) => {
      const b = paintButton(text);
      b.setAttribute('aria-pressed', String(pressed));
      b.onclick = run;
      return b;
    };
    fill(
      $('stories'),
      button('Clean', !names.length, () => {
        this.layer = undefined;
        this.change(undefined);
      }),
      ...stories.map((story) =>
        button(story.name, story === told, () => {
          this.layer = undefined;
          this.story = story;
          this.change(tell(story, wear?.age || defaultAge, {}, wear?.seed));
        }),
      ),
    );
    $('story-about').textContent = told?.about ?? (names.length ? 'Layers of your own. A story replaces them.' : 'Choose what happened to it, then drag its age.');
    this.age.value = wear?.age ?? 0;
    $('age-amount').textContent = String(wear?.age ?? 0);
    $('new-stains').hidden = !wear;
    if (this.layer && !layers[this.layer]) this.layer = undefined;
    const rest = coatsFor(item.model).filter((name) => !layers[name]);
    // In the order in which they lie on the model
    fill(
      $('layers'),
      ...coatsFor(item.model)
        .filter((name) => layers[name])
        .map((name) => {
          const b = button(name, name === this.layer, () => {
            this.layer = name === this.layer ? undefined : name;
            this.weathering();
          });
          b.append(Object.assign(document.createElement('small'), { textContent: String(layers[name]) }));
          return b;
        }),
      ...(rest.length
        ? [
            Object.assign(
              button(this.adding ? 'Close' : 'Add a layer', false, () => {
                this.adding = !this.adding;
                this.weathering();
              }),
              { className: 'more' },
            ),
          ]
        : []),
      ...(this.adding
        ? rest.map((name) =>
            Object.assign(
              button(name, false, () => {
                this.layer = name;
                this.adding = false;
                this.change(layered(this.item, name, 40));
              }),
              { className: 'extra' },
            ),
          )
        : []),
    );
    const more = $('layers').querySelector('.more');
    more?.removeAttribute('aria-pressed');
    more?.setAttribute('aria-expanded', String(this.adding));
    $('layer-control').hidden = !this.layer;
    if (this.layer) {
      $('layer-name').textContent = this.layer;
      this.amount.value = layers[this.layer]!;
    }
  }
  private display() {
    this.compare.setAttribute('aria-pressed', String(this.comparing));
    this.compare.querySelector('span')!.textContent = this.comparing ? 'Show edits' : 'Show original';
    const shown = this.comparing ? this.factory : this.item;
    this.studio.set(this.id ? { ...shown, id: this.id } as Item : shown);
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
      this.current.id === 'skin' || /colou?rs?$/i.test(label) ? label : label.replace(/([^s])s$/, '$1') + ' color';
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
    this.weathering();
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
