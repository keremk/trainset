import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { DesignError, design, spent, type Design, type TrackDesign } from '../src/track/design.ts';
import { fileName, limits, type Setting } from '../src/project/draft.ts';
import { crossingsOf, euro, factsOf, pathOf, placesOf } from '../src/project/facts.ts';
import { trackOf } from '../src/track/running.ts';
import { catalog, isEngine, isVehicle, type ModelId, type VehicleId } from '../src/railway/catalog.ts';
import type { PiecePlan } from '../src/project/format.ts';
import { separateLoops, type Network } from '../src/track/network.ts';
import { pieceName, priced, type Item } from '../src/track/shopping.ts';
import { guide, topics } from './guide.ts';
import { keepDays, perDay } from './limits.ts';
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
type Calls = Pick<Room, 'create' | 'read' | 'charge' | 'file' | 'watch' | 'propose' | 'update' | 'write' | 'ask'>;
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
type Content = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string };
const say = (value: unknown, ...more: Content[]) => ({
  content: [
    { type: 'text' as const, text: typeof value === 'string' ? value : JSON.stringify(value, null, 1) },
    ...more,
  ],
});
const fail = (text: string) => ({ ...say(text), isError: true });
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

// ---- What the tools accept. Plain shapes only, since some clients can't read unions.
const point = z.array(z.number()).length(2).describe('[x, z] in table millimetres');
const place3 = z.array(z.number()).length(3).describe('[x, y, z] in scene metres');
const project = z.string().max(120).describe('The private "project" value from open_project');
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
  points: z.array(point).max(60).optional().describe('loop, line: the corners of the drawn outline, in order. spur, link: points to pass on the way.'),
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

const summary = (state: { draft: { revision: number; track?: { revision: number }; approved?: number }; app: string }) => ({
  revision: state.draft.revision,
  track: state.draft.track
    ? `version ${state.draft.track.revision}, ${state.draft.approved === state.draft.track.revision ? 'approved' : 'waiting for approval'}`
    : 'none yet',
  app: state.app,
});
// Names that the app doesn't know would be left out without a word.
function settingProblems({ setting, track }: { setting: Setting; track?: { plan: PiecePlan } }, files: string[]) {
  const problems = new Set<string>();
  const cars = (list: string[] | undefined) => {
    for (const [i, id] of (list ?? []).entries()) {
      if (id.startsWith('made/')) {
        const file = 'models/' + id.slice(5) + '.js';
        if (!files.includes(file)) problems.add(`"${id}" is left out until you write ${file}.`);
      } else if (!Object.hasOwn(catalog, id) || !isVehicle(id as ModelId))
        problems.add(`There is no vehicle "${id}", so it is left out. The guide topic "models" lists them. Your own start with made/.`);
      else if (!i && !isEngine(id as VehicleId)) problems.add(`"${id}" can't pull a train. Start with a locomotive.`);
    }
  };
  cars(setting.train);
  const loops = track ? separateLoops(trackOf(track.plan)).map((l) => l.id) : [];
  for (const other of setting.others ?? []) {
    if (track && !loops.includes(other.track + '-loop'))
      problems.add(
        `"${other.track}" is not a separate loop, so it gets no train of its own. ` +
          (loops.length ? 'Separate loops: ' + loops.map((id) => id.slice(0, -5)).join(', ') + '.' : 'This track has none.'),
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
    // From here on in scene metres, ready for scenery
    scene: {
      scale: '1 m = 11.49 mm on the table, 0, 0 is the middle of the table, and the lowest rail is 3 m above the table top',
      table: 'x from ' + [-1, 1].map((s) => (s * track.extent.x).toFixed(1)).join(' to ') + ', z from ' + [-1, 1].map((s) => (s * track.extent.z).toFixed(1)).join(' to '),
      places: placesOf(track, result.places),
      crossings: crossingsOf(track, result.crossings),
    },
    picture: {
      ...Object.fromEntries(track.runs.map((run) => [trackName(run.id), lineColors[colors.get(run.id)! - 3]])),
      ...(result.places.some((p) => p.kind === 'station') ? { stations: 'yellow band' } : {}),
      ...(result.places.some((p) => p.kind === 'bridge') ? { bridges: 'light blue band' } : {}),
      start: 'white arrow, pointing the way trains run',
      grid: '500 mm',
    },
  };
}

export function register(server: McpServer, { env, rooms, site, address, agent }: Caller) {
  // A project value is its public name, a dot and the secret half.
  const find = async (value: string) => {
    const [id, secret] = value.trim().split('.');
    if (!/^[a-z\d-]{3,64}$/.test(id ?? '') || !secret || secret.length > 64) return;
    return { id, room: rooms.Room.getByName(id) as unknown as Calls, key: await digest(secret) };
  };
  type Found = NonNullable<Awaited<ReturnType<typeof find>>>;
  async function using<T extends object>(
    value: string,
    work: (found: Found) => Promise<Reply<T>>,
    then: (result: T, found: Found) => ReturnType<typeof say> | Promise<ReturnType<typeof say>>,
  ) {
    const found = await find(value);
    if (!found) return fail('That is not a project value. Copy the whole "project" text that open_project returned.');
    if (!(await env.CALLS.limit({ key: found.id + address })).success)
      return fail('Too many calls in one minute. Wait a moment, then go on.');
    const result = await work(found);
    if ('refused' in result) return fail(result.refused);
    return then(result as T, found);
  }
  const read = { readOnlyHint: true, openWorldHint: false },
    change = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };

  server.registerTool(
    'open_project',
    {
      title: 'Start a layout',
      description:
        'Start a new model railway layout in Layout Yard. Call it once per layout. It returns a private "project" value for every other call and a link. Give the owner the link right away: they watch, approve and change the layout there. To go on with an earlier layout, call get_status with its project value.',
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
      const word = title
        .normalize('NFKD')
        .toLowerCase()
        .replace(/[^a-z\d]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 24)
        .replace(/-+$/, '');
      const random = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => 'abcdefghjkmnpqrstvwxyz2345678901'[b & 31]).join('');
      const id = (word ? word + '-' : 'layout-') + random;
      const [tool, app] = [token(24), token(24)];
      await rooms.Room.getByName(id).create(id, title, { tool: await digest(tool), app: await digest(app) });
      return say({
        project: id + '.' + tool,
        link: `${site}/#draft=${id}.${app}`,
        next: 'Write the link to the owner now, before your next call. Read the guide topic "track" with read_guide, then try a first track with propose_track and trial. Keep the project value to yourself.',
        kept: `The draft stays here for ${keepDays} days after its last change. The owner's browser keeps its own copy.`,
      });
    },
  );

  server.registerTool(
    'read_guide',
    {
      title: 'Read the design guide',
      description:
        'How to design layouts for Layout Yard. Read "track" before propose_track, and "scenery" and "kit" before write_scenery. Topics: ' +
        Object.entries(topics)
          .map(([id, text]) => `${id} (${text})`)
          .join(', ') +
        '.',
      inputSchema: z.strictObject({ topic: z.enum(Object.keys(topics) as [string, ...string[]]) }),
      annotations: read,
    },
    async ({ topic }) => say(guide(topic)),
  );

  server.registerTool(
    'propose_track',
    {
      title: 'Propose a track',
      description:
        'Turn a simple outline into real Märklin C Track. You say where tracks run, in millimetres from above: x to the right, z towards the front. The app picks every rail, closes the loops, adds turnouts, slopes and bridges, and checks clearance. It returns findings, facts, a picture and positions for scenery. Set trial while you are still trying shapes, so that the owner only sees the track you mean. Errors mean nothing was saved: fix the design and call again. A valid track without trial shows in the app and waits for the owner to approve it.',
      inputSchema: z.strictObject({
        project,
        base,
        design: designShape,
        trial: z.boolean().optional().describe('Only work it out and return the picture. Nothing is saved or shown.'),
      }),
      annotations: change,
    },
    // The key comes first: working out a track takes far more time than anything else here.
    async ({ project: value, base: from, design: input, trial }) =>
      using(
        value,
        ({ room, key }) => room.read(key, true),
        async (_, { room, key }) => {
          let result;
          try {
            result = design(complete(input));
          } catch (error) {
            if (!(error instanceof DesignError)) throw error;
            return fail(JSON.stringify({ saved: false, findings: [{ level: 'error', text: error.message, at: error.at }] }));
          }
          await room.charge(key, spent());
          const { plan, network, findings, places, crossings } = result;
          const picture = async () =>
            ({ type: 'image', data: base64(await planPicture(network!, places)), mimeType: 'image/png' }) as const;
          if (!plan || !network || findings.some((f) => f.level === 'error')) {
            const text = JSON.stringify({ saved: false, findings });
            return network ? { ...say(text, await picture()), isError: true } : fail(text);
          }
          if (trial)
            return say(
              {
                saved: false,
                findings,
                ...trackReport(network, { places, crossings }),
                next: 'This was a trial. Compare the picture with what the owner drew. When it matches, send the same design without trial.',
              },
              await picture(),
            );
          const state = await room.propose(
            key,
            { plan, design: complete(input), places, crossings, findings },
            appName(`${server.server.getClientVersion()?.name} ${agent}`),
            from,
          );
          if ('refused' in state) return fail(state.refused);
          return say(
            {
              ...summary(state),
              findings,
              ...trackReport(network, { places, crossings }),
              next: 'Compare the picture with what the owner drew. When it matches, ask the owner to look at it in the app and approve it, then call get_status with wait. Meanwhile send colors, train and suggestions with update_project.',
            },
            await picture(),
          );
        },
      ),
  );

  server.registerTool(
    'update_project',
    {
      title: 'Set colors, light, train and views',
      description:
        'Set anything about the layout besides its track and scenery files. Send only the fields that change. Positions are in scene metres: full-size metres with 0, 0 in the middle of the table and y = 0 at the table top.',
      inputSchema: z.strictObject({
        project,
        base,
        title: name.optional(),
        description: z.string().max(160).optional().describe('One sentence for the start page'),
        place: name.optional(),
        era: name.optional(),
        train: z.array(z.string().max(48)).min(1).max(16).optional().describe('Vehicles from front to back: ids from the guide topic "models", or made/<name> for vehicles in your own files'),
        speed: z.number().min(5).max(200).optional().describe('km/h'),
        others: z
          .array(
            z.strictObject({
              track: z.string().describe('The id of the loop in your design'),
              train: z.array(z.string().max(48)).min(1).max(16).optional(),
              speed: z.number().min(5).max(200).optional(),
              backwards: z.boolean().optional().describe('Against the order of its points. The locomotive still leads.'),
            }),
          )
          .max(6)
          .optional()
          .describe('Trains on loops that the first train can\'t reach. Without it they get the same train, the other way round.'),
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
      title: 'Write a scenery file',
      description:
        'Write one JavaScript file of the scenery, after the owner has approved the track. landscape.js shapes the land and places models. models/<name>.js builds one building, person or vehicle. shared/<name>.js holds helpers. Read the guide topics "scenery" and "kit" first. Send code for a whole file, or replace for small changes, or remove.',
      inputSchema: z.strictObject({
        project,
        base,
        file: z.string().regex(fileName).describe('landscape.js, models/<name>.js or shared/<name>.js'),
        code: z.string().max(120_000).optional().describe('The whole file as an ES module'),
        replace: z
          .array(z.strictObject({ old: z.string().min(1), new: z.string() }))
          .max(30)
          .optional()
          .describe('Exact text to replace. Each old text must occur once.'),
        remove: z.boolean().optional(),
      }),
      annotations: { ...change, destructiveHint: true },
    },
    async ({ project: value, base: from, file, code, replace, remove }) => {
      if (Number(code !== undefined) + Number(!!replace) + Number(!!remove) !== 1)
        return fail('Send exactly one of code, replace or remove.');
      return using(
        value,
        ({ room, key }) => room.file(key, file),
        async (old, { room, key }) => {
          let text = code;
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
          const state = await room.write(key, file, text, from);
          if ('refused' in state) return fail(state.refused);
          return say({
            ...summary(state),
            files: state.files.map(([n]) => n),
            next: 'When the files are complete, call check_scenery. Then use look and compare what you see with what the owner asked for.',
          });
        },
      );
    },
  );

  // The page starts again when new files arrive, and may miss a question then.
  const later = (error: string) =>
    /timeout|closed|seconds/.test(error) ? ' Try once more: the page may still have been loading your last change, or the computer was busy.' : '';
  const closed =
    'The layout is not open in a browser, so nothing can be drawn. Ask the owner to open the link from open_project and leave the page open, then try again.';
  server.registerTool(
    'check_scenery',
    {
      title: 'Build and check the scenery',
      description:
        "Build the scenery in the owner's open Layout Yard page and report errors with file and line, placement problems, track clearance and how heavy it is to draw. The page must be open.",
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
        "Get a picture of the layout from the owner's open Layout Yard page. Choose a view: table (whole layout), above, follow (behind the train), or the id of a view or place. Or place your own camera with from and look, in scene metres. Or name a model to see it alone, from the front and the back, or from your own camera with from and look in the model's metres.",
      inputSchema: z.strictObject({
        project,
        view: z.string().max(40).optional(),
        from: place3.optional(),
        look: place3.optional(),
        angle: z.number().min(10).max(90).optional(),
        model: z.string().max(48).optional().describe('A model file name, such as pagoda'),
        evening: z.boolean().optional(),
        train: z.string().max(40).optional().describe('Id of a place where the train stands in this picture. In the view of a station it stands there anyway.'),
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
        'Whether the owner approved the track, what they asked for in the app, and whether their page is open. With wait it returns as soon as something changes, or after that many seconds. With detail it also returns the design, the track path for scenery, the settings or one scenery file.',
      inputSchema: z.strictObject({
        project,
        wait: z.number().min(0).max(45).optional().describe('Seconds to wait for the owner'),
        detail: z.string().max(60).optional().describe('design, path, settings, or the name of a scenery file'),
      }),
      annotations: read,
    },
    async ({ project: value, wait, detail }) =>
      using(
        value,
        ({ room, key }) => (wait ? room.watch(key, wait * 1000) : room.read(key)),
        async (state) => {
          const { draft, files } = state;
          const track = draft.track;
          const more: Record<string, unknown> = {};
          if (detail === 'design') more.design = track?.design;
          else if (detail === 'settings') more.settings = draft.setting;
          else if (detail === 'path' && track) {
            const network = trackOf(track.plan) as Network;
            more.path = pathOf(network);
            more.scene = trackReport(network, track).scene;
          } else if (detail && fileName.test(detail)) {
            const found = (await find(value))!;
            const file = await found.room.file(found.key, detail);
            more.file = 'text' in file ? (file.text ?? 'There is no such file.') : file.refused;
          }
          return say({
            title: draft.title,
            ...summary(state),
            asked: draft.asked.slice(-5),
            files: files.map(([n]) => n),
            ...(draft.checked ? { lastCheck: { ...draft.checked, current: draft.checked.revision === draft.revision } } : {}),
            ...more,
          });
        },
      ),
  );

  server.registerTool(
    'list_parts',
    {
      title: 'List parts and cost',
      description:
        'The rails, turnouts and buffer stops this track needs, with Märklin article numbers, the packs to buy and list prices. The app shows the same list to the owner.',
      inputSchema: z.strictObject({ project }),
      annotations: read,
    },
    async ({ project: value }) =>
      using(
        value,
        ({ room, key }) => room.read(key),
        ({ draft }) => {
          if (!draft.track) return fail('There is no track yet.');
          const { list } = factsOf(trackOf(draft.track.plan) as Network);
          return say({
            prices: `List prices from ${priced.source} on ${priced.date}`,
            track: { pieces: list.pieces, toBuy: euro(list.cost), usedPieces: euro(list.exact) },
            meaning: 'Most pieces are sold in packs. toBuy is what the owner pays, with spare pieces left over. usedPieces is the value of the pieces on the table.',
            items: list.items.map((item) => ({
              article: item.sku,
              name: pieceName(item.sku),
              ...packs(item),
            })),
            ...(list.motors.need
              ? { optional: { turnoutMotors: packs(list.motors), decoders: packs(list.decoders) } }
              : {}),
            notCounted: 'Supports for raised track, power, control, wiring, trains and buildings.',
          });
        },
      ),
  );
}
