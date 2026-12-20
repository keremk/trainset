import type * as T from 'three';
import { Batch } from '../render/kit.ts';
import { boiler } from './boiler.ts';
import { runningGear } from './chassis.ts';
import { cab } from './cab.ts';

export function locomotive(root: T.Group) {
  const body = new Batch();
  const roll = runningGear(root, body);
  boiler(body, root);
  cab(body);
  body.build(root, 'Bavarian tank engine');
  return roll;
}
