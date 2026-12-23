// The track page of a layout that a design tool works on.
import { layoutUrl } from '../interface/layouts.ts';
import type { OpenProject } from '../railway/projects.ts';
import type { Network } from '../track/network.ts';
import { compose } from './draft.ts';
import { follow } from './live.ts';
import { proposal, sketchCard } from './proposal.ts';
import type { Kept } from './store.ts';
import { installThemes } from './theme.ts';

export function accompany(project: OpenProject, kept: Kept) {
  const panel = document.createElement('aside');
  panel.id = 'proposal';
  panel.setAttribute('aria-label', 'Track proposal');
  document.querySelector('main')!.append(panel);
  document.body.classList.add('proposed');
  const scenery = () => document.getElementById('show-scenery')!.click();
  let draft = kept.draft!;
  const track = project.line as Network;
  if (kept.key)
    follow(kept, {
      change(now) {
        const same = now.track?.revision === draft.track!.revision;
        const first = !Object.keys(draft.files).length && Object.keys(now.files).length;
        draft = now;
        // Another track needs another preview.
        if (!same) return location.reload();
        // The scenery begins, so let the owner watch it grow.
        if (first) return location.assign(layoutUrl(project.id, 'run'));
        const { theme, title } = compose(now);
        installThemes([{ ...project, theme }], theme);
        document.querySelector('.project-switch span')!.textContent = title;
        show();
      },
      async ask() {
        if (!Object.keys(draft.files).length) return { error: 'There is no scenery yet.' };
        // Scenery is drawn on its own page. The question reaches it there.
        location.assign(layoutUrl(project.id, 'run'));
        return new Promise(() => {});
      },
    });
  const show = () => proposal(panel, { draft, track, scenery });
  show();
  void sketchCard(document.getElementById('stage')!, project.id);
}
