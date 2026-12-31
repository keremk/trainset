// A track from straight above, as an SVG with one group for each piece.
import { advance, everyRun, type Network } from './network.ts';
import { turntable } from './parts.ts';

export function plan(track: Network) {
  const xs = track.outline.map((p) => p[0]),
    zs = track.outline.map((p) => p[1]);
  const [x, z] = [Math.min(...xs), Math.min(...zs)],
    [w, h] = [Math.max(...xs) - x, Math.max(...zs) - z];
  const seen = new Set<string>();
  const pieces: { y: number; sku: number; d: string }[] = [];
  for (const run of everyRun(track))
    for (const part of run.parts) {
      // Two lines share the turnout where they part. Draw both of its ways.
      seen.add(part.id);
      const n = Math.max(1, Math.ceil(part.length / 30));
      const points = Array.from({ length: n + 1 }, (_, i) =>
        advance(part.start, part.shape, (part.length * i) / n),
      );
      pieces.push({
        y: track.sample(run, part.s + part.length / 2).y,
        sku: part.sku,
        d: 'M' + points.map((p) => p.x.toFixed(1) + ' ' + p.z.toFixed(1)).join('L'),
      });
    }
  pieces.sort((a, b) => a.y - b.y);
  return `<svg class="plan" viewBox="${x - 30} ${z - 30} ${w + 60} ${h + 60}" role="img" aria-label="Track plan from above">
    <polygon points="${track.outline.map((p) => p.join(',')).join(' ')}"/>
    ${track.turntables.map((t) => `<circle class="pit" cx="${t.x.toFixed(1)}" cy="${t.z.toFixed(1)}" r="${turntable.pit / 2}"/>`).join('')}
    ${pieces.map((p) => `<g data-sku="${p.sku}"><path class="bed" d="${p.d}"/><path class="rail" d="${p.d}"/></g>`).join('')}
  </svg>`;
}

const style = `.pit{fill:#8f7a5c;stroke:#6d5846;stroke-width:9}polygon{fill:#ecd6ab;stroke:#a9793f;stroke-width:12;stroke-linejoin:round}path{fill:none}.bed{stroke:#6d5846;stroke-width:42}.rail{stroke:#d9d2c6;stroke-width:17}.rail+.rail{stroke:#6d5846;stroke-width:12}`;
// The same drawing as a picture address, for a layout without pictures of its own
export function planPicture(track: Network) {
  const svg = plan(track)
    .replace('<svg class="plan"', '<svg xmlns="http://www.w3.org/2000/svg"')
    .replace(/(<path class="rail" d="[^"]*"\/>)/g, '$1$1')
    .replace('<polygon', '<style>' + style + '</style><polygon');
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
