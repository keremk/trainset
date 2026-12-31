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
// Finishes from before there were layers have one effect. It keeps the look it was chosen for.
if(railWear.x>0.&&railWear.x<=1.){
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
// Layers lie on top of each other in the order in which they would happen: the sun and the years
// first, then water and growth, then the dirt of work.
if(railWear.x>1.){
  vec3 p=wearPos.xyz*railWear.z;
  float ny=wearPos.w, up=smoothstep(.30,.87,abs(ny)), top=smoothstep(.22,.8,ny);
  // The seed moves the grain, so two wagons with one story never have the same stains.
  vec2 side=vec2(p.x+.859*p.z+railWear.y*.37,p.y), lie=p.xz+railWear.y*vec2(.61,.23);
  vec4 g=mix(texture2D(railGrain,side),texture2D(railGrain,lie),up);
  vec4 f=mix(texture2D(railGrain,side*4.3+.31),texture2D(railGrain,lie*4.3+.17),up);
  float low=1.-smoothstep(.06,.68,p.y), height=smoothstep(.28,.91,p.y);
  float run=smoothstep(.45,.82,g.b), speck=smoothstep(.35,.85,g.g);
  bool house=railWear.w>.5&&railWear.z<.2;
  // Test the metal before a chosen sheen softens its highlights.
  float iron=house?smoothstep(.3,.5,metalness):smoothstep(0.,.13,metalness), hold=surfaceFinish.y;
  float binder=1.-.56*smoothstep(.51,.84,metalnessFactor);
  vec3 c=diffuseColor.rgb;
  float rough=roughnessFactor, met=metalnessFactor;
  // Paint goes first where hands and branches touch it: along the edges.
  float edge=0.;
  #ifndef FLAT_SHADED
    vec3 vn=normalize(vNormal);
    edge=smoothstep(5.,24.,length(fwidth(vn))/max(length(fwidth(wearPos.xyz)),1e-5));
  #endif
  float a, m;
  // Fading
  a=coatA.x*hold*binder;
  if(a>0.){
    float luma=dot(c,vec3(.2126,.7152,.0722));
    vec3 pale=mix(c,vec3(luma),.6)*1.12+vec3(1.,.93,.82)*(.045+.09*g.g+.08*luma);
    m=clamp((.34+.2*height+.26*top+.42*g.r+.16*f.r-.12)*a,0.,.92);
    c=mix(c,pale,m); rough=mix(rough,.93,m); met*=1.-m;
  }
  // Chipped paint, bare boards or fallen plaster
  a=coatA.y*hold;
  if(a>0.){
    bool plaster=railWear.w>1.5 && wearPart>.5 && wearPart<1.5 && abs(ny)<.5;
    if(plaster){
      float field=g.r*.72+f.r*.2+.16*low+.05*g.a, th=mix(1.02,.56,a);
      m=smoothstep(th,th+.012,field);
      vec2 b=vec2((abs(wearNormal.x)>.5?wearPos.z:wearPos.x)/.34,wearPos.y/.125);
      b.x+=.5*mod(floor(b.y),2.);
      vec2 cell=floor(b), q=fract(b);
      float joint=smoothstep(.0,.07,q.x)*smoothstep(1.,.93,q.x)*smoothstep(0.,.16,q.y)*smoothstep(1.,.84,q.y);
      float one=fract(sin(dot(cell,vec2(12.98,78.23)))*43758.5);
      vec3 brick=mix(vec3(.34,.30,.25),mix(vec3(.25,.075,.036),vec3(.40,.15,.075),one),joint)*(.7+.5*f.g);
      float lip=smoothstep(th-.035,th,field)*(1.-m);
      c=mix(mix(c,c*.62,lip*.8),brick,m); rough=mix(rough,.95,m);
      coatHeight-=.012*m*(1.-.4*joint);
      // Hairline cracks run out from the holes.
      float crack=1.-smoothstep(.0,.012,abs(f.a-.52)); c*=1.-.35*crack*a*smoothstep(th-.2,th,field)*(1.-m);
    }else{
      float field=f.a*.50+g.a*.40+edge*(.24+.16*f.g)+.05*low-(house&&wearPart>1.5&&wearPart<2.5?.3:0.), th=mix(1.05,.585,pow(a,.8));
      m=smoothstep(th,th+.03,field);
      float rim=smoothstep(th-.05,th,field)*(1.-m);
      bool bare=railWear.w>.5 || iron<.5;
      vec3 under=bare?mix(vec3(.21,.175,.135),vec3(.36,.32,.26),f.b)*(.75+.5*f.g):mix(vec3(.10,.052,.034),vec3(.055,.047,.043),g.r);
      vec3 primer=bare?c*1.25+.05:mix(c,vec3(.33,.16,.11),.6);
      c=mix(mix(c,primer,rim*.8),under,m); rough=mix(rough,.86,m); met=mix(met,bare?0.:.35,m);
      coatHeight-=.003*m;
    }
  }
  // Rust, on metal only
  a=coatA.z*hold*iron;
  if(a>0.){
    float field=f.a*.24+g.a*.52+.40*g.r+.10*run+.10*low+.13*edge, th=1.12-.47*a;
    float rim=smoothstep(th-.10,th+.05,field);
    vec3 pigment=mix(vec3(.30,.092,.024),vec3(.062,.020,.010),smoothstep(th-.02,th+.15,field))*(.62+.76*f.g);
    // Water carries it down the side.
    float streak=run*smoothstep(th-.26,th,g.r*.75+.38)*(1.-up)*.62;
    m=clamp(rim+streak*a,0.,.97);
    c=mix(c,pigment,m); rough=mix(rough,.95,m); met*=1.-m;
    coatHeight+=.006*rim*f.g;
  }
  // Rain
  a=coatA.w*hold*binder;
  if(a>0.){
    float dark=(.10+.26*g.r+.30*low+.95*run*(.3+.7*g.r)*(1.-.6*up)+.12*speck)*a;
    float clean=smoothstep(.36,.18,g.b)*(1.-up)*a;
    c=mix(c,c*.27+vec3(.012,.010,.006),clamp(dark,0.,.86));
    c=mix(c,c*1.18+.02,clean*.35);
    rough=mix(rough,.9,clamp(dark*1.4,0.,1.)); met*=1.-clamp(dark,0.,.8);
  }
  // Damp climbs from the ground.
  a=coatB.x*hold;
  if(a>0.){
    float line=.03+.36*a+(g.r-.5)*.34+(f.r-.5)*.07;
    m=smoothstep(line+.05,line-.05,p.y)*(1.-.5*top);
    float tide=smoothstep(.055,.0,abs(p.y-line))*(1.-up);
    c=mix(c,c*vec3(.40,.41,.34)+vec3(.004,.008,.002),m*.86);
    c=mix(c,c*.7+vec3(.16,.15,.13),tide*.3*a);
    rough=mix(rough,.55,m*.7);
  }
  // Moss
  a=coatB.y*hold;
  if(a>0.){
    float field=g.r*.66+f.r*.22+.20*low*(1.-top)+.17*top+.12*g.a, th=1.10-.58*a;
    m=smoothstep(th-.05,th+.12,field)*(.35+.65*max(top,low*low));
    vec3 green=mix(vec3(.018,.028,.008),vec3(.105,.125,.026),f.g*.7+f.r*.4-.12);
    float film=.35*a*low*(1.-up)*run;
    c=mix(c,vec3(.05,.07,.025),film); c=mix(c,green,m); rough=mix(rough,.98,m); met*=1.-m;
    coatHeight+=.018*m*(.4+f.g);
  }
  // Soot
  a=coatB.z*hold*binder;
  if(a>0.){
    m=clamp((.08+.32*height+.40*top+.30*g.r+.30*run+.13*g.a-.05)*pow(a,.9),0.,.94);
    c=mix(c,mix(vec3(.006,.005,.005),vec3(.05,.041,.032),f.g),m); rough=mix(rough,.94,clamp(m*1.5,0.,1.)); met*=1.-m;
  }
  // Dust
  a=coatB.w*hold*binder;
  if(a>0.){
    m=clamp((.03+.52*low+.30*top+.28*g.r+.14*run+.12*speck-.04)*a,0.,.9);
    c=mix(c,mix(vec3(.115,.074,.042),vec3(.40,.292,.172),g.r*.7+f.g*.4),m); rough=mix(rough,.96,clamp(m*1.6,0.,1.)); met*=1.-m;
  }
  // Mud is thrown up and dries in clots.
  a=coatC.x*max(hold,.5);
  if(a>0.){
    float reach=.52*a-p.y+(g.r-.5)*.42+(f.r-.5)*.30;
    m=smoothstep(-.02,.10,reach);
    float spots=smoothstep(.70,.84,f.a+.12*a+.34*(reach+.10))*smoothstep(-.40,-.02,reach)*.8;
    m=max(m*(.72+.24*g.g),spots);
    c=mix(c,mix(vec3(.055,.032,.016),vec3(.185,.118,.064),f.g*.6+g.g*.5),m); rough=mix(rough,mix(.62,.97,g.g),m); met*=1.-m;
    coatHeight+=.007*m*(.4+f.g);
  }
  // Oil and grease on moving metal
  a=coatC.y*iron;
  if(a>0.){
    m=clamp((1.1*low+.2*run)*(.35+1.1*g.r)*a*1.5,0.,.95)*(1.-smoothstep(.42,.62,p.y)*.8);
    c=mix(c,c*.10+vec3(.010,.007,.004),m); rough=mix(rough,.16,m*.9); met=mix(met,.35,m*.6);
  }
  diffuseColor.rgb=c;
  roughnessFactor=clamp(rough,.05,1.);
  metalnessFactor=met;
}
