// Model-space coordinates keep the finish attached as a wheel turns.
// The mip chain fades fine marks faster than the larger patches of paint.
vec2 gritUV = vec2(dot(vPart,vec3(.923,.172,.523)),dot(vPart,vec3(-.2,.965,-.34)));
vec2 grit = texture2D(finishGrain,gritUV * 1.21).rg-.5;
float fleck = texture2D(finishGrain,gritUV * .089).r-.5;
float wash = texture2D(finishGrain,gritUV * .021).g-.5;
vec3 normalJitter = vec3(grit, .25*fleck);
float tooth = max(0.,abs(grit.x)-.27)*.62;
roughnessFactor = clamp(roughnessFactor + tooth + .073*fleck + .055*wash,.125,.86);
diffuseColor.rgb *= 1. + .239*grit.y + .146*fleck + .15*wash;
diffuseColor.rgb += vec3(.022,.016,.008)*max(.0,tooth*1.1 + .182*fleck - .019);
