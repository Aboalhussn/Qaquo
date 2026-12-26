// Workbench of the skin shop, without the game around it: /scripts/skins/dev.html?q=low|high&l=en  ?chest=reed,copper,babil shows the models alone.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createStage } from '../../src/app/stage.js';
const Q = new URLSearchParams(location.search), quality = Q.get('q') || 'high', stage = createStage({ quality }); { const p = new THREE.PMREMGenerator(stage.renderer); stage.scene.environment = p.fromScene(new RoomEnvironment(), 0.04).texture; p.dispose(); }
Object.assign(window, { THREE, stage });
if (Q.has('chest')) {
  const { createRoom } = await import('../../src/skins/room.js'), { createChest } = await import('../../src/skins/chest.js'), room = createRoom({ stage, quality }), list = Q.get('chest').split(','); stage.show(room.scene, room.camera);
  window.room = room; window.chests = list.map((id, i) => { const c = createChest(id, { quality }); c.root.position.x = (i - (list.length - 1) / 2) * 2.7; c.root.rotation.y = -0.35; room.holder.add(c.root); return c; }); room.frame({ x: 0.5, y: 0.5, w: 1, h: 1 }, 2.6, 2.8 * list.length, 0.7); room.shade(2.8);
  window.step = dt => { room.update(dt); for (const c of chests) c.update(dt); stage.draw(); return stage.renderer.info.render; }; window.ready = true;
} else {
  const { createSkinShop } = await import('../../src/skins/shop.js'), { createWallet } = await import('../../src/app/wallet.js'); const wallet = Q.has('real') ? (await import('../../src/app/wallet.js')).wallet : createWallet({ store: { getItem: () => null, setItem() {} }, app: null });
  const shop = createSkinShop({ stage, wallet, quality, phone: null, onClose() { window.shut = true; shop.hide(); }, onWear(...a) { window.worn = a; } }); Object.assign(window, { shop, wallet, T: THREE }); shop.show(Q.get('tab') || undefined);
  window.step = dt => { shop.update(dt); stage.draw(); }; if (!Q.has('still')) stage.run(dt => { shop.update(dt); return null; }); window.ready = true;
}
