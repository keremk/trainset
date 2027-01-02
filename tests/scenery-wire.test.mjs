import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { wire } from '../src/box/wire.ts';

function send(attributes) {
  const shape = new T.BufferGeometry();
  shape.setAttribute('position', new T.Float32BufferAttribute([1, 2, 3], 3));
  for (const [name, a] of Object.entries(attributes)) shape.setAttribute(name, a);
  const transfers = new Set();
  const data = wire(new T.Mesh(shape, new T.MeshStandardMaterial()), { shared: new Map() }, transfers, new Set());
  const sent = data.geometries[0].attributes;
  for (const value of Object.values(sent)) assert.ok(transfers.has(value.array.buffer));
  assert.ok(sent.position.array instanceof Float32Array);
  return sent;
}

test('small vertex formats keep all paint swatches identifiable, down to the darkest ink', () => {
  const colors = [], c = new T.Color();
  for (let i = 0; i < 256; i++) colors.push(...c.setHex(i * 0x010101).toArray());
  const { color, normal, mover } = send({
    color: new T.Float32BufferAttribute(colors, 3),
    normal: new T.Float32BufferAttribute([-1, 0, 0, 0.6, -0.8, 0], 3),
    mover: new T.Float32BufferAttribute([-1, 0, 0, 0, 1786, 0, 0, 0], 4),
  });
  assert.ok(color.array instanceof Uint16Array && color.normalized);
  assert.ok(normal.array instanceof Int16Array && normal.normalized);
  assert.ok(mover.array instanceof Int16Array && !mover.normalized);
  const attribute = new T.BufferAttribute(color.array, color.size, color.normalized);
  for (let i = 0; i < 256; i++) assert.equal(c.fromBufferAttribute(attribute, i).getHex(), i * 0x010101);
  const directions = new T.BufferAttribute(normal.array, normal.size, normal.normalized);
  assert.equal(directions.getX(0), -1);
  assert.ok(Math.abs(directions.getY(1) + 0.8) < 0.00002);
  assert.deepEqual([...mover.array], [-1, 0, 0, 0, 1786, 0, 0, 0]);
});

test('scenery keeps extended paint, custom normals and bending cloth at authored precision', () => {
  const attrs = {
    color: new T.Float32BufferAttribute([1.5, 0.2, 0], 3),
    normal: new T.Float32BufferAttribute([0, 1, -2], 3),
    mover: new T.Float32BufferAttribute([0, 0, 0.005, -1.17], 4),
    detail: new T.Float32BufferAttribute([0.123456, 0, 0.03], 3),
  };
  const sent = send(attrs);
  for (const [key, a] of Object.entries(attrs)) {
    assert.equal(sent[key].normalized, false);
    assert.deepEqual(sent[key].array, a.array);
    assert.notEqual(sent[key].array.buffer, a.array.buffer);
  }
});
