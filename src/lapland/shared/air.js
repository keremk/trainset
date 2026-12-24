// Steam: soft balls that grow, rise and shrink again. uv carries the phase and radius of each ball.
export function steam(kit, puffs, name = 'Steam', { rise = 4.5, opacity = 0.2 } = {}) {
  const { T } = kit, unit = new T.SphereGeometry(1, 12, 8), u = unit.attributes.position, idx = unit.index.array;
  const pos = [], nor = [], uv = [], index = [];
  puffs.forEach(({ x, y, z, r, phase }) => {
    const base = pos.length / 3;
    for (let i = 0; i < u.count; i++) { const n = [u.getX(i), u.getY(i), u.getZ(i)]; pos.push(x + n[0] * r, y + n[1] * r, z + n[2] * r); nor.push(...n); uv.push(phase, r); }
    for (const i of idx) index.push(base + i);
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  const m = kit.material({
    roughness: 1,
    dress: {
      vertex: `float st = fract(uv.x + kTime * .045);
        transformed += normal * uv.y * (sin(st * 3.1416) * 1.1 - .98);
        transformed.y += st * ${rise.toFixed(1)}; transformed.x += st * 1.6 + .4 * sin(st * 9. + uv.x * 20.);`,
      color: `float face = abs(dot(normalize(vNormal), normalize(vViewPosition)));
        diffuseColor.a *= face * face * face; diffuseColor.rgb = vec3(.93, .96, .98);`,
      glow: 'totalEmissiveRadiance += vec3(.30, .32, .34) * (1. - .55 * kNight);',
    },
  });
  m.transparent = true; m.opacity = opacity; m.depthWrite = false;
  const mesh = kit.mesh(g, m, name);
  if (mesh) { mesh.castShadow = false; mesh.receiveShadow = false; mesh.renderOrder = 5; }
}
// Curtains of light high above the back of the table. They only show in the evening.
export function northernLights(kit, curtains) {
  const { T } = kit;
  const m = kit.material({
    roughness: 1,
    side: T.DoubleSide,
    dress: {
      color: `float ray = .45 + .55 * kNoise(vec2(uvA(kPos) * .22 + kTime * .05, 3.)) ; ray *= .6 + .4 * kNoise(vec2(uvA(kPos) * 1.1 - kTime * .09, 8.));
        float h = clamp((kPos.y - 40. - 5. * sin(kPos.x * .021 + 1.)) / 34., 0., 1.);
        diffuseColor.rgb = vec3(0.);
        diffuseColor.a = kNight * ray * smoothstep(0., .08, h) * pow(1. - h, 1.6) * smoothstep(168., 90., abs(kPos.x));`,
      common: 'float uvA(vec3 p){ return p.x + p.z * .6; }',
      glow: `float hh = clamp((kPos.y - 40.) / 34., 0., 1.);
        totalEmissiveRadiance += mix(vec3(.12, .95, .45), vec3(.42, .22, .85), smoothstep(.12, .75, hh)) * 1.5;`,
    },
  });
  m.transparent = true; m.depthWrite = false; m.blending = T.AdditiveBlending;
  curtains.forEach(({ z, bend, from, to }, n) => {
    const g = new T.PlaneGeometry(to - from, 40, 90, 6), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (from + to) / 2; p.setXYZ(i, x, p.getY(i) + 58 + 5 * Math.sin(x * 0.021 + 1), z + bend * Math.sin(x * 0.03 + n * 2) + bend * 0.4 * Math.sin(x * 0.083 + n)); }
    g.computeVertexNormals();
    const mesh = kit.mesh(g, m, 'Northern lights');
    if (mesh) { mesh.castShadow = false; mesh.receiveShadow = false; mesh.renderOrder = 4; }
  });
}
