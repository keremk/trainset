import * as T from 'three';
import { indoors } from './season-kinds.ts';
import { length, track, type Point, type Frame } from '../railway/line.ts';

// The direction of the workshop sun is fixed. Cache the scenery depths
// before the moving stock joins the scene and on changes to the village.
// On each shadow update, restore the rectangle under the old and new train,
// then let Three render all moving parts into it at full resolution.
export function bakeScenery(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  sun: T.DirectionalLight,
  // The oval can only ever shade a ring of the table. Other routes may cover it all.
  whole = true,
  // Half the length of the longest car
  reach = 12,
) {
  const shadow = sun.shadow;
  const emptyView = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1);
  emptyView.position.y = 1000;
  // Copies that are drawn together leave out what a camera doesn't see. All of it throws a shadow.
  emptyView.userData.everything = true;
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, emptyView);
  const target = shadow.map!;
  const camera = shadow.camera;
  const pixelsPerMetre = Math.max(
    target.width / (camera.right - camera.left),
    target.height / (camera.top - camera.bottom),
  );
  // Allow for longer InterCity cars and raised current collectors.
  const margin = Math.ceil(Math.max(12, reach + 2) * pixelsPerMetre);
  const point = new T.Vector3(),
    uv = new T.Vector2();
  const project = (car: Point & { y?: number }) => {
    point.set(car.x, (car.y ?? 0.6) + 2.1, car.z).applyMatrix4(shadow.matrix);
    return uv.set(point.x * target.width, point.y * target.height);
  };
  // Only the route's rectangle can ever be erased. Save that part of
  // the depth image, allowing for sample spacing and curve overhang.
  const crop = new T.Box2();
  if (whole) crop.set(new T.Vector2(), new T.Vector2(target.width, target.height));
  else for (let s = 0; s < length; s += 1) crop.expandByPoint(project(track(s)));
  crop.expandByScalar(margin + pixelsPerMetre);
  crop.min.floor().max(new T.Vector2(0, 0));
  crop.max.ceil().min(new T.Vector2(target.width, target.height));
  const size = crop.getSize(new T.Vector2());
  const depths = new T.FramebufferTexture(size.x, size.y);
  renderer.setRenderTarget(target);
  renderer.copyFramebufferToTexture(depths, crop.min);
  renderer.setRenderTarget(null);
  const scenery = new WeakSet(scene.children);
  const casters = new WeakSet<T.Mesh>();
  scene.traverse((o) => {
    if (o instanceof T.Mesh && o.castShadow) {
      casters.add(o);
      o.castShadow = false;
    }
  });
  // No colour or depth writes to the main image, only to the sun's depth pass.
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      depthWrite: false,
      colorWrite: false,
      side: T.DoubleSide,
    }),
  );
  quad.name = 'Static shadow depths';
  quad.frustumCulled = false;
  quad.raycast = () => {};
  quad.customDepthMaterial = new T.ShaderMaterial({
    uniforms: { depths: { value: depths }, origin: { value: crop.min } },
    vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `
    #include <packing>
    uniform sampler2D depths;
    uniform vec2 origin;
    void main(){
      vec4 depth=texelFetch(depths,ivec2(gl_FragCoord.xy-origin),0);
      gl_FragColor=depth;
      gl_FragDepth=unpackRGBAToDepth(depth);
    }`,
  });
  quad.castShadow = true;
  scene.add(quad);

  const region = new T.Box2(),
    previous = new T.Box2(),
    erase = new T.Box2();
  // Only remember a new position when the depth pass actually ran.
  quad.onAfterShadow = () => {
    previous.copy(region);
  };
  target.scissorTest = true;
  let outdated = false;
  // Many pointer events can arrive before a frame. Rebuild once for the
  // latest position, with the train and the cached-depth quad excluded.
  function rebuild() {
    const hidden: T.Object3D[] = [];
    const draw: T.Mesh[] = [];
    for (const root of scene.children) {
      if (!root.visible) continue;
      if (!scenery.has(root) && !root.userData.site) {
        root.visible = false;
        hidden.push(root);
      } else
        root.traverse((o) => {
          if (o instanceof T.Mesh && (o.castShadow || casters.has(o))) {
            casters.add(o);
            o.castShadow = true;
            draw.push(o);
          }
        });
    }
    const old = renderer.getRenderTarget();
    target.scissorTest = false;
    try {
      renderer.shadowMap.needsUpdate = true;
      // Only the shadows count here, and they are the same in every season.
      indoors();
      renderer.render(scene, emptyView);
      renderer.setRenderTarget(target);
      renderer.copyFramebufferToTexture(depths, crop.min);
      previous.makeEmpty();
      outdated = false;
    } finally {
      renderer.setRenderTarget(old);
      for (const root of hidden) root.visible = true;
      for (const o of draw) o.castShadow = false;
      target.scissorTest = true;
      renderer.shadowMap.needsUpdate = true;
    }
  }
  const update = (cars: Frame[]) => {
    if (outdated) rebuild();
    region.makeEmpty();
    for (const car of cars) region.expandByPoint(project(car));
    region.expandByScalar(margin);
    erase.copy(previous).union(region).intersect(crop);
    erase.min.floor();
    erase.max.ceil();
    target.scissor.set(erase.min.x, erase.min.y, erase.max.x - erase.min.x, erase.max.y - erase.min.y);
  };
  return Object.assign(update, {
    invalidate: () => {
      outdated = true;
    },
  });
}
