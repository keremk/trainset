#include <common>
#include <fog_pars_fragment>

uniform sampler2D map;
varying vec3 vLeaf;
varying vec2 vMask;

void main() {
  // Undo the mask's premultiplication after filtering. Empty texels
  // should affect coverage without making a dark outline at a distance.
  vec4 sprig = texture2D(map,vMask,-.46);
  // A nearly edge-on spray can otherwise show its entire rectangle as
  // a solid stripe. Fade it as one projected axis collapses.
  vec2 dx=dFdx(vMask),dy=dFdy(vMask);
  float span=abs(dx.x*dy.y-dx.y*dy.x)/max(.0000001,dot(dx,dx)+dot(dy,dy));
  float coverage = smoothstep(.113,.65,sprig.a)*smoothstep(.007,.094,span);
  if (coverage<.07) discard;
  vec3 pigment = sprig.rgb / max(sprig.a,.04);
  float tip = smoothstep(.65,.94,pigment.r) * smoothstep(.39,.98,vMask.y);
  gl_FragColor = vec4(vLeaf*pigment*pigment*(1.79+tip*vec3(1.71,1.52,1.25)),coverage);
  #include <fog_fragment>
}
