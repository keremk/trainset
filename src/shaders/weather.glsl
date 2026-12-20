// Keep wear in model space. The coarse, filtered sample survives at train speed.
// A dirty skirt, rain marks below the trim and muted, chalkier paint age together.
vec2 patchUV = vec2(dot(agePoint.xz,vec2(.73,.49)), agePoint.y);
vec2 cloud = texture2D(railGrain,patchUV*vec2(.032,.009)).rg;
float dust = texture2D(railGrain,patchUV*.10).g;
float low = 1.-smoothstep(.15,3.8,agePoint.y);
float streak = texture2D(railGrain,patchUV*vec2(.18,.005)).r;
float soil = railWear * clamp(.14 + .37*low + .32*cloud.r + .23*streak + .27*(dust-.5),0.,.98);
vec3 ochre = mix(vec3(.091,.045,.02),vec3(.31,.206,.11),cloud.g);
diffuseColor.rgb = mix(diffuseColor.rgb,ochre*(.55+.47*dust),soil*.72);
roughnessFactor = mix(roughnessFactor,.88,soil);
