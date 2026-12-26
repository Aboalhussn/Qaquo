// The phone's back button, only in the Android app. window.qaquoBack() is true when the page did something with it; false sends the app away.
// In a race or a war it is the same as Escape, which opens and closes the pause menu.
export function createBack({ net, lobby, scan, state, quitRace, quitWar, cups }) {
  const escape = () => { const e = new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return e.defaultPrevented; };
  window.qaquoBack = () => {
    const { up, where, race, war, warOn } = state(); if (!up) return false;
    if (scan()?.isOpen) scan().close();
    else if (lobby.asking) lobby.stay();
    else if (cups.shown) { if (!cups.back()) lobby.askLeave(); }
    else if (race?.online || (warOn && war?.state)) escape();
    else if (where === 'shop') escape(); // the skin shop or one's own skins: one step back, or out of it (main.js knows where to: the menu, the pages alone, the friends' room)
    else if (where === 'race') { if (!escape()) quitRace(); } // its first menu and its results do not listen to Escape
    else if (where === 'war') quitWar(); // still loading, or the results
    else if (where === 'solo') { document.activeElement?.blur?.(); escape(); } // solo.js: one step back
    else if (lobby.back()) { /* from the room to its rules, or from the friends' page to the first screen */ }
    else if (net.room) lobby.askLeave();
    else return false;
    return true;
  };
}
