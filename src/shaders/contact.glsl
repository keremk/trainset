// Half resolution contact pass. Store a distance estimate alongside the
// shade, so a nearby handrail cannot paint a dark line onto the wall behind it.
varying vec2 vUv;
uniform sampler2D depthMap;
uniform vec2 pixel;
uniform vec2 clipZ;
uniform float projection;

float linearDepth(vec2 uv) {
  float d=texture2D(depthMap,uv).r;
  return clipZ.x*clipZ.y / max(0.0001, clipZ.y-d*(clipZ.y-clipZ.x));
}

// Opposite texture taps cancel the slope of a flat surface. The radii and
// directions stay coherent across a polished panel, even when it is moving.
float contact(vec2 uv, float depth) {
  float radius=clamp(.478*projection/depth,2.,16.);
  float occlusion=0.;
  vec2 dir=vec2(.966,.259);
  for(int i=0;i<6;i++){
    float s=.121+.161*float(i);
    vec2 d=dir*pixel*radius*s;
    vec2 dz=vec2(depth)-vec2(linearDepth(uv+d),linearDepth(uv-d));
    vec2 slope=clamp(dz/(.092+.317*s),-1.,1.);
    vec2 fade=1.-smoothstep(vec2(.12),vec2(1.31),abs(dz));
    occlusion+=max(0.,dot(slope,fade)-.14);
    dir=mat2(.362,-.932,.932,.362)*dir;
  }
  return exp(-.176*occlusion);
}

void main(){
  float depth=linearDepth(vUv);
  gl_FragColor=vec4(contact(vUv,depth), min(.999,depth/96.),0.,1.);
}
