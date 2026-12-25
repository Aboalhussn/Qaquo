// The pictures of the places, found by their names. placePic('war', 'city') -> address, '' when there is none yet.
const files = import.meta.glob('./places/*/*.webp', { eager: true, query: '?url', import: 'default' });
export const placePic = (kind, id) => files[`./places/${kind}/${id}.webp`] || '';
