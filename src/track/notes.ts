// What the track page says about fit. The two built-in plans have hand-written notes.
// Any other plan reports what was worked out from its pieces.
import { closure, inventory, levels, network, previewYaw, steepestGrade } from './plan.ts';
import { countPieces, steepestGrade as steepest, type Network, type Track } from './network.ts';
import { turntable } from './parts.ts';

const kit = 'https://www.noch.com/easy-track-railway-route-kit-st.-andreas/53620/';
const kitPlan =
  'https://www.noch.com/media/e7/ea/02/1751981087/rs_24518_Anleitung_53620_St_Andreas.pdf?ts=1751981088#page=6';
const link = (href: string, text: string) =>
  `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

function highCrossing() {
  const traced = inventory(true),
    rise = levels.high - levels.low;
  return `<p>
      This running study adapts the track arrangement of the
      ${link(kit, 'NOCH St. Andreas kit')}. We added a pair of switches between the station tracks. The exposed supports show which routes
      pass over others.
    </p>
    <h3>What to try</h3>
    <p>
      Choose <b>High siding</b> and <b>Go to approach</b>. Watch the train pass over the lower line, stop
      and back out. Try <b>Crossover</b> to see it change tracks. Route changes wait for the whole train
      to clear the switches.
    </p>
    <h3>Fit still needs checking</h3>
    <ul>
      <li id="counts">Our trace counts ${traced.total} pieces. The printed list totals 89. We traced ${traced.counts[24107]} short 24107 curves where the list gives seven. Our proposed crossover replaces two straights with four pieces, bringing this preview to ${inventory().total}.</li>
      <li id="gap">The nominal end gap is ${closure.gap.toFixed(1)} mm. Small rotations of up to ${previewYaw.toFixed(4)}° at individual joints close the display path only.</li>
      <li id="grade">Rail heights and slopes are estimates. The proposed ${rise} mm level difference leaves about ${rise - 18} mm below the upper deck at the central crossing. The steepest ramp is ${(100 * steepestGrade()).toFixed(1)}%. Vehicle clearance and climbing ability need checking.</li>
    </ul>
    <p>
      Use this preview for running tests. Before buying parts, check the
      ${link(kitPlan, 'original plan and support schedule')}
      against physical track.
    </p>`;
}
const oval =
  '<p>Falkenried uses a continuous oval with a 379 mm radius. The siding behind the station is decorative and appears only with scenery.</p><p>This track was drawn as a continuous curve. It has no verified parts list. Select the track to inspect positions along the loop.</p>';

function computed(track: Network) {
  const gaps = Object.values(track.closures),
    widest = Math.max(0, ...gaps.map((g) => g.gap)),
    grade = 100 * steepest(track);
  return `<p>This track uses ${countPieces(track.runs).total + track.turntables.length} C Track pieces.</p>
    <ul>
      <li id="gap">${
        widest < 0.05
          ? 'Every line meets its joint.'
          : `The widest gap is ${widest.toFixed(1)} mm. The play in the joints takes it up in this preview.`
      }</li>
      <li id="grade">${
        grade < 0.05
          ? 'The whole track is level.'
          : `The steepest ramp is ${grade.toFixed(1)}%. Check that your engines can climb it with a full train.`
      }</li>
      ${track.turntables
        .map((t) => `<li>${t.name} has ${t.tracks.length} tracks, 12° apart. Its bridge carries engines up to ${turntable.deck + 28} mm long. It works with a digital controller only.</li>`)
        .join('')}
    </ul>`;
}

export function fitNotes(track: Track) {
  if (track === network) return highCrossing();
  return track.single ? oval : computed(track as Network);
}
