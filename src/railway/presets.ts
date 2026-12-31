import { catalog, isEngine, isVehicle } from './catalog.ts';
import { repaint, weathered, type Part, type Region, type Sheen } from './finish.ts';
import type { Item } from './layout.ts';
import { storyOf, tell } from './stories.ts';

type Scheme = {
  name: string;
  body: number;
  sheen: Sheen;
  colors: Partial<Record<Exclude<Region, 'body' | 'skin'>, number>>;
  // A story and an age
  wear?: [story: string, age: number];
};

function collection(model: Item['model']): Scheme[] {
  if (isEngine(model))
    return [
      {
        name: 'Exhibition blue',
        body: 0x172f53,
        sheen: 'Gloss',
        colors: { gear: 0x992d21, roof: 0x211e1e, trim: 0xd9ae5e },
      },
      {
        name: 'Branch service',
        body: 0x72232b,
        sheen: 'Satin',
        colors: { gear: 0x262528, roof: 0x493a31, trim: 0xbab9ad },
        wear: ['Daily service', 45],
      },
      {
        name: 'Freight duty',
        body: 0x1e2523,
        sheen: 'Matte',
        colors: { gear: 0x892614, roof: 0x343632, trim: 0xad8041 },
        wear: ['Dirt road', 68],
      },
    ];
  if (isVehicle(model))
    return [
      {
        name: 'Ivory and pine',
        body: 0xe6d6ad,
        sheen: 'Satin',
        colors: { trim: 0x224531, gear: 0x222522, roof: 0x515957, base: 0x8e694a },
      },
      {
        name: 'Oxide red',
        body: 0x863526,
        sheen: 'Matte',
        colors: { trim: 0x47372b, gear: 0x312a27, roof: 0x6f655c, base: 0x6d4a39 },
        wear: ['Daily service', 38],
      },
      {
        name: 'Siding blue',
        body: 0x446174,
        sheen: 'Satin',
        colors: { trim: 0x302d28, gear: 0x38332f, roof: 0x8b877b, base: 0x574339 },
        wear: ['Forgotten', 58],
      },
    ];
  if (catalog[model].kind === 'People')
    return [
      {
        name: 'Sunday best',
        body: 0x732f34,
        sheen: 'Satin',
        colors: { trousers: 0x2d2932, hat: 0x211f26 },
      },
      {
        name: 'Railway green',
        body: 0x20463a,
        sheen: 'Matte',
        colors: { trousers: 0x474536, hat: 0x853028 },
        wear: ['Working day', 40],
      },
      {
        name: 'Working blues',
        body: 0x264867,
        sheen: 'Matte',
        colors: { trousers: 0x72583e, hat: 0x373f4a },
        wear: ['Old coat', 60],
      },
    ];
  const boards = ['mill', 'shed', 'signal', 'tower'].includes(model);
  return [
    {
      name: 'Terracotta',
      body: boards ? 0x9a4933 : 0xf6e6c1,
      sheen: 'Matte',
      colors: { roof: 0xad4b28, trim: 0x583926, shutters: 0x35513c, base: 0xc2aa8f, gear: 0x59645b },
      wear: ['Lived in', 35],
    },
    {
      name: 'Alpine blue',
      body: boards ? 0x385265 : 0xa7bccc,
      sheen: 'Matte',
      colors: { roof: 0x424650, trim: 0xece1c4, shutters: 0x2f4a5b, base: 0xa89885, gear: 0x467268 },
      wear: ['By the tracks', 32],
    },
    {
      name: 'Woodland',
      body: boards ? 0x47543c : 0xdbac6b,
      sheen: 'Matte',
      colors: { roof: 0x5b4638, trim: 0x493222, shutters: 0x364431, base: 0x907656, gear: 0x395147 },
      wear: ['Forest edge', 64],
    },
  ];
}

// Presets are ordinary finish edits. Save the concrete values, so changing a
// recipe in a later release never silently repaints someone's layout.
export function presetsFor(item: Item, parts: Part[]) {
  return collection(item.model).map(({ name, body, sheen, colors, wear }) => {
    const story = wear && storyOf(item.model, wear[0]);
    let next: Item = weathered({ ...item, color: body }, story && tell(story, wear[1]));
    delete next.paints;
    if (item.paints?.skin) next.paints = { skin: { ...item.paints.skin } };
    for (const part of parts) {
      if (part.id === 'skin') continue;
      next = repaint(next, part, part.id === 'body' ? { sheen } : { color: colors[part.id] });
    }
    const detail = sheen + ' · ' + (wear ? wear[0] + ', age ' + wear[1] : 'Clean');
    return { name, detail, item: next };
  });
}
