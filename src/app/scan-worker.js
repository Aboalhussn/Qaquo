// Reads the QR off the main thread. In: {data, w, h}. Out: its text or null
import jsQR from './vendor/jsqr.js';
onmessage = ({ data: { data, w, h } }) => { let text = null; try { text = jsQR(new Uint8ClampedArray(data), w, h, { inversionAttempts: 'dontInvert' })?.data || null; } catch { /* a broken picture: the next one */ } postMessage(text); };
