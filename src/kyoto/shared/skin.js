// Surfaces that several models share: roof tiles, old wood, clay walls, paper windows, vermilion.
let made;
// Metres along a wall, whatever way it faces
const AL = '(length(kUp.xz) < .15 ? kPos.x + kPos.z : dot(kPos.xz, vec2(kUp.z, -kUp.x)) / length(kUp.xz))', FACE = '(abs(kUp.y) > .7 ? kPos.xz : vec2(' + AL + ', kPos.y))';
export function skins(kit) {
  if (made) return made;
  const m = kit.material;
  made = {
    // Smoked clay tiles: silver grey, course by course, a little different each
    kawara: m({ roughness: 0.62, metalness: 0.08, dress: {
      color: `float row = floor(kPos.y * 4.6); float one = kHash(vec2(floor(${AL} * 3.1), row));
        diffuseColor.rgb *= mix(1., .74 + .5 * one, kSeen(.25));
        diffuseColor.rgb *= 1. - .34 * smoothstep(.78, 1., fract(kPos.y * 4.6)) * kSeen(.12);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .17, .11), .3 * smoothstep(.55, .85, kFbm(kPos.xz * .7)));`,
      rough: 'roughnessFactor *= .8 + .4 * kNoise(kPos.xz * 3.);',
      normal: 'normal = kBump(normal, fract(kPos.y * 4.6) * .035 * kSeen(.15), 1.);' } }),
    // Cypress bark roof of shrines
    bark: m({ roughness: 0.95, dress: {
      color: `diffuseColor.rgb *= .72 + .42 * kFbm(vec2(${AL} * 7., kPos.y * 1.5)) + .16 * (kNoise(kPos.xz * 26.) - .5) * kSeen(.05); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .17, .07), .22 * smoothstep(.5, .8, kFbm(kPos.xz * .8 + 3.)));`,
      normal: `normal = kBump(normal, kNoise(vec2(${AL} * 16., kPos.y * 6.)) * .02 * kSeen(.06), 1.);` } }),
    // Planed cedar, darkened by a hundred years of polish
    wood: m({ roughness: 0.72, dress: {
      color: `diffuseColor.rgb *= .76 + .46 * kFbm(vec2(${AL} * 9., kPos.y * .8)) + .2 * (kNoise(vec2(${AL} * 34., kPos.y * 2.)) - .5) * kSeen(.03);`,
      normal: `normal = kBump(normal, kNoise(vec2(${AL} * 30., kPos.y * 1.5)) * .008 * kSeen(.03), 1.);` } }),
    // Upright cedar boards with a shadow gap
    planks: m({ roughness: 0.8, dress: {
      color: `float along = ${AL}; float plank = floor(along * 4.4);
        diffuseColor.rgb *= .7 + .5 * kHash(vec2(plank, 3.)) * kSeen(.2) + .2 * kFbm(vec2(along * 12., kPos.y * .9));
        diffuseColor.rgb *= 1. - .55 * smoothstep(.93, 1., fract(along * 4.4)) * kSeen(.08);
        diffuseColor.rgb *= .86 + .14 * smoothstep(0., 1.1, kPos.y);` } }),
    // Clay and lime walls with stains under the eaves and splashes from the street
    clay: m({ roughness: 0.93, dress: {
      color: `diffuseColor.rgb *= .9 + .17 * kFbm(${FACE} * 1.1) + .06 * (kNoise(${FACE} * 18.) - .5) * kSeen(.06); diffuseColor.rgb *= .84 + .16 * smoothstep(.0, 1.4, kPos.y);`,
      normal: `normal = kBump(normal, kNoise(${FACE} * 14.) * .006 * kSeen(.08), 1.);` } }),
    // Vermilion lacquer, faded where the rain reaches
    lacquer: m({ roughness: 0.5, dress: {
      color: `diffuseColor.rgb *= .86 + .22 * kFbm(${FACE} * .8); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.05, .86, .8) + .03, .5 * smoothstep(.55, .8, kFbm(kPos.xz * 1.7 + kPos.yy)));`,
      glow: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .8, .6) * kNight * .16;' } }),
    // Paper windows: pale by day, warm light at night with a brighter middle
    paper: m({ roughness: 0.9, dress: {
      color: `diffuseColor.rgb *= .95 + .08 * kNoise(${FACE} * 5.);`,
      glow: `totalEmissiveRadiance += vec3(1., .66, .33) * kNight * (.3 + .34 * kNoise(${FACE} * .9)) * (.8 + .3 * kHash(floor((kPos.xz + kPos.zy) * .5)));` } }),
    // Hammered granite for plinths and steps
    granite: m({ roughness: 0.92, dress: {
      color: `diffuseColor.rgb *= .78 + .3 * kFbm(${FACE} * 1.4) + .3 * (kNoise(${FACE} * 22.) - .5) * kSeen(.05); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .23, .13), .35 * smoothstep(.55, .8, kFbm(${FACE} * .9)));`,
      normal: `normal = kBump(normal, kNoise(${FACE} * 13.) * .012 * kSeen(.07), 1.);` } }),
    // Dyed cloth of shop curtains and parasols
    cloth: m({ roughness: 0.95, side: 2, dress: {
      color: `diffuseColor.rgb *= .84 + .24 * kNoise(vec2(${AL} * 6., kPos.y * .7));`,
      glow: 'totalEmissiveRadiance += diffuseColor.rgb * kNight * .12;' } }),
    // Fitted river stones of the embankment
    rubble: m({ roughness: 0.95, dress: {
      color: `vec2 q = vec2((kPos.z + kPos.x * .35) * 1.7, kPos.y * 2.3); q.x += .5 * mod(floor(q.y), 2.) + .22 * kNoise(q * 1.3); q.y += .2 * kNoise(q.yx * 1.7); vec2 id = floor(q), f = abs(fract(q) - .5);
        diffuseColor.rgb *= mix(.8, .58 + .62 * kHash(id), kSeen(.3)); diffuseColor.rgb *= 1. - .55 * smoothstep(.36, .5, max(f.x, f.y)) * kSeen(.1); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.15, .19, .08), .55 * smoothstep(.5, .8, kFbm(kPos.zy * .8 + kPos.xx * .3)));`,
      normal: `vec2 w = vec2((kPos.z + kPos.x * .35) * 1.7, kPos.y * 2.3); w.x += .5 * mod(floor(w.y), 2.) + .22 * kNoise(w * 1.3); w.y += .2 * kNoise(w.yx * 1.7); vec2 g = abs(fract(w) - .5); normal = kBump(normal, (1. - smoothstep(.3, .5, max(g.x, g.y))) * .05 * kSeen(.15), 1.);` } }),
    // Raked gravel of a dry garden: straight lines that bend round the rocks
    raked: m({ roughness: 1, dress: {
      color: `float d = 9.; vec2 c0 = kPos.xz; for (int i = 0; i < 5; i++) { vec2 s = i == 0 ? vec2(-5.2, -15.6) : i == 1 ? vec2(.6, -14.2) : i == 2 ? vec2(14.6, -16.4) : i == 3 ? vec2(18.4, -14.6) : vec2(22.6, -16.); d = min(d, length((c0 - s) * vec2(.8, 1.))); }
        float wave = d < 2.3 ? d * 26. : c0.y * 26.; diffuseColor.rgb *= .86 + .16 * sin(wave) * kSeen(.12) + .12 * (kNoise(c0 * 30.) - .5) * kSeen(.04);` } }),
    // Worn granite slabs of the old lanes
    slabs: m({ roughness: 0.9, dress: {
      color: 'diffuseColor.rgb *= .82 + .24 * kFbm(kPos.xz * 1.9) + .24 * (kNoise(kPos.xz * 24.) - .5) * kSeen(.05);',
      normal: 'normal = kBump(normal, kNoise(kPos.xz * 9.) * .012 * kSeen(.08), 1.);' } }),
    lantern: kit.glow(0xffa04c, 2.6, 0.12),
    red: kit.glow(0xff4a26, 1.9, 0.16),
    gold: m({ roughness: 0.32, metalness: 0.75 }),
  };
  return made;
}
export const ink = { tile: 0x5d6266, tileDark: 0x474c50, wood: 0x4a3122, oldWood: 0x6b5140, plaster: 0xe9e2d1, ochre: 0xc39a5e, red: 0xa63a24, bengara: 0x9b4a34, stone: 0x9a958a, copper: 0x6f9a86 };
// Mix of two colors as a plain number. kit.blend hands out one shared array, so shapes that wait in a batch would all get the last mix.
export const tone = (a, b, t) => { const m = (k) => Math.round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t) << k; return m(16) | m(8) | m(0); };
