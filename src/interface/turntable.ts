// The controls of a turntable: a dial with every track around it and the engines where they stand.
// A tap on a track sends the bridge there, a tap on the bridge turns it half round.
import { trainColor, type Driver } from '../railway/driver.ts';
import type { Bridge, Wish } from '../play/bridge.ts';
import type { Signalling } from '../play/signalling.ts';
import { towards, unit } from '../track/network.ts';
import { turntable } from '../track/parts.ts';
import { icon } from './icons.ts';

const deck = (turntable.deck / 2) * unit,
  // On the dial the bridge gets more room than the tracks around it.
  middle = 21,
  edge = 41,
  // Metres from the pivot to the outer end of the longest track that is drawn
  farthest = 48;
const out = (r: number) => (r < deck ? (r / deck) * middle : middle + ((Math.min(r, farthest) - deck) / (farthest - deck)) * (edge - middle));
const point = (r: number, a: number) => (Math.cos(a) * r).toFixed(2) + ' ' + (Math.sin(a) * r).toFixed(2);
const sector = (from: number, to: number, a: number, half: number) =>
  `M${point(from, a - half)}L${point(to, a - half)}A${to} ${to} 0 0 1 ${point(to, a + half)}L${point(from, a + half)}A${from} ${from} 0 0 0 ${point(from, a - half)}Z`;

export const nameOf = (bridge: Bridge, position: number) => {
  const i = bridge.table.tracks.findIndex((t) => t.position === position),
    { name } = bridge.table.tracks[i].run.line;
  return typeof name === 'string' ? name : 'Track ' + (i + 1);
};
// Where the bridge leads, or will lead when it has turned
export const leadsTo = (bridge: Bridge) => {
  const names = ([1, -1] as const).flatMap((way) => {
    const track = bridge.track(way);
    return track ? [nameOf(bridge, track.position)] : [];
  });
  return names.join(' – ') || 'No track';
};

// On a phone a dial takes the place of the map, and a button leads back to it.
export function dials(root: HTMLElement, signals: Signalling, swing: (bridge: Bridge, wish: Wish) => void, back: () => void) {
  const { bridges } = signals.yard;
  root.hidden = !bridges.length;
  let shown = 0;
  const now = () => bridges[shown];
  let drivers: readonly Driver[] = [],
    drawn = '',
    told = '';
  if (bridges.length) {
    root.innerHTML = `<svg viewBox="-50 -50 100 100" role="group"></svg>
    <div>
      <button class="to-track">${icon('prev')}Track</button>
      <div class="table-name"><b></b>${bridges.length > 1 ? `<button class="another" title="Another turntable" aria-label="Another turntable">${icon('next')}</button>` : ''}</div>
      <div class="table-state" aria-live="polite"></div>
      <div class="table-turns">
        <button data-turn="back" title="Previous track (,)" aria-label="Turn to the previous track">${icon('left')}</button>
        <button data-turn="half" title="Turn half round (U)">Turn round</button>
        <button data-turn="next" title="Next track (.)" aria-label="Turn to the next track">${icon('right')}</button>
      </div>
    </div>`;
    for (const button of root.querySelectorAll<HTMLButtonElement>('[data-turn]')) button.onclick = () => swing(now(), button.dataset.turn as Wish);
    root.querySelector<HTMLButtonElement>('.to-track')!.onclick = back;
    const another = root.querySelector<HTMLButtonElement>('.another');
    if (another)
      another.onclick = () => {
        shown = (shown + 1) % bridges.length;
        draw();
        update();
      };
    draw();
  }
  function draw() {
    const { table } = now(),
      svg = root.querySelector('svg')!;
    root.querySelector('b')!.textContent = table.name;
    svg.setAttribute('aria-label', table.name);
    svg.innerHTML =
      `<circle class="pit" r="${middle + 1.6}"/>` +
      table.tracks
        .map(({ position, run }, i) => {
          const a = towards(table, position),
            long = Math.max(middle + 8, out(deck + run.length * unit));
          return (
            `<g class="spoke" data-position="${position}" role="button" tabindex="0">` +
            `<path class="reach" d="${sector(middle + 2, 50, a, (Math.PI / 180) * 6)}"/>` +
            `<path class="line" d="M${point(middle + 1.6, a)}L${point(long, a)}"/>` +
            `<text transform="translate(${point(46, a)})">${i + 1}</text></g>`
          );
        })
        .join('') +
      `<g class="deck" role="button" tabindex="0" aria-label="Turn the bridge half round"><rect class="reach" x="${-middle}" y="-8" width="${2 * middle}" height="16"/>` +
      `<rect class="girder" x="${-middle}" y="-4" width="${2 * middle}" height="8" rx="1.6"/><path class="rails" d="M${-middle} -1.6H${middle}M${-middle} 1.6H${middle}"/><rect class="cabin" x="-8.6" y="4.4" width="4.6" height="4" rx="1"/></g><g class="stock"></g>`;
    for (const spoke of svg.querySelectorAll<SVGGElement>('.spoke')) {
      const position = Number(spoke.dataset.position);
      spoke.setAttribute('aria-label', nameOf(now(), position));
      spoke.append(Object.assign(document.createElementNS('http://www.w3.org/2000/svg', 'title'), { textContent: nameOf(now(), position) }));
      control(spoke, () => swing(now(), position));
    }
    control(svg.querySelector<SVGGElement>('.deck')!, () => swing(now(), 'half'));
    drawn = told = '';
  }
  function control(node: SVGGElement, act: () => void) {
    node.addEventListener('click', act);
    node.addEventListener('keydown', (e) => {
      if (e.code !== 'Space' && e.key !== 'Enter') return;
      e.preventDefault();
      e.stopPropagation();
      act();
    });
  }
  function update() {
    const bridge = now();
    if (!bridge) return;
    const { table } = bridge,
      pivot = signals.frame({ ...table, grade: 0 }),
      lines: string[] = [];
    drivers.forEach(({ train }, i) =>
      train.frames.forEach(({ x, z, dx, dz }, car) => {
        const u = x - pivot.x,
          v = z - pivot.z,
          half = train.stock[car].length / 2 - 0.5;
        const r = Math.hypot(u, v);
        if (r > farthest) return;
        // Trains on other lines may pass close by.
        const a = Math.atan2(v, u);
        if (r > deck && !table.tracks.some((t) => Math.cos(a - towards(table, t.position)) > 0.995)) return;
        const ends = [-half, half].map((d) => {
          const p = u + dx * d,
            q = v + dz * d;
          return point(out(Math.hypot(p, q)), Math.atan2(q, p));
        });
        lines.push(`<path stroke="${trainColor(i)}" d="M${ends.join('L')}"${car === Math.max(0, train.lead) ? ' class="engine"' : ''}/>`);
      }),
    );
    const text = lines.join('');
    if (text !== drawn) root.querySelector('.stock')!.innerHTML = drawn = text;
    const state = (bridge.moving ? 'Turning to ' : 'At ') + leadsTo(bridge),
      turn = ((bridge.yaw * 180) / Math.PI).toFixed(1);
    if (told === state + turn) return;
    told = state + turn;
    root.querySelector('.table-state')!.textContent = state;
    root.querySelector('.deck')!.setAttribute('transform', `rotate(${turn})`);
    for (const spoke of root.querySelectorAll<SVGGElement>('.spoke')) {
      const there = [bridge.track(1), bridge.track(-1)].some((t) => t?.position === Number(spoke.dataset.position));
      spoke.classList.toggle('there', there && !bridge.moving);
      spoke.classList.toggle('next', there && bridge.moving);
    }
  }
  return {
    trains(next: readonly Driver[]) {
      drivers = next;
      drawn = '';
    },
    show(bridge: Bridge) {
      shown = bridges.indexOf(bridge);
      draw();
      // Also while nothing moves and no more frames come
      update();
    },
    // The turntable that the keys turn
    get bridge(): Bridge | undefined {
      return now();
    },
    update,
  };
}
