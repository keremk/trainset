import { catalog } from './catalog.ts';
import { drivingAxles } from './line.ts';

export const crankRadius = 0.311;
export const pistonY = 0.847;
export const rodLength = 2.406;

// The two crank pins lead one another by a quarter turn.
// The main rod has a fixed length. Its far end slides along the piston guide.
export function crank(s: number, side: number) {
  const phase = -s / catalog.engine.wheelRadius + (side === 1 ? Math.PI / 2 : 0);
  const x = crankRadius * Math.sin(phase),
    y = catalog.engine.wheelRadius - crankRadius * Math.cos(phase);
  const bigEnd = drivingAxles[1] + x;
  const angle = Math.asin((pistonY - y) / rodLength);
  const crosshead = bigEnd + rodLength * Math.cos(angle);
  const returnX = drivingAxles[1] + 0.174 * Math.cos(phase),
    returnY = catalog.engine.wheelRadius + 0.174 * Math.sin(phase);
  return { phase, x, y, bigEnd, angle, crosshead, returnX, returnY };
}
