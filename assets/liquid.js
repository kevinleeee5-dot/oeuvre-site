/* Liquid metal, and the heat that runs through it: the fragment shaders "liquid metal" and "heatmap" of Paper Shaders (https://github.com/paper-design/shaders), Copyright Paper Design, Apache License 2.0. Changed for this page: only the form that fills the canvas and the round one are kept, the hand presses and slides it, it can take on the colours of the page, and it goes out when the hand is still. */
window.LIQUID = { src: `#version 300 es
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;

uniform vec4 u_colorBack;
uniform vec4 u_colorTint;

uniform float u_softness;
uniform float u_repetition;
uniform float u_shiftRed;
uniform float u_shiftBlue;
uniform float u_distortion;
uniform float u_contour;
uniform float u_angle;

uniform float u_shape, u_scale, slide, many, both, press;
uniform sampler2D u_image, field, slope; uniform float pull, inner, lit, ebb, plain; vec4 FC; /* where we look: the place itself, or, while the light is drawn into the words and forms, a place further out */
uniform float warm, lamp, colour, top; uniform vec3 hand, tone[5]; /* hand: where it is, and how strongly it presses */
#define u_isImage false
#define v_responsiveBoxGivenSize u_resolution
#define v_responsiveUV at
#define v_objectUV at
out vec4 fragColor;

#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846

vec2 rotate(vec2 uv, float th) {
  return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv;
}

vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
    -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1;
  i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
    + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy),
      dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float getColorChanges(float c1, float c2, float stripe_p, vec3 w, float blur, float bump, float tint) {

  float ch = mix(c2, c1, smoothstep(.0, 2. * blur, stripe_p));

  float border = w[0];
  ch = mix(ch, c2, smoothstep(border, border + 2. * blur, stripe_p));

  border = w[0] + .4 * (1. - bump) * w[1];
  ch = mix(ch, c1, smoothstep(border, border + 2. * blur, stripe_p));

  border = w[0] + .5 * (1. - bump) * w[1];
  ch = mix(ch, c2, smoothstep(border, border + 2. * blur, stripe_p));

  border = w[0] + w[1];
  ch = mix(ch, c1, smoothstep(border, border + 2. * blur, stripe_p));

  float gradient_t = (stripe_p - w[0] - w[1]) / w[2];
  float gradient = mix(c1, c2, smoothstep(0., 1., gradient_t));
  ch = mix(ch, gradient, smoothstep(border, border + .5 * blur, stripe_p));

  // Tint color is applied with color burn blending
  ch = mix(ch, 1. - min(1., (1. - ch) / max(tint, 0.0001)), u_colorTint.a);
  return ch;
}

vec3 ofLab(vec3 c){ float l = c.x + .3963377774 * c.y + .2158037573 * c.z, m = c.x - .1055613458 * c.y - .0638541728 * c.z, s = c.x - .0894841775 * c.y - 1.291485548 * c.z; l=l*l*l; m=m*m*m; s=s*s*s; vec3 v = clamp(vec3(4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s),0.,1.); return mix(v*12.92,1.055*pow(v,vec3(1./2.4))-.055,step(.0031308,v)); }
vec3 paint(float v, float u){ u = clamp(u, 0., 3.999); int n = int(u); vec3 t = mix(tone[n], tone[n + 1], smoothstep(0., 1., u - float(n))); float h = t.z * .01745329; vec2 ab = t.y * vec2(cos(h), sin(h)); if (n == 1) { float f = u - 1., p = tone[1].z * .01745329, q = tone[2].z * .01745329; ab = tone[1].y * (1. - smoothstep(.12, .6, f)) * vec2(cos(p), sin(p)) + tone[2].y * smoothstep(.4, .88, f) * vec2(cos(q), sin(q)); t.x += .15 * smoothstep(0., .5, f) * (1. - smoothstep(.5, 1., f)); } return vec3(mix(.965, t.x, v), mix(vec2(0), ab, v)); }
vec3 toLab(vec3 c){ c = clamp(c, 0., 1.); c = mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); vec3 q = pow(vec3(dot(c, vec3(.4122214708, .5363325363, .0514459929)), dot(c, vec3(.2119034982, .6806995451, .1073969566)), dot(c, vec3(.0883024619, .2817188376, .6299787005))), vec3(1. / 3.)); return vec3(dot(q, vec3(.2104542553, .793617785, -.0040720468)), dot(q, vec3(1.9779984951, -2.428592205, .4505937099)), dot(q, vec3(.0259040371, .7827717662, -.808675766))); }
/* the same light in another colour: its body goes to the angle "to", and what lies beside it in the blue (the rim) goes "k" times as far to the side */
vec3 turned(vec3 c, float to, float k, float strong){ float d = mod(atan(c.z, c.y) - 3.58 + PI, TWO_PI) - PI, h = to + k * d; return vec3(c.x, length(c.yz) * strong * (1. - .5 * smoothstep(.2, 1., abs(d))) * vec2(cos(h), sin(h))); }
float circle(vec2 uv, vec2 c, vec2 r) {
  return 1. - smoothstep(r[0], r[1], length(uv - c));
}

float lst(float edge0, float edge1, float x) {
  return clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
}

float sst(float edge0, float edge1, float x) {
  return smoothstep(edge0, edge1, x);
}

float shadowShape(vec2 uv, float t, float contour) {
  vec2 scaledUV = uv;

  // base shape tranjectory
  float posY = mix(-1., 2., t);

  // scaleX when it's moving down
  scaledUV.y -= .5;
  float mainCircleScale = sst(0., .8, posY) * lst(1.4, .9, posY);
  scaledUV *= vec2(1., 1. + 1.5 * mainCircleScale);
  scaledUV.y += .5;

  // base shape
  float innerR = .4;
  float outerR = 1. - .3 * (sst(.1, .2, t) * (1. - sst(.2, .5, t)));
  float s = circle(scaledUV, vec2(.5, posY - .2), vec2(innerR, outerR));
  float shapeSizing = sst(.2, .3, t) * sst(.6, .3, t);
  s = pow(s, 1.4);
  s *= 1.2;

  // flat gradient to take over the shadow shape
  float topFlattener = 0.;
  {
    float pos = posY - uv.y;
    float edge = 1.2;
    topFlattener = lst(-.4, 0., pos) * (1. - sst(.0, edge, pos));
    topFlattener = pow(topFlattener, 3.);
    float topFlattenerMixer = (1. - sst(.0, .3, pos));
    s = mix(topFlattener, s, topFlattenerMixer);
  }

  // apple right circle
  {
    float visibility = sst(.6, .7, t) * (1. - sst(.8, .9, t));
    float angle = -2. -t * TWO_PI;
    float rightCircle = circle(uv, vec2(.95 - .2 * cos(angle), .4 - .1 * sin(angle)), vec2(.15, .3));
    rightCircle *= visibility;
    s = mix(s, 0., rightCircle);
  }

  // apple top circle
  {
    float topCircle = circle(uv, vec2(.5, .19), vec2(.05, .25));
    topCircle += 2. * contour * circle(uv, vec2(.5, .19), vec2(.2, .5));
    float visibility = .55 * sst(.2, .3, t) * (1. - sst(.3, .45, t));
    topCircle *= visibility;
    s = mix(s, 0., topCircle);
  }

  float leafMask = circle(uv, vec2(.53, .13), vec2(.08, .19));
  leafMask = mix(leafMask, 0., 1. - sst(.4, .54, uv.x));
  leafMask = mix(0., leafMask, sst(.0, .2, uv.y));
  leafMask *= (sst(.5, 1.1, posY) * sst(1.5, 1.3, posY));
  s += leafMask;

  // apple bottom circle
  {
    float visibility = sst(.0, .4, t) * (1. - sst(.6, .8, t));
    s = mix(s, 0., visibility * circle(uv, vec2(.52, .92), vec2(.09, .25)));
  }

  // random balls that are invisible if apple logo is selected
  {
    float pos = sst(.0, .6, t) * (1. - sst(.6, 1., t));
    s = mix(s, .5, circle(uv, vec2(.0, 1.2 - .5 * pos), vec2(.1, .3)));
    s = mix(s, .0, circle(uv, vec2(1., .5 + .5 * pos), vec2(.1, .3)));

    s = mix(s, 1., circle(uv, vec2(.95, .2 + .2 * sst(.3, .4, t) * sst(.7, .5, t)), vec2(.07, .22)));
    s = mix(s, 1., circle(uv, vec2(.95, .2 + .2 * sst(.3, .4, t) * (1. - sst(.5, .7, t))), vec2(.07, .22)));
    s /= max(1e-4, sst(1., .85, uv.y));
  }

  s = min(1., s);
  return s;
}

/* the heat at a place, 0..1: the "heatmap" with angle 294, no noise, both glows and the outline at a half */
float heat(vec2 imgUV, float time) {
  vec3 img = texture(u_image, (imgUV - .5) / .56 + .5).rgb;
  float t = .1 * time - .3, tCopy = mod(t + 1. / 3., 1.), tCopy2 = mod(t + 2. / 3., 1.); t = mod(t, 1.);
  vec2 animationUV = imgUV - .5; float angle = -294. * PI / 180., cosA = cos(angle), sinA = sin(angle);
  animationUV = vec2(animationUV.x * cosA - animationUV.y * sinA, animationUV.x * sinA + animationUV.y * cosA) + .5;
  float shape = img[0], outerBlur = 1. - mix(1., img[1], shape), innerBlur = mix(img[1], 0., shape), contour = mix(img[2], 0., shape);
  float inner = .8 + .8 * innerBlur;
  inner = mix(inner, 0., shadowShape(animationUV, t, innerBlur)); inner = mix(inner, 0., shadowShape(animationUV, tCopy, innerBlur)); inner = mix(inner, 0., shadowShape(animationUV, tCopy2, innerBlur));
  inner = min(1., inner + contour) * (1. - shape);
  t = mod(t * 3. - .1, 1.); float y = mod(animationUV.y - t, 1.), outer = .9 * pow(outerBlur, .8) * (.5 + sst(.3, .65, y) * (1. - sst(.65, 1., y))) * 1.25;
  return clamp(pow(max(inner, 0.), 1.2) + outer, 0., 1.); }
const vec3 HOT[8] = vec3[8](vec3(17, 32, 105) / 255., vec3(31, 60, 163) / 255., vec3(50, 101, 231) / 255., vec3(107, 216, 255) / 255., vec3(255, 231, 122) / 255., vec3(255, 154, 31) / 255., vec3(255, 77, 0) / 255., vec3(153, 51, 204) / 255.);
vec3 glow(float h) { float m = h * 8.; vec3 c = HOT[0]; for (int i = 1; i < 8; i++) c = mix(c, HOT[i], clamp(m - float(i), 0., 1.)); return c * clamp(m, 0., 1.); }
/* the two pictures of where words and forms are. field: x for all of them, soft; y for words, small ones more; z for a full round. slope: which way they lie. Read with a cubic, so that no grid is seen */
vec4 soft4(sampler2D t, vec2 uv) { vec2 n = vec2(64, 40), p = vec2(uv.x, 1. - uv.y) * n - .5, i = floor(p), f = p - i, g = 1. - f, a = g * g * g / 6., b = (4. - 6. * f * f + 3. * f * f * f) / 6., d = f * f * f / 6., c = 1. - a - b - d, s0 = a + b, s1 = c + d, o0 = (i - .5 + b / s0) / n, o1 = (i + 1.5 + d / s1) / n;
  return (texture(t, vec2(o0.x, o0.y)) * s0.x + texture(t, vec2(o1.x, o0.y)) * s1.x) * s0.y + (texture(t, vec2(o0.x, o1.y)) * s0.x + texture(t, vec2(o1.x, o1.y)) * s1.x) * s1.y; }
void main() {
  FC = gl_FragCoord; vec4 fd = vec4(0); float go = clamp(pull, 0., 1.);
  if (pull > 0.) { if (inner < .5 && go > .995) { fragColor = vec4(0, 0, 0, 1); return; }
    vec2 uv = gl_FragCoord.xy / u_resolution, g = soft4(slope, uv).xy; fd = soft4(field, uv); g /= .45 + length(g);
    float an = .55 * sin(u_time * .6 + uv.x * 3.); g = mat2(cos(an), sin(an), -sin(an), cos(an)) * g; FC.xy -= g * pull * .36 * (1. - .7 * min(1., fd.y * 1.4)) * min(u_resolution.x, u_resolution.y); FC.xy = (FC.xy - .5 * u_resolution) * (1. + .35 * pull) + .5 * u_resolution; /* it is drawn together as well */ }
  vec2 at = FC.xy / u_resolution - .5, ratio2 = vec2(u_resolution.x / u_resolution.y, 1.), away = (at - hand.xy) * ratio2;
  at -= away / ratio2 * exp(-dot(away, away) * 9.) * .55 * hand.z; /* the metal gives way under the hand */

  if (u_shape > .5) at = (FC.xy / u_resolution - .5) * u_resolution / min(u_resolution.x, u_resolution.y) / u_scale; /* the round form, so near that its rim is never seen */

  const float firstFrameOffset = 2.8;
  float t = .3 * (u_time + firstFrameOffset);

  vec2 uv;
  if (u_isImage == false) {
    uv = v_objectUV + .5;
    uv.y = 1. - uv.y;
  }

  float cycleWidth = u_repetition;
  float edge = 0.;
  float contOffset = 1.;

  vec2 rotatedUV = uv - vec2(.5);
  float angle = (-u_angle + 70.) * PI / 180.;
  float cosA = cos(angle);
  float sinA = sin(angle);
  rotatedUV = vec2(
  rotatedUV.x * cosA - rotatedUV.y * sinA,
  rotatedUV.x * sinA + rotatedUV.y * cosA
  ) + vec2(.5);

  // u_contour is applied in 2 separate ranges:
  // - 0 to .4 sets the edge hardness, saturated above .4 (both branches below)
  // - .5 to 1 warps the stripes direction along the edges, inactive below .5 (see u_contour range 2)
  {
    if (u_shape < 1.) {
      // full-fill on canvas
      vec2 borderUV = v_responsiveUV + .5;
      float ratio = v_responsiveBoxGivenSize.x / v_responsiveBoxGivenSize.y;
      vec2 mask = min(borderUV, 1. - borderUV);
      vec2 pixel_thickness = min(250. / v_responsiveBoxGivenSize, vec2(.5));
      float maskX = smoothstep(0.0, pixel_thickness.x, mask.x);
      float maskY = smoothstep(0.0, pixel_thickness.y, mask.y);
      maskX = pow(maskX, .25);
      maskY = pow(maskY, .25);
      edge = clamp(1. - maskX * maskY, 0., 1.);

      uv = v_responsiveUV;
      if (ratio > 1.) {
        uv.y /= ratio;
      } else {
        uv.x *= ratio;
      }
      uv += .5;
      uv.y = 1. - uv.y;

      cycleWidth *= 2.;
      contOffset = 1.5;

    } else {
      // circle
      vec2 shapeUV = uv - .5;
      shapeUV *= .67;
      edge = pow(clamp(3. * length(shapeUV), 0., 1.), 18.);
    }

    edge = mix(smoothstep(.9 - 2. * fwidth(edge), .9, edge), edge, smoothstep(0.0, 0.4, u_contour));

  }

  float opacity = 0.;
  if (u_contour <= 0.) edge = 0.; /* no frame round the window */
  if (u_shape > .5) { opacity = 1. - smoothstep(.9 - 2. * fwidth(edge), .9, edge); edge = 1.2 * edge; }
  else opacity = 1. - smoothstep(u_contour > 0. ? -.09 : -.24, 0., FC.x / u_resolution.x - 1.) * (1. - colour);

  float diagBLtoTR = rotatedUV.x - rotatedUV.y;
  float diagTLtoBR = rotatedUV.x + rotatedUV.y;

  vec3 color = vec3(0.);
  vec3 color1 = vec3(.98, 0.98, 1.);
  vec3 color2 = vec3(.1, .1, .1 + .1 * smoothstep(.7, 1.3, diagTLtoBR));

  vec2 grad_uv = uv - .5;

  float dist = length(grad_uv + vec2(0., .2 * diagBLtoTR));
  grad_uv = rotate(grad_uv, (.25 - .2 * diagBLtoTR) * PI);
  float direction = grad_uv.x;

  float bump = pow(1.8 * dist, 1.2);
  bump = 1. - bump;
  bump *= pow(uv.y, .3);

  float thin_strip_1_ratio = .12 / cycleWidth * (1. - .4 * bump);
  float thin_strip_2_ratio = .07 / cycleWidth * (1. + .4 * bump);
  float wide_strip_ratio = (1. - thin_strip_1_ratio - thin_strip_2_ratio);

  float thin_strip_1_width = cycleWidth * thin_strip_1_ratio;
  float thin_strip_2_width = cycleWidth * thin_strip_2_ratio;

  float noise = snoise(uv - t);

  edge += (1. - edge) * u_distortion * noise;

  direction += diagBLtoTR;
  direction -= 2. * noise * diagBLtoTR * (smoothstep(0., 1., edge) * (1.0 - smoothstep(0., 1., edge)));
  // u_contour range 2
  direction *= mix(1., 1. - edge, smoothstep(.5, 1., u_contour));
  direction -= 1.7 * edge * smoothstep(.5, 1., u_contour);
  direction += .2 * pow(u_contour, 4.) * (1.0 - smoothstep(0., 1., edge));

  bump *= clamp(pow(uv.y, .1), .3, 1.);
  direction *= (.1 + (1.1 - edge) * bump);

  direction *= (.4 + .6 * (1.0 - smoothstep(.5, 1., edge)));
  direction += .18 * (smoothstep(.1, .2, uv.y) * (1.0 - smoothstep(.2, .4, uv.y)));
  direction += .03 * (smoothstep(.1, .2, 1. - uv.y) * (1.0 - smoothstep(.2, .4, 1. - uv.y)));

  direction *= (.5 + .5 * pow(uv.y, 2.));
  direction *= cycleWidth;
  direction -= t - (lamp - .5) * slide; /* and slides with it */

  float colorDispersion = (1. - bump);
  colorDispersion = clamp(colorDispersion, 0., 1.);
  float dispersionRed = colorDispersion;
  dispersionRed += .03 * bump * noise;
  dispersionRed += 5. * (smoothstep(-.1, .2, uv.y) * (1.0 - smoothstep(.1, .5, uv.y))) * (smoothstep(.4, .6, bump) * (1.0 - smoothstep(.4, 1., bump)));
  dispersionRed -= diagBLtoTR;

  float dispersionBlue = colorDispersion;
  dispersionBlue *= 1.3;
  dispersionBlue += (smoothstep(0., .4, uv.y) * (1.0 - smoothstep(.1, .8, uv.y))) * (smoothstep(.4, .6, bump) * (1.0 - smoothstep(.4, .8, bump)));
  dispersionBlue -= .2 * edge;

  dispersionRed *= (u_shiftRed / 20.);
  dispersionBlue *= (u_shiftBlue / 20.);

  float blur = 0.;
  float rExtraBlur = 0.;
  float gExtraBlur = 0.;
  blur = u_softness / 15.;

  vec3 w = vec3(thin_strip_1_width, thin_strip_2_width, wide_strip_ratio);
  w[1] -= .02 * smoothstep(.0, 1., edge + bump);
  float stripe_r = fract(direction + dispersionRed);
  float r = getColorChanges(color1.r, color2.r, stripe_r, w, blur + fwidth(stripe_r) + rExtraBlur, bump, u_colorTint.r);
  float stripe_g = fract(direction);
  float g = getColorChanges(color1.g, color2.g, stripe_g, w, blur + fwidth(stripe_g) + gExtraBlur, bump, u_colorTint.g);
  float stripe_b = fract(direction - dispersionBlue);
  float b = getColorChanges(color1.b, color2.b, stripe_b, w, blur + fwidth(stripe_b), bump, u_colorTint.b);

  color = vec3(r, g, b);
  color *= opacity;

  vec3 bgColor = u_colorBack.rgb * u_colorBack.a;
  color = color + bgColor * (1. - opacity);
  opacity = opacity + u_colorBack.a * (1. - opacity);

  
  color += 1. / 256. * (fract(sin(dot(.014 * FC.xy, vec2(12.9898, 78.233))) * 43758.5453123) - .5);

  if (u_contour <= 0.) color = mix(color, vec3(dot(color, vec3(.3, .55, .15))), .85); /* plain silver, no violet in the dark */
  if (colour > 0.) { /* the ground of flowing colour, seen in metal: light where the metal is light, deep where it is dark */
    float g = dot(color, vec3(.3, .55, .15)); vec2 q = at * ratio2;
    float u = lamp * 4. + sin(q.x * 1.5 + 1.1 * sin(q.y * 1.7 + t * .8) - t) * .62 + sin(q.y * 2.1 - .9 * sin(q.x * 1.3 - t * .6)) * .48;
    vec3 c = paint(mix(1., .34, g), u); c.x *= mix(.72, 1., smoothstep(0., .75, g)); c = mix(c, paint(.62, lamp * 4.), smoothstep(-.12, 0., FC.x / u_resolution.x - 1.));
    color = ofLab(c) + (color - g) * .4 * smoothstep(0., -.12, FC.x / u_resolution.x - 1.); }
  if (many > 0.) { /* where the hand is says which colour, and a slow swell of its own carries it on in one place and back in another */
    vec2 q = (FC.xy / u_resolution - .5) * u_resolution / min(u_resolution.x, u_resolution.y); float p = lamp * 2., g = floor(p) + smoothstep(.22, .72, fract(p)) + .3 * sin(q.x * 1.5 + 1.1 * sin(q.y * 1.7 + t * .5) - t * .7) + .12 * sin(q.y * 2.3 - t * .4);
    float a = smoothstep(.36, .64, g), b = smoothstep(1.15, 1.85, g); vec3 c = toLab(color), d = mix(mix(c, turned(c, 1.08, -.26, 1.3), a), turned(c, .16, .3, 1.45), b); d *= smoothstep(.0, .2, abs(g - .5)); /* blue and orange never touch, half of each is grey: the one sinks into the black before the other rises. Orange and pink run into each other */ color = ofLab(d); }
  if (both > 0.) { /* one stuff in two states: liquid, and where the hand is, hot. The light of the liquid carries the heat, and the hand warms what it passes */
    vec2 q = (FC.xy / u_resolution - .5) * u_resolution / min(u_resolution.x, u_resolution.y), k = hand.xy * u_resolution / min(u_resolution.x, u_resolution.y); vec3 c = toLab(color); float m = smoothstep(.0, .72, c.x);
    vec2 iuv = vec2(q.x, -q.y) / 4. * .5714285714 + .5; iuv += both < 1. ? vec2(0) : .022 * vec2(m - .4, .4 - m);
    float h = heat(iuv, u_time * .88); if (both < 1.) color = glow(h); else {
      float far = length((q - k) * vec2(.85, 1.)) + .13 * sin(q.x * 2.1 + 1.3 * sin(q.y * 2.3 + t * .8) - t), w = smoothstep(.86, .08, far) * smoothstep(0., .55, press);
      float hot = h * mix(.14, .8, m) + m * (.3 + .6 * press * exp(-max(far, 0.) * max(far, 0.) * 4.)); hot = min(hot, .6) + .34 * (1. - exp(-max(hot - .6, 0.) / .34)); /* the hottest comes slowly, so that it stays a core and never a flat patch */
      hot = mix(m * .4, hot, w); /* it cools through its own colours, back to blue */ color = ofLab(mix(c, toLab(glow(hot)), smoothstep(0., .5, w))); } }
  color = pow(max(color * top, 0.), vec3(mix(3.4, 1., warm))) * smoothstep(0., .35, warm); /* it goes out from the dark side, the lights last */
  if (pull > 0.) { float sway = .15 * sin(FC.x / u_resolution.x * 5. + u_time * .9) * sin(FC.y / u_resolution.y * 4. - u_time * .7) * go;
    /* within a form the light is not faded over: it runs through it like water, and where it has passed the inverse colour has turned into the colour itself, in the same place */
    vec2 pt = gl_FragCoord.xy / u_resolution.y; float run = .5 + .5 * sin(pt.x * 3.4 + 1.1 * sin(pt.y * 4.2 + u_time * .5) + u_time * .35), t0 = .3 + .36 * mix(run, 1. - pt.y, .45), into = smoothstep(.1, .38, fd.z);
    if (inner < .5) { /* the ground: what is far from words and forms goes first, what is close is drawn together, glows once more and is gone */
      float near = mix(fd.w, fd.x, .6) * (1. - .45 * fd.y) /* forms hold it longer than words: it goes to them */, at = near * .72 + sway, k = 1. - smoothstep(at, at + .55, go * 1.9); k = mix(k, 1. - smoothstep(t0 - .09, t0 + .03, go), into); color = mix(color, vec3(.06, .2, .95) * max(color.r, max(color.g, color.b)), .92 * smoothstep(1., .45, k)); /* it cools to blue as it goes; yellow going dark would be olive */ color = pow(max(color, 0.), vec3(mix(2., 1., k))) * k * (1. + 1.4 * go * (1. - go) * fd.x); }
    else { /* the same light within them. They are white and stay white: only the light that was drawn in colours them, where it lies */
      float l = max(color.r, max(color.g, color.b)), m = mix(smoothstep(.36, .74, go + sway * .5), smoothstep(t0 - .02, t0 + .13, go), into) /* only once the ground has let go of the form: the inverse colour and the colour itself, one over the other, would turn to mud */; vec3 c = color * 1.1 + 1. - smoothstep(0., .92, l); c = mix(c, vec3(1), .62 * smoothstep(.7, 1., fd.y) * lit); /* and once within it runs through one time, settles, and is the white of the form: it does not go round and round */ float t1 = .22 * mix(run, 1. - fd.x, .5); m *= 1. - smoothstep(t1, t1 + .74, ebb); m *= 1. - plain * smoothstep(.02, .3, fd.y); /* the hand is on something to press: words stay white */ /* words and forms in one breath */ color = pow(clamp(c, .004, 1.), vec3(m)); /* from white through its own colour, never through grey */ } }
  fragColor = vec4(color, 1.);
}
`, sets: {
  tide: { back: [0, 0, 0], tint: [44 / 255, 93 / 255, 114 / 255, 1], soft: 6, rep: 2.39, red: .99, blue: -.64, dist: .44, cont: .79, angle: 0, shape: 1, scale: 3.24, speed: .5, slide: .5, colour: 0, top: 1 },
  tides: { back: [0, 0, 0], tint: [44 / 255, 93 / 255, 114 / 255, 1], soft: 6, rep: 2.39, red: .99, blue: -.64, dist: .44, cont: .79, angle: 0, shape: 1, scale: 3.24, speed: .5, slide: .5, colour: 0, many: 1, top: 1 },
  both: { back: [0, 0, 0], tint: [44 / 255, 93 / 255, 114 / 255, 1], soft: 6, rep: 2.39, red: .99, blue: -.64, dist: .44, cont: .79, angle: 0, shape: 1, scale: 3.24, speed: .5, slide: .5, colour: 0, both: 1, top: 1 },
  heat: { back: [0, 0, 0], tint: [44 / 255, 93 / 255, 114 / 255, 1], soft: 6, rep: 2.39, red: .99, blue: -.64, dist: .44, cont: .79, angle: 0, shape: 1, scale: 3.24, speed: .5, slide: .5, colour: 0, both: .5, top: 1 },
  turns: { back: [0, 0, 0], tint: [44 / 255, 93 / 255, 114 / 255, 1], soft: 6, rep: 2.39, red: .99, blue: -.64, dist: .44, cont: .79, angle: 0, shape: 1, scale: 3.24, speed: .5, slide: .5, colour: 0, both: .5, turns: 1, top: 1 },
  drawn: { back: [0, 0, 0], tint: [44 / 255, 93 / 255, 114 / 255, 1], soft: 6, rep: 2.39, red: .99, blue: -.64, dist: .44, cont: .79, angle: 0, shape: 1, scale: 3.24, speed: .5, slide: .5, colour: 0, both: .5, turns: 1, pull: 1, top: 1 },
  silver: { back: [.667, .667, .675], tint: [1, 1, 1, 1], soft: .05, rep: 1.5, red: .3, blue: .3, dist: .1, cont: .4, angle: 90, colour: 0, top: .92 },
  noir: { back: [0, 0, 0], tint: [.38, .38, .38, 1], soft: 1, rep: .75, red: 0, blue: 0, dist: 0, cont: 0, angle: 90, colour: 0, top: .84 },
  paper: { back: [0, 0, 0], tint: [.38, .38, .38, 1], soft: .45, rep: .75, red: 0, blue: 0, dist: 0, cont: 0, angle: 90, colour: 0, top: .84 },
  colour: { back: [.667, .667, .675], tint: [1, 1, 1, 1], soft: .12, rep: 1.5, red: .3, blue: .3, dist: .1, cont: .4, angle: 90, colour: 1, top: 1 } } , warmth() { /* the diamond the heat runs in, blurred twice, as Paper prepares it: reckoned here on a grid of 6 px, only its middle is kept. Red: the form, green: the wide blur, blue: the narrow one */
  const N = 293, C = 146, a = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) a[y * N + x] = 1 - Math.min(1, Math.max(0, (374 - 6 * (Math.abs(x - C) + Math.abs(y - C))) / 6 + .5));
  const box = (src, r) => { let s = src; for (const [st, ln] of [[1, N], [N, 1]]) { const o = new Float32Array(N * N); for (let l = 0; l < N; l++) { const at = i => s[l * ln + Math.min(N - 1, Math.max(0, i)) * st]; let sum = 0; for (let i = -r; i <= r; i++) sum += at(i); for (let i = 0; i < N; i++) { o[l * ln + i * st] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); } } s = o; } return s; };
  const wide = box(box(box(a, 25), 25), 25), thin = box(box(box(a, 3), 3), 3), M = 164, px = new Float32Array(M * M * 4), f = (g, x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, p = j * N + i; return (g[p] * (1 - u) + g[p + 1] * u) * (1 - v) + (g[p + N] * (1 - u) + g[p + N + 1] * u) * v; };
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const gx = C + ((x + .5) / M - .5) * .56 * 1750 / 6, gy = C + ((y + .5) / M - .5) * .56 * 1750 / 6; px.set([f(a, gx, gy), f(wide, gx, gy), f(thin, gx, gy), 1], (y * M + x) * 4); }
  return { size: M, px }; } };
