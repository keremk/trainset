import { preference } from './projects.ts';
import type { Workshop } from './layout.ts';
import { catalog, modelIds, type ModelId } from './catalog.ts';
import { figures } from './figures.ts';
import { original, type Copy, type Item } from './layout.ts';
import { creations } from '../catalog/creations.ts';
import type { LayoutModels } from '../catalog/layout-models.ts';

export type Choice = Copy & { name: string };

// These additional poses already exist on the starting table. Reference the
// unedited template, even after its placed copy is changed or removed.
function figure(id: string, name: string, style: keyof typeof figures, detail: string) {
  const { model, coat } = figures[style];
  return { ...original(model), id, name, style, color: coat, detail };
}
const extraFigures = [
  figure('traveler', 'Traveler', 'person-3', 'Straw hat, tailored jacket and handbag'),
  figure('commuter', 'Commuter', 'person-4', 'Reading the morning newspaper'),
  figure('visitor', 'Visitor', 'person-6', 'Bowler hat and walking stick'),
  figure('attendant', 'Attendant', 'person-7', 'Hand lantern and leather satchel'),
];

export function catalogChoices(models: readonly ModelId[] = modelIds): Choice[] {
  return [
    ...models.map((model) => ({ ...original(model), id: model, name: catalog[model].name })),
    ...extraFigures.filter((person) => models.includes(person.model)),
  ];
}

// Everything there is, what was made for this layout first
export function choiceList(office: Workshop, models?: readonly ModelId[]) {
  const choices = catalogChoices(models);
  const rank = preference(office.rules);
  choices.sort((a, b) => rank(a.model) - rank(b.model));
  return [...choices, ...creations.list(office.rules, office.base).filter((v) => !models || models.includes(v.model))];
}

// The models of this layout, each once
export const layoutChoices = (office: Workshop, own: LayoutModels) =>
  [...choiceList(office).filter((c) => own.has(c.id)), ...own.paintFor(office.base)];

export function modelDescription(item: Item) {
  const style = styleOf(item);
  return style ? 'Painted figure · ' + style.detail : catalog[item.model].description;
}

function styleOf(item: Item) {
  return extraFigures.find((figure) => figure.style === item.style && figure.model === item.model);
}
export function catalogKey(item: Item) {
  const style = styleOf(item);
  return style ? style.id : item.model;
}
export function modelName(item: Item) {
  const style = styleOf(item);
  return style ? style.name : catalog[item.model].name;
}
