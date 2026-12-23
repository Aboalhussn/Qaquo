import * as THREE from 'three';
import { paint } from './kit.js';
import ar from '@fontsource/cairo/files/cairo-arabic-800-normal.woff2?url';
import la from '@fontsource/cairo/files/cairo-latin-800-normal.woff2?url';
let font;
const loadFont = () => (font ||= Promise.all([[ar, 'U+0600-06FF,U+FB50-FDFF,U+FE70-FEFF'], [la, 'U+0020-007E']].map(async ([u, r]) => { const f = new FontFace('QaquoSign', `url(${u})`, { weight: '800', unicodeRange: r }); await f.load(); document.fonts.add(f); })).catch(() => {}));
const css = h => (typeof h === 'number' ? '#' + h.toString(16).padStart(6, '0') : h);
// const sign = await makeSigns(k, [{ id: 'chai', text: 'چاي أبو علي', bg: 0xff6b57, fg: 0xfffdf6, stripe?: 0xffc531 }, ...]);  up to 16 signs, each 4:1
// k.add(sign('chai', 4, 1), x, y, z, ry, 'signs', { cast: false });  the plane faces +z before ry
export async function makeSigns(kit, list) {
  await loadFont();
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
  const at = {};
  list.slice(0, 16).forEach((s, i) => {
    const x = (i % 2) * 512, y = Math.floor(i / 2) * 128; at[s.id] = [x / 1024, 1 - (y + 128) / 1024];
    g.fillStyle = css(s.bg); g.fillRect(x, y, 512, 128); if (s.stripe !== undefined) { g.fillStyle = css(s.stripe); g.fillRect(x, y + 112, 512, 16); g.fillRect(x, y, 512, 8); }
    let z = 82; do { g.font = `800 ${z}px QaquoSign, sans-serif`; z -= 4; } while (g.measureText(s.text).width > 470 && z > 20);
    g.fillStyle = css(s.fg); g.fillText(s.text, x + 256, y + 66);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  kit.mats.signs = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 });
  return (id, w, h) => { const p = paint(new THREE.PlaneGeometry(w, h), 0xffffff), u = p.attributes.uv, [a, b] = at[id]; for (let i = 0; i < u.count; i++) u.setXY(i, a + (0.004 + u.getX(i) * 0.992) * 0.5, b + (0.01 + u.getY(i) * 0.98) * 0.125); return p; };
}
