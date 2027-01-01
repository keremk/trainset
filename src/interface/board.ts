// The track board: the whole line on a small map, as in a signal box. Tap points to set them, a
// signal to hold trains there, a train to choose it, or the line to move a train on Automatic.
import { headOf, trainColor, type Driver } from '../railway/driver.ts';
import type { Signalling } from '../play/signalling.ts';
import type { Bridge, Wish } from '../play/bridge.ts';
import { legOf, type Aspect, type Points, type Signal } from '../play/yard.ts';
import { unit, type Route } from '../track/network.ts';

export interface BoardHooks {
  points: (p: Points) => void;
  signal: (s: Signal) => void;
  swing: (bridge: Bridge, wish: Wish) => void;
  // On a phone a tap on a turntable opens its dial, also where its engines stand.
  small?: () => boolean;
  train: (i: number) => void;
  line: (x: number, z: number) => void;
}
const order: Aspect[] = ['green', 'yellow', 'red'];
export const worst = ({ along, back }: Signal) => order[Math.max(order.indexOf(along), order.indexOf(back))];
export const straight = (p: Points, leg = p.set) => {
  const step = p.way > 0 ? p.legs[leg].line.pieces[0] : p.legs[leg].line.pieces.at(-1);
  return typeof step === 'object' && step.path === 'through' ? 'straight on' : 'to the branch';
};
const svgNode = <K extends keyof SVGElementTagNameMap>(name: K, attributes: Record<string, string | number>) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
};

export function board(svg: SVGSVGElement, signals: Signalling, hooks: BoardHooks) {
  const { yard, frame } = signals,
    line = yard.track;
  // Room for the track, and beside it for signals. The extent is half of the table.
  const [w, h] = line.single ? [82, 43] : [line.extent.x, line.extent.z],
    k = (2 * w) / 262,
    [x, z] = [w + 13 * k, h + 13 * k].map(Math.round);
  svg.setAttribute('viewBox', [-x, -z, 2 * x, 2 * z].join(' '));
  svg.style.aspectRatio = x + '/' + z;
  const trace = (length: number, at: (s: number) => { x: number; z: number }, step = 32) => {
    const n = Math.max(2, Math.ceil(length / step));
    return (
      'M' +
      Array.from({ length: n + 1 }, (_, i) => {
        const { x, z } = at((i * length) / n);
        return x.toFixed(2) + ' ' + z.toFixed(2);
      }).join('L')
    );
  };
  const track = line.runs.map((run) => trace(run.length, (s) => frame(line.sample(run, s)))).join('');
  // Pits with their bridges. The dial below the map has room for every track around them.
  const tables = yard.bridges.map((bridge) => {
    const { x, z } = frame({ ...bridge.table, grade: 0 });
    return { bridge, at: { x, z }, r: Math.max((bridge.deck.length / 2) * unit, 6 * k), shown: '' };
  });
  svg.innerHTML =
    (line.single
      ? '<path class="line" d="M-14 -33q5 0 10 4t10 3h26M-27 21v19m-4-19v19" stroke-width="1.6"/><rect class="stop" x="-3" y="21" width="18" height="5" rx="1"/>'
      : '') +
    `<path class="line" stroke-width="${3 * k}" d="${track}"/>` +
    tables.map(({ at, r }) => `<g class="table"><circle cx="${at.x}" cy="${at.z}" r="${r}" stroke-width="${1.4 * k}"/><path stroke-width="${3.4 * k}"/></g>`).join('') +
    `<path id="active-route" stroke-width="${2.4 * k}"/>` +
    '<g id="board-signals"></g><g id="board-points"></g><g id="traffic"></g><g id="dots"></g>';
  const layer = (id: string) => svg.querySelector<SVGGElement>('#' + id)!;
  const course = svg.querySelector<SVGPathElement>('#active-route')!;

  const decks = [...svg.querySelectorAll<SVGPathElement>('.table path')];
  const switches = yard.points.map((points) => {
    const toe = frame(yard.toe(points)),
      group = svgNode('g', { class: 'points', tabindex: 0, role: 'button', 'data-points': points.number });
    const legs = points.legs.map((run, i) => {
      const long = Math.min((23 * k) / unit, run.length),
        d = trace(long, (s) => frame(yard.leg(points, i, s)), 20);
      return svgNode('path', { class: 'leg', d, 'stroke-width': 4.6 * k });
    });
    const disc = svgNode('circle', { cx: toe.x, cy: toe.z, r: 5.4 * k, 'stroke-width': 2 * k });
    group.append(...legs, disc);
    layer('board-points').append(group);
    return { points, group, legs, at: toe, shown: '' };
  });
  const lamps = yard.signals.map((signal) => {
    const f = frame(line.sample(signal.run, signal.s)),
      x = f.x - f.dz * signal.side * 9 * k,
      z = f.z + f.dx * signal.side * 9 * k;
    const group = svgNode('g', { class: 'signal', 'data-signal': signal.id });
    group.append(
      svgNode('path', { class: 'post', d: `M${f.x} ${f.z}L${x} ${z}`, 'stroke-width': 1.3 * k }),
      svgNode('circle', { cx: x, cy: z, r: 3.7 * k, 'stroke-width': 1.5 * k }),
    );
    layer('board-signals').append(group);
    return { signal, group, at: { x, z }, shown: '' };
  });
  for (const { points, group } of switches)
    group.addEventListener('keydown', (e) => press(e, () => hooks.points(points)));
  for (const { signal, group } of lamps) group.addEventListener('keydown', (e) => press(e, () => hooks.signal(signal)));
  function press(e: KeyboardEvent, act: () => void) {
    if (e.code !== 'Space' && e.key !== 'Enter') return;
    e.preventDefault();
    e.stopPropagation();
    act();
  }

  let drivers: readonly Driver[] = [],
    dots: SVGCircleElement[][] = [],
    playing = false,
    shownCourse = '';
  // Fingers are thicker than a line. The nearest thing within reach is the one that is meant.
  svg.addEventListener('pointerdown', (e) => {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse()),
      pixel = 1 / matrix.a,
      far = (p: { x: number; z: number }) => Math.hypot(p.x - x, p.z - y) / pixel;
    const near = <V extends { at: { x: number; z: number } }>(list: V[], reach: number) => {
      const best = list.reduce<V | undefined>((a, b) => (!a || far(b.at) < far(a.at) ? b : a), undefined);
      return best && far(best.at) < reach ? { item: best, far: far(best.at) } : undefined;
    };
    const touch = e.pointerType === 'touch' ? 1.4 : 1,
      a = near(switches, 17 * touch),
      b = playing ? near(lamps, 13 * touch) : undefined;
    const engines = drivers.map(({ train }, i) => ({ at: headOf(train), i })),
      c = near(engines, 11 * touch);
    const table = tables.length ? tables.reduce((a, b) => (far(b.at) < far(a.at) ? b : a)) : undefined;
    if (table && hooks.small?.() && far(table.at) < 24) hooks.swing(table.bridge, 'half');
    else if (a && a.far <= Math.min(b?.far ?? Infinity, (c?.far ?? Infinity) + 3)) hooks.points(a.item.points);
    else if (b && b.far <= (c?.far ?? Infinity)) hooks.signal(b.item.signal);
    else if (c) hooks.train(c.item.i);
    else if (table && far(table.at) * pixel < table.r + 2 * k) hooks.swing(table.bridge, 'half');
    else hooks.line(x, y);
  });

  return {
    // The trains on the board. The first one keeps the numbered dots.
    trains(next: readonly Driver[], selected: number, play: boolean) {
      drivers = next;
      playing = play;
      svg.classList.toggle('playing', play);
      layer('traffic').replaceChildren();
      layer('dots').replaceChildren();
      dots = drivers.map(({ train }, t) => {
        const group = svgNode('g', { class: t === selected ? 'train selected' : 'train', style: 'color:' + trainColor(t) }),
          head = Math.max(0, train.lead),
          own = train.stock.map((_, i) => {
            const dot = svgNode('circle', { r: (i !== head ? 3 : t === selected ? 5.6 : 4.8) * k, 'stroke-width': (i !== head ? 1 : 1.8) * k });
            if (!t) dot.id = 'dot' + i;
            return dot;
          });
        // The engine lies on top of its train.
        (t ? group : layer('dots')).append(...own.filter((_, i) => i !== head).reverse(), own[head]);
        if (t) layer('traffic').append(group);
        else {
          layer('dots').setAttribute('class', group.getAttribute('class')!);
          layer('dots').setAttribute('style', group.getAttribute('style')!);
        }
        return own;
      });
      course.style.color = trainColor(selected);
      shownCourse = '';
      for (const { signal, group } of lamps) {
        if (play) {
          group.setAttribute('tabindex', '0');
          group.setAttribute('role', 'button');
          group.setAttribute('aria-label', 'Signal ' + signal.id);
        } else for (const name of ['tabindex', 'role', 'aria-label']) group.removeAttribute(name);
      }
    },
    // "wanted" is a route that the timetable takes as soon as it can.
    update(route: Route, wanted?: readonly string[]) {
      drivers.forEach(({ train }, t) =>
        train.frames.forEach((f, i) =>
          dots[t][i]?.setAttribute('transform', 'translate(' + f.x.toFixed(2) + ' ' + f.z.toFixed(2) + ')'),
        ),
      );
      tables.forEach((table, i) => {
        const { bridge, at, r } = table,
          turn = bridge.yaw.toFixed(2);
        if (table.shown === turn) return;
        table.shown = turn;
        const u = Math.cos(bridge.yaw) * r,
          v = Math.sin(bridge.yaw) * r;
        decks[i].setAttribute('d', `M${at.x - u} ${at.z - v}L${at.x + u} ${at.z + v}`);
      });
      if (shownCourse !== route.name) {
        shownCourse = route.name;
        course.setAttribute('d', trace(route.length, (s) => frame(route.at(s))));
      }
      for (const item of switches) {
        const { points, group, legs } = item,
          next = wanted && legOf(points, wanted),
          turning = next !== undefined && next !== points.set,
          shown = points.set + (turning ? '/' + next : '');
        if (item.shown === shown) continue;
        item.shown = shown;
        legs.forEach((leg, i) => leg.classList.toggle('set', i === points.set));
        group.classList.toggle('turning', turning);
        // The leg that is set lies over the gap in the other one.
        group.prepend(...legs.filter((_, i) => i !== points.set));
        group.setAttribute('aria-label', `Points ${points.number}, set ${straight(points)}`);
      }
      for (const item of lamps) {
        const { signal, group } = item,
          shown = worst(signal) + (signal.held ? ' held' : '');
        if (item.shown === shown) continue;
        item.shown = shown;
        group.setAttribute('class', 'signal ' + shown);
        if (playing) group.setAttribute('aria-label', `Signal, ${worst(signal)}${signal.held ? ', held' : ''}`);
      }
    },
    shake(points: Points) {
      const group = switches.find((s) => s.points === points)!.group;
      group.classList.remove('locked');
      group.getBoundingClientRect();
      group.classList.add('locked');
    },
  };
}
export type Board = ReturnType<typeof board>;
