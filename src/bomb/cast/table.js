// Colours and pieces of the six toys, one entry each. The bodies (build.js), the hands and legs of the first person (../view/) and later the skins
// of the shop all read this and nothing else. Colours are sRGB hex. `pieces` = which built parts a toy wears; what exists is in PIECES.
// look (a skin) = { colors: { main: 0x.., 'hand.back': 0x.. }, pieces: { hat: 'none' } }: paletteOf(char, look) lays it over the entry.
export const TABLE = [
  { // 0 زمبلك: red and cream printed tin, brass
    main: 0xd62f26, second: 0xf6e7c4, accent: 0xffc22e, dark: 0x2b2030, metal: 0xe0a63a, face: 0xf8e9ca, cheek: 0xee6a52, iris: 0x2f8fd0,
    hand: { kind: 'tin', back: 0xf6e7c4, palm: 0xf0dcb2, tip: 0xf6e7c4, cuff: 0xd62f26, cuff2: 0xffc22e, joint: 0xd62f26 }, // cream shells, red ball knuckles, small brass rivets
    sleeve: { kind: 'tin', main: 0xd62f26, stripe: 0xf6e7c4, joint: 0xe0a63a }, // red tube, a cream ring with yellow lines, a brass ball at the elbow
    leg: { kind: 'tin', main: 0xf6e7c4, stripe: 0xd62f26, joint: 0xe0a63a }, shoe: { main: 0xd62f26, second: 0xf6e7c4, sole: 0xfdf3dc, lace: 0xffc22e, toe: 0xf6e7c4 },
    pieces: { hat: 'crest', back: 'key', face: 'moustache', print: 'stars' } },
  { // 1 دعبلة: turquoise rubber, glass
    main: 0x12b5b0, second: 0xf4fbf6, accent: 0xff7a4d, dark: 0x0d4a5c, metal: 0xffc94a, face: 0xe4f6e6, cheek: 0xff9d8a, iris: 0x1c9a62, glass: 0xbfeee0, swirl: 0x0fa36b, swirl2: 0x1e63d6,
    marbles: [0xff7a4d, 0xffc23a, 0x6b4be0, 0x25b46a],
    hand: { kind: 'rubber', back: 0x17bdb6, palm: 0x0fa6a4, tip: 0x17bdb6, cuff: 0xf4fbf6, cuff2: 0xff7a4d, joint: 0x0c8f92 }, // one glossy glove, a rolled white cuff with a coral line
    sleeve: { kind: 'rubber', main: 0x12b5b0, stripe: 0xf4fbf6, joint: 0xffc23a }, // coat sleeve, a white tape, a marble at the elbow
    leg: { kind: 'glass', main: 0xe4f6e6, stripe: 0xff7a4d, joint: 0x6b4be0 }, shoe: { main: 0xffc23a, second: 0xffe08a, sole: 0xf4fbf6, lace: 0x12b5b0, toe: 0xffd35c },
    pieces: { hat: 'hood', back: 'none', face: 'none', print: 'drops' } },
  { // 2 طيارة: tissue paper on bamboo
    main: 0xe0218a, second: 0xff8a1f, accent: 0xffd84a, dark: 0x4a1650, metal: 0xd9b26a, face: 0xfff0d6, cheek: 0xff7f9f, iris: 0x8a3fd1, stick: 0xd8ad62,
    bows: [0xffd84a, 0x24b8c9, 0xe0218a, 0xff8a1f, 0x7ac943],
    hand: { kind: 'paper', back: 0xf6ead2, palm: 0xfff3dd, tip: 0xff8a1f, cuff: 0xe0218a, cuff2: 0xffd84a, joint: 0xe3cfa4 }, // white cotton string wound round it, tape, orange finger tips
    sleeve: { kind: 'paper', main: 0xe0218a, stripe: 0xff8a1f, joint: 0xd8ad62 }, // folded paper sleeve with a fringe, bamboo under it
    leg: { kind: 'bamboo', main: 0xd8ad62, stripe: 0xe0218a, joint: 0xb88740 }, shoe: { main: 0x24b8c9, second: 0xfff0d6, sole: 0xfff0d6, lace: 0xffd84a, toe: 0xfff0d6 },
    pieces: { hat: 'kite', back: 'cape', face: 'none', print: 'suns' } },
  { // 3 صفّار: hammered copper, patina
    main: 0xd9763a, second: 0x2fa58f, accent: 0xffcf6b, dark: 0x4a2416, metal: 0xe9a24e, face: 0xe58a4b, cheek: 0xf2664a, iris: 0x0f8f86, patina: 0x3fb59c, leather: 0x7a4628,
    hand: { kind: 'copper', back: 0xd9763a, palm: 0x8a5230, tip: 0xe68b4c, cuff: 0x7a4628, cuff2: 0xffcf6b, joint: 0x2f9c88 }, // hammered shells, green in the grooves, leather palms with seams
    sleeve: { kind: 'copper', main: 0xc9662f, stripe: 0x3fb59c, joint: 0xffcf6b }, // copper rings one over the other, brass elbow
    leg: { kind: 'copper', main: 0xc9662f, stripe: 0x3fb59c, joint: 0xffcf6b }, shoe: { main: 0x7a4628, second: 0x2fa58f, sole: 0xf0dcb0, lace: 0xffcf6b, toe: 0xe9a24e },
    pieces: { hat: 'lid', back: 'none', face: 'none', print: 'arabesque' } },
  { // 4 مصراع: turned and painted wood
    main: 0x7a35c9, second: 0xf5e2b8, accent: 0xa6dc2c, dark: 0x33164f, metal: 0xc7ced8, face: 0xf0c987, cheek: 0xf08a66, iris: 0x6b3f1c, wood: 0xe3b36b, cord: 0xf3ead6,
    hand: { kind: 'wood', back: 0xe3b36b, palm: 0x7a35c9, tip: 0xe3b36b, cuff: 0xf3ead6, cuff2: 0xa6dc2c, joint: 0xc48a42 }, // turned wooden links, painted palms, cord round the wrist
    sleeve: { kind: 'cloth', main: 0x6a2bb5, stripe: 0xa6dc2c, joint: 0x5a2399 }, // hoodie sleeve, ribbed cuff
    leg: { kind: 'wood', main: 0xe3b36b, stripe: 0xa6dc2c, joint: 0xc48a42 }, shoe: { main: 0xa6dc2c, second: 0x7a35c9, sole: 0xf7f0de, lace: 0xf3ead6, toe: 0xf5e2b8 },
    pieces: { hat: 'stem', back: 'none', face: 'none', print: 'rings' } },
  { // 5 دبدوب: plush, a football shirt
    main: 0xa8683a, second: 0x0f8d92, accent: 0xffd34d, dark: 0x3b2216, metal: 0xd9d2c4, face: 0xf0d3a2, cheek: 0xf39a78, iris: 0x4a2a14, patch: 0xe06a4a, thread: 0xffe9c0,
    hand: { kind: 'plush', back: 0xa8683a, palm: 0xf0d3a2, tip: 0xa8683a, cuff: 0x0f8d92, cuff2: 0xf6f1e4, joint: 0x8a5330 }, // plush mitts, stitched pads, a darned patch
    sleeve: { kind: 'plush', main: 0xa8683a, stripe: 0x0f8d92, joint: 0x8a5330 }, // bare plush arm, the short teal sleeve only at the shoulder
    leg: { kind: 'plush', main: 0xa8683a, stripe: 0xf6f1e4, joint: 0x8a5330 }, shoe: { main: 0x1d2b4a, second: 0xffd34d, sole: 0xf6f1e4, lace: 0xf6f1e4, toe: 0x1d2b4a },
    pieces: { hat: 'none', back: 'none', face: 'button', print: 'seven' } },
];
// what a skin may ask for under `pieces`, per toy; any other word means the toy's own piece. 'plain' = without the printed pattern
export const PIECES = [
  { hat: ['crest', 'crown', 'none'], back: ['key', 'none'], face: ['moustache', 'none'], print: ['stars', 'plain'] }, { hat: ['hood', 'none'], print: ['drops', 'plain'] }, { hat: ['kite'], back: ['cape', 'none'], print: ['suns', 'plain'] },
  { hat: ['lid', 'none'], print: ['arabesque', 'plain'] }, { hat: ['stem', 'cap', 'none'], print: ['rings', 'plain'] }, { face: ['button', 'none'], print: ['seven', 'plain'] },
];
export function paletteOf(char, look = null) {
  const T = TABLE[char] || TABLE[0], P = { ...T, hand: { ...T.hand }, sleeve: { ...T.sleeve }, leg: { ...T.leg }, shoe: { ...T.shoe }, pieces: { ...T.pieces } };
  for (const [k, v] of Object.entries(look?.colors || {})) { const [a, b] = k.split('.'); if (b) { if (P[a] && typeof P[a] === 'object' && b in P[a]) P[a][b] = v; } else if (k in T && typeof T[k] !== 'object' || Array.isArray(T[k]) && Array.isArray(v) && v.length) P[k] = v; }
  for (const [k, v] of Object.entries(look?.pieces || {})) if ((PIECES[char] || PIECES[0])[k]?.includes(v)) P.pieces[k] = v; return P;
}
