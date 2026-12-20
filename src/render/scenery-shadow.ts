import * as T from 'three';
import { length, track, type Point } from '../railway/line.ts';

// The layout and the direction of the workshop sun are fixed. Cache their
// packed shadow depths once, before the moving stock joins the scene.
// On each shadow update, restore the rectangle under the old and new train,
// then let Three render all moving parts into it at full resolution.
export function bakeScenery(scene: T.Scene, renderer: T.WebGLRenderer, sun: T.DirectionalLight) {
  const shadow = sun.shadow;
  const emptyView = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1);
  emptyView.position.y = 1000;
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, emptyView);
  const target = shadow.map!;
  const camera = shadow.camera;
  const pixelsPerMetre = Math.max(
    target.width / (camera.right - camera.left),
    target.height / (camera.top - camera.bottom),
  );
  // An 8 m radius covers the longest half-coach, end buffers, width
  // and height. Project centres with the same matrix the sun samples.
  const margin = Math.ceil(8 * pixelsPerMetre);
  const point = new T.Vector3(),
    uv = new T.Vector2();
  const project = (car: Point) => {
    point.set(car.x, 2.7, car.z).applyMatrix4(shadow.matrix);
    return uv.set(point.x * target.width, point.y * target.height);
  };
  // Only the route's rectangle can ever be erased. Save that part of
  // the depth image, allowing for sample spacing and curve overhang.
  const crop = new T.Box2();
  for (let s = 0; s < length; s += 1) crop.expandByPoint(project(track(s)));
  crop.expandByScalar(margin + pixelsPerMetre);
  crop.min.floor().max(new T.Vector2(0, 0));
  crop.max.ceil().min(new T.Vector2(target.width, target.height));
  const size = crop.getSize(new T.Vector2());
  const depths = new T.FramebufferTexture(size.x, size.y);
  renderer.setRenderTarget(target);
  renderer.copyFramebufferToTexture(depths, crop.min);
  renderer.setRenderTarget(null);
  scene.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = false;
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
  return (cars: Point[]) => {
    region.makeEmpty();
    for (const car of cars) region.expandByPoint(project(car));
    region.expandByScalar(margin);
    erase.copy(previous).union(region).intersect(crop);
    erase.min.floor();
    erase.max.ceil();
    target.scissor.set(erase.min.x, erase.min.y, erase.max.x - erase.min.x, erase.max.y - erase.min.y);
  };
}
