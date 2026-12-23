// smoothstep that is also defined when the edges run backwards (GLSL leaves that case open).
export const SS = 'float ss(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }\n';
