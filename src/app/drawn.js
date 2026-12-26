// "You got: ..." for a moment, when the place was drawn at random. announce('war', 'city'). label: other words above the name
import { DIR, T } from '../lang/index.js';
import './drawn.css';
import { placeOf } from '../../shared/places/index.js';
import { placePic } from './places.js';
let box = null, timer = 0;
export function announce(kind, id, label = () => T('طلعتلكم')) {
  const p = placeOf(kind, id); clearTimeout(timer); box?.remove(); box = document.createElement('div'); box.className = 'drawn'; box.setAttribute('role', 'status'); box.dir = DIR;
  const img = document.createElement('img'), small = document.createElement('small'), b = document.createElement('b'), t = document.createElement('span'); img.src = placePic(kind, p.id); img.alt = ''; small.textContent = label(); b.textContent = p.name; t.append(small, b); box.append(img, t); document.body.append(box);
  timer = setTimeout(() => { box?.remove(); box = null; }, 3600);
}
