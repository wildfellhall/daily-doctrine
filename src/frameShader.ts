// A carved height field, lit as gold. Geometry and surface detail are procedural.
export const frameFragment = `
precision highp float;
uniform vec2 uSize;
uniform float uScale;
varying vec2 vUv;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float roundCord(float d, float width, float height) {
  float r = clamp(abs(d)/width,0.0,1.0);
  return sqrt(max(0.0,1.0-r*r))*height;
}
float segment(vec2 p, vec2 a, vec2 b) {
  vec2 v = b-a;
  return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.0,1.0));
}
float curve(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d) {
  float distance = 1000.0;
  vec2 last = a;
  for (int i=1;i<=12;i++) {
    float t = float(i)/12.0, s=1.0-t;
    vec2 next = s*s*s*a+3.0*s*s*t*b+3.0*s*t*t*c+t*t*t*d;
    distance = min(distance,segment(p,last,next));
    last=next;
  }
  return distance;
}
float volute(vec2 p, vec2 center, float radius, float phase) {
  // A tapering spiral with an open eye at its centre.
  float distance = 1000.0;
  vec2 last = center+radius*vec2(cos(phase),sin(phase));
  for (int i=1;i<=26;i++) {
    float t=float(i)/26.0;
    float a=phase+t*7.5, r=mix(radius,1.1,t);
    vec2 next=center+r*vec2(cos(a),sin(a));
    distance=min(distance,segment(p,last,next));
    last=next;
  }
  return distance;
}
float leaf(vec2 p, vec2 center, float angle, vec2 size) {
  p=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*(p-center);
  float offset=(size.y*size.y-size.x*size.x)/(2.0*size.x);
  float d=length(vec2(abs(p.x)+offset,p.y))-offset-size.x;
  if (d>0.0) return 0.0;
  // A domed leaf with an engraved midrib and fine oblique veins.
  float h=sqrt(clamp(-d/size.x,0.0,1.0))*2.5;
  h-=exp(-abs(p.x)*3.2)*.55;
  h-=pow(.5+.5*cos(p.y*2.0+abs(p.x)*1.7),12.0)*.16;
  return max(0.0,h);
}
float cornerSpray(vec2 p) {
  float h=0.0;
  h=max(h,roundCord(curve(p,vec2(17,18),vec2(35,17),vec2(41,51),vec2(67,38)),1.2,2.9));
  h=max(h,roundCord(volute(p,vec2(59,29),12.0,.83),1.05,2.5));
  h=max(h,roundCord(curve(p,vec2(23,22),vec2(38,38),vec2(23,48),vec2(38,55)),.72,1.8));
  h=max(h,roundCord(volute(p,vec2(42,49),7.2,2.16),.75,1.9));
  h=max(h,leaf(p,vec2(33,26),-.82,vec2(3.2,9.0)));
  h=max(h,leaf(p,vec2(43,35),1.05,vec2(3.2,8.0)));
  h=max(h,leaf(p,vec2(51,39),-1.18,vec2(2.5,6.8)));
  h=max(h,leaf(p,vec2(76,28),.92,vec2(2.1,6.2)));
  return h;
}
float openingDistance(vec2 p, vec2 size) {
  // Rounded inner shoulders connect adjoining rails without changing the outer mitres.
  vec2 opening=abs(p-size*.5)-(size*.5-vec2(77.0));
  return length(max(opening,0.0))+min(max(opening.x,opening.y),0.0)-49.0;
}
float relief(vec2 p, vec2 size) {
  vec2 q=min(p,size-p);
  float edge=min(q.x,q.y);
  float h=0.0;
  float opening=openingDistance(p,size);
  float ground=opening>0.0?1.8:0.0;
  // Convex lip, hollow, satin engraving ground, and a rolled inner sight edge.
  if (edge>5.5 && opening>0.0) {
    h=ground;
    h=max(h,roundCord(edge-6.8,1.25,1.65));
    h=max(h,roundCord(edge-10.4,2.8,4.2));
    if (edge>13.4 && edge<15.6) h=.95;
    h=max(h,roundCord(edge-16.0,.7,2.2));
    h=max(h,roundCord(opening-1.1,.85,2.8));
  }
  float along=q.x<q.y?p.y:p.x;
  float span=q.x<q.y?size.y:size.x;
  // Small pearls along the recessed channel, each with its own rounded normal.
  float bead=length(vec2(mod(along,4.2)-2.1,edge-14.4));
  h=max(h,roundCord(bead,.62,1.9));
  if (edge>17.0 && edge<23.0 && opening>2.5) {
    // Shallow leaf cuts are part of the metal face, with sheltered, darker recesses.
    float phase=mod(along,19.0)-9.5;
    float stalk=19.8+.35*sin(along*.33069);
    float cut=roundCord(edge-stalk,.23,.55);
    vec2 a=vec2((phase+4.0+(edge-20.8)*.7)/2.6,(edge-20.8)/.8);
    vec2 b=vec2((phase-4.0+(edge-18.8)*.7)/2.6,(edge-18.8)/.8);
    cut=max(cut,roundCord(length(a)-1.0,.22,.58));
    cut=max(cut,roundCord(length(b)-1.0,.22,.58));
    h=max(.8,h-cut);
  }
  if (edge>20.0 && edge<34.0 && along>82.0 && along<span-82.0) {
    float available=span-164.0;
    float period=available/max(1.0,floor(available/94.0));
    vec2 r=vec2(mod(along-82.0,period)-period*.5,edge);
    r.x*=94.0/period;
    float stem=25.7+2.2*sin(r.x*.0668424);
    float carving=roundCord((r.y-stem)/sqrt(1.0+pow(.14705*cos(r.x*.0668424),2.0)),.55,1.4);
    vec2 sprig=vec2(abs(r.x),r.y);
    carving=max(carving,roundCord(volute(sprig,vec2(15.5,26.0),4.6,.35),.57,1.5));
    carving=max(carving,leaf(sprig,vec2(31.0,26.4),.85,vec2(1.9,5.8)));
    carving=max(carving,leaf(r,vec2(0,24.0),0.0,vec2(1.7,4.6)));
    if (carving>0.0) h=max(h,carving+ground);
  }
  if (q.x<89.0 && q.y<89.0) {
    float carving=max(cornerSpray(q),cornerSpray(q.yx));
    carving=max(carving,leaf(q,vec2(23.8,23.8),-.7854,vec2(4.1,11.0)));
    carving=max(carving,roundCord(length(q-vec2(17.0))-2.1,.8,2.5));
    if (carving>0.0) h=max(h,carving+ground);
  }
  return h;
}
void main() {
  vec2 p=vec2(vUv.x,1.0-vUv.y)*uSize/uScale;
  vec2 size=uSize/uScale;
  vec2 q=min(p,size-p);
  if (min(q.x,q.y)>44.0 && max(q.x,q.y)>90.0) discard;
  float h=relief(p,size);
  if(h<.01) {
    // Contact shading seats the paper under the metal lip, following its exact contour.
    float distance=-openingDistance(p,size);
    if (distance<0.0 || distance>12.0) discard;
    float direction=p.x<size.x*.5&&p.y<size.y*.5?1.0:.74;
    float shadow=(.18*exp(-distance/1.1)+.045*exp(-distance/4.0))*direction;
    gl_FragColor=vec4(.39,.28,.17,shadow*(1.0-smoothstep(8.0,12.0,distance)));
    return;
  }
  float dx=relief(p+vec2(.32,0),size)-relief(p-vec2(.32,0),size);
  float dy=relief(p+vec2(0,.32),size)-relief(p-vec2(0,.32),size);
  vec3 normal=normalize(vec3(-dx/.64,-dy/.64,1.0));
  vec3 light=normalize(vec3(-.50,-.65,1.0));
  vec3 halfLight=normalize(light+vec3(0,0,1));
  float diffuse=max(0.0,dot(normal,light));
  float sheltered=1.0-smoothstep(1.2,3.4,h);
  float polishing=(1.0-sheltered)*(.65+.35*noise(p*.12));
  float highlight=pow(max(0.0,dot(normal,halfLight)),mix(20.0,55.0,polishing));
  float sheen=pow(max(0.0,dot(normal,halfLight)),8.0);
  vec3 reflected=reflect(vec3(0,0,-1),normal);
  float room=.11*exp(-pow((reflected.y+.3)*3.5,2.0));
  vec3 gold=mix(vec3(.39,.30,.17),vec3(.77,.645,.415),diffuse);
  gold+=vec3(1.0,.94,.79)*(highlight*mix(.10,.43,polishing)+sheen*.12+room*.65);
  // Fine tooling and leaf-gold variation break up perfect digital reflections.
  gold+=(noise(p*2.2)-.5)*.045+(noise(p*.09)-.5)*vec3(.045,.034,.018);
  float patina=smoothstep(.35,.8,noise(p*.031))*(.06+sheltered*.16)*(1.0-polishing*.5);
  gold*=mix(vec3(1.0),vec3(.68,.64,.52),patina);
  gold*=mix(.90,1.0,smoothstep(.5,1.9,h));
  float alpha=smoothstep(0.0,.48,h);
  gl_FragColor=vec4(clamp(gold,0.0,1.0),alpha);
}`;
