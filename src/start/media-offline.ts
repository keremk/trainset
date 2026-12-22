import type { ProjectId } from '../railway/projects.ts';
import type { Artwork } from './media.ts';

// One picture of each kind. They are stored inside the offline file.
const files = import.meta.glob<string>(
  ['./media/*-window.jpg', './media/*-turn-07.webp', './media/*-top.webp', './media/*-thumb.webp'],
  { query: '?url', import: 'default', eager: true },
);

export function artwork(id: ProjectId): Artwork {
  const file = (name: string) => files['./media/' + id + '-' + name];
  return {
    still: file('window.jpg'),
    turns: [file('turn-07.webp')],
    top: file('top.webp'),
    thumb: file('thumb.webp'),
  };
}
