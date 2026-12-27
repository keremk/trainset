// The mark uses local model metres projected onto the actual ground.
// sdRoundedBox from gokayfem/shader-skills, glsl/sdf2d.glsl (MIT).
varying vec2 point;
uniform vec2 size;
uniform float corner;
uniform float scale;
uniform float blocked;
uniform float snow;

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
    // White light can't be seen on snow.
    vec3 light=mix(mix(vec3(3.4),vec3(.01,.16,.95),snow),vec3(3.8,.12,.07),blocked);
    float fill=mix(mix(0.13,0.22,snow),0.2,blocked)*(1.0-smoothstep(0.0,pixel,dist));
    gl_FragColor=vec4(light, clamp(core+halo*mix(0.2,0.45,snow*(1.0-blocked))+fill,0.0,1.0));
}
