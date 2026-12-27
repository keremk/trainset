const urls = import.meta.glob<string>('./pictures/**/*.webp', { query: '?url', import: 'default', eager: true });
export const pictures = Object.fromEntries(Object.entries(urls).map(([path, url]) => [path.slice('./pictures/'.length, -'.webp'.length), url]));
