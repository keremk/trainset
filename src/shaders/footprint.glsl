// The mark uses local model metres projected onto the actual ground.
// sdRoundedBox from gokayfem/shader-skills, glsl/sdf2d.glsl (MIT).
varying vec2 point;
uniform vec2 size;
uniform float corner;
uniform float scale;
uniform float blocked;

float sdRoundedBox(vec2 p, vec2 b, vec4 r) {
    r.xy = (p.x > 0.0) ? r.xy : r.zw;
    r.x = (p.y > 0.0) ? r.x : r.y;
    vec2 q = abs(p) - b + r.x;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r.x;
}

void main(){
    float dist=sdRoundedBox(point, size, vec4(corner));
    float pixel=max(0.0001, fwidth(dist)*0.63);
    float width=max(pixel*1.14, 0.049*scale);
    float stroke=1.0-smoothstep(width-pixel, width+pixel, abs(dist));
    float halo=exp(-abs(dist)/max(width*2.7,0.16*scale));
    // The small wedge on the entrance edge indicates which way the model faces.
    vec2 q=vec2(point.x,point.y-size.y-width);
    float triangle=max(-q.y, q.y+abs(q.x)*0.79-0.32*scale);
    float nose=1.0-smoothstep(0.0, pixel, triangle);
    float core=max(stroke,nose);
    vec3 tint=mix(vec3(1.,.36,.018),vec3(1.,.026,.018),blocked);
    vec3 light=mix(tint*2.4,tint*4.85+vec3(.18,.06,.02),core);
    float fill=0.11*blocked*(1.0-smoothstep(0.0,pixel,dist));
    gl_FragColor=vec4(light, clamp(core+halo*0.49+fill,0.0,1.0));
}
