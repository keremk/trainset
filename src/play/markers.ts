// Signs over the scene in Play: points and signals to tap, and the name of every train. They
// follow the camera, and hide where a hill or the edge of the window is in the way.
import * as T from 'three';
import { headOf, trainColor } from '../railway/driver.ts';
import { clamp } from '../render/kit.ts';
import { worst } from '../interface/board.ts';
import type { PlayDriver } from './play.ts';
import type { Signalling } from './signalling.ts';
import type { Bridge, Wish } from './bridge.ts';
import type { Points, Signal } from './yard.ts';
import { towards } from '../track/network.ts';
import { turntable } from '../track/parts.ts';

interface Mark {
  node: HTMLElement;
  at: T.Vector3;
  // How far above the place it floats, in metres
  lift: number;
  hidden: boolean;
  shown: string;
  refresh: () => string;
}
const fork =
  '<svg viewBox="0 0 36 36" aria-hidden="true"><g><path class="stem" d="M18 31V21"/><path class="a" d="M18 21V6"/><path class="b" d="M18 21C18 14 21 11 27 7"/></g></svg>';

export function markers(
  root: HTMLElement,
  signals: Signalling,
  hooks: { points: (p: Points) => void; signal: (s: Signal) => void; swing: (bridge: Bridge, wish: Wish) => void; train: (i: number) => void },
) {
  const { yard, frame, height } = signals,
    marks: Mark[] = [];
  let tags: Mark[] = [];
  const at = new T.Vector3(),
    to = new T.Vector3(),
    ray = new T.Vector3();
  function add(kind: string, act: () => void, html = '') {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = 'mark ' + kind;
    // The board has the same controls for the keyboard and for screen readers.
    node.tabIndex = -1;
    node.setAttribute('aria-hidden', 'true');
    node.innerHTML = html;
    node.onclick = act;
    node.style.display = 'none';
    root.append(node);
    return node;
  }
  let camera: T.PerspectiveCamera | undefined;
  for (const { points, at: toe } of signals.stands) {
    const node = add('points', () => hooks.points(points), '<span>' + fork + '</span>');
    // The picture has a straight leg and one that turns off. Find out which is which, and turn it
    // the way that the rails point on the screen.
    const ends = points.legs.map((_, i) => frame(yard.leg(points, i, 230))),
      [a, b] = ends,
      right = (a.x - toe.x) * (b.z - toe.z) - (a.z - toe.z) * (b.x - toe.x) > 0,
      group = node.querySelector('g')!;
    const middle = new T.Vector3((a.x + b.x) / 2, toe.y, (a.z + b.z) / 2);
    marks.push({
      node,
      at: toe,
      lift: 0.4,
      hidden: false,
      shown: '',
      refresh: () => {
        const p = at.copy(toe).project(camera!),
          x = p.x * camera!.aspect,
          { y } = p,
          q = to.copy(middle).project(camera!);
        const turn = Math.round((Math.atan2(q.x * camera!.aspect - x, q.y - y) * 180) / Math.PI);
        const now = points.set + '/' + turn;
        node.classList.toggle('branch', points.set > 0);
        group.setAttribute('transform', `rotate(${turn} 18 18) ${right ? '' : 'translate(36 0) scale(-1 1)'}`);
        return now;
      },
    });
  }
  for (const { signal, at: post } of signals.posts) {
    const node = add('signal', () => hooks.signal(signal), '<span><i></i></span>');
    marks.push({
      node,
      at: post,
      lift: 1.6,
      hidden: false,
      shown: '',
      refresh: () => {
        const now = worst(signal) + (signal.held ? ' held' : '');
        node.className = 'mark signal ' + now;
        return now;
      },
    });
  }
  // One number for each track around a turntable. They match the dial.
  for (const bridge of yard.bridges) {
    const { table } = bridge,
      spot = (a: number, r: number) => {
        const { x, y = 0, z } = frame({ ...table, x: table.x + Math.cos(a) * r, z: table.z + Math.sin(a) * r, grade: 0 });
        return new T.Vector3(x, y, z);
      };
    table.tracks.forEach(({ position }, i) => {
      const node = add('track', () => hooks.swing(bridge, position), '<span>' + (i + 1) + '</span>');
      marks.push({
        node,
        at: spot(towards(table, position), turntable.pit / 2 + 26),
        lift: 0.6,
        hidden: false,
        shown: '',
        refresh: () => {
          const now = bridge.faces(position) ? 'there' : '-';
          node.classList.toggle('there', now === 'there');
          return now;
        },
      });
    });
  }
  let count = 0;
  // Where signs are in this picture. A signal gives way where there is no room, and is still on
  // the board.
  const taken: { x: number; y: number }[] = [];

  return {
    trains(drivers: readonly PlayDriver[]) {
      for (const { node } of tags) node.remove();
      tags = drivers.map((driver, i) => {
        const node = add('train', () => hooks.train(i));
        node.style.setProperty('--train', trainColor(i));
        const name = document.createElement('span');
        name.textContent = driver.name;
        node.append(name);
        return { node, at: new T.Vector3(), lift: 5, hidden: false, shown: '', refresh: () => '' };
      });
    },
    // "own" is the train that the camera rides on. It needs no name in the picture.
    update(view: T.PerspectiveCamera, width: number, height2: number, drivers: readonly PlayDriver[], own: number) {
      camera = view;
      view.updateMatrixWorld();
      count++;
      taken.length = 0;
      tags.forEach((tag, i) => {
        const { x, y = 0.6, z } = headOf(drivers[i].train);
        tag.at.set(x, y, z);
      });
      [...marks, ...tags].forEach((mark, i) => {
        const { node } = mark;
        at.copy(mark.at);
        at.y += mark.lift;
        const away = at.distanceTo(view.position);
        // Look for hills in between now and then, a few signs at a time.
        if ((count + i) % 12 === 0 || !mark.shown) {
          mark.shown ||= ' ';
          mark.hidden = false;
          ray.subVectors(view.position, at).normalize();
          for (let d = 5; d < Math.min(away, 160); d += 2.5)
            if (at.y + ray.y * d < height(at.x + ray.x * d, at.z + ray.z * d) - 0.6) {
              mark.hidden = true;
              break;
            }
        }
        to.copy(at).project(view);
        const tag = i >= marks.length,
          left = ((to.x + 1) / 2) * width,
          top = ((1 - to.y) / 2) * height2;
        const seen =
          !mark.hidden &&
          to.z < 1 &&
          Math.abs(to.x) < 1.02 &&
          Math.abs(to.y) < 1.02 &&
          !(tag && i - marks.length === own) &&
          !(
            i >= signals.stands.length &&
            !tag &&
            // A little less when it is already there, so that it doesn't flicker
            taken.some((o) => Math.hypot(o.x - left, o.y - top) < (node.style.display ? 31 : 27))
          );
        if (node.style.display !== (seen ? '' : 'none')) node.style.display = seen ? '' : 'none';
        if (!seen) return;
        if (!tag) taken.push({ x: left, y: top });
        const size = clamp((tag ? 130 : 78) / away, tag ? 0.86 : 0.74, 1);
        node.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px) translate(-50%,${tag ? '-100%' : '-50%'}) scale(${size.toFixed(3)})`;
        mark.shown = mark.refresh() || ' ';
      });
    },
    show(on: boolean) {
      if (root.hidden === on) root.hidden = !on;
    },
    shake(points: Points) {
      const i = signals.stands.findIndex((s) => s.points === points),
        { node } = marks[i];
      node.classList.remove('locked');
      node.getBoundingClientRect();
      node.classList.add('locked');
    },
  };
}
export type Markers = ReturnType<typeof markers>;
