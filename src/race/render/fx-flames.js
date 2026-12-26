// The boost flames of the skins: how each form is bent out of the usual teardrop (vertices) and painted (pixels). Only compiled when somebody wears such a skin.
// Whatever the form, a small boost gives a short one and a big boost a long one: effects.js sets radius and length.
export const FLAME = { needle: 1, wing: 2, plume: 3, ice: 4, licks: 5, breath: 6, flower: 7, heart: 8, neon: 9, woven: 10, genie: 11, lance: 12 };

// d: direction round the pipe, t: 0 at the pipe .. 1 at the tip, l: 0 outside, 1 core. Gives x, y in radii and z in lengths.
export const FORM = /* glsl */`
#ifdef SKINS
attribute vec4 f4; varying vec4 vF; varying vec3 vB;
vec3 form(float k, vec2 d, float t, float l, float T, float s, float side) {
  float an = atan(d.y, d.x), in_ = l > 0.5 ? 0.5 : 1.0, z = t * (l > 0.5 ? 0.62 : 1.0), swell = sin(min(1.0, t * 2.6) * 1.5708), end = 1.0 - t, r = 1.0; vec2 o = vec2(0.0);
  if (k < 1.5) { r = 0.75 * pow(end, 0.75) * (1.0 + 0.14 * sin(z * 34.0 - T * 60.0)); z *= 1.5; }
  else if (k < 2.5) { // a wing: t runs out to the tip, d.x from the front edge to the feathers
    float beat = sin(T * 15.0 + side), wide = (0.4 + 1.35 * sin(min(1.0, t * 1.7) * 1.5708)) * pow(end, 0.45) * in_, back = d.x > 0.0 ? 1.0 + 0.2 * abs(sin(t * 15.7)) : 0.45;
    return vec3(side * pow(t, 0.8) * 3.4 * (l > 0.5 ? 0.75 : 1.0), d.y * 0.16 * end + 0.35 + t * (1.15 + 0.55 * beat), 0.05 + 0.62 * t * t + 0.16 * t + d.x * wide * back * 0.32);
  }
  else if (k < 3.5) { r = (0.72 + 0.65 * t) * pow(end, 0.42) * (1.0 + 0.13 * cos(t * 26.0 - T * 40.0)); z *= 1.12; }
  else if (k < 4.5) { float e = 1.0472; r = (0.5 + 1.0 * swell) * pow(end, 0.75) * 0.9 / cos(mod(an + 6.2832, e) - e * 0.5) * (1.0 + 0.3 * (fract(t * 4.0 - T * 3.0) - 0.4) * step(0.12, t)); }
  else if (k < 5.5) { float g = cos(an * 3.0 + 1.5708); r = (0.6 + 0.7 * swell) * (1.0 - 0.45 * t) * (1.0 + 0.45 * t * g); o = z * z * vec2(0.6 * sin(T * 11.0 + s - z * 5.0), 0.5); z *= 0.62 + 0.5 * max(0.0, g) + 0.08 * sin(T * 23.0 + an * 3.0); } // three tongues
  else if (k < 6.5) { r = 0.7 + 1.9 * t + 0.25 * sin(an * 3.0 + t * 9.0 - T * 12.0) * t; o.y = -0.6 * z * z; }
  else if (k < 7.5) { r = (0.5 + 1.75 * pow(t, 0.75)) * (1.0 + (0.12 + 0.3 * t) * cos((an + T * 2.4 + t * 1.2) * 5.0)) * (1.0 + 0.08 * sin(T * 21.0 + s)) * (l > 0.5 ? 0.75 : 1.0); z *= 0.86; }
  else if (k < 8.5) { float c = cos(an), q = sin(an); vec2 h = vec2(16.0 * c * c * c, 13.0 * q - 5.0 * cos(2.0 * (1.5708 - an)) - 2.0 * cos(3.0 * (1.5708 - an)) - cos(4.0 * (1.5708 - an))) / 13.0; r = (0.55 + 0.95 * swell) * pow(end, 0.62) * (1.0 + 0.1 * sin(t * 15.0 - T * 24.0)); return vec3(h * r * in_ + vec2(0.0, 0.5 * z * z), z); }
  else if (k < 9.5) { r = (0.95 + 0.3 * t) * pow(end, 0.18) * (1.0 + 0.16 * step(0.5, fract(t * 6.0 - T * 5.0))); }
  else if (k < 10.5) { float e = 1.5708; an += t * 1.6; r = (0.6 + 0.95 * swell) * pow(end, 0.62) * 0.85 / cos(mod(an + 6.2832, e) - e * 0.5) ; }
  else if (k < 11.5) { r = 0.35 + 1.25 * pow(sin(min(1.0, t * 1.25) * 2.6), 2.0) * (1.0 - 0.6 * t); r *= pow(end, 0.35); float g = t * 6.5 - T * 8.0 + s; o = t * vec2(sin(g), 0.6 * cos(g)) * 1.25 + vec2(0.0, 1.5 * t * t); z *= 1.15; }
  else { r = (t < 0.16 ? 0.6 + 5.0 * t : 1.55 * (1.0 - (t - 0.16) / 0.84)) * (1.0 + 0.1 * sin(an * 4.0 + t * 12.0 - T * 20.0)); z *= 1.25; }
  return vec3(d * r * in_ + o, z);
}
#endif
`;

export const PAINT = /* glsl */`
#ifdef SKINS
varying vec4 vF; varying vec3 vB;
uniform float uTime;
float line(float v, float w) { return ss(w, w * 0.4, abs(fract(v) - 0.5)); } // a bright line in the middle of every whole step
void paint() {
  float k = vF.z, t = vK.y, T = uTime, an = atan(vF.y, vF.x), a, solid = vF.w; vec3 n = normalize(vN), A = vCol, B = vB, W = vec3(1.0, 0.99, 0.94), c;
  float f = abs(dot(n, normalize(vV)));
  if (vK.x < 0.5) {
    a = 0.92 * ss(0.0, 0.5, f) * ss(1.0, 0.7, t); c = mix(A, B, t);
    if (k < 1.5) c = mix(mix(W, A, ss(0.0, 0.3, t)), B, ss(0.6, 1.0, t));
    else if (k < 2.5) { float x = vF.x, q = abs(fract(t * 5.0) - 0.5); c = x < -0.25 ? A : mix(W, B, ss(0.35, 0.6, x)); c = mix(c, A, 0.75 * ss(0.12, 0.03, q) * step(-0.25, x)); a = 0.95 * ss(1.0, 0.93, t); }
    else if (k < 3.5) { float b = pow(0.5 + 0.5 * cos(t * 26.0 - T * 40.0), 3.0); c = mix(mix(W, A, ss(0.0, 0.3, t)), B, ss(0.4, 0.9, t)) + b * vec3(0.5, 0.42, 0.3) * (1.0 - t); }
    else if (k < 4.5) { float id = floor((an + 6.2832) / 1.0472), h = fract(sin(id * 12.9 + floor(t * 4.0 - T * 3.0) * 4.1) * 437.5), e = abs(fract((an + 6.2832) / 1.0472) - 0.5); c = mix(A * vec3(0.55, 0.75, 0.95), mix(A, W, 0.6), h); c = mix(c, W, ss(0.42, 0.49, e)); c = mix(c, W, 0.5 * ss(0.3, 0.0, t)); a = 0.9 * ss(1.0, 0.9, t); }
    else if (k < 5.5) { float cut = 0.62 + 0.38 * cos(an * 3.0 + 1.5708 + 0.9 * sin(t * 5.0 - T * 9.0) * t), y = n.y * 0.5 + 0.5; c = mix(vec3(0.99, 0.98, 1.0), mix(B, vec3(0.16, 0.12, 0.3), 0.55), ss(0.62, 0.5, y) * ss(0.2, 0.42, y)); c = mix(c, B * 0.6 + 0.4, ss(0.3, 0.0, y)); c = mix(c, A, ss(cut - 0.34, cut - 0.26, t)); c = mix(c, vec3(1.0, 0.84, 0.25), ss(cut - 0.12, cut - 0.08, t)); a = 0.96 * ss(cut, cut - 0.03, t); }
    else if (k < 6.5) { float w = sin(an * 3.0 + t * 9.0 - T * 14.0) * sin(an * 5.0 - t * 7.0 - T * 9.0); c = mix(B, A, ss(0.0, 0.8, t + 0.3 * w)); a = 0.95 * ss(0.0, 0.6, f) * (1.0 - t * t) * (0.7 + 0.45 * w); }
    else if (k < 7.5) { float p = cos((an + T * 2.4 + t * 1.2) * 5.0); c = mix(A, W, 0.6 * ss(0.1, 0.95, p) * ss(0.25, 0.9, t)); c = mix(c, A * vec3(0.72, 0.3, 0.5), ss(-0.55, -0.9, p) * ss(0.1, 0.4, t)); c = mix(B, c, ss(0.16, 0.3, t)); a = 0.95 * ss(1.0, 0.96, t); }
    else if (k < 8.5) { float g = line(t * 4.0 - T * 5.0, 0.2); c = mix(mix(B, A, ss(0.05, 0.3, t)), B, 0.28 * g); a = 0.93 * ss(1.0, 0.85, t) * ss(0.0, 0.3, f); }
    else if (k < 9.5) { float v = t * 6.0 - T * 5.0, r = line(v, 0.24), l = line(an * 1.2732, 0.1); c = mix(A, B, step(1.0, mod(floor(v) + 64.0, 2.0))); a = max(r, l * 0.8) * ss(1.0, 0.75, t); c = mix(c, W, r * 0.35); a = max(a, 0.16 * ss(1.0, 0.5, t)); }
    else if (k < 10.5) { float v = t * 8.0 - T * 3.0 + 1.1 * abs(fract(an * 0.6366 + t) - 0.5) * 2.0, m = mod(floor(v) + 64.0, 4.0); c = m < 0.5 ? A : m < 1.5 ? B : m < 2.5 ? vec3(0.1, 0.07, 0.12) : vec3(1.0, 0.55, 0.12); a = 0.95 * ss(1.0, 0.9, t) * ss(0.0, 0.2, f); }
    else if (k < 11.5) { float w = sin(an * 2.0 + t * 11.0 - T * 9.0); c = mix(A * mix(0.75, 1.15, f), B, ss(0.1, 0.35, w)); c = mix(c, W, ss(0.8, 1.0, w) * 0.5); c = mix(c, vec3(1.0, 0.82, 0.3), ss(0.28, 0.04, f) * 0.9); a = 0.96 * ss(1.0, 0.6, t) * ss(-0.05, 0.12, f); }
    else { float q = step(0.0, sin(an * 2.0 + t * 15.0 - T * 18.0)), y = n.y * 0.5 + 0.5; c = mix(B, mix(A, W, 0.7 * ss(0.62, 0.9, y)) * mix(0.5, 1.0, ss(0.25, 0.65, y)), q); a = 0.95 * ss(0.0, 0.25, f) * ss(1.0, 0.96, t); }
  } else { // the hot core: always light, so it reads as fire whatever it wears
    float little = k > 1.5 && k < 2.5 || k > 8.5 && k < 10.5 || k > 4.5 && k < 5.5 || k > 6.5 && k < 7.5 || k > 10.5 && k < 11.5 ? 0.0 : k > 10.5 ? 0.5 : k > 3.5 ? 0.7 : 1.0;
    a = 0.92 * little * ss(1.0, 0.45, t) * ss(0.0, 0.5, f); c = mix(W, mix(B, W, 0.35), t); solid *= 0.8;
  }
  a *= vK.z; gl_FragColor = vec4(c * a, a * solid);
}
#endif
`;
