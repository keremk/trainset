// Finished pictures of the models, made by tools/catalog.mjs. With them a page can show everything
// at once, without building a single shape.
import { sameFinish } from '../railway/finish.ts';
import { figures } from '../railway/figures.ts';
import { original, type Item } from '../railway/layout.ts';
import type { Frame, View } from '../render/photographer.ts';
import { frames } from './frames.ts';
import { setOf } from './sets.ts';

let pictures: Promise<Record<string, string>> | undefined;
// A figure in another pose has a picture of its own. A vehicle has a second one for the train.
export const stillName = ({ model, style }: Pick<Item, 'model' | 'style'>, view: View = 'stand') =>
  setOf(model) + '/' + (view === 'train' ? 'train/' : '') + model.slice(model.indexOf('/') + 1) + (style ? '-' + style : '');

const short = (v: number) => +v.toFixed(2);
export const pack = ({ w, h, box, cut, per, size, ends = [] as unknown as Frame['ends'] }: Frame) =>
  [w, h, ...box, ...cut, per, ...size, ...ends!].map(short);
export function unpack([w, h, x, y, bw, bh, cx, cy, per, sx, sy, sz, ...ends]: readonly number[]): Frame {
  return { w, h, box: [x, y, bw, bh], cut: [cx, cy], per, size: [sx, sy, sz], ...(ends.length ? { ends: ends as unknown as Frame['ends'] } : {}) };
}

export interface Still {
  frame: Frame;
  url: () => Promise<string | undefined>;
  // Another finish has the same shape, but this isn't its picture.
  same: boolean;
}
// The picture of a model in its factory finish. The poses of some figures come with a coat of their own.
export function stillOf(item: Item, view: View = 'stand'): Still | undefined {
  const { model, style } = item,
    name = stillName(item, view),
    numbers = frames[name];
  // Other styles stand only on the table of their own layout.
  if (!numbers || (style && !Object.hasOwn(figures, style))) return;
  const plain = { ...original(model), style, ...(style ? { color: figures[style as keyof typeof figures].coat } : {}) };
  return {
    frame: unpack(numbers),
    url: () => (pictures ??= import('./pictures.ts').then((m) => m.pictures)).then((all) => all[name]),
    same: sameFinish(item, plain),
  };
}
