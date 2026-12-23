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
uniform float headlight;
#ifdef SPOTS
  // Lamps anywhere on a made layout: place and reach, then color
  uniform vec4 spots[SPOTS];
  uniform vec3 spotColors[SPOTS];
#else
  uniform float lamps[5];
  uniform vec2 lampHeight;
#endif
uniform float beamHeight;
#ifdef ORBIT
  uniform mat4 lastClip;
  uniform sampler2D previousFrame;
  uniform float blend;
  uniform float orbitLod;
  uniform vec4 trainBounds;

  // Find this surface in the previous view, not the previous screen pixel.
  vec3 stabilise(vec3 current, vec2 uv, float depth) {
    if(blend<=0.) return current;
    vec3 surface=vec3((uv-.5)/pixel/projection,-1.)*depth;
    vec4 projected=lastClip*vec4(surface,1.);
    if(projected.w<=0.) return current;
    vec2 at=.5+.5*projected.xy/projected.w;
    if(any(greaterThan(abs(at-.5),vec2(.499)))) return current;
    vec4 prev=textureLod(previousFrame,at,0.);
    float rejection=smoothstep(.002,.021,abs(prev.a-projected.w)/projected.w);
    // Exclude the moving train, even on a section parallel to the camera.
    if(trainBounds.z>trainBounds.x) {
      vec3 world=(worldFromCamera*vec4(surface,1.)).xyz;
      if(all(greaterThan(world.xz,trainBounds.xy)) && all(lessThan(world.xz,trainBounds.zw))) return current;
    }
    vec3 separation=abs(current-prev.rgb)/(.09+current+prev.rgb);
    float contrast=dot(separation,vec3(.25,.6,.15));
    float weight=blend*(1.-.84*smoothstep(.23,.82,contrast))*(1.-rejection);
    return mix(current,prev.rgb,weight);
  }
#endif

float linearDepth(vec2 uv) {
  float d=texture2D(depthMap,uv).r;
  return clipZ.x*clipZ.y / max(0.0001, clipZ.y-d*(clipZ.y-clipZ.x));
}

uniform sampler2D shadowing;
float contact(vec2 uv, float depth){
  float shade=.185;
  float weight=.185;
  // One contact sample covers two scene pixels. Reach the neighbours
  // of that block when reconstructing the shadow on fine moving edges.
  vec2 stepPx=vec2(2.);
  for(int i=0;i<5;i++){
    vec2 p=uv+(i==4?vec2(0.):stepPx*pixel);
    vec2 tap=texture2D(shadowing,p).rg;
    float diff=abs(tap.g*96.-min(depth,96.));
    float w=(i==4?1.38:1.)*(1.-smoothstep(.143,1.372,diff));
    shade+=tap.x*w;
    weight+=w;
    stepPx=vec2(-stepPx.y,stepPx.x);
  }
  return shade/weight;
}

// Cover a wide blur with filtered texel footprints.
// Use the image pyramid and a stationary disc to avoid sparkling around
// narrow features like the tank ladder and the coach's window frames.
vec3 lensBlur(vec2 uv, vec3 base, float depth, float radius) {
  if(radius<.27) return base;
  float level=max(0.,log2(radius*.58));
  float samples=1.;
  vec3 color=textureLod(image,uv,level).rgb;
  vec2 d=vec2(.93969,.34202);
  for(int i=0;i<12;i++){
    float stepR=sqrt((float(i)+.5)/12.);
    vec2 p=uv+d*stepR*radius*pixel;
    vec3 tap=textureLod(image,p,level).rgb;
    float w=depth>focus?mix(.09,1.,smoothstep(focus*.98,focus*1.17,linearDepth(p))):1.;
    w*=1.+min(1.7,dot(tap,vec3(.14,.46,.046)));
    samples+=w;
    color+=tap*w;
    d=mat2(-.73737,-.67549,.67549,-.73737)*d;
  }
  return mix(base,color/samples,smoothstep(.27,.93,radius));
}

// The depth buffer gives one visible surface per pixel. Reconstruct that point
// to place pools of lamplight on uneven surfaces without lighting the whole scene.
vec3 eveningLight(vec3 color,vec2 uv,float depth){
  vec3 ray=vec3((uv-.5)/pixel/projection,-1.);
  vec3 p=(worldFromCamera*vec4(ray*depth,1.)).xyz;
  vec3 lamplight=vec3(0.);
  #ifdef SPOTS
  for(int i=0;i<SPOTS;i++){
    vec3 delta=p-spots[i].xyz;
    float reach=spots[i].w, flat2=dot(delta.xz,delta.xz);
    if(flat2>reach*reach*1.96 || delta.y>.4 || delta.y<-3.-2.6*reach) continue;
    float cone=1.-smoothstep(.1,1.,(sqrt(flat2)+.33*delta.y)/reach);
    lamplight+=spotColors[i]*cone*1.9*(1.-smoothstep(reach,3.+2.6*reach,-delta.y));
  }
  #else
  float pool=0.;
  if (abs(p.z-lampHeight.y)<7. && p.y<lampHeight.x+.17) {
    for(int i=0;i<5;i++){
      vec3 delta=p-vec3(lamps[i],lampHeight);
      float d=dot(delta,delta);
      float cone=1.-smoothstep(.45,4.01,length(delta.xz)+.33*delta.y);
      pool+=cone*min(2.,27./(2.5+d));
    }
  }
  lamplight=vec3(1.,.452,.123)*pool;
  #endif
  vec2 rel=p.xz-engine.xy;
  float along=dot(rel,engine.zw)-headlight;
  float side=dot(rel,vec2(-engine.w,engine.z));
  float beam=0.;
  if(along>0. && along<17.){
    vec2 delta=vec2(abs(side)-1.07,p.y-beamHeight+.227*along);
    float cone=length(delta)/(.24+.33*along);
    beam=(1.-smoothstep(.07,1.,cone))*(1.-smoothstep(3.,17.,along));
  }
  vec3 light=lamplight+vec3(1.,.57,.22)*beam*1.76;
  return color+(color+.024)*light;
}

void main(){
  vec2 uv=vUv;
  float depth=linearDepth(uv);
  float amount=abs(1.-focus/max(depth,.001));
  float radius=min(.019,max(0.,amount-.185)*.016*strength);
  #ifdef ORBIT
    vec4 scene=textureLod(image,uv,orbitLod);
  #else
    vec4 scene=textureLod(image,uv,0.);
  #endif
  vec3 color=lensBlur(uv,scene.rgb,depth,radius/pixel.y);
  if(lightLevel<.5)color=eveningLight(color,uv,depth);
  float shade=contact(uv,depth);
  color*=mix(shade,1.,smoothstep(.0,.011,radius));
  // Alpha stores the amount of the scene transmitted through the exhaust.
  vec3 steam=mix(vec3(.137,.151,.199),vec3(.973,.923,.844),smoothstep(.39,1.,lightLevel));
  color=mix(steam,color,clamp(scene.a,0.,1.));
  vec2 v=uv-.5;
  float vignette=1.-.49*dot(v,v);
  color*=vignette*exposure;
  color=pow(max(color,vec3(.0)),vec3(1.043));
  // Pale warm highlights, cool open shadows.
  color+=vec3(.0019,.0028,.0041)*lightLevel;
  #ifdef ORBIT
    gl_FragColor=vec4(stabilise(color,uv,depth),depth);
  #elif defined(STILL_SAMPLE)
    // Source alpha is the next sample's weight in the running mean.
    gl_FragColor=vec4(color,1./(1.+frameIndex));
  #else
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  #endif
}
