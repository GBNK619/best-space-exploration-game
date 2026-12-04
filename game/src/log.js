// The discovery log: every survey result, harvest and alien answer,
// newest first, capped so the panel never overflows the screen.
export function createLog() {
  return { entries: [] };
}

export function addLogEntry(log, text) {
  log.entries.unshift(text);
  if (log.entries.length > 40) log.entries.length = 40;
}

export function logEntries(log, count) {
  return log.entries.slice(0, count);
}
