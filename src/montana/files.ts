// The scenery of Montana Steam, 1905 as text. It runs in the box, like scenery from an AI app,
// and never becomes part of the app's own code.
const texts = import.meta.glob<string>(['./landscape.js', './models/*.js', './shared/*.js'], {
  query: '?raw',
  import: 'default',
  eager: true,
});
export const files = Object.fromEntries(Object.entries(texts).map(([path, text]) => [path.slice(2), text]));
