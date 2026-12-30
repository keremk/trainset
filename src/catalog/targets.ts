// The layouts that the catalog page can fill: the owner's and those that come with the app.
import { compose, saveName } from '../project/draft.ts';
import { isCopy, projectOf } from '../project/copies.ts';
import { list } from '../project/store.ts';
import type { Project } from '../project/format.ts';
import { isEarlier, readSave, readTable, startingTable, type Layout } from '../railway/layout.ts';
import { open, openingLayout, projects, starters } from '../railway/projects.ts';
import { artwork } from '../start/media.ts';
import { LayoutModels } from './layout-models.ts';
import { drafted } from './sets.ts';

export interface Place {
  id: string;
  title: string;
  place: string;
  picture?: string;
  models: LayoutModels;
}
const store = () => {
  try {
    return localStorage;
  } catch {
    return undefined; // private mode
  }
};
// What stands on the layout, as far as its save tells. The table of a starter as it comes is known
// only once it's open.
type Used = Pick<Layout, 'trains' | 'scenery'>;
function used(save: string, set: string, start: Used): Used {
  try {
    const saved = readTable(readSave(store()?.getItem(save) ?? '', { set })),
      trains = isEarlier(saved) ? [{ id: 'train-1', cars: saved.train }] : saved.trains;
    return { trains, scenery: saved.scenery };
  } catch {
    /* Nothing was changed yet. */
  }
  return start;
}

export async function places(): Promise<{ places: Place[]; themes: Project[] }> {
  const themes: Project[] = [];
  const own = (await list().catch(() => [])).flatMap((kept): Place[] => {
    const { id, draft, pictures } = kept;
    try {
      if (isCopy(kept)) {
        const { from, title, start } = kept.copy,
          project = open(projectOf(kept)),
          models = new LayoutModels(project.save, from, store(), project.rules);
        models.count(used(project.save, from, startingTable(start, project.rules) ?? openingLayout(project)));
        const picture = pictures?.top ?? artwork(from).thumb;
        themes.push(project);
        return [{ id, title, place: 'My layout', picture, models }];
      }
      if (!draft?.track || draft.approved !== draft.track.revision || !draft.files['landscape.js']) return [];
      const save = saveName(id),
        models = new LayoutModels(save, id, store(), { set: id, home: id });
      models.count(used(save, drafted, { trains: [], scenery: [] }));
      themes.push(compose(draft));
      return [{ id, title: draft.title, place: 'My layout', picture: pictures?.top, models }];
    } catch {
      return []; // One damaged layout must not hide the rest of the catalog.
    }
  });
  const ours = Object.values(starters).map(({ id, title, place }): Place => {
    const { rules } = projects[id],
      models = new LayoutModels(rules.key, id, store(), rules);
    models.count(used(rules.key, id, openingLayout(projects[id])));
    return { id, title, place, picture: artwork(id).thumb, models };
  });
  return { places: [...own, ...ours], themes };
}

const remembered = 'layoutyard.filling';
export const lastPlace = () => store()?.getItem(remembered) ?? undefined;
export function rememberPlace(id: string) {
  try {
    store()?.setItem(remembered, id);
  } catch {
    /* The choice lasts for this visit. */
  }
}
