import * as T from 'three';
import { catalog } from '../railway/catalog.ts';
import { figures, type Figure } from '../railway/figures.ts';
import { Batch, PI, satin, shadow } from '../render/kit.ts';
import { legs } from '../world/figures.ts';
import { head } from '../world/faces.ts';
import { loft, type Section } from '../world/sculpt.ts';

// Reuse the platform figures' portrait, stance and boot construction.
export function skiGuest() {
  const b = new Batch(),
    coat = catalog.skiGuest.color,
    dark = 0x1f2c3a,
    cream = 0xe7dcbf;
  const guest: Figure = {
    ...figures['person-2'],
    coat,
    trousers: 0x2a3649,
    hat: 0xec611f,
    stance: [0.119, 0.043, -0.19],
    headYaw: -0.37,
  };
  legs(b, guest);
  const padded: Section[] = [
    [0.789, 0.13, 0.097],
    [0.794, 0.174, 0.149],
  ];
  for (let i = 0; i < 6; i++) {
    const y = 0.806 + i * 0.101,
      w = 0.177 + 0.026 * (i / 6) ** 2;
    padded.push([y, w, 0.15], [y + 0.044, w + 0.016, 0.163], [y + 0.092, w + 0.009, 0.152]);
  }
  padded.push([1.422, 0.183, 0.131], [1.468, 0.108, 0.107], [1.471, 0.06, 0.085]);
  loft(b, coat, padded, 22);
  b.rod(dark, [0, 0.803, 0.163], [0, 1.421, 0.163], 0.011);
  b.box(cream, [0, 1.323, 0.174], [0.018, 0.063, 0.012]);
  b.ball(dark, [0, 1.405, -0.047], [0.204, 0.108, 0.184]);
  loft(
    b,
    cream,
    [
      [1.402, 0.12, 0.143, 0, 0.032],
      [1.452, 0.138, 0.143, 0, 0.028],
      [1.499, 0.132, 0.125, 0, 0.027],
      [1.515, 0.095, 0.104, 0, 0.032],
    ],
    20,
  );
  b.cyl(guest.skin, [0, 1.505, 0.038], 0.071, 0.14, 'y');
  b.round(dark, [0, 1.131, -0.19], [0.367, 0.559, 0.259], 0.118);
  b.round(0x9b4831, [0, 1.087, -0.313], [0.312, 0.291, 0.083], 0.041);
  b.box(cream, [0, 1.125, -0.358], [0.168, 0.021, 0.012]);
  for (const d of [-1, 1]) {
    const x = 0.202 * d,
      hx = d > 0 ? 0.295 : -0.223,
      hz = d > 0 ? 0.207 : 0.125;
    // The left glove rises to hold the skis. The other hand rests by a pocket.
    const hand = d > 0 ? 1.098 : 0.953;
    loft(
      b,
      coat,
      [
        [hand, 0.061, 0.06, hx, hz],
        [hand + 0.006, 0.074, 0.076, hx, hz * 0.81],
        [1.052, 0.083, 0.086, x * 1.225, 0.037],
        [1.126, 0.087, 0.089, x * 1.224, -0.019],
        [1.298, 0.091, 0.092, x * 1.098, -0.018],
        [1.374, 0.089, 0.092, x * 0.977],
        [1.404, 0.075, 0.079, x * 0.926],
        [1.431, 0.04, 0.063, x * 0.817],
        [1.437, 0.012, 0.048, x * 0.725],
      ],
      18,
    );
    b.ball(dark, [hx, hand, hz], [0.058, 0.083, 0.062]);
    b.ball(dark, [hx - 0.049 * d, hand + 0.018, hz + 0.019], [0.026, 0.046, 0.032]);
    b.pipe(
      dark,
      [
        [x * 0.737, 1.153, -0.173],
        [x * 0.733, 1.438, -0.074],
        [x * 0.679, 1.431, 0.091],
        [x * 0.614, 1.246, 0.143],
        [x * 0.646, 1.086, 0.12],
      ],
      0.026,
    );
    b.rod(cream, [x * 0.631, 1.28, 0.167], [x * 0.639, 1.24, 0.17], 0.016);
  }
  for (const d of [-1, 1]) {
    const z = 0.206 + 0.022 * d;
    b.round(0xe4a817, [0.299, 0.914, z], [0.089, 1.651, 0.024], 0.011, satin);
    b.box(dark, [0.299, 0.907, z + 0.013 * d], [0.037, 1.645, 0.008]);
    b.round(dark, [0.299, 1.772, z + 0.023 * d], [0.089, 0.094, 0.023], 0.011, satin, [0.468 * d, 0, 0]);
    for (const y of [0.764, 0.928])
      b.round(dark, [0.299, y, z + 0.031 * d], [0.075, 0.079, 0.062], 0.017);
  }
  b.plane(0x000000, [0, 0.007, 0], 0.742, 0.617, shadow, [-PI / 2, 0, 0]);
  const group = b.build(new T.Group(), 'Ski passenger');
  head(group, guest, true);
  return group;
}
