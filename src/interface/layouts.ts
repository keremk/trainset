// The addresses of a layout, and the name it goes by
import { projects } from '../railway/projects.ts';

// The first change to a starter makes the owner's own copy, and the page goes on as that one.
const renamed = new Map<string, string>();
export const nameNow = (id: string) => renamed.get(id) ?? id;
export function goOnAs(id: string, copy: string) {
  renamed.set(id, copy);
  document.title = document.title.replace(projects[id].title, () => projects[copy].title);
  const url = new URL(location.href);
  url.searchParams.set('layout', copy);
  goTo(url.search.replace(/=(?=&|$)/g, ''));
}
// The page shows something else now, so a reload or a link should, too.
export function goTo(address: string, push = false) {
  try {
    if (push) history.pushState(null, '', address);
    else history.replaceState(null, '', address);
    return true;
  } catch {
    /* A local file may refuse a new address. */
    return false;
  }
}

export type View = 'play' | 'build' | 'track' | 'parts';
export const layoutUrl = (id: string, view: View) => '?layout=' + id + '&' + view;
// The bare address is the start page. This also holds for the offline file.
export const startPage = (id: string) => location.pathname + '#' + id;
export const catalogPage = (model = '') => '?catalog' + (model && '=' + model);
