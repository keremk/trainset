// The layouts that the catalog page can fill: the owner's and those that come with the app.
import { compose, saveName } from '../project/draft.ts';
import { isCopy, projectOf } from '../project/copies.ts';
import { list } from '../project/store.ts';
import type { Project } from '../project/format.ts';
import { isEarlier, readSave, type Layout } from '../railway/layout.ts';
import { openingLayout, projects, starters } from '../railway/projects.ts';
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
    const saved = JSON.parse(readSave(store()?.getItem(save) ?? '', { set })),
      { scenery } = saved as Layout,
      trains = isEarlier(saved) ? [{ id: 'train-1', cars: saved.train }] : (saved as Layout).trains;
    if (Array.isArray(scenery) && trains.every((t) => Array.isArray(t.cars))) return { trains, scenery };
  } catch {
    /* Nothing was changed yet. */
  }
  return start;
}

export async function places(): Promise<{ places: Place[]; themes: Project[] }> {
  const themes: Project[] = [];
  const own = (await list().catch(() => [])).flatMap((kept): Place[] => {
    const { id, draft, pictures } = kept;
    if (isCopy(kept)) {
      // What was made for the starter is at hand on its copy, too.
      const { from, title, project, start } = kept.copy,
        save = saveName(id),
        models = new LayoutModels(save, from, store(), { set: from, home: from });
      themes.push(projectOf(kept));
      models.count(used(save, from, start ?? openingLayout({ ...projects[from], ...project })));
      return [{ id, title, place: 'My layout', picture: pictures?.top ?? artwork(from).thumb, models }];
    }
    if (!draft?.track || draft.approved !== draft.track.revision || !draft.files['landscape.js']) return [];
    try {
      themes.push(compose(draft));
    } catch {
      return []; // Its data is damaged. The start page says so.
    }
    const save = saveName(id),
      models = new LayoutModels(save, id, store(), { set: id, home: id });
    models.count(used(save, drafted, { trains: [], scenery: [] }));
    return [{ id, title: draft.title, place: 'My layout', picture: pictures?.top, models }];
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
