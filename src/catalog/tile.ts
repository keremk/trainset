// A model that stands free, with its name below: in front of the table, among everything of a layout
// and in the catalog. Pictures keep the real proportions. Small things stay smaller than large ones,
// but nothing vanishes.
import { catalog, isVehicle, listed } from '../railway/catalog.ts';
import type { Choice } from '../railway/choices.ts';
import type { Item } from '../railway/layout.ts';
import type { Frame, Sitter, View } from '../render/photographer.ts';
import { stillOf } from './stills.ts';

// Draws what has no finished picture
export type Draw = (item: Sitter, view?: View, site?: string) => Promise<{ url: string; frame: Frame }>;
type Scale = (frame: Frame) => number;
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

// Three sizes to look at many models: small, medium and large. The choice stays for the next visit.
export const HEIGHTS = [70, 108, 172] as const;
const kept = 'layoutyard.size';
let picked: number | undefined;
export function size() {
  if (picked === undefined) {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(kept);
    } catch {
      /* private mode */
    }
    picked = saved && /^[0-2]$/.test(saved) ? +saved : 1;
  }
  return picked;
}
export function pickSize(to: number) {
  picked = to;
  try {
    localStorage.setItem(kept, String(to));
  } catch {
    /* It lasts for this visit. */
  }
}
export const sizeButtons = () =>
  `<div class="sizes" role="group" aria-label="Size of the pictures">${['Small', 'Medium', 'Large']
    .map((name, i) => `<button type="button" data-size="${i}" aria-pressed="${size() === i}" title="${name}" aria-label="${name}"><i style="--s:${[8, 13, 19][i]}px"></i></button>`)
    .join('')}</div>`;

// Screen pixels for each pixel of the picture, in a row that is so high
export function scaleOf(item: Item, { box: [, , w, h], per }: Frame, high: number) {
  const { model } = item;
  if (isVehicle(model))
    return Math.min(((high < 100 ? 2.2 : 2.05) * high * (catalog[model].length / 26) ** 0.55) / w, (high * 0.98) / h);
  if (catalog[model].kind === 'People') return Math.min((high * 0.74) / (2.25 * per), (high * 1.25) / w, (high * 0.86) / h);
  const span = Math.max(h, w * 0.66);
  return (high * clamp((span / per / 27) ** 0.5, 0.46, 1.04)) / span;
}

// The size of a model that nobody has photographed yet, until its picture is there
function guess(item: Item): Frame {
  const { model } = item,
    spec = catalog[model];
  const [x, y, z] = isVehicle(model)
    ? [catalog[model].length, 4, 3]
    : spec.kind === 'People'
      ? [0.7, 1.8, 0.6]
      : ([listed.get(model)?.size?.[0] ?? 9, 8, listed.get(model)?.size?.[1] ?? 8] as const);
  const per = 560 / (2.524 * (Math.hypot(x, y, z) / 2)),
    w = (x * 0.82 + z * 0.55) * per,
    h = (y + z * 0.25) * per;
  return { w, h, box: [0, 0, w, h], cut: [0, 0], per, size: [x, y, z] };
}

// Models that have been drawn on this page. Their size is known from then on.
const drawnFrames = new Map<string, Frame>();
const frameOf = (item: Item) => stillOf(item)?.frame ?? drawnFrames.get(item.model) ?? guess(item);
// The room for a model and its name
const least = (high: number) => (high < 90 ? 84 : 104);
export const widthOf = (item: Item, high: number) => {
  const frame = frameOf(item);
  return Math.max(frame.box[2] * scaleOf(item, frame, high), least(high));
};

// Puts the picture into a box of the model's own size. The shadow reaches beyond it.
export function picture(item: Item, scale: Scale, draw?: Draw, { site, lazy = true, sized }: { site?: string; lazy?: boolean; sized?: (w: number, h: number) => void } = {}) {
  const box = document.createElement('i'),
    img = document.createElement('img');
  img.alt = '';
  img.draggable = false;
  if (lazy) img.loading = 'lazy';
  box.append(img);
  const fit = (frame: Frame) => {
    const k = scale(frame),
      [x, y, w, h] = frame.box,
      px = (v: number) => (v * k).toFixed(1) + 'px';
    Object.assign(box.style, { width: px(w), height: px(h) });
    Object.assign(img.style, { width: px(frame.w), height: px(frame.h), left: px(-x), top: px(-y) });
    sized?.(w * k, h * k);
  };
  const still = site ? undefined : stillOf(item);
  fit(site ? guess(item) : frameOf(item));
  const drawn = async () => {
    try {
      const drawing = await draw?.(item, 'stand', site);
      if (!drawing) return;
      if (!site) drawnFrames.set(item.model, drawing.frame);
      fit(drawing.frame);
      img.src = drawing.url;
    } catch (e) {
      console.warn(e);
    }
  };
  const show = async () => {
    const url = still?.same ? await still.url() : undefined;
    if (url) img.src = url;
    else await drawn();
  };
  void show();
  return box;
}

export function tile(choice: Choice, high: number, draw?: Draw) {
  const root = document.createElement('div'),
    button = document.createElement('button'),
    pic = document.createElement('span'),
    name = document.createElement('b');
  root.className = 'model';
  root.dataset.entry = choice.id;
  button.type = 'button';
  button.title = choice.name;
  pic.className = 'pic';
  pic.style.height = high + 'px';
  pic.append(
    picture(choice, (frame) => scaleOf(choice, frame, high), draw, {
      sized(w, h) {
        root.style.width = Math.max(w, least(high)).toFixed(0) + 'px';
        root.style.setProperty('--at', (high - h - 8).toFixed(0) + 'px');
      },
    }),
  );
  name.textContent = choice.name;
  button.append(pic, name);
  root.append(button);
  return root;
}
