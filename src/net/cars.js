import { both, words } from '../lang/index.js';
// The vehicle behind each lobby colour, in the order of COLORS. The names are those of src/race/karts (test/cars.test.mjs compares them).
export const CARS = words(() => [{ id: 'sagr', name: both('صقر', 'Sagr') }, { id: 'zarafa', name: both('نومية', 'Noomiya') }, { id: 'fil', name: both('طنطل', 'Tantal') }, { id: 'tuktuk', name: both('رعد', 'Raad') }, { id: 'jamal', name: both('هونها', 'Hawwinha') }, { id: 'antar', name: both('شوارب', 'Shwarib') }]);
