import * as T from 'three';
import { Batch } from '../render/kit.ts';
import { catalog, type SwissId, type WagonId } from '../railway/catalog.ts';
import { timber } from './timber.ts';
import { wheels } from './wheels.ts';
import { sides } from './finishes.ts';
import { tanker } from './tanker.ts';
import { boxcar } from './boxcar.ts';
import { coach } from './coach.ts';
import { underframe } from './underframe.ts';

type ClassicWagon = Exclude<WagonId, SwissId>;
const recipes = {
  tank: { body: tanker, lettering: 'K  •  12 590 kg' },
  van: { body: boxcar, lettering: 'G  •  8 930 kg' },
  coach: { body: coach, lettering: 'BCi  •  14 330 kg' },
  timber: { body: timber, lettering: 'S  •  9 200 kg' },
} satisfies Record<ClassicWagon, { body: (b: Batch) => void; lettering: string }>;

export function wagon(root: T.Group, id: ClassicWagon) {
  const b = new Batch(),
    car = catalog[id];
  const recipe = recipes[id];
  underframe(b, car.length, car.wheelbase, recipe.lettering);
  recipe.body(b);
  b.build(root, car.name);
  for (const s of sides) wheels(root, (s * car.wheelbase) / 2, car.wheelRadius).userData.axle = true;
}
