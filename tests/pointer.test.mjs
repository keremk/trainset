// The quick search under the pointer has to give the same answer as three.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { meets } from '../src/render/pointer.ts';

const land = new T.PlaneGeometry(200, 200, 90, 90).rotateX(-Math.PI / 2);
const shape = land.getAttribute('position');
const raise = (by) => {
  for (let i = 0; i < shape.count; i++) shape.setY(i, Math.sin(shape.getX(i) / 9) * by + Math.cos(shape.getZ(i) / 7) * by);
  shape.needsUpdate = true;
  land.computeBoundingSphere();
};
const scene = () => {
  const root = new T.Group();
  root.add(new T.Mesh(land, new T.MeshBasicMaterial({ side: T.DoubleSide })));
  for (let i = 0; i < 30; i++) {
    const loose = i % 2 ? new T.TorusKnotGeometry(3, 1, 120, 12) : new T.SphereGeometry(4, 40, 30).toNonIndexed(),
      mesh = new T.Mesh(loose, new T.MeshBasicMaterial());
    mesh.position.set(((i * 37) % 160) - 80, 6, ((i * 53) % 160) - 80);
    mesh.rotation.set(i, i / 2, 0);
    mesh.scale.setScalar(0.6 + (i % 5) / 4);
    root.add(mesh);
  }
  root.updateMatrixWorld(true);
  return root;
};
const compare = (root) => {
  const caster = new T.Raycaster();
  let met = 0;
  for (let i = 0; i < 400; i++) {
    const from = new T.Vector3(((i * 71) % 240) - 120, 90, ((i * 43) % 240) - 120),
      to = new T.Vector3(((i * 29) % 200) - 100, 0, ((i * 97) % 200) - 100);
    caster.set(from, to.sub(from).normalize());
    const brief = (hits) => hits.map((h) => [h.object.id, h.faceIndex, h.distance]);
    const expected = caster.intersectObjects([root], true);
    assert.deepEqual(brief(meets(caster, [root])), brief(expected));
    met += expected.length;
  }
  assert.ok(met > 300);
};

test('the quick search meets the same triangles as three.js, also after the land has changed', () => {
  raise(2);
  const root = scene();
  compare(root);
  raise(8);
  compare(root);
  assert.deepEqual(land.drawRange, { start: 0, count: Infinity });
});
