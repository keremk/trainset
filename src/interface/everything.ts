// Everything for one layout at once: the same free-standing models as in front, with more room.
import { wordsMatch } from '../catalog/facets.ts';
import { HEIGHTS, pickSize, size, sizeButtons, tile, type Draw } from '../catalog/tile.ts';
import type { Category } from '../railway/catalog.ts';
import type { Choice } from '../railway/choices.ts';
import { byType, kindOf, kinds, phone, type Kind, type Type } from './front.ts';
import { icon } from './icons.ts';
import { $ } from './workspace.ts';

interface Hooks {
  choices: () => Choice[];
  fresh: (choice: Choice) => boolean;
  look: (choice: Choice) => void;
  catalog: (kind?: Category, text?: string) => void;
  close: () => void;
}

export class Everything {
  active = false;
  private root = $('everything');
  private lead = document.createElement('div');
  private body = document.createElement('div');
  private find = document.createElement('input');
  private draw_: Draw;
  private hooks: Hooks;
  private kind?: Kind;
  private text = '';

  constructor(draw: Draw, hooks: Hooks) {
    this.draw_ = draw;
    this.hooks = hooks;
    const { root, lead, body, find } = this,
      inside = document.createElement('div');
    inside.className = 'in';
    lead.className = 'lead';
    body.className = 'flow';
    inside.append(lead, body);
    root.append(inside);
    Object.assign(find, { type: 'search', placeholder: 'Find a model', autocomplete: 'off' });
    find.setAttribute('aria-label', 'Find a model');
    find.oninput = () => {
      this.text = find.value;
      this.draw();
    };
    lead.onclick = (e) => {
      const b = (e.target as Element).closest('button');
      if (!b) return;
      const { kind, size, does } = b.dataset;
      if (kind !== undefined) {
        this.kind = (kind || undefined) as Kind | undefined;
        this.text = find.value = '';
        this.draw();
        root.scrollTop = 0;
      } else if (size) {
        pickSize(+size);
        this.draw();
      } else if (does === 'catalog') hooks.catalog();
      else if (does === 'close') hooks.close();
    };
  }
  open() {
    this.active = true;
    this.kind = undefined;
    this.text = this.find.value = '';
    this.root.inert = false;
    this.root.scrollTop = 0;
    this.draw();
  }
  close() {
    this.active = false;
    this.root.inert = true;
  }
  focus() {
    this.find.focus();
  }
  draw() {
    const { lead, body, find, kind, text, hooks } = this,
      all = hooks.choices(),
      among = (k: Kind) => all.filter((c) => kindOf(c) === k),
      high = HEIGHTS[size()] * (phone() ? 0.62 : 1);
    const parts: Type[] =
      text || kind
        ? byType(text ? all.filter((c) => wordsMatch(c, text)) : among(kind!))
        : kinds.map((name) => ({ name, choices: byType(among(name)).flatMap((t) => t.choices) })).filter((p) => p.choices.length);
    const button = (value: string, name: string, n: number, on: boolean) =>
      `<button type="button" data-kind="${value}" aria-pressed="${on}">${name}<small>${n}</small></button>`;
    const focused = document.activeElement === find;
    lead.innerHTML = `<div class="kinds" role="group" aria-label="Kind of model">${button('', phone() ? 'All' : 'Everything', all.length, !kind && !text)}${kinds
      .map((k) => button(k, k, among(k).length, kind === k && !text))
      .join('')}</div><span class="gap"></span>${sizeButtons()}<label class="find filled">${icon('search')}</label>
      <button type="button" class="pill full" data-does="catalog" title="Add models from the catalog">${icon('add')}<span>From the catalog</span></button>
      <button type="button" class="pill rim" data-does="close" title="Back to the table">${icon('down')}<span>Back to the table</span></button>`;
    lead.querySelector('.find')!.append(find);
    if (focused) find.focus();
    body.replaceChildren(
      ...parts.map(({ name, choices }) => {
        const section = document.createElement('section'),
          head = document.createElement('h2'),
          count = document.createElement('small'),
          wrap = document.createElement('div');
        section.className = 'group';
        count.textContent = String(choices.length);
        head.append(name + ' ', count);
        wrap.className = 'wrap';
        wrap.append(
          ...choices.map((c) => {
            const t = tile(c, high, this.draw_);
            t.classList.toggle('new', hooks.fresh(c));
            t.querySelector('button')!.onclick = () => hooks.look(c);
            return t;
          }),
        );
        section.append(head, wrap);
        return section;
      }),
    );
    if (!parts.length) {
      const note = document.createElement('div'),
        look = document.createElement('button');
      note.className = 'nothing';
      note.append(text ? `Nothing for this layout matches “${text}”.` : 'There is nothing here yet.');
      Object.assign(look, { type: 'button', className: 'pill rim', textContent: 'Look in the catalog' });
      look.onclick = () => hooks.catalog(undefined, text);
      note.append(look);
      body.append(note);
    }
  }
}
