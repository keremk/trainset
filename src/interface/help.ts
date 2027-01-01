// Help for the mode that is open
import { privacyLinks } from '../analytics/analytics.ts';
import { reachable } from '../ai/apps.ts';
import type { OpenProject } from '../railway/projects.ts';
import { viewsFor } from '../render/navigation.ts';
import { modal, modalHead, type UiDialogElement } from './controls.ts';
import type { Mode } from './header.ts';
import type { Tab } from './plan.ts';

type Rows = [what: string, how: string][];
const rows = (list: Rows) => `<dl>${list.map(([what, how]) => `<div><dt>${what}</dt><dd>${how}</dd></div>`).join('')}</dl>`;

function play({ line, look }: OpenProject) {
  const views = viewsFor(look.cameras).length,
    tables = !!line.turntables?.length,
    points = !line.single;
  return `<p>Every train runs by itself. Choose one above the speed, or tap one in the scene, and change its speed or direction. Tap the track board to move it${
    line.routes.length > 1 ? ', or tap points on the board to change its route' : ''
  }.</p>
  <h3>Signals</h3>
  <p>On <b>Automatic</b> the signals keep the trains apart${points ? ', and the points follow the route' : ''}. Nothing can crash. On <b>Manual</b> you set ${points ? 'the points and the signals' : 'the signals'}: tap them in the scene or on the board. Trains can crash then.${
    tables ? ' Tap a track beside a turntable to send its bridge there, or tap the bridge to turn it half round.' : ''
  }</p>
  <h3>Keys</h3>
  ${rows([
    ['Turn the view', 'Drag'],
    ['Zoom', 'Scroll or pinch'],
    ['Move the view', 'Right drag or two fingers, or W A S D'],
    ['Look at a detail', 'Double click or tap twice'],
    ['Play / Build', 'P / B'],
    ['Change camera', '1 – ' + Math.min(9, views)],
    ['Next train', 'N'],
    ['Follow another car', '←   →'],
    ['Start or stop the train', 'Space'],
    ['Stop or start all trains', 'X'],
    ['Signals Automatic / Manual', 'G'],
    ['Change speed', '↑   ↓'],
    ['Reverse', 'R'],
    ...((tables ? [['Turntable to the next track', ',   .'], ['Turntable half round', 'U']] : []) as Rows),
    ['Sound', 'M'],
    ['Whistle or horn', 'T'],
    ['Day / dusk', 'L'],
    ['Miniature focus', 'F'],
    ['Hide the controls', 'H'],
    ['Back to the start', 'Home'],
  ])}
  <p>Double-click a car to follow it. Double-click a detail on that car to keep it in view as it moves. In Cab, drag to look around.</p>`;
}
const build = () => `
  <p>The models for this layout stand in front of the table. Take one and the ground where it fits lights up. <b>From the catalog</b> brings more models.</p>
  <h3>Look around</h3>
  ${rows([
    ['Turn the table', 'Drag, or Q and E'],
    ['Move over the table', 'W A S D, or right-drag'],
    ['Zoom', 'Scroll or pinch'],
    ['Whole table / chosen model', '0 / Home'],
  ])}
  <h3>On the table</h3>
  ${rows([
    ['Choose a model', 'Click it'],
    ['Move it', '<b>Move</b> or M, then click its new place'],
    ['Move it a little', 'Arrow keys, then Enter'],
    ['Turn it', 'R or Shift + R, or its round handle'],
    ['Take it off', 'Delete'],
    ['Choose nothing', 'Click open ground, or Escape'],
  ])}
  <h3>From the front</h3>
  ${rows([
    ['Take a model', 'Click it, or pull it up'],
    ['Put it down / back', 'Click or Enter / Escape'],
    ['Look around with it', 'Drag, scroll or W A S D'],
  ])}
  <h3>Trains</h3>
  ${rows([
    ['Choose a train', 'Click its name under Trains, or the train on the table'],
    ['Couple an engine or a car', 'Click it, or drag it to its place'],
    ['Swap one', '<b>Take off</b>, then click another'],
    ['Turn one round', 'R'],
    ['Change the order', 'Drag it within the train'],
    ['Another train', '<b>New train</b>, then click the lit track'],
  ])}
  ${reachable ? `<h3>Ask AI</h3><p><b>Ask AI</b> above the table, or on a model or a train, opens Claude, ChatGPT or Codex next to this window. Say there what should change. It appears here, and you decide what stays.</p>` : ''}
  <h3>Everything else</h3>
  ${rows([
    ['Find a model', '/'],
    ['Season', '<b>Season</b> above the table: dry, autumn, snow or just rained'],
    ['Undo / redo', '⌘ or Ctrl + Z<br>Add Shift to redo'],
    ['Start over', '<b>Restore starting layout</b> in the menu at the name'],
    ['Play', 'P'],
  ])}
  <p>Changes save in this browser.</p>
  <p>H0 models are visual approximations. Dimensions and fit are unverified.</p>`;
const plan = ({ line }: OpenProject) => `
  <p>The bare track, without scenery. Its train runs along the chosen route.</p>
  ${rows([
    ['Turn the table', 'Drag'],
    ['Zoom', 'Scroll or pinch'],
    ['Whole table', '0'],
    ['Look at a rail', 'Tap it'],
    ['Move the train', 'Drag along the chart'],
    ['Start or stop the train', 'Space'],
    ['Reverse', 'R'],
    ['Play / Build', 'P / B'],
  ])}
  ${line.single ? '' : '<p><b>Fit notes</b> say how well the pieces meet and how steep the track is. <b>Parts and budget</b> lists every piece with its price.</p>'}`;

export function showHelp(mode: Mode, project: OpenProject, tab: Tab) {
  document.getElementById('guide')?.remove();
  const text = { play: () => play(project), build, plan: () => plan(project) }[mode](),
    title = { play: 'Play', build: 'Build', plan: tab === 'parts' ? 'Plan: parts and budget' : 'Plan' }[mode];
  document.body.insertAdjacentHTML('beforeend', modal('guide', modalHead(title, 'dismiss', 'Close') + text + privacyLinks()));
  document.querySelector<UiDialogElement>('#guide')!.open = true;
}
