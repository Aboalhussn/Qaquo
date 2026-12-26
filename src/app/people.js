// Pictures of the people and the cars for the choosing pages (personPic('bomb-face', key): only the head, small, for lists; 'bomb-out': black from the smoke, for the results), made from the game's own models (scripts/people/portraits.mjs).
const files = import.meta.glob(['./people/*/*.webp', '../race/karts/pics/*.webp'], { eager: true, query: '?url', import: 'default' });
export const personPic = (kind, key) => files[kind === 'race' ? `../race/karts/pics/${key}.webp` : `./people/${kind}/${key}.webp`] || '';
