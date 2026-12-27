// A batch for people and buildings. The app draws each of them on its own, so that the owner can move it,
// and every finish in it is one more draw call. The plain finishes differ only in how rough and how
// metallic they are, so one material does for all of them: each corner brings its own two numbers. They
// travel as uv, which a finish without a picture has no other use for.
const PLAIN = ['matte', 'satin', 'enamel', 'metal', 'blackIron'];

// "more" are other finishes that may lose their pattern, on things as small as a stool.
export function joined(kit, name, more = []) {
  const b = kit.batch(name), add = b.add, { matte } = kit.finish;
  const known = new Map([...PLAIN.map((finish) => kit.finish[finish]), ...more].map((finish) => [finish, new Map()]));
  const skin = kit.material({
    dress: {
      common: 'varying vec2 vLook;',
      vertex: 'vLook = uv;',
      // The app's shader for repainted and worn models comes next and reads the two names as well.
      rough: `roughnessFactor = vLook.x;
        #define roughness vLook.x
        #define metalness vLook.y`,
      normal: `
        #undef roughness
        #undef metalness`,
    },
  });
  const shape = (g, finish) => {
    const shapes = known.get(finish);
    if (!shapes.has(g)) {
      const own = new kit.T.BufferGeometry(), { count } = g.attributes.position;
      own.index = g.index;
      Object.assign(own.attributes, g.attributes);
      own.setAttribute('uv', new kit.T.Float32BufferAttribute(Array.from({ length: count * 2 }, (_, i) => (i % 2 ? finish.metalness : finish.roughness)), 2));
      shapes.set(g, own);
    }
    return shapes.get(g);
  };
  b.add = (g, color, at, size, finish = matte, turn) => {
    const plain = known.has(finish);
    add.call(b, plain ? shape(g, finish) : g, color, at, size, plain ? skin : finish, turn);
  };
  // The glass of a door lies only millimetres in front of it. From far away the later one of the two
  // shows, so the plain finishes come first, as they do without this file.
  const build = b.build;
  b.build = (...where) => {
    const group = build.apply(b, where);
    for (const mesh of group.children) if (mesh.material === skin) mesh.renderOrder = -1;
    return group;
  };
  return b;
}
// A model turns around its middle and takes up as much room on every side. "z" and "x" say where the
// middle of the drawing is.
export function centered(b, draw, z, x = 0) {
  b.stamp([-x, 0, -z], 0, 1, () => draw(b));
}
