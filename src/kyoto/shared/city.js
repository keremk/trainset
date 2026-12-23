// Surfaces of modern Kyoto: curtain walls, metal panels, lit shop windows, siding.
let made;
export function city(kit) {
  if (made) return made;
  const m = kit.material, across = '(abs(kUp.z) > .5 ? kPos.x : kPos.z)';
  made = {
    curtain: m({ roughness: 0.16, metalness: 0.55, dress: {
      color: `vec2 cell = vec2(${across} / 1.3, (kPos.y - .2) / 1.2); vec2 id = floor(cell), q = abs(fract(cell) - .5);
        float bar = max(smoothstep(.455, .475, q.x), smoothstep(.45, .47, q.y));
        diffuseColor.rgb *= .5 + .55 * kHash(id) * .5 + .3 * smoothstep(0., 14., kPos.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .33, .35), bar * kSeen(.08));`,
      rough: `vec2 cr = vec2(${across} / 1.3, (kPos.y - .2) / 1.2); roughnessFactor = mix(.1 + .12 * kHash(floor(cr) + 3.), .5, max(smoothstep(.455, .475, abs(fract(cr.x) - .5)), smoothstep(.45, .47, abs(fract(cr.y) - .5))));`,
      glow: `vec2 cg = vec2(${across} / 1.3, (kPos.y - .2) / 1.2); vec2 ig = floor(cg), qg = abs(fract(cg) - .5);
        totalEmissiveRadiance += kNight * vec3(1., .8, .52) * (.2 + .65 * step(.35, kHash(ig + 7.)) * (.5 + .5 * kHash(floor(cg * vec2(.25, 1.)) + 2.))) * (1. - max(smoothstep(.44, .47, qg.x), smoothstep(.43, .46, qg.y)));` } }),
    vault: m({ roughness: 0.18, metalness: 0.4, side: 2, dress: {
      color: 'vec2 cv = vec2(kPos.x * 1.1, kPos.z * .9); diffuseColor.rgb *= .75 + .3 * kHash(floor(cv)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.35), smoothstep(.44, .47, abs(fract(kPos.z * .9) - .5)) * kSeen(.1));',
      glow: 'totalEmissiveRadiance += kNight * vec3(1., .84, .6) * .34;' } }),
    panel: m({ roughness: 0.6, metalness: 0.05, dress: {
      color: `vec2 cp = vec2(${across} / .9, kPos.y / .6); diffuseColor.rgb *= .93 + .1 * kHash(floor(cp)) + .08 * (kFbm(kPos.xy * .7 + kPos.zz) - .5); diffuseColor.rgb *= 1. - .3 * max(smoothstep(.47, .49, abs(fract(cp.x) - .5)), smoothstep(.46, .485, abs(fract(cp.y) - .5))) * kSeen(.05);` } }),
    siding: m({ roughness: 0.75, dress: {
      color: 'diffuseColor.rgb *= .94 + .08 * kFbm(kPos.xy * .9 + kPos.zz); diffuseColor.rgb *= 1. - .22 * smoothstep(.86, 1., fract(kPos.y * 3.4)) * kSeen(.07); diffuseColor.rgb *= .88 + .12 * smoothstep(0., .8, kPos.y);',
      normal: 'normal = kBump(normal, fract(kPos.y * 3.4) * .012 * kSeen(.07), 1.);' } }),
    tile: m({ roughness: 0.45, dress: {
      color: `vec2 ct = vec2(${across} * 4.2, kPos.y * 9.); ct.x += .5 * mod(floor(ct.y), 2.); diffuseColor.rgb *= mix(1., .84 + .3 * kHash(floor(ct)), kSeen(.1)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .6, .56), max(step(.93, fract(ct.x)), step(.88, fract(ct.y))) * kSeen(.05) * .7);` } }),
    // Shop window with shelves behind it
    lit: m({ roughness: 0.12, metalness: 0.1, dress: {
      color: `vec2 cs = vec2(${across} * 3.1, kPos.y * 2.6); float it = kHash(floor(cs)); vec3 goods = mix(vec3(.62, .3, .18), mix(vec3(.75, .68, .5), vec3(.22, .34, .4), step(.6, it)), step(.3, it)); diffuseColor.rgb = mix(vec3(.16, .15, .14), goods, .55 * step(.25, fract(cs.y)) * step(.12, fract(cs.x))) * (.55 + .5 * kNoise(kPos.xy * .8 + kPos.zz));`,
      glow: 'totalEmissiveRadiance += diffuseColor.rgb * kNight * 2.1 + vec3(1., .82, .58) * kNight * .32;' } }),
    asphalt: m({ roughness: 0.96, dress: { color: 'diffuseColor.rgb *= .84 + .2 * kFbm(kPos.xz * .5) + .22 * (kNoise(kPos.xz * 24.) - .5) * kSeen(.05);' } }),
    paving: m({ roughness: 0.9, dress: {
      color: 'vec2 cq = vec2(kPos.x * 1.25, kPos.z * 1.25); cq.x += .5 * mod(floor(cq.y), 2.); diffuseColor.rgb *= .84 + .2 * kHash(floor(cq)) + .1 * (kFbm(kPos.xz * .4) - .5); diffuseColor.rgb *= 1. - .3 * max(smoothstep(.46, .49, abs(fract(cq.x) - .5)), smoothstep(.46, .49, abs(fract(cq.y) - .5))) * kSeen(.05);' } }),
    solar: m({ roughness: 0.18, metalness: 0.5, dress: { color: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .55, .6), max(step(.94, fract(kPos.x * 3.)), step(.94, fract(kPos.z * 3.))) * .6 * kSeen(.05));' } }),
    lamp: kit.glow(0xfff0d2, 1.7, 0.5),
    board: kit.glow(0xfaf6ea, 0.62, 0.4),
    head: kit.glow(0xfff4dc, 2.4, 0.7),
    tail: kit.glow(0xff2a1a, 1.6, 0.3),
    vend: m({ roughness: 0.3, dress: { color: 'vec2 cw = vec2((kPos.x + kPos.z) * 9., kPos.y * 4.4); diffuseColor.rgb = mix(diffuseColor.rgb, .25 + .7 * vec3(kHash(floor(cw)), kHash(floor(cw) + 3.), kHash(floor(cw) + 8.)), step(.3, fract(cw.y)) * step(.25, fract(cw.x)) * step(.75, kPos.y) * step(kPos.y, 1.6));', glow: 'totalEmissiveRadiance += diffuseColor.rgb * kNight * .9;' } }),
  };
  return made;
}
// Drinks behind the window of a vending machine: three rows of cans and bottles with their buttons. s is the side it faces, 1 for +z
export function drinks(kit, b, [x, y, z], [w, h], s = 1) { const { satin } = kit.finish, tint = [0xc43a32, 0x3b7a55, 0xe2b23a, 0x2d62a8, 0x6b4a34, 0xe9e7e0, 0xd97b9a]; for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) { const X = x - w / 2 + (i + 0.5) * (w / 6), Y = y - h / 2 + (row + 0.56) * (h / 3); b.box(tint[(i * 3 + row * 5) % 7], [X, Y, z + s * 0.012], [w / 9, h / 4.6, 0.03], satin); b.box(0x2b2f33, [X, Y - h / 7.4, z + s * 0.012], [w / 9, 0.022, 0.025], satin); } }
