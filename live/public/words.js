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
  ['flight', 'flight', e => e.agent === 'pilot' && (/whole flight/i.test(e.text) || e.type === 'finished')], ['song', 'song', e => e.agent === 'finch' && (e.type === 'finished' || /ready to plug/i.test(e.text))], ['judges', 'judges', e => e.type === 'score'], ['dawn', 'ready', e => e.type === 'milestone' && FINAL.test(e.text)]];
export const FINAL = /\b(eye opens|final release|released|we are live|it is live|game is live|shipped)\b/i;
