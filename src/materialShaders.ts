// All material detail is evaluated in CSS-pixel coordinates. No texture samplers,
// image downloads, generated bitmaps, or animation clocks are used.
export const materialVertex = `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const noise = `
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * .1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), u.x),
             mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
}
float fbm(vec2 p) {
  return .57 * noise(p) + .27 * noise(p * 2.07 + 17.3)
       + .11 * noise(p * 4.13 + 29.1) + .05 * noise(p * 8.31 + 43.8);
}
`;

export const paperFragment = `
precision highp float;
uniform vec2 uSize;
uniform float uGrain;
uniform float uPaper;
varying vec2 vUv;
${noise}
float wornEdge(float along, float seed) {
  return 4.0 + 5.3 * fbm(vec2(along * .019, seed))
    + 1.8 * fbm(vec2(along * .13, seed + 3.0))
    + .7 * noise(vec2(along * .85, seed + 7.0))
    + .3 * noise(vec2(along * 2.7, seed + 19.0));
}
void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uSize;
  float left = p.x - wornEdge(p.y, 1.4);
  float right = uSize.x - p.x - wornEdge(p.y, 21.7);
  float top = p.y - wornEdge(p.x, 42.9);
  float bottom = uSize.y - p.y - wornEdge(p.x, 63.5);
  float edge = min(min(left, right), min(top, bottom));
  vec2 corner = min(p, uSize-p);
  if (corner.x < 15.0 && corner.y < 15.0) {
    edge = min(edge, 8.0 - length(vec2(15.0)-corner));
  }
  float alpha = smoothstep(-.5, .65, edge);
  if (alpha < .005) discard;

  vec3 paper = vec3(.989, .958, .889);
  if (uPaper > .5 && uPaper < 1.5) paper = vec3(.997, .982, .941);
  if (uPaper > 1.5) paper = vec3(.968, .924, .819);

  // Multiscale pulp density, directional fibers, and scattered pinprick pores.
  float cloud = fbm(p * .012 + 8.4) - .5;
  float fine = noise(p * 1.35) - .5;
  vec2 pulpA = mat2(.93, -.37, .37, .93) * p;
  vec2 pulpB = mat2(.67, -.74, .74, .67) * p;
  float fibers = noise(pulpA * vec2(.19, 1.6) + 24.0)
               + noise(pulpB * vec2(1.1, .13) + 61.0) - 1.0;
  float fiberShade = noise((p + vec2(.6, -.6)) * vec2(.19, 1.6) + 24.0)
                   - noise((p - vec2(.6, -.6)) * vec2(.19, 1.6) + 24.0);
  float speck = smoothstep(.989, .999, hash(floor(p * .6)))
              * (1.0 - smoothstep(.08, .48, length(fract(p * .6) - .5)));
  paper += uGrain * (cloud * .045 + fine * .023 + fibers * .013 + fiberShade * .008);
  paper -= uGrain * speck * vec3(.05, .045, .035);

  // Wear follows the irregular perimeter rather than forming a rectangular vignette.
  float rim = exp(-max(edge, 0.0) / 2.2);
  float softWear = exp(-max(edge, 0.0) / 14.0) * (.35 + .65 * fbm(p * .065));
  paper -= rim * vec3(.035, .068, .105) + softWear * vec3(.006, .015, .030);
  paper += exp(-abs(edge - 1.5) * 1.7) * vec3(.029, .025, .018);
  paper += uGrain * rim * (noise(p * 2.2) - .5) * .055;

  // One faint pressure crease that fades naturally toward the middle of the sheet.
  float crease = p.y - uSize.y * .73 - sin(p.x * .017) * 2.0;
  float fade = smoothstep(uSize.x * .79, uSize.x, p.x);
  paper += uGrain * fade * (exp(-pow((crease - .7) / 1.2, 2.0)) * .012
                          - exp(-pow((crease + .7) / 1.4, 2.0)) * .011);
  gl_FragColor = vec4(clamp(paper, 0.0, 1.0), alpha);
}`;

export const laceFragment = `
precision highp float;
uniform vec2 uSize;
uniform vec2 uBorder;
varying vec2 vUv;
${noise}
float tube(float distance, float radius) {
  float t = clamp(distance / radius, 0.0, 1.0);
  return sqrt(max(0.0, 1.0 - t * t));
}
float segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p-a, ba = b-a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
mat2 turn(float a) {
  return mat2(cos(a), -sin(a), sin(a), cos(a));
}
float cord(float distance, float radius) {
  return tube(abs(distance), radius);
}
float leaf(vec2 p, vec2 center, float angle, vec2 size) {
  vec2 q = turn(angle) * (p-center);
  // Two intersecting circular arcs form a pointed, curved leaf.
  float offset = (size.y * size.y - size.x * size.x) / (2.0 * size.x);
  float d = length(vec2(abs(q.x) + offset, q.y)) - offset - size.x;
  float inside = 1.0 - smoothstep(-.4, .2, d);
  float stitches = .5 + .5 * sin(q.y * 4.6 + abs(q.x) * 2.4);
  float h = inside * (.33 + .12 * stitches);
  h = max(h, cord(d, .64));
  // A central vein and staggered bars make the filling read as needlework.
  h = max(h, cord(q.x + .18 * sin(q.y * .5), .36) * inside * .83);
  return h;
}
float rose(vec2 p) {
  float r = length(p), a = atan(p.y, p.x);
  float outer = 12.1 + 1.45 * cos(a * 5.0 + .4) + .3 * sin(a * 9.0);
  float inside = 1.0 - smoothstep(-.2, .3, r - outer);
  float stitch = .5 + .5 * cos(a * 57.0 + r * 2.7);
  float h = inside * (.22 + .12 * stitch);
  // Offset, overlapping petal rings rather than identical radial petals.
  h = max(h, cord(r - outer, .78));
  vec2 inner = p - vec2(.6, -.8);
  float ia = atan(inner.y, inner.x);
  h = max(h, cord(length(inner) - 8.1 - 1.3 * cos(ia * 4.0 + 1.2), .70));
  vec2 bud = p + vec2(.7, .1);
  float ba = atan(bud.y, bud.x);
  h = max(h, cord(length(bud) - 4.3 - .8 * cos(ba * 3.0 - .6), .64));
  h = max(h, cord(r - 1.35 - .35 * sin(a * 2.0), .55));
  return h;
}
float vine(vec2 p) {
  float h = 0.0;
  vec2 previous = vec2(8.0, 35.0);
  for (int i = 1; i <= 12; i++) {
    float t = float(i) / 12.0, s = 1.0-t;
    vec2 next = s*s*s*vec2(8.0,35.0) + 3.0*s*s*t*vec2(27.0,44.0)
              + 3.0*s*t*t*vec2(23.0,9.0) + t*t*t*vec2(42.0,15.0);
    h = max(h, cord(segment(p, previous, next), .79));
    previous = next;
  }
  // A curling tip connects each spray to the neighbouring motif.
  vec2 curl = p - vec2(42.0, 20.0);
  float a = atan(curl.y, curl.x);
  float arc = 4.2 + .8 * sin(a);
  h = max(h, cord(length(curl) - arc, .66) * smoothstep(-2.1, -1.4, a));
  return h;
}
float laceHeight(vec2 p) {
  vec2 q = vec2(mod(p.x, 104.0) - 52.0, p.y);
  q += vec2(noise(p * .8), noise(p * .8 + 12.0)) * .16;
  if (q.y < 4.0) {
    float warp = .5 + .5 * cos(q.x * 6.283);
    float weft = .5 + .5 * cos(q.y * 5.236);
    return .45 + .20 * warp + .20 * weft;
  }
  float hem = 43.0 + 12.0 * cos(q.x * .060415) + .65 * cos(q.x * .36249);
  float h = max(cord(q.y - hem, .85), cord(q.y - hem + 2.6, .47));
  // An open, fine diamond ground sits behind denser embroidered flowers.
  if (q.y < hem-3.5) {
    float dx = abs(mod(q.x + q.y * 1.25, 5.2) - 2.6) * .625;
    float dy = abs(mod(q.x - q.y * 1.25, 5.2) - 2.6) * .625;
    h = max(h, max(cord(dx, .25), cord(dy, .25)) * .43);
  }
  // Fine braided heading, with eyelets between the two cords.
  h = max(h, cord(q.y - 6.0 - .7 * sin(q.x * 1.5), .48));
  h = max(h, cord(q.y - 8.0 + .7 * sin(q.x * 1.5), .48));
  h = max(h, rose(q - vec2(0.0, 30.0)));
  vec2 side = vec2(abs(q.x), q.y);
  h = max(h, vine(side));
  h = max(h, leaf(side, vec2(17.5, 36.5), -.90, vec2(3.3, 7.5)));
  h = max(h, leaf(side, vec2(22.5, 24.0), .75, vec2(3.6, 8.0)));
  h = max(h, leaf(side, vec2(32.0, 30.5), -.75, vec2(3.1, 7.1)));
  h = max(h, leaf(side, vec2(34.0, 13.0), .95, vec2(2.7, 6.4)));
  // A small drooping trefoil finishes the point of each scallop.
  vec2 bud = q - vec2(0.0, 47.0);
  h = max(h, cord(length((bud-vec2(-2.1,0.0))/vec2(2.2,2.7))-1.0, .26));
  h = max(h, cord(length((bud-vec2(2.1,0.0))/vec2(2.2,2.7))-1.0, .26));
  h = max(h, cord(length((bud-vec2(0.0,2.8))/vec2(2.2,2.8))-1.0, .26));
  // Picots follow the scalloped edge, each a loop of twisted cotton cord.
  float picotX = floor((q.x+2.0)/4.0)*4.0;
  float picotY = 43.0 + 12.0*cos(picotX*.060415) + .65*cos(picotX*.36249);
  h = max(h, cord(length(q-vec2(picotX,picotY+1.55))-1.35,.42));
  if (q.y > hem + 3.5) {
    h = 0.0;
  }
  return h;
}
void main() {
  vec2 screen = vec2(vUv.x, 1.0-vUv.y) * uSize;
  // Map each edge into the same woven ribbon, meeting diagonally at the corners.
  vec4 edges = vec4(screen.y / uBorder.y, (uSize.x-screen.x) / uBorder.x,
                    (uSize.y-screen.y) / uBorder.y, screen.x / uBorder.x);
  float nearest = min(min(edges.x, edges.y), min(edges.z, edges.w));
  if (nearest > 1.0) discard;
  vec2 p;
  if (edges.x <= min(min(edges.y, edges.z), edges.w)) {
    p = vec2(screen.x, screen.y) * 62.0 / uBorder.y;
  } else if (edges.y <= min(edges.z, edges.w)) {
    p = vec2(screen.y, uSize.x-screen.x) * 62.0 / uBorder.x;
  } else if (edges.z <= edges.w) {
    p = vec2(uSize.x-screen.x, uSize.y-screen.y) * 62.0 / uBorder.y;
  } else {
    p = vec2(uSize.y-screen.y, screen.x) * 62.0 / uBorder.x;
  }
  float h = laceHeight(p);
  float alpha = smoothstep(.02, .62, h);
  if (alpha < .005) discard;
  float dx = laceHeight(p + vec2(.28, 0.0)) - laceHeight(p - vec2(.28, 0.0));
  float dy = laceHeight(p + vec2(0.0, .28)) - laceHeight(p - vec2(0.0, .28));
  vec3 normal = normalize(vec3(-dx * .9, -dy * .9, 1.0));
  float diffuse = max(0.0, dot(normal, normalize(vec3(-.35, -.5, 1.0))));
  float strands = sin(p.x * 7.5 + p.y * 9.0 + noise(p * 1.3) * 1.7) * .013;
  float cotton = (noise(p * 2.6) - .5) * .025;
  vec3 color = vec3(.84, .831, .813) + diffuse * .17 + strands + cotton;
  gl_FragColor = vec4(color, alpha);
}`;

export const fabricFragment = `
precision highp float;
uniform vec2 uSize;
varying vec2 vUv;
${noise}
void main() {
  vec2 p = vec2(vUv.x, 1.0-vUv.y) * uSize;
  // Alternating warp and weft, with small variations in individual cotton yarns.
  vec2 cell = floor(p / 2.8);
  vec2 local = fract(p / 2.8);
  float over = mod(cell.x + cell.y, 2.0);
  float warp = cos((local.x-.5) * 6.28318);
  float weft = cos((local.y-.5) * 6.28318);
  float thread = mix(warp * .62 + weft * .22, weft * .62 + warp * .22, over);
  float shadow = max(0.0, -warp) * max(0.0, -weft);
  float light = mix(sin(local.x * 6.28318), sin(local.y * 6.28318), over);
  float yarn = hash(vec2(cell.x, 12.3)) + hash(vec2(31.9, cell.y)) - 1.0;
  float fuzz = noise(p * 1.9) - .5;
  float folds = fbm(p * .006) - .5;
  vec3 blush = vec3(.973, .872, .858);
  blush += thread * .023 + light * .009 + yarn * .012 + fuzz * .012 + folds * .021;
  blush -= shadow * vec3(.022, .024, .022);
  gl_FragColor = vec4(clamp(blush, 0.0, 1.0), 1.0);
}`;
