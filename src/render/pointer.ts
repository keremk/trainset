// What the pointer meets, without asking every triangle. A layout has millions of them, and the name
// under the pointer has to keep up with the mouse. The triangles of a shape lie in the order in which
// they were drawn, so neighbors in the list are neighbors in space. A box around every few hundred of
// them says which ones are worth a look.
import * as T from 'three';

const few = 256 * 3;
interface Blocks {
  position: unknown;
  version: number;
  count: number;
  // Lowest and highest corner of each block
  bounds: Float32Array;
}
const known = new WeakMap<T.BufferGeometry, Blocks>();

function blocksOf(geometry: T.BufferGeometry): Blocks {
  const { index } = geometry,
    position = geometry.getAttribute('position'),
    version = 'version' in position ? position.version : 0,
    count = index?.count ?? position.count,
    last = known.get(geometry);
  // The land changes its shape below a new house.
  if (last?.position === position && last.version === version && last.count === count) return last;
  const bounds = new Float32Array(Math.ceil(count / few) * 6);
  for (let block = 0, at = 0; at < count; block++) {
    const low = [Infinity, Infinity, Infinity],
      high = [-Infinity, -Infinity, -Infinity];
    for (const end = Math.min(count, at + few); at < end; at++) {
      const i = index ? index.getX(at) : at;
      for (let k = 0; k < 3; k++) {
        const v = position.getComponent(i, k);
        if (v < low[k]) low[k] = v;
        if (v > high[k]) high[k] = v;
      }
    }
    bounds.set([...low, ...high], block * 6);
  }
  const blocks = { position, version, count, bounds };
  known.set(geometry, blocks);
  return blocks;
}

const inverse = new T.Matrix4(),
  local = new T.Ray(),
  box = new T.Box3(),
  sphere = new T.Sphere();
function meet(mesh: T.Mesh, caster: T.Raycaster, hits: T.Intersection[]) {
  const { geometry } = mesh;
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  if (!caster.ray.intersectsSphere(sphere.copy(geometry.boundingSphere!).applyMatrix4(mesh.matrixWorld))) return;
  local.copy(caster.ray).applyMatrix4(inverse.copy(mesh.matrixWorld).invert());
  const { bounds, count } = blocksOf(geometry),
    { start, count: most } = geometry.drawRange,
    end = Math.min(count, start + most);
  const look = (from: number, to: number) => {
    geometry.setDrawRange(Math.max(from, start), Math.min(to, end) - Math.max(from, start));
    mesh.raycast(caster, hits);
  };
  let from = -1;
  for (let block = 0; block * 6 < bounds.length; block++) {
    const at = block * few;
    // Half a millimeter more, since a flat box can slip past the ray
    box.min.fromArray(bounds, block * 6).subScalar(5e-4);
    box.max.fromArray(bounds, block * 6 + 3).addScalar(5e-4);
    if (at < end && at + few > start && local.intersectsBox(box)) from = from < 0 ? at : from;
    else if (from >= 0) {
      look(from, at);
      from = -1;
    }
  }
  if (from >= 0) look(from, end);
  geometry.setDrawRange(start, most);
}

// The same answer as "intersectObjects", nearest first
export function meets(caster: T.Raycaster, objects: readonly T.Object3D[], deep = true) {
  const hits: T.Intersection[] = [];
  const visit = (object: T.Object3D) => {
    if (object.layers.test(caster.layers)) {
      if (object instanceof T.Mesh && object.raycast === T.Mesh.prototype.raycast) meet(object, caster, hits);
      else object.raycast(caster, hits);
    }
    if (deep) object.children.forEach(visit);
  };
  objects.forEach(visit);
  return hits.sort((a, b) => a.distance - b.distance);
}
