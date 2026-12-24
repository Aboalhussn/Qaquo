// The paint that arrives before the arena has loaded, so nothing is missing from the sheet. Made once per net; createPaint reads net.inkLog.
export function keepInk(net) {
  const log = net.inkLog = { list: [], live: false, take() { const l = log.list; log.list = []; return l; } };
  const clear = () => { log.list = []; };
  net.on('start', clear); net.on('joined', clear); net.on('left', clear); net.on('results', clear);
  net.on('sheet', b => { if (!log.live) log.list = [{ sheet: b }]; }); net.on('ink', d => { if (!log.live) log.list.push({ ink: d.slice() }); });
  return log;
}
