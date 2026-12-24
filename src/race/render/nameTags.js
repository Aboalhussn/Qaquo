// Small name plates above the other players' karts (friends online, and the others on a divided screen).
import * as THREE from 'three';

export function createNameTags({ scene, who = k => k.remote }) {
  const tags = new Map();
  const make = (name, color) => {
    const c = document.createElement('canvas'); c.width = 384; c.height = 80; const g = c.getContext('2d'); g.font = '800 46px "Cairo", "Segoe UI", Tahoma, sans-serif'; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = Math.min(372, g.measureText(name).width + 46); g.fillStyle = '#1b2140'; g.beginPath(); g.roundRect(192 - w / 2, 4, w, 64, 20); g.fill(); g.fillStyle = '#' + new THREE.Color(color).getHexString(); g.fillRect(192 - w / 2 + 20, 60, w - 40, 6); g.fillStyle = '#fffaf0'; g.fillText(name, 192, 35, 350);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.renderOrder = 5; scene.add(s); return s;
  };
  return {
    // self: whose camera this is; their own plate is hidden. Call once per view, just before it is drawn.
    update(state, views, camera, colorOf, self = null) {
      for (const k of state.karts) {
        if (!who(k) || !k.name) continue; const v = views.get(k.id); if (!v) continue; let t = tags.get(k.id);
        if (!t || t.name !== k.name) { t?.s.removeFromParent(); t = { name: k.name, s: make(k.name, colorOf(k)) }; tags.set(k.id, t); }
        const d = camera.position.distanceTo(v.position), h = Math.min(9, Math.max(1.5, d * 0.16)) * (self === null ? 1 : 1.5); // bigger in a small view
        t.s.position.set(v.position.x, v.position.y + (v.model.rig?.height ?? 1.8) + 0.25 + h * 0.12, v.position.z); t.s.scale.set(h, h * 0.208, 1);
        t.s.material.opacity = (k.offline ? 0.4 : 1) * Math.max(0, Math.min(1, (d - 3) / 3)) * Math.max(0, Math.min(1, (130 - d) / 30)); t.s.visible = k.id !== self && t.s.material.opacity > 0.02; if (self !== null) t.s.updateMatrixWorld();
      }
      for (const [id, t] of tags) if (!state.karts.some(k => k.id === id)) { t.s.removeFromParent(); tags.delete(id); }
    },
    dispose() { for (const t of tags.values()) { t.s.removeFromParent(); t.s.material.map.dispose(); t.s.material.dispose(); } tags.clear(); },
  };
}
