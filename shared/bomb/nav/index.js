// Made by scripts/bomb/nav.mjs. A map's ways are only loaded where computer players run on it.
export const FILES = {
  'garage-a': () => import('./garage-a.js'),
  'garage-b': () => import('./garage-b.js'),
  'kiln-a': () => import('./kiln-a.js'),
  'kiln-b': () => import('./kiln-b.js'),
  'toys-a': () => import('./toys-a.js'),
  'toys-b': () => import('./toys-b.js'),
  'ship-a': () => import('./ship-a.js'),
  'ship-b': () => import('./ship-b.js'),
  'sweets-a': () => import('./sweets-a.js'),
  'sweets-b': () => import('./sweets-b.js'),
};
