// Half resolution contact pass. Store a distance estimate alongside the
// shade, so a nearby handrail cannot paint a dark line onto the wall behind it.
uniform sampler2D depthMap;
uniform vec2 clipZ;
uniform float projection;

float linearDepth(ivec2 p) {
  float d=texelFetch(depthMap,p,0).r;
  return clipZ.x*clipZ.y / max(0.0001, clipZ.y-d*(clipZ.y-clipZ.x));
}

// Opposite texture taps cancel the slope of a flat surface. The radii and
// directions stay coherent across a polished panel, even when it is moving.
float contact(ivec2 p, float depth) {
  // Limit both taps together so they stay symmetric even at the screen edge.
  ivec2 extent=min(p,textureSize(depthMap,0)-1-p);
  float radius=clamp(.478*projection/depth,2.,16.);
  float occlusion=0.;
  vec2 dir=vec2(.966,.259);
  for(int i=0;i<6;i++){
    float s=.121+.161*float(i);
    ivec2 d=clamp(ivec2(round(dir*(radius*s))),-extent,extent);
    vec2 dz=vec2(depth)-vec2(linearDepth(p+d),linearDepth(p-d));
    vec2 slope=clamp(dz/(.092+.317*s),-1.,1.);
    vec2 fade=1.-smoothstep(vec2(.12),vec2(1.31),abs(dz));
    occlusion+=max(0.,dot(slope,fade)-.14);
    dir=mat2(.362,-.932,.932,.362)*dir;
  }
  return exp(-.176*occlusion);
}

void main(){
  // The centre of a 2x2 block falls between depth texels. Sampling
  // there can round to different rows and shade a flat surface in bands.
  // Always start at the first texel, including a partial block at the edge.
  ivec2 p=ivec2(gl_FragCoord.xy)*2;
  float depth=linearDepth(p);
  gl_FragColor=vec4(contact(p,depth), min(.999,depth/96.),0.,1.);
}
