// What a layout shows while it loads. Play looks out of the coach window, which grows until it is
// the whole page. Build and Plan lift the table onto the workbench. Both go over into the layout.
import type { Kept } from '../project/store.ts';
import type { OpenProject } from '../railway/projects.ts';
import { filmed } from '../start/films.ts';
import { artwork } from '../start/media.ts';
import type { Mode } from './header.ts';
import { logo } from './logo.ts';

// The start page hands over the window and the table that it shows.
export interface Origin {
  glass: DOMRect;
  table?: DOMRect;
  clip?: HTMLVideoElement;
  // The share of the picture's height that the window is cut from
  focus: number;
}
export interface Opening {
  say: (words: string) => void;
  end: () => void;
  // While the plan is in front
  hide: (on: boolean) => void;
  fail: (title: string, text?: string) => void;
  // Where the train of the clip is now
  place: () => { at: number; speed: number } | undefined;
}
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
// Most of what fails works the next time.
function again() {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Reload';
  button.onclick = () => location.reload();
  return button;
}
const calm = matchMedia('(prefers-reduced-motion: reduce)'),
  upright = matchMedia('(max-aspect-ratio: 4/5)');
const long = 850,
  steps = 26;
const ease = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
const between = (a: Box, b: Box, k: number): Box => ({
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
  w: a.w + (b.w - a.w) * k,
  h: a.h + (b.h - a.h) * k,
});
const boxOf = ({ x, y, width: w, height: h }: DOMRect): Box => ({ x, y, w, h });
const move = (x: number, y: number, sx: number, sy = sx) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${sx.toFixed(5)}, ${sy.toFixed(5)})`;

// The picture keeps its shape while its frame changes from one shape to another. Only transforms
// move, so this stays smooth while the page is busy building the railway.
function grow(frame: HTMLElement, picture: HTMLElement, from: Box, to: Box, ratio: number, focus: number) {
  const radius = 30,
    wide = (radius * to.w) / from.w,
    high = (radius * to.h) / from.h;
  Object.assign(frame.style, { width: to.w + 'px', height: to.h + 'px', borderRadius: `${wide}px / ${high}px` });
  const full = Math.max(to.w, to.h * ratio);
  Object.assign(picture.style, { width: full + 'px', height: full / ratio + 'px' });
  const frames: Keyframe[] = [],
    inner: Keyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const k = ease(i / steps),
      box = between(from, to, k),
      // At the end the round corners are outside the page.
      dx = wide * 0.32 * k,
      dy = high * 0.32 * k,
      sx = (box.w + 2 * dx) / to.w,
      sy = (box.h + 2 * dy) / to.h,
      w = Math.max(box.w, box.h * ratio),
      scale = w / full,
      // Measured from the corner of the frame
      x = dx + (box.w - w) / 2,
      y = dy + (box.h - w / ratio) * (focus + (0.5 - focus) * k);
    frames.push({ transform: move(box.x - dx, box.y - dy, sx, sy) });
    inner.push({ transform: move(x / sx, y / sy, scale / sx, scale / sy) });
  }
  const options: KeyframeAnimationOptions = { duration: calm.matches ? 1 : long, fill: 'both' };
  picture.animate(inner, options);
  return frame.animate(frames, options);
}

export function opening(project: OpenProject, mode: Mode, kept?: Kept, from?: Origin): Opening {
  document.getElementById('boot')?.remove();
  const root = document.createElement('div');
  root.id = 'boot';
  root.setAttribute('role', 'status');
  root.className = mode === 'play' ? 'window' : 'bench';
  if (from) root.classList.add('grows');
  root.innerHTML = `<div class="ground"></div><div class="lens"></div>
    <div class="wait">${logo}<div><b>${project.title}</b><span>Fetching the layout</span></div></div>`;
  document.body.append(root);
  const $ = <E extends HTMLElement>(q: string) => root.querySelector<E>(q)!;
  const lens = $('.lens'),
    words = $('.wait span');
  // A copy looks like its starter until it has pictures of its own.
  const origin = kept ? kept.copy?.from : project.id,
    { pictures } = kept ?? {},
    art = pictures ? { still: pictures.window, table: pictures.table } : origin ? { still: artwork(origin).still, table: artwork(origin).turns.at(7) ?? artwork(origin).turns[0] } : undefined;
  const film = mode === 'play' && !pictures && origin ? artwork(origin) : undefined,
    tall = upright.matches ? film?.up : undefined,
    gone = new AbortController(),
    page = { x: 0, y: 0, w: innerWidth, h: innerHeight };
  let clip = film ? from?.clip : undefined;
  const started = performance.now();
  const image = (src: string) => Object.assign(new Image(), { src, alt: '' });
  if (!art) lens.remove();
  else if (mode === 'play') {
    const picture = document.createElement('div');
    picture.append(image(art.still));
    if (clip) picture.append(clip);
    lens.append(picture);
    if (from) {
      const ratio = clip?.videoWidth ? clip.videoWidth / clip.videoHeight : 1440 / 760;
      grow(lens, picture, boxOf(from.glass), page, ratio, from.focus);
      void clip?.play().catch(() => {});
    }
    // A page that is taller than wide has a view of its own, which comes in over the other one.
    if (tall) {
      const over = image(tall.still);
      over.className = 'tall';
      lens.append(over);
      clip = undefined;
    }
    if (!clip) void roll(tall?.clip ?? film?.clip);
  } else {
    const picture = image(art.table);
    lens.append(picture);
    const wide = Math.min(page.w * 0.94, (page.h - 150) * 1.44, 1000),
      to = { x: (page.w - wide) / 2, y: (page.h - wide / 1.44) * 0.52, w: wide, h: wide / 1.44 };
    Object.assign(lens.style, { width: wide + 'px', height: wide / 1.44 + 'px', transform: move(to.x, to.y, 1) });
    if (from?.table?.width) {
      const at = boxOf(from.table);
      lens.animate([{ transform: move(at.x, at.y, at.w / wide) }, { transform: move(to.x, to.y, 1) }], {
        duration: calm.matches ? 1 : long,
        easing: 'cubic-bezier(.62,.02,.18,1)',
      });
    }
  }
  // The picture comes to life once its clip is there. Until then the train stands where the clip begins.
  async function roll(src?: string) {
    const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!src || calm.matches || saving) return;
    try {
      // Safari streams video only from servers that can send part of a file.
      const response = await fetch(src, { signal: gone.signal });
      if (!response.ok) return;
      const video = Object.assign(document.createElement('video'), { src: URL.createObjectURL(await response.blob()), muted: true, loop: true, playsInline: true });
      video.className = tall ? 'tall' : '';
      video.onplaying = () => {
        if (gone.signal.aborted) return;
        video.classList.add('playing');
        clip = video;
      };
      (tall ? lens : lens.firstElementChild!).append(video);
      await video.play();
    } catch {
      // The still remains.
    }
  }
  let over = false;
  return {
    say(text) {
      if (!over) words.textContent = text;
    },
    hide(on) {
      root.hidden = on;
    },
    place() {
      if (mode !== 'play' || pictures || !origin || !art) return;
      return filmed(origin, clip && !clip.paused ? clip.currentTime : 0, project.speed, !!tall);
    },
    end() {
      over = true;
      gone.abort();
      const leave = () => {
        root.classList.add('ready');
        setTimeout(() => {
          for (const video of root.querySelectorAll('video')) {
            video.pause();
            if (video.src.startsWith('blob:')) URL.revokeObjectURL(video.src);
          }
          root.remove();
        }, 700);
      };
      // A layout that loads at once still opens with its whole movement.
      const left = from && !calm.matches ? long - (performance.now() - started) : 0;
      left > 0 && !root.hidden ? setTimeout(leave, left) : leave();
    },
    fail(title, text = '') {
      over = true;
      root.hidden = false;
      root.classList.add('failed');
      $('.wait b').textContent = title;
      words.textContent = text;
      $('.wait button')?.remove();
      if (text) $('.wait').append(again());
    },
  };
}
