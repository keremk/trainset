// Plan: the bare track with a train on it, and what all of it costs. Each has a tab.
import { ensure } from '../catalog/bodies.ts';
import type { Draft } from '../project/draft.ts';
import type { Kept } from '../project/store.ts';
import { allCars, readTrains } from '../railway/layout.ts';
import { openingLayout, type OpenProject } from '../railway/projects.ts';
import { cameras, study } from '../track/study.ts';
import { icon } from './icons.ts';
import { nameNow } from './layouts.ts';
import { projects } from '../railway/projects.ts';

export type Tab = 'track' | 'parts';
// The train, as the scenery and the plan hand it to each other
export interface Handoff {
  front: number;
  route: string;
  pending?: string;
  direction: number;
  paused: boolean;
  speed: number;
}
export interface Plan {
  show: (tab: Tab, at?: Handoff) => void;
  // Says where the train is, if somebody moved it here.
  hide: () => Handoff | undefined;
  // The AI app has changed something that leaves the track as it is.
  change: (draft: Draft) => void;
}

export async function makePlan(
  project: OpenProject,
  kept: Kept | undefined,
  hooks: { tab: (tab: Tab) => void; scenery: () => void; say: (text: string, time?: number) => void },
): Promise<Plan> {
  const { line, rules } = project;
  // The owner's trains, which may have vehicles from any layout
  const base = openingLayout(project);
  let { trains } = base;
  try {
    trains = readTrains(localStorage.getItem(projects[nameNow(project.id)].rules.key), base, rules);
  } catch {
    /* private mode */
  }
  await ensure(allCars({ trains }).map((car) => car.model));

  const root = document.createElement('main');
  root.id = 'plan';
  root.innerHTML = `
    <div class="over" id="plan-strip">
      ${line.single ? '' : `<div class="tabs" role="group" aria-label="Plan"><button type="button" data-tab="track">Track</button><button type="button" data-tab="parts">Parts and budget</button></div><hr>`}
      <div id="track-views" class="of-track" role="group" aria-label="View">${cameras}</div>
      <hr class="of-track">
      <button type="button" id="notes" class="of-track">Fit notes</button>
      <button type="button" id="copy-list" class="of-parts" title="Copy list">${icon('copy')}<span>Copy list</span></button>
      <button type="button" id="print-list" class="of-parts" title="Print">${icon('print')}<span>Print</span></button>
    </div>`;
  document.body.append(root);
  const track = study(root, { id: project.id, track: line, speed: project.speed, trains });
  track.run(false);
  root.hidden = true;

  let draft = kept?.draft,
    now: Tab = 'track',
    list: ReturnType<typeof import('../parts/parts.ts').parts> | undefined;
  const tell = draft && (await import('../project/accompany.ts')).accompany(root, project, draft, hooks.scenery);
  const box = document.createElement('div');
  box.id = 'parts';
  root.append(box);
  async function openParts() {
    if (list) return;
    const { parts } = await import('../parts/parts.ts');
    list = parts(box, project, draft);
  }
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-tab]')];
  function turn(tab: Tab) {
    now = tab;
    root.dataset.tab = tab;
    for (const b of tabs) b.setAttribute('aria-pressed', String(b.dataset.tab === tab));
    track.run(tab === 'track' && !root.hidden);
    if (tab === 'parts') void openParts().catch((e) => {
      console.error(e);
      hooks.say('The parts list could not be opened. Check your connection and try again.', 6000);
    });
  }
  for (const b of tabs)
    b.onclick = () => {
      const tab = b.dataset.tab as Tab;
      if (tab === now) return;
      turn(tab);
      hooks.tab(tab);
    };
  root.querySelector<HTMLElement>('#print-list')!.onclick = () => list?.print();
  root.querySelector<HTMLElement>('#copy-list')!.onclick = async () => {
    if (list) hooks.say((await list.copy()) ? 'The list is copied' : 'This browser could not copy the list');
  };
  return {
    show(tab, at) {
      root.hidden = false;
      if (at) track.take(at);
      turn(line.single ? 'track' : tab);
    },
    hide() {
      root.hidden = true;
      track.run(false);
      return track.give();
    },
    change(news) {
      draft = news;
      tell?.(news);
      list = undefined;
      if (now === 'parts' && !root.hidden) turn('parts');
    },
  };
}
