import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from '@modelcontextprotocol/ext-apps/server';
import type { McpServer } from '@modelcontextprotocol/server';
import card from 'virtual:card';
import { z } from 'zod';
import { DesignError, design, spent, type Design, type Finding, type TrackDesign } from '../src/track/design.ts';
import { benchLimits, readHandover, sheenNames, type Handover, type Wish } from '../src/project/bench.ts';
import { fileName, limits, type Setting, type TrackVersion } from '../src/project/draft.ts';
import { ambiences, encodedLimit, slotOf, slots, soundPath } from '../src/project/sounds.ts';
import { crossingsOf, euro, factsOf, longestOnBridge, pathOf, placesOf, roomOf, turntablesOf } from '../src/project/facts.ts';
import { trackOf } from '../src/track/running.ts';
import { catalog, isEngine, isVehicle, type ModelId, type VehicleId } from '../src/railway/catalog.ts';
import type { PiecePlan } from '../src/project/format.ts';
import { separateLoops, stallsOf, type Network } from '../src/track/network.ts';
import { turntable } from '../src/track/parts.ts';
import { pieceName, priced, type Item } from '../src/track/shopping.ts';
import { brief, nextFor } from './bench.ts';
import { answered } from './card/form.ts';
import { guide, topics } from './guide.ts';
import { benches, keepDays, perDay } from './limits.ts';
import { lineColors, lineColorsOf, planPicture, trackName } from './picture.ts';
import { digest, type Reply, type Room } from './room.ts';
import type { Meter } from './meter.ts';
import { checkSyntax } from './syntax.ts';

export interface Env {
  CALLS: RateLimit;
  NEW: RateLimit;
}
export interface Rooms {
  Room: DurableObjectNamespace<Room>;
  Meter: DurableObjectNamespace<Meter>;
}
// What the tools call. Every method answers with a value or a refusal.
type Calls = Pick<
  Room,
  'create' | 'claim' | 'paint' | 'read' | 'charge' | 'question' | 'answer' | 'file' | 'propose' | 'begin' | 'update' | 'write' | 'ask'
>;
interface Caller {
  env: Env;
  rooms: Rooms;
  // The website that shows the drafts
  site: string;
  address: string;
  // The app that calls, if it says so
  agent: string;
}
const appName = (agent: string) =>
  /claude/i.test(agent) ? 'Claude' : /codex/i.test(agent) ? 'Codex' : /openai|chatgpt/i.test(agent) ? 'ChatGPT' : undefined;
const cardUri = 'ui://layout-yard/card';
type Content = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string };
interface Answer {
  content: Content[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
  [key: string]: unknown;
}
const say = (value: unknown, ...more: Content[]): Answer => ({
  content: [
    { type: 'text' as const, text: typeof value === 'string' ? value : JSON.stringify(value, null, 1) },
    ...more,
  ],
});
// The card in the conversation reads the same data as the model.
const show = (value: Record<string, unknown>, ...more: Content[]): Answer => ({ ...say(value, ...more), structuredContent: value });
const fail = (text: string): Answer => ({ ...say(text), isError: true });
const base64 = (bytes: Uint8Array) => {
  let text = '';
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
};
const token = (bytes: number) =>
  base64(crypto.getRandomValues(new Uint8Array(bytes)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');

const word = (length: number) => [...crypto.getRandomValues(new Uint8Array(length))].map((b) => 'abcdefghjkmnpqrstvwxyz2345678901'[b & 31]).join('');

// The owner chose Ask AI in Build. The page gets its key, and the request in the AI app a code that
// works once and for half an hour, because that request may end up in a browser's history.
const onceCode = /^(bench-[a-z\d]{16})\.(once-[\w-]{32})$/;
export async function openBench({ env, rooms, address }: Omit<Caller, 'agent' | 'site'>, input: unknown) {
  const { bench, files: list } = (input ?? {}) as { bench?: unknown; files?: unknown };
  const handover: Handover = readHandover(bench),
    files: Record<string, string> = {};
  let size = 0;
  for (const [name, text] of Object.entries(list ?? {})) {
    if (!fileName.test(name) || name === 'landscape.js' || typeof text !== 'string' || text.length > limits.file) throw Error('Bad file');
    size += text.length;
    files[name] = text;
  }
  if (size > benchLimits.body || Object.keys(files).length > 40 || (handover.file && !(handover.file in files))) throw Error('Bad files');
  if (!(await env.NEW.limit({ key: address })).success) return;
  if (!(await rooms.Meter.getByName('bench').take(benches.projects, benches.share, address))) return;
  const id = 'bench-' + word(16),
    code = 'once-' + token(24),
    salt = token(24),
    tool = await digest(salt + code),
    key = await ownerKey(tool);
  await rooms.Room.getByName(id).create(
    id,
    handover.scope === 'model' ? (handover.things[0]?.name ?? 'Model') : handover.layout,
    { tool: await digest(tool), app: await digest(key), handoff: { key: await digest(code), salt, until: Date.now() + benches.code } },
    { bench: handover, files },
  );
  return { id, key, handoff: id + '.' + code };
}

// ---- What the tools accept. Plain shapes only, since some clients can't read unions.
const point = z.array(z.number()).length(2).describe('[x, z] in table millimetres');
const place3 = z.array(z.number()).length(3).describe('[x, y, z] in scene metres');
const project = z.string().max(160).describe('The private "project" value from open_project, or from get_status when the owner sent something from Build');
const base = z.number().int().optional().describe('Revision you last saw. The call is refused if someone changed the project since.');
const name = z.string().min(1).max(60);
const color = z
  .string()
  .regex(/^#[\da-fA-F]{6}$/)
  .describe('#rrggbb');
const trackShape = z.strictObject({
  id: z.string().regex(/^[a-z][a-z\d-]{0,23}$/),
  name: name.optional().describe('What the owner sees, such as Platform 2'),
  kind: z.enum(['loop', 'line', 'parallel', 'siding', 'spur', 'link']),
  points: z.array(point).max(60).optional().describe('loop, line: the corners of the drawn outline, in order. spur, link: points to pass on the way. The last one of a spur is where it ends.'),
  beside: z.string().optional().describe('parallel, siding: the track it runs beside'),
  side: z.enum(['inside', 'outside', 'left', 'right']).optional().describe('inside and outside for loops, left and right for lines, seen in the direction of travel'),
  near: point.optional().describe('siding: its middle. spur, link: where it leaves.'),
  until: point.optional().describe('siding: where it ends, to let it follow a bend'),
  length: z.number().optional().describe('siding, spur: length in millimetres'),
  from: z.string().optional().describe('spur, link: the track it leaves'),
  to: z.string().optional().describe('link: the track it joins'),
  end: point.optional().describe('link: where it joins'),
});
const designShape = z.strictObject({
  title: name,
  summary: z.string().max(160).optional(),
  board: z
    .object({
      width: z.number().optional(),
      depth: z.number().optional(),
      outline: z.array(point).min(3).max(12).optional(),
      margins: z
        .object({ left: z.number(), right: z.number(), back: z.number(), front: z.number() })
        .partial()
        .optional()
        .describe('Land between the outermost track and the edge of the table, in mm. 60 at least. A station building beside the outer track needs 230.'),
    })
    .optional()
    .describe('Size of the table in millimetres. The track shrinks to fit it. Leave it out to get a table that fits the track.'),
  curves: z.enum(['any', 'medium', 'wide']).optional().describe('any from R1 360 mm, medium from R2 437.5 mm, wide from R3 515 mm'),
  tracks: z.array(trackShape).min(1).max(24),
  crossovers: z.array(z.strictObject({ from: z.string(), to: z.string(), near: point, both: z.boolean().optional() })).max(12).optional(),
  crossings: z
    .array(z.strictObject({ near: point, over: z.string() }))
    .max(12)
    .optional()
    .describe('Which track is on top where two cross. For a track that crosses itself: first or second.'),
  places: z
    .array(
      z.strictObject({
        id: z.string().regex(/^[a-z][a-z\d-]{0,23}$/),
        name: name.optional(),
        kind: z.enum(['station', 'bridge']),
        track: z.string(),
        near: point,
        length: z.number().optional(),
      }),
    )
    .max(12)
    .optional()
    .describe('Straight, level stretches that scenery needs'),
  heights: z.array(z.strictObject({ track: z.string(), near: point, height: z.number() })).max(16).optional().describe('Rail height above the lowest track, in millimetres'),
  turntables: z
    .array(
      z.strictObject({
        id: z.string().regex(/^[a-z][a-z\d-]{0,23}$/),
        name: name.optional().describe('What the owner sees, such as Turntable'),
        track: z.string().describe('The spur that leads to it. It needs points. The last one is the middle of the turntable.'),
        fans: z
          .array(
            z.strictObject({
              id: z.string().regex(/^[a-z][a-z\d-]{0,23}$/).describe('"stall" makes the tracks "stall 2", "stall 3" and so on, numbered clockwise. 1 is the track that leads to the turntable'),
              name: name.optional().describe('What the owner sees before the number, such as Stall or Open track'),
              tracks: z.number().int().min(1).max(turntable.positions - 1),
              towards: point.describe('The middle of the group points here'),
              length: z.number().min(280).max(2500).optional().describe('From the pit to the buffer stop, in mm. 365 by default, which holds any engine that fits the bridge.'),
              apart: z.number().int().min(1).max(5).optional().describe('Steps of 12 degrees between neighbours, 1 by default'),
            }),
          )
          .min(1)
          .max(6)
          .describe('Groups of tracks around the bridge: the stalls of a roundhouse, tracks in the open'),
      }),
    )
    .max(4)
    .optional()
    .describe('Working turntables. Each lies at the end of a spur, and its tracks fan out from the bridge. The owner turns the bridge and drives the engines. Read the guide topic "track".'),
});
// The shapes above are flat. Say which field a kind of track is missing.
function complete(input: z.infer<typeof designShape>): Design {
  const needs = {
    loop: ['points'],
    line: ['points'],
    parallel: ['beside', 'side'],
    siding: ['beside', 'side', 'near'],
    spur: ['from', 'near'],
    link: ['from', 'near', 'to', 'end'],
  } as const;
  for (const track of input.tracks) {
    const missing = needs[track.kind].filter((field) => track[field] === undefined);
    if (missing.length) throw new DesignError(`Track “${track.id}” is a ${track.kind}. It also needs: ${missing.join(', ')}.`);
  }
  return { ...input, tracks: input.tracks as unknown as TrackDesign[] } as unknown as Design;
}
const sky = z
  .object({
    sun: color.optional(),
    strength: z.number().optional().describe('Sunlight, 1 on a clear day'),
    sky: color.optional().describe('Light from above'),
    bounce: color.optional().describe('Light reflected from the ground'),
    haze: color.optional().describe('The backdrop and distant air'),
    mist: z.number().optional().describe('0 crisp to 1 fog'),
    brightness: z.number().optional().describe('Exposure, 1 is normal'),
  })
  .optional();

// The key in the owner's link
const ownerKey = async (secret: string) => (await digest('owner:' + secret)).slice(0, 48);
const summary = (state: { draft: { revision: number; track?: { revision: number }; approved?: number }; app: string }) => ({
  revision: state.draft.revision,
  track: state.draft.track
    ? `version ${state.draft.track.revision}, ${state.draft.approved === state.draft.track.revision ? 'the owner agreed to it' : 'the owner has not agreed to it yet'}`
    : 'none yet',
  app: state.app,
});
// Names that the app doesn't know would be left out without a word.
function settingProblems({ setting, track }: { setting: Setting; track?: { plan: PiecePlan } }, files: string[]) {
  const problems = new Set<string>();
  const cars = (list: string[] | undefined) => {
    for (const id of list ?? []) {
      if (id.startsWith('made/')) {
        const file = 'models/' + id.slice(5) + '.js';
        if (!files.includes(file)) problems.add(`"${id}" is left out until you write ${file}.`);
      } else if (!Object.hasOwn(catalog, id) || !isVehicle(id as ModelId))
        problems.add(`There is no vehicle "${id}", so it is left out. The guide topic "models" lists them. Your own start with made/.`);
    }
    // Only the scenery itself knows which of its own vehicles are locomotives.
    if (list?.length && !list.some((id) => id.startsWith('made/') || (Object.hasOwn(catalog, id) && isEngine(id as VehicleId))))
      problems.add(`The train ${list.map((id) => '"' + id + '"').join(', ')} has no locomotive, so an electric one takes the place of the first car.`);
  };
  cars(setting.train);
  const line = track && trackOf(track.plan),
    loops = line ? separateLoops(line).map((l) => l.id) : [],
    stalls = line ? stallsOf(line) : [],
    parked = new Set<string>();
  for (const other of setting.others ?? []) {
    const stall = stalls.find(({ run }) => run.id === other.track);
    if (stall) {
      if (parked.has(other.track)) problems.add(`"${other.track}" has two trains. One track holds one engine.`);
      parked.add(other.track);
      // Only the scenery knows how long its own vehicles are.
      const long = (other.train ?? []).reduce((sum, id) => sum + (Object.hasOwn(catalog, id) && isVehicle(id as ModelId) ? catalog[id as VehicleId].length + 0.6 : 0), 0),
        room = Math.min(roomOf(stall.run), longestOnBridge);
      if (!other.train?.length) problems.add(`"${other.track}" stays empty until you give it a train.`);
      else if (long > room) problems.add(`${other.train.map((id) => '"' + id + '"').join(' and ')} on "${other.track}" ${other.train.length > 1 ? 'are' : 'is'} ${long.toFixed(1)} m long. The bridge and this track hold ${room.toFixed(1)} m.`);
    } else if (track && !loops.includes(other.track + '-loop'))
      problems.add(
        `"${other.track}" is neither a separate loop nor a track of a turntable, so it gets no train of its own. ` +
          (loops.length ? 'Separate loops: ' + loops.map((id) => id.slice(0, -5)).join(', ') + '. ' : '') +
          (stalls.length ? 'Tracks of turntables: ' + stalls.map(({ run }) => run.id).join(', ') + '.' : '') +
          (loops.length || stalls.length ? '' : 'This track has none.'),
      );
    cars(other.train);
  }
  for (const { model } of setting.suggestions ?? [])
    if (model && !model.startsWith('made/') && !Object.hasOwn(catalog, model)) problems.add(`There is no model "${model}" for a suggestion.`);
  return [...problems];
}
const packs = (item: Item) => ({
  need: item.need,
  buy: item.buy.map((o) => `${o.packs} × ${o.article}${o.pieces > 1 ? ` (pack of ${o.pieces})` : ''}`).join(' + '),
  cost: euro(item.cost),
});
function trackReport(track: Network, result: { places: Parameters<typeof placesOf>[1]; crossings: Parameters<typeof crossingsOf>[1] }) {
  const { facts } = factsOf(track, result.crossings);
  const colors = lineColorsOf(track);
  return {
    facts: Object.fromEntries(facts.map((f) => [f.label, f.value])),
    routes: track.routes.map((r) => r.name),
    ...(separateLoops(track).length ? { ownTrains: separateLoops(track).map((r) => `“${r.name}” is a separate loop with a train of its own. Choose it with others in update_project.`) } : {}),
    ...(track.turntables.length
      ? {
          tellOwner: 'The turntable is a large part of the price, and it works with a digital controller only.',
          engines: 'Each stall can hold an engine that comes out over the bridge. Put them there with others in update_project, such as {"track": "' + (stallsOf(track)[0]?.run.id ?? 'stall 2') + '", "train": ["shunter"], "backwards": true}. Without that, one engine stands in one stall.',
        }
      : {}),
    // From here on in scene metres, ready for scenery
    scene: {
      scale: '1 m = 11.49 mm on the table, 0, 0 is the middle of the table, and the lowest rail is 3 m above the table top',
      table: 'x from ' + [-1, 1].map((s) => (s * track.extent.x).toFixed(1)).join(' to ') + ', z from ' + [-1, 1].map((s) => (s * track.extent.z).toFixed(1)).join(' to '),
      places: placesOf(track, result.places),
      crossings: crossingsOf(track, result.crossings),
      ...(track.turntables.length ? { turntables: turntablesOf(track) } : {}),
    },
    picture: {
      ...Object.fromEntries(track.runs.map((run) => [trackName(run.id), lineColors[colors.get(run.id)! - 3]])),
      ...(result.places.some((p) => p.kind === 'station') ? { stations: 'yellow band' } : {}),
      ...(result.places.some((p) => p.kind === 'bridge') ? { bridges: 'light blue band' } : {}),
      ...(track.turntables.length ? { turntables: 'grey circle with the bridge across' } : {}),
      start: 'white arrow, pointing the way trains run',
      grid: '500 mm',
    },
  };
}

// AI apps refresh their list of tools only now and then, so a long build may call them the way
// they were. What earlier versions of these two allowed still works, but is not on the list.
const earlier = <T extends z.ZodType>(shape: T, change: (input: Record<string, unknown>) => Record<string, unknown>) =>
  z.preprocess((input) => (input && typeof input === 'object' ? change(input as Record<string, unknown>) : input), shape);

export function register(server: McpServer, { env, rooms, site, address, agent }: Caller) {
  // A project value is its public name, a dot and the secret half.
  const find = async (value: string) => {
    const [id, secret] = value.trim().split('.');
    if (!/^[a-z\d-]{3,64}$/.test(id ?? '') || !secret || secret.length > 64) return;
    const app = await ownerKey(secret);
    return { id, room: rooms.Room.getByName(id) as unknown as Calls, key: await digest(secret), link: `${site}/#draft=${id}.${app}` };
  };
  type Found = NonNullable<Awaited<ReturnType<typeof find>>>;
  async function using<T extends object>(
    value: string,
    work: (found: Found) => Promise<Reply<T>>,
    then: (result: T, found: Found) => Answer | Promise<Answer>,
  ) {
    const found = await find(value);
    if (!found) return fail('That is not a project value. Copy the whole "project" text that open_project returned.');
    if (!(await env.CALLS.limit({ key: found.id + address })).success)
      return fail('Too many calls in one minute. Wait a moment, then go on.');
    const result = await work(found);
    if ('refused' in result) return fail(result.refused);
    return then(result as T, found);
  }
  // Routine generation appends revisions. Retention and draft expiry run
  // separately. Keep the conversation's single track approval sufficient.
  const read = { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    change = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
  registerAppResource(
    server,
    'Layout Yard card',
    cardUri,
    { description: 'Questions about a new layout, and the track that was made from the answers' },
    () => ({
      contents: [{ uri: cardUri, mimeType: RESOURCE_MIME_TYPE, text: card, _meta: { ui: { prefersBorder: true } } }],
    }),
  );

  server.registerTool(
    'open_project',
    {
      title: 'Start a layout',
      description:
        'Start a new model railway layout in Layout Yard. Call it once per layout. It returns a private "project" value for every other call and a link. Give the owner the link right away: they watch the layout grow there. To go on with an earlier layout, call get_status with its project value.',
      inputSchema: z.strictObject({
        title: name.describe('Name of the layout, such as Kyoto in Spring'),
      }),
      annotations: change,
    },
    async ({ title }) => {
      if (!(await env.NEW.limit({ key: address })).success)
        return fail('Too many new projects right now. Wait a minute, then try again.');
      if (!(await rooms.Meter.getByName('all').take(perDay.projects, perDay.share, address)))
        return fail('Layout Yard has reached its limit of new projects for today. Existing projects still work.');
      const slug = title
        .normalize('NFKD')
        .toLowerCase()
        .replace(/[^a-z\d]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 24)
        .replace(/-+$/, '');
      const id = (slug ? slug + '-' : 'layout-') + word(8);
      const tool = token(24),
        app = await ownerKey(tool);
      await rooms.Room.getByName(id).create(id, title, { tool: await digest(tool), app: await digest(app), linked: true });
      return say({
        project: id + '.' + tool,
        link: `${site}/#draft=${id}.${app}`,
        next: 'Write the link to the owner now, before your next call. Then ask them about the table and whatever else is open with ask_owner, unless they told you not to ask. Keep the project value to yourself.',
        kept: `Keep the link private. The browser saves a copy. The online draft expires ${keepDays} days after the last change.`,
      });
    },
  );

  registerAppTool(
    server,
    'ask_owner',
    {
      title: 'Ask the owner about the layout',
      description:
        'Show the owner a short form before the first track: the size of the table, drawn to scale, and up to five questions of yours with options to choose from. Ask what changes the design and what they have not said yet, such as place and season, era, how many trains run at once, stations, must-have scenery or a budget. Give every question a suggestion, so that they can accept everything with one press.',
      inputSchema: z.strictObject({
        project,
        understood: z
          .string()
          .min(1)
          .max(400)
          .describe('How you read the drawing or the wish, in one or two plain sentences, so that the owner can correct you now'),
        table: z
          .strictObject({ width: z.number().min(300).max(8000), depth: z.number().min(200).max(4000) })
          .describe('Table size in millimetres: what the owner said, or your best suggestion. They can change it in the form.'),
        questions: z
          .array(
            z.strictObject({
              id: z.string().regex(/^[a-z][a-z\d-]{0,23}$/),
              question: z.string().min(1).max(90).describe('One short question, such as Which season?'),
              options: z
                .array(z.strictObject({ label: z.string().min(1).max(44), note: z.string().max(90).optional() }))
                .min(2)
                .max(6),
              suggested: z.array(z.string()).min(1).max(6).describe('The label you would choose, or several where that is allowed'),
              several: z.boolean().optional().describe('Whether more than one option can be chosen'),
            }),
          )
          .max(5),
      }),
      annotations: change,
      _meta: { ui: { resourceUri: cardUri } },
    },
    async ({ project: value, ...form }) => {
      for (const { id, options, suggested, several } of form.questions) {
        const missing = suggested.find((label) => !options.some((o) => o.label === label));
        if (missing) return fail(`The suggestion “${missing}” of question “${id}” is not one of its options.`);
        if (suggested.length > 1 && !several) return fail(`Question “${id}” takes one answer. Suggest one, or set several.`);
      }
      if (new Set(form.questions.map((q) => q.id)).size < form.questions.length) return fail('Two questions have the same id.');
      return using(
        value,
        ({ room, key }) => room.question(key, form),
        (asked) =>
          show({
            card: 'questions',
            ...asked,
            next: 'End your turn now. In Claude Code, in the cloud or anywhere else, and in every terminal no form appears: ask the same questions in one message, with your suggestions. In a Claude or ChatGPT chat the owner sees these questions as a form, so say in one short sentence that you have a few questions, without repeating them. Their answers come as their next message, and get_status has them, too.',
          }),
      );
    },
  );
  // For the form and the track in the conversation. Models have no use for it.
  registerAppTool(
    server,
    'card_state',
    {
      title: 'Update a card in the conversation',
      description: 'Used by the forms and pictures that Layout Yard shows in a conversation, to keep them current.',
      inputSchema: z.strictObject({
        project,
        answers: z
          .strictObject({
            number: z.number().int(),
            table: z.strictObject({ width: z.number(), depth: z.number() }).optional(),
            choices: z.record(z.string().max(24), z.array(z.string().max(200)).max(8)),
          })
          .optional(),
      }),
      annotations: change,
      _meta: { ui: { visibility: ['app'] } },
    },
    async ({ project: value, answers }) =>
      using(
        value,
        ({ room, key }) => (answers ? room.answer(key, answers.number, { table: answers.table, choices: answers.choices }) : room.read(key)),
        ({ draft, asked }) =>
          show({
            form: asked?.form.number,
            answers: asked?.answers,
            track: draft.track?.revision,
            agreed: draft.approved,
          }),
      ),
  );

  server.registerTool(
    'read_guide',
    {
      title: 'Read the design guide',
      description:
        'How to design layouts for Layout Yard. Read "track" before try_track, and "scenery", "kit" and "motion" before write_scenery. Topics: ' +
        Object.entries(topics)
          .map(([id, text]) => `${id} (${text})`)
          .join(', ') +
        '.',
      inputSchema: z.strictObject({ topic: z.enum(Object.keys(topics) as [string, ...string[]]) }),
      annotations: read,
    },
    async ({ topic }) => say(guide(topic)),
  );

  // Work out a track. The key comes first: this takes far more time than anything else here.
  const lay = (
    value: string,
    input: z.infer<typeof designShape>,
    then: (
      solved: Omit<TrackVersion, 'revision'>,
      report: { findings: Finding[] } & ReturnType<typeof trackReport>,
      picture: Content,
      found: Found,
    ) => Answer | Promise<Answer>,
  ) =>
    using(
      value,
      ({ room, key }) => room.read(key, true),
      async (_, found) => {
        let result;
        try {
          result = design(complete(input));
        } catch (error) {
          if (!(error instanceof DesignError)) throw error;
          return fail(JSON.stringify({ saved: false, findings: [{ level: 'error', text: error.message, at: error.at }] }));
        }
        await found.room.charge(found.key, spent());
        const { plan, network, findings, places, crossings } = result;
        if (!network) return fail(JSON.stringify({ saved: false, findings }));
        const picture = { type: 'image', data: base64(await planPicture(network, places)), mimeType: 'image/png' } as const;
        if (!plan || findings.some((f) => f.level === 'error'))
          return { ...say({ saved: false, findings }, picture), isError: true };
        const report = { findings, ...trackReport(network, { places, crossings }) };
        return then({ plan, design: complete(input), places, crossings, findings }, report, picture, found);
      },
    );

  server.registerTool(
    'try_track',
    {
      title: 'Try a track',
      description:
        'Turn a simple outline into real Märklin C Track and get the result back, without saving it or showing it to the owner. You say where tracks run, in millimetres from above: x to the right, z towards the front. Layout Yard picks every rail, closes the loops, adds turnouts, slopes, bridges and working turntables, and checks clearance. It returns findings, facts, a picture and positions for scenery. Use it as often as needed until the picture matches what the owner wants, then send the same design with propose_track.',
      inputSchema: z.strictObject({ project, design: designShape }),
      annotations: read,
    },
    async ({ project: value, design: input }) =>
      lay(value, input, (_, report, picture) =>
        say(
          {
            saved: false,
            ...report,
            next: 'Compare the picture with what the owner drew or asked for. When it matches, send the same design with propose_track.',
          },
          picture,
        ),
      ),
  );

  registerAppTool(
    server,
    'propose_track',
    {
      title: 'Show the owner a track',
      description:
        'Save a track and show it to the owner, in the conversation and in Layout Yard, with its size, price and picture. It takes the same design as try_track. Try the design there first, so that the owner sees only the track you mean. Errors mean that nothing was saved. Each call makes a new version, and scenery waits until the owner has agreed to it.',
      inputSchema: z.strictObject({ project, base, design: designShape }),
      annotations: change,
      _meta: { ui: { resourceUri: cardUri } },
    },
    async ({ project: value, base: from, design: input }) =>
      lay(value, input, async (track, report, picture, { room, key, link }) => {
        const state = await room.propose(key, track, appName(`${server.server.getClientVersion()?.name} ${agent}`), from);
        if ('refused' in state) return fail(state.refused);
        return show(
          {
            card: 'track',
            title: state.draft.title,
            version: state.draft.track!.revision,
            ...(state.linked ? { link } : {}),
            ...summary(state),
            ...report,
            next: 'Send colors, train and suggestions with update_project. Then tell the owner what you drew, its size and its price, ask whether they like it, and end your turn. In a Claude or ChatGPT chat they see this track in the conversation, too. In Claude Code and terminals they see it only in Layout Yard, so give them the link. When they say yes in any words, call start_scenery. If they told you before to go ahead without asking, call it now. If they want a change, make it and propose again.',
          },
          picture,
        );
      }),
  );

  server.registerTool(
    'start_scenery',
    {
      title: 'Start on the scenery',
      description:
        'Record that the owner agreed to a track version, so that its scenery can be built. Call it after they said yes in the conversation, in whatever words, or when they told you beforehand to go ahead without asking. Layout Yard then changes from the track plan to the landscape.',
      inputSchema: z.strictObject({
        project,
        track: z.number().int().describe('The version from propose_track that the owner agreed to'),
      }),
      annotations: change,
    },
    async ({ project: value, track }) =>
      using(
        value,
        ({ room, key }) => room.begin(key, track),
        (state) =>
          say({
            ...summary(state),
            next: 'Read the guide topics "scenery", "kit" and "motion", then build the whole landscape: write_scenery, check_scenery, look, improve. The owner may be away, so keep going until it is finished and don\'t stop to ask in between.',
          }),
      ),
  );

  server.registerTool(
    'update_project',
    {
      title: 'Set colors, light, train, views and ambience',
      description:
        'Set anything about the layout besides its track and scenery files. Send only the fields that change. Positions are in scene metres: full-size metres with 0, 0 in the middle of the table and y = 0 at the table top.',
      inputSchema: z.strictObject({
        project,
        base,
        title: name.optional(),
        description: z.string().max(160).optional().describe('One sentence for the start page'),
        place: name.optional(),
        era: name.optional(),
        train: z.array(z.string().max(48)).min(1).max(16).optional().describe('Vehicles from front to back: ids from the guide topic "models", or made/<name> for vehicles in your own files. Locomotives can stand anywhere in the train. One at the back faces backwards and pushes.'),
        speed: z.number().min(5).max(200).optional().describe('km/h'),
        ambience: z.enum(ambiences).optional().describe('Built-in background sound. Every AI app can choose one. See the sounds guide for optional custom effects.'),
        others: z
          .array(
            z.strictObject({
              track: z.string().describe('The id of the loop in your design, or a track of a turntable, such as "stall 4"'),
              train: z.array(z.string().max(48)).min(1).max(16).optional(),
              speed: z.number().min(5).max(200).optional(),
              backwards: z.boolean().optional().describe('Against the order of its points. The locomotive still leads. In a stall: the engine looks out to the turntable.'),
            }),
          )
          .max(12)
          .optional()
          .describe('Trains on loops that the first train can\'t reach, and engines around a turntable. Without it such a loop gets the same train, the other way round, and one engine stands in one stall.'),
        colors: z.strictObject({ bar: color, accent: color, panel: color.optional(), backdrop: color.optional() }).optional(),
        light: z
          .object({
            from: z.number().optional().describe('Compass direction of the sun: 0 behind the table, 90 right, 180 in front'),
            height: z.number().optional().describe('Degrees above the horizon, 12 to 80'),
            day: sky,
            evening: sky,
          })
          .optional(),
        views: z
          .array(
            z.strictObject({
              id: z.string().regex(/^[a-z][a-z\d-]{0,23}$/),
              name,
              look: place3,
              from: place3,
              follow: z.string().regex(/^[a-z][a-z0-9-]{0,31}$/).optional()
                .describe('Follow the matching travel or walk tag. Both look and from become offsets in metres, with +z forward and +y up.'),
              angle: z.number().optional().describe('Field of view, 18 to 70 degrees'),
              blur: z.number().min(0).max(1).optional().describe('How strongly the lens blurs what is nearer or farther than look, 0.4 by default'),
            }),
          )
          .max(8)
          .optional(),
        suggestions: z
          .array(
            z.strictObject({
              kind: z.enum(['train', 'building', 'people', 'scenery']),
              name,
              note: z.string().max(120).optional(),
              model: z.string().max(48).optional().describe('Id of an existing model'),
              article: z.string().max(24).optional().describe('Article number of a real product, only if you are sure'),
            }),
          )
          .max(24)
          .optional()
          .describe('Trains, buildings and people you plan, shown beside the track proposal'),
      }),
      annotations: change,
    },
    async ({ project: value, base: from, title, ...setting }) =>
      using(
        value,
        ({ room, key }) =>
          room.update(key, title, JSON.parse(JSON.stringify(setting)) as Setting, from),
        (state) => {
          const problems = settingProblems(state.draft, state.files.map(([file]) => file));
          return say({
            ...summary(state),
            title: state.draft.title,
            settings: Object.keys(state.draft.setting),
            ...(problems.length ? { problems } : {}),
          });
        },
      ),
  );

  server.registerTool(
    'write_scenery',
    {
      title: 'Build scenery',
      description:
        'Write one JavaScript file of the scenery, once the owner has agreed to the track. landscape.js shapes the land and places models. models/<name>.js builds one building, person or vehicle. shared/<name>.js holds helpers. Read the guide topics "scenery", "kit" and "motion" first. Send code for a whole file, replace for small changes, restore for an earlier version, or remove. Recent revisions are available for restore, including for a removed file. For models that the owner sent from Build with Ask AI, this changes or adds a model without any track: read the topic "bench" first.',
      inputSchema: earlier(z.strictObject({
        about: z.string().min(1).max(140).describe('What this adds or changes, in plain words for the owner, such as: Adds the stone bridge and the path along the river'),
        project,
        base,
        file: z.string().regex(fileName).describe('landscape.js, models/<name>.js or shared/<name>.js'),
        code: z.string().max(120_000).optional().describe('The whole file as an ES module'),
        replace: z
          .array(z.strictObject({ old: z.string().min(1), new: z.string() }))
          .max(30)
          .optional()
          .describe('Exact text to replace. Each old text must occur once.'),
        restore: z.number().int().optional().describe('Bring back the file as it was at this revision. get_status lists them when detail names the file.'),
        remove: z.boolean().optional().describe('Take the file out of the scenery. restore brings it back.'),
      }), (input) => ({ about: `${input.remove ? 'Removes' : 'Works on'} ${String(input.file).slice(0, 80)}`, ...input })),
      annotations: change,
    },
    async ({ about, project: value, base: from, file, code, replace, restore, remove }) => {
      if ([code, replace, restore, remove || undefined].filter((v) => v !== undefined).length !== 1)
        return fail('Send exactly one of code, replace, restore or remove.');
      return using(
        value,
        ({ room, key }) => room.file(key, file, restore),
        async (old, { room, key }) => {
          let text = restore === undefined ? code : old.text;
          if (remove && old.text === undefined) return fail(`There is no ${file}.`);
          if (replace) {
            if (old.text === undefined) return fail(`There is no ${file} yet. Send its whole code.`);
            text = old.text;
            for (const { old: before, new: after } of replace) {
              const count = text.split(before).length - 1;
              if (count !== 1)
                return fail(`This text occurs ${count} times in ${file}, so nothing was changed: ${before.slice(0, 160)}`);
              text = text.replace(before, () => after);
            }
            if (text.length > limits.file) return fail(`${file} would be longer than ${limits.file} characters.`);
          }
          const problem = text !== undefined && checkSyntax(text);
          if (problem) return fail(`${file} was not saved. ${problem}`);
          const state = await room.write(key, file, text, about, from);
          if ('refused' in state) return fail(state.refused);
          if (state.draft.bench)
            return say({
              ...summary(state),
              files: state.files.map(([n]) => n),
              next: 'The owner sees the model as soon as it builds. Call check_scenery, then look, and compare it with what the owner asked for.',
            });
          return say({
            ...summary(state),
            files: state.files.map(([n]) => n),
            next: 'When the files are complete, call check_scenery. Then use look and compare what you see with what the owner asked for.',
          });
        },
      );
    },
  );

  server.registerTool(
    'paint_models',
    {
      title: 'Paint and weather models',
      description:
        'Paint and weather the models that the owner sent from Build in Layout Yard with Ask AI: one model, a train or everything on the table. You set the same colors, stories and layers as the owner has there, so they can go on with every one of them. The change appears in front of the owner at once, and they decide whether to keep it. Read the guide topic "bench" first. What a change leaves out stays as it is. Later changes in the list go on top of earlier ones.',
      inputSchema: z.strictObject({
        about: z.string().min(1).max(140).describe('What this changes, in plain words for the owner, such as: Red paint that has faded, and rust along the lower edge'),
        project,
        base,
        changes: z
          .array(
            z.strictObject({
              ids: z.array(z.string().max(40)).min(1).max(benchLimits.things).describe('Ids from get_status, or ["all"]'),
              paints: z
                .array(z.strictObject({ part: z.string().max(24), color: color.optional(), sheen: z.enum([...sheenNames, 'Auto']).optional() }))
                .max(8)
                .optional(),
              story: z.string().max(24).optional().describe('One of the stories for this kind of model, or Clean for no weathering at all'),
              age: z.number().int().min(1).max(100).optional().describe('How far the story has gone: 20 is a season, 55 some years, 90 a wreck'),
              layers: z
                .record(z.string().max(24), z.number().int().min(0).max(100))
                .optional()
                .describe('Layers on top of the story, such as {"Rust": 70}. 0 takes a layer away.'),
              number: z.string().max(12).optional().describe('Running number, for vehicles that have a number plate'),
              stains: z.boolean().optional().describe('The same weathering with other stains'),
            }),
          )
          .min(1)
          .max(benchLimits.wishes),
      }),
      annotations: change,
    },
    async ({ project: value, base: from, about, changes }) =>
      using(
        value,
        ({ room, key }) => room.paint(key, JSON.parse(JSON.stringify(changes)) as Wish[], about, appName(`${server.server.getClientVersion()?.name} ${agent}`), from),
        (state) =>
          say({
            revision: state.draft.revision,
            app: state.app,
            next: 'Look at the result with look and compare it with what the owner asked for. Then tell them in a sentence or two what you did, and that they can keep it in Layout Yard or ask for more here.',
          }),
      ),
  );

  server.registerTool(
    'write_sound',
    {
      title: 'Attach a sound effect',
      description:
        'Attach one short MP3 to the approved layout. This tool stores audio and cannot generate it. Read the sounds guide before use. Send the actual bytes from a file, or restore or remove an attachment. With no recording, use the built-in effects.',
      inputSchema: z.strictObject({
        project,
        base,
        slot: z.enum(slots).describe('Background, driving engine, wheels or horn (including a steam whistle)'),
        mp3: z.string().max(encodedLimit).optional().describe('Plain base64 of an MP3 up to 420 kB. Use the helper in the sounds guide.'),
        restore: z.number().int().optional().describe('Earlier revision from get_status with detail sounds/<slot>.mp3'),
        remove: z.boolean().optional().describe('Return to the built-in recording. Earlier versions can be restored.'),
      }),
      annotations: change,
    },
    async ({ project: value, base: from, slot, mp3, restore, remove }) => {
      if ([mp3, restore, remove || undefined].filter((v) => v !== undefined).length !== 1)
        return fail('Send exactly one of mp3, restore or remove.');
      const file = soundPath(slot);
      return using(
        value,
        ({ room, key }) => room.file(key, file, restore),
        async (old, { room, key }) => {
          if (remove && old.text === undefined) return fail('There is no ' + file + '.');
          const about = (remove ? 'Restores the built-in ' : 'Adds a custom ') + slot + ' sound.';
          const state = await room.write(key, file, restore === undefined ? mp3 : old.text, about, from);
          if ('refused' in state) return fail(state.refused);
          return say({ ...summary(state), file, attached: !remove });
        },
      );
    },
  );

  // The page starts again when new files arrive, and may miss a question then.
  const later = (error: string) =>
    /timeout|closed|seconds/.test(error) ? ' Try again, up to three times: the page may still be building your last change. Behind other windows that takes a large layout over a minute.' : '';
  const closed =
    'The layout is not open in a browser, so nothing can be drawn. Ask the owner to open the link from open_project and leave the page open, then try again.';
  server.registerTool(
    'check_scenery',
    {
      title: 'Build and check the scenery',
      description:
        "Build the scenery in the owner's open Layout Yard page and report errors with file and line, placement problems, track clearance, abrupt turns, camera subjects and how heavy it is to draw. The page must be open.",
      inputSchema: z.strictObject({ project }),
      annotations: read,
    },
    async ({ project: value }) =>
      using(
        value,
        ({ room, key }) => room.ask(key, { kind: 'check' }),
        (answer) => {
          if ('error' in answer) return fail(answer.error === 'closed' ? closed : 'The page did not finish: ' + answer.error + later(answer.error));
          if (!('notes' in answer)) return fail('The page gave no report.');
          return { ...say({ ok: answer.ok, notes: answer.notes }), ...(answer.ok ? {} : { isError: true }) };
        },
      ),
  );
  server.registerTool(
    'look',
    {
      title: 'Look at the layout',
      description:
        "Get a picture of the layout from the owner's open Layout Yard page. Choose a view: table (whole layout), above, follow (behind the train), or the id of a view (including one following a travel tag), place or turntable. Or place your own camera with from and look, in scene metres. Or name a model to see it alone, from the front and the back, or from your own camera with from and look in the model's metres. Add moments to get several pictures a few seconds apart on one sheet, and see whether what should move does.",
      inputSchema: z.strictObject({
        project,
        view: z.string().max(40).optional(),
        from: place3.optional(),
        look: place3.optional(),
        angle: z.number().min(10).max(90).optional(),
        model: z.string().max(48).optional().describe('A model file name, such as pagoda. For models that the owner sent from Build, an id from get_status. Without model and view you see what the owner has in front of them.'),
        evening: z.boolean().optional(),
        train: z
          .string()
          .max(40)
          .optional()
          .describe('Id of a place where the train stands in this picture, or "here" for the track nearest to what the camera looks at. In the view of a station it stands there anyway. With moments the train runs, and passes there halfway.'),
        moments: z.number().int().min(2).max(6).optional().describe('How many pictures, to see what moves'),
        seconds: z.number().min(0.1).max(10).optional().describe('Seconds between the moments, 1 by default'),
      }),
      annotations: read,
    },
    async ({ project: value, ...ask }) =>
      using(
        value,
        ({ room, key }) => room.ask(key, { kind: 'look', ...(JSON.parse(JSON.stringify(ask)) as object) }),
        (answer) => {
          if ('error' in answer) return fail(answer.error === 'closed' ? closed : 'No picture: ' + answer.error + later(answer.error));
          if (!('picture' in answer)) return fail('The page sent no picture.');
          return say(answer.text, { type: 'image', data: answer.picture, mimeType: 'image/jpeg' });
        },
      ),
  );

  server.registerTool(
    'get_status',
    {
      title: 'See where the layout stands',
      description:
        "Where the layout stands, or the models that the owner sent from Build with Ask AI. Start with this when a request brings a project value. For a layout: the owner's answers, the track version and whether they agreed to it, the scenery files and whether their page is open. With detail it also returns the design, the track path for scenery, the settings or one scenery file with its earlier versions. It gives you the owner's link again, too.",
      inputSchema: earlier(
        z.strictObject({
          project,
          detail: z.string().max(60).optional().describe('design, path, settings, a scenery file or sounds/<slot>.mp3 for its revisions'),
        }),
        ({ wait: _, ...input }) => input,
      ),
      annotations: read,
    },
    async ({ project: value, detail }) => {
      // The first call after Ask AI. The code turns into the value for all other calls.
      const [, id, code] = onceCode.exec(value.trim()) ?? [];
      let lasting: string | undefined;
      if (id) {
        if (!(await env.CALLS.limit({ key: id + address })).success) return fail('Too many calls in one minute. Wait a moment, then go on.');
        const claim = await (rooms.Room.getByName(id) as unknown as Calls).claim(await digest(code), appName(`${server.server.getClientVersion()?.name} ${agent}`));
        if ('refused' in claim) return fail(claim.refused);
        lasting = id + '.' + (await digest(claim.salt + code));
      }
      return using(
        lasting ?? value,
        ({ room, key }) => room.read(key),
        async (state, { room, key, link }) => {
          const { draft, files, asked } = state;
          if (draft.bench) {
            const file = detail && fileName.test(detail) ? await room.file(key, detail) : undefined;
            return say({
              ...(lasting ? { project: lasting, keep: 'Use this project value for all further calls, and don’t show it to anyone. The one from the request no longer works.' } : {}),
              ...brief(draft.bench, draft.revision),
              revision: draft.revision,
              app: state.app,
              files: files.map(([n]) => n),
              ...(draft.checked ? { lastCheck: { ...draft.checked, current: draft.checked.revision === draft.revision } } : {}),
              ...(file ? { [detail!]: 'refused' in file ? file.refused : (file.text ?? 'There is no such file.'), ...('earlier' in file && file.earlier.length ? { earlierRevisions: file.earlier } : {}) } : {}),
              ...(lasting ? { next: nextFor(draft.bench) } : {}),
            });
          }
          const track = draft.track;
          const more: Record<string, unknown> = {};
          if (detail === 'design') more.design = track?.design;
          else if (detail === 'settings') more.settings = draft.setting;
          else if (detail === 'path' && track) {
            const network = trackOf(track.plan) as Network;
            more.path = pathOf(network);
            more.scene = trackReport(network, track).scene;
          } else if (detail && (fileName.test(detail) || slotOf(detail))) {
            const file = await room.file(key, detail);
            // Never put a large block of base64 in the conversation.
            more.file = 'refused' in file ? file.refused : file.text === undefined
              ? 'There is no such file.' : slotOf(detail) ? detail : file.text;
            if ('earlier' in file && file.earlier.length) more.earlierRevisions = file.earlier;
          }
          return say({
            title: draft.title,
            ...(state.linked ? { link } : {}),
            ...summary(state),
            ...(asked ? { answers: asked.answers ? answered(asked.form, asked.answers) : 'The owner has not answered your questions yet.' } : {}),
            files: files.map(([n]) => n),
            ...(draft.checked ? { lastCheck: { ...draft.checked, current: draft.checked.revision === draft.revision } } : {}),
            ...more,
          });
        },
      );
    },
  );

  server.registerTool(
    'list_parts',
    {
      title: 'List parts and cost',
      description:
        'The rails, turnouts, turntables and buffer stops this track needs, with Märklin article numbers, the packs to buy and list prices. The app shows the same list to the owner.',
      inputSchema: z.strictObject({ project }),
      annotations: read,
    },
    async ({ project: value }) =>
      using(
        value,
        ({ room, key }) => room.read(key),
        ({ draft }) => {
          if (!draft.track) return fail('There is no track yet.');
          const track = trackOf(draft.track.plan) as Network,
            { list } = factsOf(track);
          return say({
            prices: `List prices from ${priced.source} on ${priced.date}`,
            track: { pieces: list.pieces, toBuy: euro(list.cost), usedPieces: euro(list.exact) },
            meaning: 'Most pieces are sold in packs. toBuy is what the owner pays, with spare pieces left over. usedPieces is the value of the pieces on the table.',
            items: list.items.map((item) => ({
              article: item.sku,
              name: pieceName(item.sku),
              ...packs(item),
              ...(item.included ? { included: item.included + ' of them come with the turntable' } : {}),
            })),
            ...(list.motors.need
              ? { optional: { turnoutMotors: packs(list.motors), decoders: packs(list.decoders) } }
              : {}),
            ...(track.turntables.length
              ? { turntable: 'It works with a digital controller only, and the tracks around it get their power from wires of their own.' }
              : {}),
            notCounted: 'Supports for raised track, power, control, wiring, trains and buildings.',
          });
        },
      ),
  );
}
