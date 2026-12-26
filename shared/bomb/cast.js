// The people of the bomb mode: old toys of the Baghdad alleys that came alive. Only toys can hold a bomb and laugh about it.
// Names and ids here (the server reads this too); bodies in src/bomb/cast/, hands of the first person in src/bomb/view/.
export const TOYS = [
  { id: 0, key: 'zumbalak', name: 'زمبلك' },  // the wind-up tin runner
  { id: 1, key: 'dabula', name: 'دعبلة' },    // the marble girl
  { id: 2, key: 'tayara', name: 'طيارة' },    // the paper kite girl
  { id: 3, key: 'safar', name: 'صفّار' },      // the coppersmith's toy
  { id: 4, key: 'musraa', name: 'مصراع' },    // the wooden spinning top
  { id: 5, key: 'dabdub', name: 'دبدوب' },    // the patched bear
];
export const okToy = c => Number.isInteger(c) && c >= 0 && c < TOYS.length;
// The name of the mode, for every screen. One place only.
export const MODE_NAME = { name: 'الفتيلة', line: 'خلّصها من إيدك قبل الدقيقة' };
