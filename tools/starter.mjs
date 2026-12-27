// Turn a finished layout into a starter that is part of the app. "Export layout" in the
// app gives the zip. The scenery goes to src/<id>, the project to src/project/<id>.ts:
//   node tools/starter.mjs <file.zip> <id> "Name of the track" "One sentence about the track"
// Then list it in src/railway/projects.ts and run pnpm catalog <id>, which adds its models to the catalog. The tests name everything else that is missing.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { compose, draftId, readDraft } from '../src/project/draft.ts';
import { readLayout, unwrap } from '../src/project/transfer.ts';

// Settings on as few lines as fit, and colors as they are written elsewhere
const wide = 105;
const colored = /^(bench|look\.light\.(day|dusk)\.(sun|fill|side|fog))\.\d$/;
const key = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : quote(k));
const quote = (text) =>
  text.includes("'") && !text.includes('"') ? JSON.stringify(text) : "'" + JSON.stringify(text).slice(1, -1).replace(/\\"/g, '"').replaceAll("'", "\\'") + "'";
export function write(value, indent = '', path = '', lead = 0) {
  // Vehicles that come with the scenery files
  if (typeof value === 'string') return /service\.\d+$/.test(path) && value.startsWith('made/') ? `own(${quote(value.slice(5))})` : quote(value);
  if (typeof value === 'number' && value > 255 && Number.isInteger(value) && colored.test(path))
    return '0x' + value.toString(16).padStart(6, '0');
  if (typeof value === 'number') return String(+value.toFixed(6));
  if (!value || typeof value !== 'object') return String(value);
  const list = Array.isArray(value),
    inner = indent + '  ',
    at = (k) => (path ? path + '.' : '') + k;
  const parts = Object.entries(value)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => (list ? '' : key(k) + ': ') + write(v, inner, at(k), list ? 0 : key(k).length + 2));
  const [open, close] = list ? '[]' : '{}',
    space = list ? '' : ' ';
  const line = open + space + parts.join(', ') + space + close;
  if (!parts.length) return open + close;
  if (!line.includes('\n') && indent.length + lead + line.length < wide) return line;
  // A long list of numbers fills its lines.
  if (list && value.every((v) => typeof v === 'number')) {
    const rows = [''];
    for (const part of parts) {
      if (inner.length + rows.at(-1).length + part.length + 2 > wide) rows.push('');
      rows[rows.length - 1] += (rows.at(-1) ? ' ' : '') + part + ',';
    }
    return open + '\n' + rows.map((row) => inner + row).join('\n') + '\n' + indent + close;
  }
  return open + '\n' + parts.map((part) => inner + part + ',\n').join('') + indent + close;
}

export function starter(value, id, title, summary) {
  const draft = readDraft(value);
  if (!draftId.test(id)) throw Error('Choose a short name in small letters, such as kyoto.');
  if (!draft.track || draft.approved !== draft.track.revision || !draft.files['landscape.js'])
    throw Error('This layout has no scenery for its track yet.');
  const project = compose({ ...draft, id });
  const { files, ...scene } = project.scene;
  const track = { ...project.track, ...(title ? { title } : {}), ...(summary ? { summary } : {}) };
  const name = id.replace(/-(\w)/g, (_, c) => c.toUpperCase());
  const { suggestions } = draft.setting;
  const settings = { ...project, revision: 1, save: 'layoutyard.' + id + '.v1', suggestions, scene };
  const code = `// Designed with the same building kit as user layouts. The scenery files in
// src/${id} are built in the box when this layout opens.
import type { PiecePlan, Project } from './format.ts';
import type { VehicleId } from '../railway/catalog.ts';

// Vehicles that come with the scenery files
const own = (name: string) => ('${id}/' + name) as VehicleId;
const track: PiecePlan = ${write(track)};

export const ${name}: Project = ${write({ ...settings, track: 0 })};
`.replace('\n  track: 0,\n', '\n  track,\n');
  return { project: { ...settings, track }, code, files, sounds: draft.sounds };
}

if (import.meta.main) {
  const [file, id, title, summary] = process.argv.slice(2);
  if (!file || !id) throw Error('Name the layout file and the starter: node tools/starter.mjs layout.zip kyoto');
  const { project, code, files, sounds } = starter(readLayout(await unwrap(new Uint8Array(readFileSync(file)))).draft, id, title, summary);
  const save = (path, text) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  };
  if (existsSync(`src/project/${id}.ts`) || existsSync('src/' + id)) throw Error('There is already something called ' + id + '.');
  save(`src/project/${id}.ts`, code);
  save(
    `src/${id}/files.ts`,
    `// The scenery as text. It runs in the box, like scenery from an AI app,
// and never becomes part of the app's own code.
const texts = import.meta.glob<string>(['./landscape.js', './models/*.js', './shared/*.js'], {
  query: '?raw',
  import: 'default',
  eager: true,
});
export const files = Object.fromEntries(Object.entries(texts).map(([path, text]) => [path.slice(2), text]));
`,
  );
  for (const [name, text] of Object.entries(files)) save(`src/${id}/${name}`, text);
  for (const [slot, clip] of Object.entries(sounds ?? {}))
    save(`src/sound/media/${id}-${slot}.mp3`, Buffer.from(clip.text, 'base64'));
  console.log(`${project.title}: ${Object.keys(files).length} scenery files in src/${id}, and src/project/${id}.ts`);
}
