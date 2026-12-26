// On a phone's browser this page may only be the holder of the sideways game (src/app/side.js): then the game loads in the frame, not here.
if (!window.qaquoSide) import('./main.js').catch(e => { console.warn(e); window.qaquo?.fail(e instanceof SyntaxError ? 'old' : 'load'); });
