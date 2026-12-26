import { T } from '../lang/index.js';
// The music: three tracks for each place, played one after another (see music.js). The files lie in ./music/<place>-<n>.mp3; a missing file is skipped.
// gain: 1 = as it is; the files are already equally loud. title, author, license, link: shown in the small 'الموسيقى' window, the licences ask for it.
// Every track is by a real musician and free to use. Details: music/CREDITS.md.
const files = import.meta.glob('./music/*.mp3', { eager: true, query: '?url', import: 'default' });
const place = (name, list) => list.map((t, i) => ({ url: files[`./music/${name}-${i + 1}.mp3`], gain: 1, ...t }));
const kart = (title, author) => ({ title, author, license: 'CC BY-SA 3.0', note: T('من لعبة SuperTuxKart. صغّرنا حجم الملف وساوينا علو الصوت'), link: 'https://creativecommons.org/licenses/by-sa/3.0/' });
const helland = title => ({ title, author: 'Tanner Helland', license: 'CC BY 4.0', note: T('صغّرنا حجم الملف وساوينا علو الصوت\nhttps://creativecommons.org/licenses/by/4.0/'), link: 'https://github.com/tannerhelland/free-music' });
const lists = {
  menu: place('menu', [kart('Hacienda', 'Claude Werner'), kart('Golden Fields', 'Krobonil & 0zone0ne'), kart('Secret Garden', 'DJ Helium')]),
  race: place('race', [kart('Kart Grand Prix', 'Weirwood'), kart('Egypt', '0zone0ne'), kart('Landing in Gran Paradiso', '0zone0ne & Krobonil')]),
  war: place('war', [helland('Clowns'), helland('Honky-Tonk Villain'), helland('Thugs')]),
};
// The bomb mode is one long chase. No files of its own: two of the comic war tunes and the one from Egypt, which fits a garage in Baghdad.
export const TRACKS = { ...lists, bomb: [lists.war[0], lists.race[1], lists.war[1]] };
