// The pictures of the skins on the cards, made from the models by scripts/skins/pictures.mjs: pics/<id>.webp, with n = 0 for the original. One that is not there yet shows the original.
import { skinId } from '../../shared/skins/index.js';
const files = import.meta.glob('./pics/*.webp', { eager: true, query: '?url&no-inline', import: 'default' });
export const skinPic = (kind, of, n) => files[`./pics/${skinId(kind, of, n)}.webp`] || files[`./pics/${skinId(kind, of, 0)}.webp`] || '';
