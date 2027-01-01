export interface Artwork {
  // The view through the coach window, as a still and as a seven second loop.
  still: string;
  clip?: string;
  // The whole table from 25 directions, or from one in the offline file.
  turns: string[];
  // Straight down. All layouts share one scale.
  top: string;
  thumb: string;
  // The same view for a phone that is held upright. It fills the page while the layout opens.
  up?: { still: string; clip: string };
}

// Made from the real scenes by tools/start-media.mjs. The offline edition
// swaps this module for media-offline.ts.
const files = import.meta.glob<string>('./media/*', { query: '?url', import: 'default', eager: true });

export function artwork(id: string): Artwork {
  const file = (name: string) => files['./media/' + id + '-' + name];
  return {
    still: file('window.jpg'),
    clip: file('run.mp4'),
    turns: Array.from({ length: 25 }, (_, i) => file('turn-' + String(i).padStart(2, '0') + '.webp')),
    top: file('top.webp'),
    thumb: file('thumb.webp'),
    up: file('up.jpg') ? { still: file('up.jpg'), clip: file('up.mp4') } : undefined,
  };
}
