// The forest's one extra material: leaves. A painted leaf pattern shades the clumps and nibbles their outline, so simple
// shapes read as soft foliage. The length of a vertex normal says what it is: 1 = leaves, 0.75 = needles (shaded, not cut), 0.5 = bark.
import * as THREE from 'three';
import { wind } from '../../core/materials.js';
import { rng } from '../../core/kit.js';
function pattern() {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = rng(77); g.fillStyle = '#3c3c3c'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 620; i++) { // each leaf is drawn over the older ones: dark edge, light tip
    const x = r(0, n), y = r(0, n), a = r(0, 6.283), L = r(17, 27), w = L * r(0.3, 0.4), v = Math.round(95 + 145 * Math.min(1, i / 620) * r(0.55, 1) + r(-15, 15));
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { if (x + ox < -30 || x + ox > n + 30 || y + oy < -30 || y + oy > n + 30) continue; g.save(); g.translate(x + ox, y + oy); g.rotate(a); const q = g.createLinearGradient(-L / 2, 0, L / 2, 0), t = k => { const z = Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${z},${z},${z})`; }; q.addColorStop(0, t(0.5)); q.addColorStop(1, t(1.06)); g.fillStyle = q; g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -w, L / 2, 0); g.quadraticCurveTo(0, w, -L / 2, 0); g.fill(); g.restore(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 2; return t;
}
export function leafMaterial(low = false) {
  const m = low ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }), tex = pattern();
  m.onBeforeCompile = s => {
    s.uniforms.uLeaf = { value: tex }; s.uniforms.uWind = wind;
    s.vertexShader = 'varying vec3 vLp;varying vec3 vLn;varying float vKind;uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 o=vec3(0.),q=vec3(1.); 
      #ifdef USE_INSTANCING
        o=instanceMatrix[3].xyz; q=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      #endif
      vLp=position*q+o*.37; vLn=normal; vKind=length(normal);
      float a=max(0.,position.y-1.)*.011; transformed.x+=sin(uWind*1.5+o.x*.31+o.z*.17+position.y*.4)*a; transformed.z+=cos(uWind*1.2+o.z*.27+position.x*.5)*a*.7; }`);
    s.fragmentShader = 'varying vec3 vLp;varying vec3 vLn;varying float vKind;uniform sampler2D uLeaf;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if(vKind>.62){ vec3 w=pow(abs(normalize(vLn)),vec3(4.)); w/=w.x+w.y+w.z; vec3 p=vLp*.27;
        float l=texture2D(uLeaf,p.zy).r*w.x+texture2D(uLeaf,p.xz+.37).r*w.y+texture2D(uLeaf,p.xy+.71).r*w.z;
        ${low ? '' : 'if(vKind>.88){ float nv=dot(normalize(vNormal),normalize(vViewPosition)); if(nv<(1.-l)*.62-.05) discard; }' /* cutting pixels out is slow on phones */}
        float k=(l-.42)*(vKind>.88?1.35:.8); diffuseColor.rgb*=1.+k; diffuseColor.r*=1.+max(0.,k)*.22; }
      else { float b=texture2D(uLeaf,vec2((vLp.x+vLp.z)*.42,vLp.y*.07)).r; diffuseColor.rgb*=.72+.6*b; }`);
  };
  m.customProgramCacheKey = () => 'forest-leaf' + low; return m;
}
