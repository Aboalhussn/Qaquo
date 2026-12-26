// What a level of the bomb mode brings, in a few words: the page for playing alone, the room and the results. people: how many play (two always have one bomb).
import { T } from '../lang/index.js';
import { levelOf, bombsFor } from '../../shared/bomb/config.js';
export const levelLine = (level, people = 6) => [T('الكل على راحته، تعلّم الخريطة'), T('الكمبيوتر يصير أسرع'), T('خريطة أصعب، والطرق السهلة راحت'), bombsFor(level, people) > 1 ? T('قنبلتين بنفس الوقت!') : T('الكمبيوتر بعد أذكى'), bombsFor(level, people) > 1 ? T('قنبلتين وأقوى كمبيوتر') : T('أقوى كمبيوتر')][levelOf(level).id - 1];
