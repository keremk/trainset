// Beside the plan of a layout that a design tool works on: what it proposed, and the owner's drawing
import type { OpenProject } from '../railway/projects.ts';
import type { Network } from '../track/network.ts';
import type { Draft } from './draft.ts';
import { proposal, sketchCard } from './proposal.ts';

export function accompany(root: HTMLElement, project: OpenProject, draft: Draft, scenery: () => void) {
  const panel = document.createElement('aside'),
    track = project.line as Network;
  panel.id = 'proposal';
  panel.setAttribute('aria-label', 'Track proposal');
  root.querySelector('#track-plan')!.append(panel);
  root.classList.add('proposed');
  const show = (draft: Draft) => proposal(panel, { draft, track, scenery });
  show(draft);
  void sketchCard(root.querySelector('#track-stage')!, project.id);
  return show;
}
