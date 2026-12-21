// One uniform palette per copy. Untouched regions retain the original
// material, including the variations in the castings and timber boards.
if(surfaceFinish.x>=0.){
  roughnessFactor=clamp(surfaceFinish.x + .18*(roughnessFactor-roughness),.13,1.);
  metalnessFactor*=1.-.78*smoothstep(.35,.8,surfaceFinish.x);
  // A matt binder scatters a little white light. Keep the underlying
  // printed grain visible, even on materials that start off very rough.
  float chalk=smoothstep(.57,.89,surfaceFinish.x);
  diffuseColor.rgb=mix(diffuseColor.rgb*mix(.84,1.17,surfaceFinish.x),vec3(.8,.82,.83),.022*chalk);
}
if(railWear.x>0.){
  // Use two projections to keep rain vertical without stretching the top
  // of a tank or a pitched roof. Local space keeps stains fixed in a turn.
  float up=smoothstep(.30,.87,abs(wearPos.w));
  vec3 p=wearPos.xyz*railWear.z;
  vec2 side=vec2(p.x+.859*p.z,p.y);
  vec4 grime=mix(texture2D(railGrain,side),texture2D(railGrain,p.xz),up);
  float patches=grime.r, grit=grime.g, drips=grime.b, chips=grime.a;
  float level=railWear.x;
  float low=1.-smoothstep(.06,.68,p.y);
  float height=smoothstep(.28,.91,p.y);
  float run=smoothstep(.45,.82,drips);
  float speckle=smoothstep(.35,.85,grit);
  float effect=railWear.y;
  vec3 pigment;
  float mask;
  vec3 originalPaint=diffuseColor.rgb;
  if(effect<.5){
    // Track dust is thrown up at axles, boot cuffs and the lower body.
    pigment=mix(vec3(.051,.026,.014),vec3(.32,.213,.109),patches);
    mask=.037+.53*low+.15*up+.31*patches+.16*run+.11*speckle;
  }else if(effect<1.5){
    pigment=mix(vec3(.006,.004,.004),vec3(.062,.047,.033),grit);
    mask=.12+.29*height+.27*up+.34*patches+.26*run+.15*chips;
  }else if(effect<2.5){
    // Rust blooms from dark pinholes through a burnt-orange rim.
    float field=chips+.21*patches+.105*run+.064*low;
    float threshold=.873-.321*level;
    float rim=smoothstep(threshold-.095,threshold+.075,field);
    pigment=mix(vec3(.398,.112,.019),vec3(.07,.016,.005),smoothstep(threshold+.01,threshold+.23,field));
    pigment*=.57+grit;
    // Test the substrate, before a chosen sheen softens its highlights.
    // The wooden van sides and the log load cannot grow patches of rust.
    mask=(.052+.153*run+rim*.99)*smoothstep(0.,.13,metalness);
  }else if(effect<3.5){
    pigment=mix(originalPaint*.26,vec3(.054,.044,.025),.57);
    mask=.09+.25*patches+.38*low+.13*up+.62*run*(.38+.62*patches)+.12*speckle;
  }else if(effect<4.5){
    pigment=mix(vec3(.018,.034,.012),vec3(.223,.247,.057),patches*.48+grit*.52);
    mask=.06+.23*run+.84*smoothstep(.76-.31*level,.92-.26*level,patches+.22*low+.12*up+.13*chips);
    mask*=.61+.28*low+.31*up;
  }else{
    float luma=dot(originalPaint,vec3(.2126,.7152,.0722));
    pigment=mix(originalPaint,vec3(luma),.71)*1.15+vec3(1.,.921,.799)*(.058+.122*grit+.089*luma);
    mask=.16+.18*height+.24*up+.43*patches+.21*chips;
  }
  float binder=1.-.56*smoothstep(.51,.84,metalnessFactor);
  float worn=clamp(mask*pow(level,effect<.5?1.03:.91),0.,.954)*surfaceFinish.y*binder;
  diffuseColor.rgb=mix(originalPaint,pigment,worn);
  roughnessFactor=mix(roughnessFactor,.94,clamp(worn*1.6,0.,1.));
  metalnessFactor*=1.-worn;
}
