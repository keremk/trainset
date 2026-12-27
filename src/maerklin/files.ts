// The Märklin models as text. They run in the box, like scenery from an AI app,
// and never become part of the app's own code.
const texts = import.meta.glob<string>(['./models/*.js', './shared/*.js'], {
  query: '?raw',
  import: 'default',
  eager: true,
});
export const files = Object.fromEntries(Object.entries(texts).map(([path, text]) => [path.slice(2), text]));
