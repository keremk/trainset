import { skins } from '../shared/skin.js';
import { city } from '../shared/city.js';
export const info = { kind: 'building', type: 'home', name: 'Apartment house', about: 'Four floors of balconies with bedding out to air', color: 0xb9b2a5, paints: [{ name: 'Tiles', color: 0x75675d }] };
export default function (kit) {
  const b = kit.batch('Apartments'), S = skins(kit), C = city(kit), { satin, metal, matte } = kit.finish, w = 16, d = 8.4, n = 4, fh = 2.9, h = n * fh + 0.4, f = d / 2, r = kit.random(12);
  kit.wall(b, 0x8f8c85, [0, 0.1, 0.4], [w + 1, 0.2, d + 3], S.granite);
  b.box(0xb9b2a5, [0, h / 2, 0], [w, h, d], C.siding);
  for (const s of [-1, 1]) b.box(0x75675d, [s * (w / 2 + 0.02), h / 2 + 0.3, 0.6], [0.5, h + 0.9, d + 1.4], C.tile);
  b.box(0xb9b2a5, [0, h + 0.3, 0], [w, 0.7, d], C.siding); b.box(0x7d7a73, [0, h + 0.56, 0], [w - 0.5, 0.25, d - 0.5], matte);
  const u = 4, bw = (w - 1.1) / u;
  for (let k = 0; k < n; k++) for (let i = 0; i < u; i++) {
    const x = -w / 2 + 0.55 + (i + 0.5) * bw, y = 0.4 + k * fh;
    kit.window(b, [x - 0.5, y + 1.15, f + 0.03], [2.1, 2.1], { panes: [2, 1], frame: 0x54575a, sill: false, curtains: r() > 0.4 });
    kit.window(b, [x + 1.25, y + 1.45, f + 0.03], [0.8, 1.3], { panes: [1, 1], frame: 0x54575a, sill: false, curtains: true });
    if (k) { b.box(0xb7ad9c, [x, y - 0.1, f + 0.6], [bw, 0.18, 1.3], satin); b.box(0xd6cdbd, [x, y + 0.5, f + 1.22], [bw - 0.1, 0.95, 0.07], C.panel); b.rod(0x8a8f90, [x - bw / 2, y + 1.06, f + 1.22], [x + bw / 2, y + 1.06, f + 1.22], 0.03, metal, 5); }
    b.box(0xe2e0d8, [x + bw / 2, y + 1.2, f + 0.6], [0.05, 2.0, 1.15], satin);
    b.round(0xe4e2da, [x + 1.25, y + 0.4, f + 0.5], [0.8, 0.6, 0.3], 0.03, satin); b.cyl(0x8b8d8c, [x + 1.15, y + 0.4, f + 0.66], 0.22, 0.03, 'z', metal, 12);
    if (k && r() > 0.35) for (let t = 0; t < 3; t++) b.box([0xe9e6dc, 0x7f9ab5, 0xd9a6a0, 0x93a88c, 0xe9cf8c][Math.floor(r() * 5)], [x - 1.2 + t * 0.6, y + 1.55, f + 0.95], [0.46, 0.75, 0.025], S.cloth);
    if (k && r() > 0.6) b.box([0xe7d3d6, 0xd4dfe6][k % 2], [x - 0.3, y + 0.72, f + 1.29], [1.3, 1.0, 0.07], S.cloth);
    // Gallery with front doors behind
    kit.door(b, [x + 0.8, y, -f - 0.03], [0.9, 2.05], { turn: kit.PI, color: [0x46606a, 0x6b4a3a][i % 2] }); kit.window(b, [x - 0.9, y + 1.4, -f - 0.03], [1.1, 0.9], { turn: kit.PI, panes: [2, 1], frame: 0x54575a, sill: false });
    if (k) { b.box(0xb7ad9c, [x, y - 0.1, -f - 0.65], [bw, 0.16, 1.4], satin); b.box(0xd6cdbd, [x, y + 0.5, -f - 1.3], [bw, 1.0, 0.07], C.panel); }
  }
  // Stair tower, tanks, aerial, bicycles shelter
  b.box(0x75675d, [-w / 2 - 1.2, h / 2 + 0.6, -1.6], [2.2, h + 1.6, 3.4], C.tile);
  for (let k = 0; k < n; k++) kit.window(b, [-w / 2 - 1.2, 2.3 + k * fh, 0.13], [0.9, 1.3], { frame: 0x54575a, sill: false, panes: [1, 2] });
  b.cyl(0xd8dad4, [3, h + 1.7, -1], 1.0, 1.8, 'y', metal, 20); for (const x of [2.3, 3.7]) for (const z of [-1.7, -0.3]) b.box(0x7b8080, [x, h + 0.7, z], [0.1, 0.6, 0.1], metal);
  b.rod(0xc4c6c6, [-3, h + 0.5, 0], [-3, h + 4, 0], 0.03, metal, 5); for (let i = 0; i < 6; i++) b.box(0xc4c6c6, [-3, h + 3.8 - i * 0.14, -0.5 + i * 0.2], [0.8 - i * 0.07, 0.02, 0.02], metal);
}
