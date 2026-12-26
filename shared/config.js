// Room and race rules that may change. Client and server both read this.
export const CFG = {
  v: 4, // raise it when two versions of the game can no longer play in one room (2 = the war guns of 1.3, 3 = the cup and the bomb mode, 4 = the slide of the war mode); 1.2 and older send none
  maxPlayers: 6, laps: 3, lapChoices: [2, 3, 5],
  tickHz: 20, sendHz: 20,
  countdownMs: 6000,       // from "start" to the green light
  trackWaitMs: 25000,      // longest wait for phones that are still building the chosen track
  finishGraceMs: 45000,    // the others may finish this long after the winner
  resultsDelayMs: 2500,
  reconnectKeepMs: 45000,  // a dropped player keeps the seat this long
  emptyRoomMs: 120000,
};
export const COLORS = [0xff4d4d, 0xffc531, 0x3fb6ff, 0x6fce3a, 0xff9130, 0x8b5cf6]; // one per seat
// Bits 0-7 of a car's flags belong to the racing code; the server sets the others.
export const FLAG = { FINISHED: 256, OFFLINE: 512 };
