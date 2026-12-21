import { catalog } from './catalog.ts';

export interface Figure {
  model: 'master' | 'passenger' | 'porter';
  coat: number;
  trousers: number;
  hat: number;
  skin: number;
  hair: number;
  height: number;
  // Distances from the centre to each ankle, in metres. A positive
  // weight puts the left leg under the body and relaxes the right knee.
  stance: [halfWidth: number, stagger: number, weight: number];
  headYaw: number;
  jaw: number;
  nose: number;
  skirt?: boolean;
  moustache?: boolean;
  prop?: 'newspaper' | 'cane' | 'lantern';
}

// Use the saved style ID, never a person's position in the scenery list.
// The first style of each model supplies its catalog portrait.
export const figures = {
  'person-1': {
    model: 'master',
    coat: catalog.master.color,
    trousers: 0x1d2c3b,
    hat: 0xa62724,
    skin: 0xd29a73,
    hair: 0x493e38,
    height: 1,
    stance: [0.102, 0.048, 0.26],
    headYaw: 0.393,
    jaw: 0.105,
    nose: 1.04,
    moustache: true,
  },
  'person-2': {
    model: 'passenger',
    coat: catalog.passenger.color,
    trousers: 0x39362b,
    hat: 0x604734,
    skin: 0xd6a07a,
    hair: 0x493326,
    height: 0.993,
    stance: [0.113, 0.125, -0.73],
    headYaw: 0.59,
    jaw: -0.018,
    nose: 0.92,
  },
  'person-3': {
    model: 'passenger',
    coat: 0xb4321d,
    trousers: 0x6a2f1e,
    hat: 0xb79254,
    skin: 0xe2ad86,
    hair: 0x532c17,
    height: 0.936,
    stance: [0.081, 0.065, -0.61],
    headYaw: -0.56,
    jaw: -0.104,
    nose: 0.827,
    skirt: true,
  },
  'person-4': {
    model: 'passenger',
    coat: 0x426058,
    trousers: 0x30373f,
    hat: 0xb29361,
    skin: 0x965b40,
    hair: 0x241912,
    height: 1.03,
    stance: [0.13, -0.076, 0.92],
    headYaw: -0.072,
    jaw: 0.043,
    nose: 0.928,
    moustache: true,
    prop: 'newspaper',
  },
  'person-5': {
    model: 'porter',
    coat: catalog.porter.color,
    trousers: 0x262933,
    hat: 0x263e57,
    skin: 0xca9067,
    hair: 0x493326,
    height: 0.984,
    stance: [0.127, -0.137, 0.43],
    headYaw: -0.19,
    jaw: 0.122,
    nose: 1.07,
  },
  'person-6': {
    model: 'passenger',
    coat: 0xc3aa73,
    trousers: 0x534539,
    hat: 0x635746,
    skin: 0xe1b58d,
    hair: 0x776a5d,
    height: 0.96,
    stance: [0.101, -0.116, 0.77],
    headYaw: -0.43,
    jaw: 0.025,
    nose: 1.09,
    prop: 'cane',
  },
  'person-7': {
    model: 'porter',
    coat: 0x424e60,
    trousers: 0x472d23,
    hat: 0x343b47,
    skin: 0xa9714e,
    hair: 0x493326,
    height: 1.012,
    stance: [0.126, 0.046, -0.36],
    headYaw: 0.57,
    jaw: -0.04,
    nose: 0.933,
    prop: 'lantern',
  },
} satisfies Record<string, Figure>;

export function figureFor(model: Figure['model'], style?: string): Figure {
  const chosen =
    style && Object.hasOwn(figures, style) ? figures[style as keyof typeof figures] : undefined;
  return chosen?.model === model ? chosen : Object.values(figures).find((f) => f.model === model)!;
}
