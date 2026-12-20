import * as T from 'three';
import fragmentShader from '../shaders/lens.glsl?raw';

export function lens(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera){
  const hdr=!!renderer.extensions.get('EXT_color_buffer_float');
  const rt=new T.WebGLRenderTarget(1,1,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    samples:2
  });
  const screen=new T.Scene(),eye=new T.Camera();
  const uniforms={
    image:{value:rt.texture},
    depthMap:{value:rt.depthTexture},
    clipZ:{value:new T.Vector2(camera.near,camera.far)},
    pixel:{value:new T.Vector2(1,1)},
    focus:{value:23},strength:{value:1},lightLevel:{value:1},exposure:{value:1.04},projection:{value:1}
  };
  const filter=new T.ShaderMaterial({
    uniforms,
    vertexShader:'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader,
    depthTest:false,depthWrite:false
  });
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),filter);
  quad.frustumCulled=false;screen.add(quad);
  return (scene:T.Scene,focus:number,strength:number,dusk:boolean)=>{
    const w=renderer.domElement.width,h=renderer.domElement.height;
    if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
    uniforms.pixel.value.set(1/w,1/h);uniforms.focus.value=focus;
    uniforms.strength.value=strength;uniforms.lightLevel.value=dusk?.39:1;
    uniforms.exposure.value=dusk?1.67:1.14;
    uniforms.projection.value=h*camera.projectionMatrix.elements[5]*.5;
    renderer.setRenderTarget(rt);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(screen,eye);
  };
}

