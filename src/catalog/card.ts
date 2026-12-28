// One model, large, with a traveler beside it for its size. First its picture, then the model itself
// to turn. It opens over a layout in the colors of that layout, and over the catalog in ivory.
import { icon } from '../interface/icons.ts';
import { productNote, productOf } from '../maerklin/products.ts';
import { catalog, isVehicle, type SceneryId } from '../railway/catalog.ts';
import { modelDescription, type Choice } from '../railway/choices.ts';
import { original } from '../railway/layout.ts';
import { setTitle } from '../railway/projects.ts';
import { typeOf } from './facets.ts';
import { isCreation } from './creations.ts';
import { brandName, brandOf, mine, setOf } from './sets.ts';
import { stillOf } from './stills.ts';
import { picture, type Draw } from './tile.ts';
import { typeName } from './types.ts';
import type { Viewer } from './viewer.ts';

export interface Action {
  label: string;
  main?: boolean;
  quiet?: boolean;
  run: () => void;
}
interface Hooks {
  actions: (choice: Choice) => Action[];
  closed?: () => void;
}
const escaped = (text: string) => new Option(text).innerHTML;
const cm = (metres: number) => ((metres / 87) * 100).toFixed(1).replace('.0', '') + ' cm';
// Euros as on the maker's page
const traveller = 'kyoto/traveller' as SceneryId;

export function factsOf(choice: Choice) {
  const { model } = choice,
    { kind } = catalog[model],
    set = setOf(model),
    painted = isCreation(choice.id),
    brand = painted ? mine : brandOf(set),
    product = productOf(model),
    size = stillOf(choice)?.frame.size;
  const facts: [string, string][] = [
    ['Kind', typeName(kind, typeOf(choice), true)],
    ['Maker', brandName(brand)],
  ];
  if (painted) facts.push(['Painted from', catalog[model].name]);
  if (product) facts.push(['Article', product.article], ['Railway', product.railway], ['Era', product.era]);
  else if (!painted) facts.push(['Made for', setTitle(set)]);
  if (isVehicle(model)) facts.push(['Length in H0', cm(catalog[model].length)]);
  else if (size) {
    facts.push(['Height in H0', cm(size[1])]);
    if (kind !== 'People') facts.push(['Footprint', cm(size[0]) + ' × ' + cm(size[2])]);
  }
  return facts;
}

export class ModelCard {
  readonly root = document.createElement('div');
  private draw: Draw;
  private hooks: Hooks;
  private viewer?: Promise<Viewer | undefined>;
  private choice?: Choice;
  private big: HTMLElement;
  private text: HTMLElement;
  constructor(host: HTMLElement, draw: Draw, hooks: Hooks) {
    this.draw = draw;
    this.hooks = hooks;
    const { root } = this;
    root.className = 'card';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.innerHTML = `<div class="big"><div class="still"></div><div class="live"></div><span class="hint"></span></div><div class="txt"></div><button type="button" class="x" aria-label="Close" title="Close">${icon('close')}</button>`;
    this.big = root.querySelector('.big')!;
    this.text = root.querySelector('.txt')!;
    root.querySelector<HTMLElement>('.x')!.onclick = () => this.close();
    host.append(root);
    new ResizeObserver(() => this.active && this.photograph()).observe(this.big);
  }
  get active() {
    return !!this.choice;
  }
  get shown() {
    return this.choice?.id;
  }
  open(choice: Choice) {
    const same = this.choice?.id === choice.id;
    this.choice = choice;
    this.root.hidden = false;
    this.root.setAttribute('aria-label', choice.name);
    this.write();
    if (same) return;
    this.photograph();
    this.root.querySelector<HTMLElement>('.acts button')?.focus({ preventScroll: true });
    void this.live(choice);
  }
  // The buttons can change while the card is open.
  write() {
    const { choice, text, hooks } = this;
    if (!choice) return;
    const product = productOf(choice.model);
    text.innerHTML = `<h2>${escaped(choice.name)}</h2><p>${escaped(modelDescription(choice))}</p>
      <dl>${factsOf(choice)
        .map(([a, b]) => `<dt>${a}</dt><dd>${escaped(b)}</dd>`)
        .join('')}</dl><div class="acts"></div>${
        product
          ? `<div class="after">${productNote(product)}</div>`
          : ''
      }`;
    text.querySelector('.acts')!.append(
      ...hooks.actions(choice).map(({ label, main, quiet, run }) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pill ' + (main ? 'full' : quiet ? '' : 'rim');
        b.textContent = label;
        b.onclick = run;
        return b;
      }),
    );
  }
  // The finished picture at once, with the traveler at the same scale
  private photograph() {
    const { choice, big } = this,
      still = big.querySelector('.still')!,
      { clientWidth: w, clientHeight: h } = big;
    if (!choice || !w) return;
    const person = catalog[choice.model].kind === 'People',
      man = original(traveller),
      his = stillOf(man)?.frame;
    let per = 0;
    const model = picture(
      choice,
      ({ box, per: p }) => {
        const k = Math.min((w * 0.8) / (box[2] + (person ? 0 : 2 * p)), (h * 0.66) / box[3]);
        per = k * p;
        return k;
      },
      this.draw,
      { lazy: false },
    );
    still.replaceChildren(model);
    if (!person && his && (his.box[3] * per) / his.per > 9) still.append(picture(man, (frame) => per / frame.per, this.draw, { lazy: false }));
  }
  private async live(choice: Choice) {
    const { big, root } = this,
      host = big.querySelector<HTMLElement>('.live')!,
      hint = big.querySelector('.hint')!;
    big.classList.remove('alive');
    hint.textContent = '';
    this.viewer ??= import('./viewer.ts')
      .then(({ Viewer }) => new Viewer(host))
      .catch((e) => {
        // The picture is still there.
        console.warn(e);
        this.viewer = undefined;
        return undefined;
      });
    const viewer = await this.viewer,
      person = catalog[choice.model].kind === 'People';
    if (!viewer || this.choice !== choice) return;
    if (!(await viewer.show(choice, person ? undefined : original(traveller))) || this.choice !== choice || root.hidden) return;
    big.classList.add('alive');
    hint.textContent = person ? 'Drag to turn it' : 'The traveler shows the size. Drag to turn it.';
  }
  close() {
    if (!this.choice) return;
    this.choice = undefined;
    this.root.hidden = true;
    this.big.classList.remove('alive');
    void this.viewer?.then((v) => v?.dispose());
    this.viewer = undefined;
    this.hooks.closed?.();
  }
}
