// Linear scene colour and perspective depth. A focus band leaves the main subject readable.
varying vec2 vUv;
uniform sampler2D image;
uniform sampler2D depthMap;
uniform vec2 pixel;
uniform vec2 clipZ;
uniform float focus;
uniform float strength;
uniform float lightLevel;
uniform float exposure;
uniform float projection;
uniform float frameIndex;
uniform mat4 worldFromCamera;
uniform vec4 engine;
uniform float lamps[5];

float linearDepth(vec2 uv) {
  float d=texture2D(depthMap,uv).r;
  return clipZ.x*clipZ.y / max(0.0001, clipZ.y-d*(clipZ.y-clipZ.x));
}

float grain(vec2 frag){
  return fract(52.982 * fract(dot(frag, vec2(.06711056,.00583715))));
}

// Paired samples reduce darkening of sloping flat surfaces. Cap the world radius at rail scale.
float contact(vec2 uv, float depth, vec2 dir) {
  float radius=clamp(.66*projection/depth,2.,23.);
  float occlusion=0.;
  for(int i=0;i<5;i++){
    float s=(.13+.2*float(i));
    vec2 d=dir*pixel*radius*s;
    vec2 dz=vec2(depth)-vec2(linearDepth(uv+d),linearDepth(uv-d));
    vec2 slope=clamp(dz/(.08+.31*s),-1.,1.);
    vec2 fade=1.-smoothstep(vec2(.12),vec2(1.38),abs(dz));
    occlusion+=max(0.,dot(slope,fade)-.13);
    dir=mat2(.362,-.932,.932,.362)*dir;
  }
  return exp(-.231*occlusion);
}

// The depth buffer gives one visible surface per pixel. Reconstruct that point
// to place pools of lamplight on uneven surfaces without lighting the whole scene.
vec3 eveningLight(vec3 color,vec2 uv,float depth){
  vec3 ray=vec3((uv-.5)/pixel/projection,-1.);
  vec3 p=(worldFromCamera*vec4(ray*depth,1.)).xyz;
  float pool=0.;
  if (abs(p.z-28.37)<7. && p.y<4.64) {
    for(int i=0;i<5;i++){
      vec3 delta=p-vec3(lamps[i],4.47,28.37);
      float d=dot(delta,delta);
      float cone=1.-smoothstep(.45,4.01,length(delta.xz)+.33*delta.y);
      pool+=cone*min(2.,27./(2.5+d));
    }
  }
  vec2 rel=p.xz-engine.xy;
  float along=dot(rel,engine.zw)-4.42;
  float side=dot(rel,vec2(-engine.w,engine.z));
  float beam=0.;
  if(along>0. && along<17.){
    vec2 delta=vec2(abs(side)-1.07,p.y-2.6+.227*along);
    float cone=length(delta)/(.24+.33*along);
    beam=(1.-smoothstep(.07,1.,cone))*(1.-smoothstep(3.,17.,along));
  }
  vec3 light=vec3(1.,.452,.123)*pool+vec3(1.,.57,.22)*beam*1.76;
  return color+(color+.024)*light;
}

void main(){
  vec2 uv=vUv;
  float noise=fract(grain(gl_FragCoord.xy)+.61803398875*frameIndex);
  float depth=linearDepth(uv);
  float amount=abs(1.-focus/max(depth,.001));
  float radius=min(.019,max(0.,amount-.175)*.017*strength);
  vec2 dir=vec2(cos(6.28318*noise),sin(6.28318*noise));
  vec3 base=texture2D(image,uv).rgb;
  vec3 color=base;
  if(radius>.32*pixel.y){
    float samples=1.;
    vec2 d=dir;
    for(int i=0;i<23;i++){
      float stepR=sqrt((float(i)+.5)/23.);
      vec2 p=uv+d*stepR*radius*vec2(pixel.x/pixel.y,1.);
      vec3 tap=texture2D(image,p).rgb;
      float w=depth>focus?mix(.045,1.,smoothstep(focus*.98,focus*1.17,linearDepth(p))):1.;
      w*=1.+min(1.7,dot(tap,vec3(.14,.46,.046)));
      samples+=w;
      color+=tap*w;
      d=mat2(-.73737,-.67549,.67549,-.73737)*d;
    }
    color/=samples;
  }
  if(lightLevel<.5)color=eveningLight(color,uv,depth);
  float shade=contact(uv,depth,dir);
  color*=mix(shade,1.,smoothstep(.0,.011,radius));
  vec2 v=uv-.5;
  float vignette=1.-.49*dot(v,v);
  color*=vignette*exposure;
  color=pow(max(color,vec3(.0)),vec3(1.043));
  // Pale warm highlights, cool open shadows.
  color+=vec3(.0019,.0028,.0041)*lightLevel;
  #ifdef STILL_SAMPLE
    // Source alpha is the next sample's weight in the running mean.
    gl_FragColor=vec4(color,1./(1.+frameIndex));
  #else
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(noise-.5)*.013;
  #endif
}
