// Turns what really happens into words a child knows. File names decide the subject and are never shown.
const SUBJECT = [[/wing/, 'the wings'], [/eye/, 'the big eye'], [/drifter|net/, 'parachutes'], [/slide|sheep/, 'the slippery sheep'], [/geese|critter/, 'the birds'], [/figure|cast/, 'the villagers'], [/village|building|house|clay/, 'little houses'], [/meadow|field/, 'the meadow'], [/cloud|puff/, 'clouds'], [/needle/, 'stone towers'], [/storm/, 'the storm'], [/herd/, 'the flying hills'], [/home|land/, 'the way home'],
  [/world|look|foundry|band|route|course|effect/, 'the sky'], [/audio|score|sound|instrument|foley|noise|offline|wav|harmony|render|hits/, 'the song'], [/dragon|rig|flight|bank|pose|performance|material|sculpt|life|load/, 'the dragon'], [/prove|pad|check|coldload|autoplay|player|sweep|session|proof|finding|guard/, 'the brakes'], [/camera/, 'the view'], [/lesson/, 'the first lesson'], [/title|word|ui|hand|glyph|card/, 'the words'], [/game|run|plan|input|moment|save|redesign|main|index/, 'the ride'], [/night|stage|scene|props|collector|server|clip|bake|browser/, 'this window']];
const OWN = { sculptor: 'the dragon', painter: 'the sky', carpenter: 'little houses', musician: 'the song', window: 'this window', pilot: 'the ride', tester: 'the brakes', trailer: 'the film', publisher: 'the post', letterer: 'the words', helper: 'this' };
const DO = { sculptor: 'carving', painter: 'painting', carpenter: 'building', musician: 'writing', window: 'building', pilot: 'fixing', tester: 'fixing', trailer: 'cutting', publisher: 'packing', letterer: 'drawing', helper: 'mending' };
const FITS = { sculptor: /dragon|wing|eye/, painter: /sky|cloud|meadow|tower|storm|hills|home/, carpenter: /house|sheep|parachute|villager|bird/, musician: /song/, window: /window|words/, pilot: /ride|view|lesson|words|way home/, tester: /brakes|ride/ };
export function doing(role, kind, file) {
  let s = file && (SUBJECT.find(q => q[0].test(String(file).toLowerCase())) || [])[1]; const own = OWN[role] || OWN.helper; if (!s || FITS[role] && kind !== 'read' && !FITS[role].test(s)) s = own;
  switch (kind) { case 'edit': return (DO[role] || DO.helper) + ' ' + s; case 'read': return 'reading about ' + s; case 'run': return role === 'musician' ? 'playing ' + s : 'testing ' + s; case 'look': return role === 'musician' ? 'listening to ' + s : 'looking at ' + s; case 'think': return 'thinking about ' + s; } return '';
}
// A bubble is one short plain sentence or nothing at all.
const JARGON = /\b(screen|rule|redesign|degrees|costs?|height is|tiers?|triangles?|commit\w*|calls?|import|reset|loads?|loading|pixels?|px|ids?|tests?|brief|flag|browser|bots?|build|kb|mb|fps|worker|frames?|cap|kept|merged?|proof|page|input|keyboard|notes|findings|lab|stand-in|render\w*|parked|corridor|collision|geometry|crater|skirt|x \d|z -?\d)\b|\(\)|\d{3,}|\d+k\b|\d \.\.|\d,/i;
export function short(text, max = 58) {
  let t = String(text || '').trim(); const cuts = [t, ...(t.match(/^.+?[.!?](?=\s)/) || []), ...(t.match(/^[^:]{12,}(?=:)/) || []), ...(t.match(/^[^,;]{16,}(?=[,;])/) || [])];
  for (const c of cuts) { const s = c.trim().replace(/[.,;:]$/, ''); if (s.length <= max && !JARGON.test(s)) return s; } return null;
}
// The night in eight pictures. Each one is lit by something that really happened.
export const STEPS = [
  ['egg', 'egg', e => e.agent === 'director'], ['dragon', 'dragon', e => e.agent === 'alder' && e.type === 'finished'], ['village', 'village', e => e.agent === 'bramble' && (e.type === 'finished' || e.type === 'milestone')], ['sky', 'sky', e => e.agent === 'lark' && e.type === 'finished'],
  ['flight', 'flight', e => e.agent === 'pilot' && (/whole flight/i.test(e.text) || e.type === 'finished')], ['song', 'song', e => e.agent === 'finch' && (e.type === 'finished' || /ready to plug/i.test(e.text))], ['judges', 'judges', e => e.type === 'score'], ['dawn', 'ready', e => e.type === 'milestone' && (OUT.test(e.text) || FINAL.test(e.text))]];
// the first time anybody could play it lights the last lantern. The final release makes it blaze, and the eye opens
export const OUT = /\bout in the world\b/i, FINAL = /\bfinal release\b/i;
// said once, on a plank at the animal's feet
export const JOB = { director: 'Director runs the studio', alder: 'Alder makes the dragon', lark: 'Lark paints the sky', bramble: 'Bramble builds the village', finch: 'Finch makes the music', pilot: 'Pilot makes it fly', pipkin: 'Pipkin tests everything', wren: 'Wren draws this window' };
// ---- one page of the storybook per real event: who made what, in plain words.
// [who, words in the log line, the caption, what stands beside the animal, how much it matters (3 always makes the short film)]
const TELL = [
  ['director', /^Set the brief/, 'Director has a plan: a hill, a village, one enormous eye', 'plan', 3],
  ['wren', /Drew the lettering/, 'Wren drew these letters by hand', 'letters', 1],
  ['alder', /^The dragon flies: slow/, 'Alder taught a dragon to fly', 'rough', 3],
  ['lark', /First sunrise/, 'Lark hung the first sunrise', 'sun', 2.5],
  ['finch', /Built the instruments/, 'Finch built the instruments', 'organ', 2],
  ['lark', /Needles stand/, 'Lark raised a slalom of mossy towers', 'tower', 1],
  ['pilot', /First whole flight/, 'Pilot flew it end to end with cardboard sheep', 'cardboard', 1],
  ['alder', /dragon has a face/, 'Alder gave the dragon a face', 'face', 1],
  ['bramble', /riding the real dragon/, 'Bramble built a village on the dragon', 'village', 3],
  ['alder', /^The eye: moss/, 'Alder made the enormous eye', 'eye', 2],
  ['bramble', /the slide, the parachutes/, 'Bramble packed forty villagers aboard', 'sheep', 1],
  ['lark', /storm bites/, 'Lark let a storm loose', 'storm', 2],
  ['pilot', /Kevin slides/, 'Pilot taught the whole game with one sheep', 'sheep', 1],
  ['finch', /ready to plug/, 'Finch handed over the music', 'organ', 1],
  ['wren', /has lyre horns/, 'Wren gave the sleeping hill its horns', 'face', 1],
  ['pilot', /Whole run plays/, 'Pilot made it a game you can win or lose', 'village', 1],
  ['bramble', /under red parachutes/, 'Bramble put the sheep under red parachutes', 'umbrella', 1],
  ['pipkin', /Play pad is ready/, 'Pipkin built a pad so the judges can play', 'pad', 1],
  ['director', /^The judges are right/, 'Director tore up the plan', 'torn', 3],
  ['pilot', /new middle plays/, 'Pilot rebuilt the middle of the game', 'rebuilt', 3],
  ['pilot', /recorded hands now lose/, 'At last the judges can lose the game', 'lost', 2],
  ['bramble', /pop like popcorn/, 'Bramble made the neighbours pop like popcorn', 'popcorn', 2],
  ['lark', /^Stone field/, 'Lark filled the way with rocks and thunder', 'rocks', 2],
  ['lark', /they have real houses/, 'Lark gave the other dragons real houses', 'house', 1],
  ['wren', /sheep mind the empty/, 'Wren put the sheep in charge of the workshops', 'sheep', 1],
  ['director', /out in the world/, 'The hill is out in the world: anyone can play it', 'world', 3],
  ['pilot', /^First thing you see is the real hill/, 'Pilot put the real hill on the front page', 'village', 1],
  ['pipkin', /inside of the dragon for a second/, 'Pipkin saw the inside of the dragon', 'inside', 1],
  ['director', /^For half a second after loading/, 'The hill burst all over the window', 'burst', 3, 'Time was running backwards. It stopped doing that'],
  ['pipkin', /^Broken connections/, 'Pipkin cut the connection and it still opened', 'pad', 1],
  ['pilot', /told to hold on/, 'Pilot told the sheep to hold on', 'sheep', 2],
  ['lark', /Clouds are whole/, 'Lark closed the square hole in the storm', 'hole', 3],
  ['pipkin', /catches the title burst/, 'Pipkin opened the page ten times, and ten times it was fine', 'pad', 1],
  ['pilot', /^You can aim a catch/, 'Pilot put a gold patch where falling friends land', 'umbrella', 1],
  ['lark', /never lose sight of the sheep/, 'Lark cleared the weather, so you never lose sight of the sheep', 'storm', 1],
  ['wren', /^Every page of the night/, 'Wren turned the night into a picture book', 'letters', 1],
  ['pilot', /^If you duck/, 'Pilot fixed the bridge: if you duck, you get under it', 'tower', 1],
  ['alder', /^The trailer is whole/, 'Alder finished the trailer', 'camera', 2],
  ['pilot', /wakes with clear eyes/, 'Pilot gave the dragon clear eyes on every flight', 'eye', 1]];
export const OPINION = /judg|score|out of (10|ten)|\d\s*\/\s*10|critic|panel|verdict/i;
const TWICE = /pass|proof|\d/i;
// null when the line has nothing a stranger would understand
export function tell(e, prop) {
  if (!e.type || e.type === 'score') return null; const t = e.text || '', Who = e.agent[0].toUpperCase() + e.agent.slice(1);
  if (e.type === 'milestone' && FINAL.test(t)) return { cap: 'The game is finished, and the hill wakes up', prop: 'final', w: 9 };
  const r = TELL.find(q => q[0] === e.agent && q[1].test(t)); if (r) return { cap: r[2], prop: r[3], w: r[4], quote: r[3] === 'torn' ? (/^[^.]+/.exec(t) || [])[0] : r[5] || null };
  if (e.type !== 'finished' && e.type !== 'milestone') return null; const s = short(t, 46); return s && !TWICE.test(s) && !OPINION.test(s) ? { cap: Who + ': ' + s, prop: prop || 'sign', w: 1, plain: true } : null;
}
// The judges sit down together: three quarters of an hour without a score and the next one starts a new round.
const PAUSE = 45 * 6e4;
// Judges come by the cartload: the first scores of a round make one page, and the numbers on it are the real ones.
export function rounds(events) {
  const out = []; let k = -1, before = -1e15; for (const e of events) { const m = e.type === 'score' && /\bjudge\s+([^\s:,]+)[^:]*:\s*(\d+(?:\.\d+)?)/i.exec(e.text || ''); if (!m) continue; if (e.t - before > PAUSE) k++; before = e.t; e.round = k; const r = out[k] ||= { k, first: e, e, nums: [], names: [] }; if (e.t - r.first.t < 60000) { r.nums.push(+m[2]); r.names.push(m[1].toLowerCase()); r.e = e; } }
  const N = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  return out.map(r => { const n = r.nums.length, avg = (r.nums.reduce((a, b) => a + b, 0) / n).toFixed(1); return { e: r.e, page: { prop: 'cart', w: n < 3 ? 1 : r.k && r.k < out.length - 1 ? 2 : 3, k: r.k, nums: r.nums, names: r.names, cap: (r.k ? 'The judges come back: ' : `The first ${N[n] || n} judges say: `) + avg + ' out of 10', safe: r.k ? 'The judges come back for another ride' : 'The first judges arrive by snail cart' } }; });
}
