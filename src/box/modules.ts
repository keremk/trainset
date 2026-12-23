// Load the scenery files as real modules. They can import each other, and nothing else.
const imports = /(\bfrom\s*|\bimport\s*\(?\s*)(['"])([^'"\n]+)\2/g;

export class SceneryError extends Error {
  file?: string;
  line?: number;
  constructor(message: string, file?: string, line?: number) {
    super(message);
    this.file = file;
    this.line = line;
  }
}
export function resolve(from: string, target: string) {
  if (!target.startsWith('.')) return;
  const parts = from.split('/').slice(0, -1);
  for (const part of target.split('/')) {
    if (part === '..') {
      if (!parts.length) return;
      parts.pop();
    } else if (part !== '.') parts.push(part);
  }
  return parts.join('/');
}
export class Modules {
  private urls = new Map<string, string>();
  private names = new Map<string, string>();
  private open: string[] = [];
  private files: Record<string, string>;
  constructor(files: Record<string, string>) {
    this.files = files;
  }
  private url(name: string): string {
    const known = this.urls.get(name);
    if (known) return known;
    if (this.open.includes(name))
      throw new SceneryError('These files import each other in a circle: ' + [...this.open, name].join(' → '), name);
    this.open.push(name);
    const code = this.files[name].replace(imports, (all, start: string, quote: string, target: string, offset: number) => {
      const file = resolve(name, target);
      if (file && Object.hasOwn(this.files, file)) return start + quote + this.url(file) + quote;
      // Leave text alone that only looks like an import.
      const line = this.files[name].slice(0, offset).split('\n').length;
      if (!/^\s*(import|export)\b/.test(this.files[name].split('\n')[line - 1])) return all;
      throw new SceneryError('There is no file "' + target + '". A file can only import other scenery files.', name, line);
    });
    this.open.pop();
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    this.urls.set(name, url);
    this.names.set(url, name);
    return url;
  }
  async load(name: string): Promise<Record<string, unknown>> {
    try {
      return await import(/* @vite-ignore */ this.url(name));
    } catch (e) {
      throw this.explain(e, name);
    }
  }
  // Say where in the author's own files something went wrong.
  explain(e: unknown, fallback?: string) {
    if (e instanceof SceneryError) return e;
    const error = e instanceof Error ? e : Error(String(e));
    const text = error.stack ?? '';
    for (const hit of text.matchAll(/(blob:[^\s)]+?):(\d+)(?::\d+)?(?=[\s)]|$)/g)) {
      const file = this.names.get(hit[1]);
      if (file) return new SceneryError(error.name + ': ' + error.message, file, Number(hit[2]));
    }
    return new SceneryError(error.name + ': ' + error.message, fallback);
  }
}
