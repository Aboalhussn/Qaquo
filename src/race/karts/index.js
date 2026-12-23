// All vehicles, in menu order. A new one = one file and one line here. They all drive the same.
import * as sagr from './sagr.js';
import * as antar from './antar.js';
import * as fil from './fil.js';
import * as zarafa from './zarafa.js';
import * as jamal from './jamal.js';
import * as tuktuk from './tuktuk.js';

export const KARTS = [sagr, antar, fil, zarafa, jamal, tuktuk];
export const kartById = id => KARTS.find(k => k.meta.id === id) ?? KARTS[0];
