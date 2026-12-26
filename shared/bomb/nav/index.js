// Made by scripts/bomb/nav.mjs. A map's ways are only loaded where computer players run on it.
export const FILES = {
  'garage-a': () => import('./garage-a.js'),
  'garage-b': () => import('./garage-b.js'),
  'sweets-a': () => import('./sweets-a.js'),
  'sweets-b': () => import('./sweets-b.js'),
};
