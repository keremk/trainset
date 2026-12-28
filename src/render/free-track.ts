// The track where a new train has room, lit while Build waits for a click.
import * as T from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { railTop, type Frame } from '../railway/line.ts';
import type { Berth } from '../railway/traffic.ts';
import type { tones } from './open-ground.ts';

const wide = 1.5;

export class FreeTrack {
  private group = new T.Group();
  private fill: T.MeshBasicMaterial;
  private edge: LineMaterial;
  constructor(scene: T.Scene, tone: (typeof tones)[keyof typeof tones]) {
    this.fill = new T.MeshBasicMaterial({
      color: tone.fill,
      transparent: true,
      opacity: Math.min(0.62, tone.much + 0.24),
      depthWrite: false,
      toneMapped: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    this.edge = new LineMaterial({ color: tone.edge, linewidth: 2.2, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
    this.group.visible = false;
    scene.add(this.group);
  }
  hide() {
    this.group.visible = false;
    for (const part of this.group.children) (part as T.Mesh).geometry.dispose();
    this.group.clear();
  }
  show(berths: readonly Berth[], w: number, h: number) {
    this.hide();
    this.edge.resolution.set(w, h);
    // Places next to each other on one line grow together.
    let row: Frame[] = [],
      last: Berth | undefined;
    for (const berth of berths) {
      if (last && (last.run !== berth.run || Math.abs(berth.s - last.s) > 70)) {
        this.strip(row);
        row = [];
      }
      row.push(berth.at);
      last = berth;
    }
    this.strip(row);
    this.group.visible = true;
  }
  private strip(row: readonly Frame[]) {
    if (!row.length) return;
    // A single place gets some length, too.
    const reach = 1.9,
      ends = [
        [row[0], -reach],
        ...row.map((f) => [f, 0]),
        [row.at(-1)!, reach],
      ] as [Frame, number][];
    const at: number[] = [],
      index: number[] = [],
      sides: number[][] = [[], []];
    ends.forEach(([{ x, z, dx, dz, y = railTop, pitch = 0 }, by], i) => {
      const flat = by * Math.cos(pitch),
        high = y + 0.09 + by * Math.sin(pitch);
      for (const [n, side] of [-1, 1].entries()) {
        const p = [x + dx * flat - dz * side * wide, high, z + dz * flat + dx * side * wide];
        at.push(...p);
        sides[n].push(p[0], p[1] + 0.03, p[2]);
      }
      if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(at, 3));
    g.setIndex(index);
    this.add(new T.Mesh(g, this.fill), 8);
    const [a, b] = sides,
      back = [];
    for (let i = b.length - 3; i >= 0; i -= 3) back.push(b[i], b[i + 1], b[i + 2]);
    this.add(new Line2(new LineGeometry().setPositions([...a, ...back, a[0], a[1], a[2]]), this.edge), 9);
  }
  private add(mesh: T.Mesh, order: number) {
    mesh.renderOrder = order;
    mesh.raycast = () => {};
    mesh.frustumCulled = false;
    this.group.add(mesh);
  }
}
