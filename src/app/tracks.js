// The music. The mp3 files lie in ./music/ under the names used here; while a file is missing its place stays silent.
//   start, end   the loop, in seconds: played from 0 to end, then again from start. No end = the whole file.
//                mp3 adds a little silence at both ends of a file, so leave at least 0.1 s of the tune outside the loop points
//   gain         1 = as it is; use it to make the three equally loud
//   title, author, license, link   shown in the small 'الموسيقى' window; note = what was changed in it, optional
const files = import.meta.glob('./music/*.mp3', { eager: true, query: '?url', import: 'default' }), file = name => files[`./music/${name}.mp3`];
export const TRACKS = {
  menu: { url: file('menu'), start: 0, end: 0, gain: 1, title: '', author: '', license: '', link: '' },
  race: { url: file('race'), start: 0, end: 0, gain: 1, title: '', author: '', license: '', link: '' },
  war: { url: file('war'), start: 0, end: 0, gain: 1, title: '', author: '', license: '', link: '' },
};
