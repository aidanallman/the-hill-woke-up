// Nothing at the door may wait for ever. Each wait has a limit and something else to do when it passes.
export const within = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('too slow')), ms); Promise.resolve(p).then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });
// The workshop used to go home while somebody was still drawing the meadow, and the title waited for ever.
// Now it stays until every job is handed in, and if a worker goes quiet the page does that work itself.
export function mindWorkshop(f, beat = () => {}, quiet = 7000) {
  if (!f || !f.out || !f._end) return; const end = f._end.bind(f); f._end = () => { if (f.out.size || f.queue.length) setTimeout(() => f._end(), 40); else end(); };
  let last = '', since = performance.now(), over = false; f.done.then(() => { over = true; });
  const look = () => { if (over && !f.out.size && !f.queue.length) return; const now = performance.now(), key = [...f.out.keys()].join() + '/' + f.queue.length; if (key !== last || !f.out.size) { if (key !== last) beat(); last = key; since = now; } else if (now - since > quiet) { console.info('a worker went quiet, carrying on without it'); f._alone(); return; } setTimeout(look, 500); }; setTimeout(look, 500);
}
