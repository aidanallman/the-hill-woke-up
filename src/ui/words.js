// Every sentence the game says. Plain spoken, small, and fond of the sheep.
const pick = (list, seed) => list[Math.abs(seed | 0) % list.length];
const OVER = {
  sheep: ['{n} is over the side', '{n} has become weather', '{n} is a cloud now', 'There goes {n}', '{n} let go', '{n} took the short way down'],
  villager: ['{n} is over the side', '{n} has gone to see the view', '{n} left by umbrella', '{n} was mid sentence', 'There goes {n}'],
  cart: ['{n} left without a driver', '{n} has rolled away', 'There goes {n}'],
  cow: ['{n} is airborne', 'That was {n}. That was the cow', '{n} looked quite calm about it'],
  bell: ['{n} has rung off', 'There goes the bell'],
  chimney: ['{n} came loose', 'There goes {n}, still smoking'],
  other: ['{n} is over the side', 'There goes {n}'],
};
const BACK = {
  sheep: ['{n} is back, and unbearable about it', '{n} is back and wants a word', '{n} bounced', '{n} is home. Mostly fluff', '{n} would like to go again', '{n} is back in time for grass'],
  villager: ['{n} is back, and unbearable about it', '{n} is home and telling everybody', '{n} landed on both feet, eventually', '{n} says the view was lovely', '{n} is back for the washing'],
  cart: ['{n} parked itself', '{n} is back on its wheels'],
  cow: ['{n} is back. The hill felt that', '{n} landed and carried on chewing'],
  bell: ['{n} is back in tune'],
  chimney: ['{n} is back and still lit'],
  other: ['{n} is back, and unbearable about it', '{n} is home'],
};
const NEW = ['{n} is staying for tea', '{n} has moved in', '{n} never asked, just landed', '{n} lives here now', '{n} says thank you, and is there cake'];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const fill = (s, n) => cap(s.replaceAll('{n}', (_, i) => i ? n.replace(/^The /, 'the ') : n));
const where = x => x < -0.22 ? 'on the left' : x > 0.22 ? 'on the right' : 'dead ahead';
// what hit us, said out loud, so a falling number always has a reason
export const HIT = { tower: 'Oof! Rock', arch: 'Bonk! Low bridge', geese: 'Honk! Geese', cell: 'Zap!', dragon: 'Oof! Big neighbour', wash: 'Whoosh!' };
export const tell = { last: n => 'Last chance! Catch ' + n.replace(/^The /, 'the ') + ' and the flight goes on', goal: 'Get at least ten of them to the lighthouse by the sea', low: n => n > 10 ? `Careful, only ${n - 10} to spare! Fetch somebody` : 'Nobody to spare now! Fetch somebody', doze: 'The hill is nodding off! Steer it', tea: 'Lean too far and the tea spills.|So do they.', land: 'They land here', bell: (n, i) => (n === 1 ? 'One more rings ' : n + ' more ring ') + ['a bell', 'the second bell', 'the third bell'][i] + ' at the lighthouse', duck: ['Lovely duck!', 'Free shower!'], rock: 'Rock ahead! The umbrellas know the way round', hold: n => 'Hold on, ' + n.replace(/^The /, 'the ') + '!', under: n => 'Fly under ' + n.replace(/^The /, 'the '), lean: side => side > 0 ? 'Lean left' : 'Lean right', geese: 'Geese. They will not move', cell: 'Mind the dark ones', gust: side => side > 0 ? 'Big gust from the left' : 'Big gust from the right', arch: 'Updraft. Mind your head', wash: 'Somebody enormous is overtaking', bolt: 'That was close', cart: n => fill('{n} is loose', n), flock: x => 'A stray flock, ' + where(x), stray: x => 'Somebody adrift, ' + where(x) };
export const say = {
  over: (e, i) => fill(pick(OVER[e.kind] || OVER.other, i), e.name),
  back: (e, i) => fill(pick(e.stranger ? NEW : (BACK[e.kind] || BACK.other), i), e.name),
};
export function verdict({ aboard, start, lost, won, rough = 0, row = 0 }) {
  if (!won) return 'The hill went back to sleep.';
  if (!lost.length) return aboard > start ? 'Everybody, and then some. Somebody find more chairs.' : 'Every last one of them. Even Kevin.';
  if (aboard >= 50) return 'More aboard than ever lived here. The kettle is not big enough.';
  if (aboard >= start) return 'A full hill. The tea is still warm.';
  if (rough > 0.5) return 'Home. The landing will be discussed.';
  if (aboard >= 30) return row >= 8 ? 'You picked them like apples.' : 'Most of the village is here. The rest have umbrellas.';
  if (aboard >= 20) return 'A brisk sort of flight. The chapel would like a word.';
  return 'You brought the hill home. Some of the village, too.';
}
// one thing to try differently, from what actually happened
export function advice({ hits = [], fell = 0, knocked = 0, caught = 0, rough = 0, near = 0, aboard = 0, ducked = true }) {
  const n = k => hits.filter(h => h === k).length, top = [['tower', n('tower')], ['geese', n('geese')], ['cell', n('cell')], ['arch', ducked ? n('arch') : 0], ['dragon', n('dragon')]].sort((a, b) => b[1] - a[1])[0], slid = fell - knocked;
  if (slid > 9 && slid > knocked) return 'Next time, lean less and lean sooner'; if (top[1] > 1) return 'Next time, ' + { tower: 'start round the rocks while they are far', geese: 'go round the geese early', cell: 'keep clear of the dark clouds', arch: 'duck before the arch', dragon: 'give the big dragons room' }[top[0]];
  if (rough > 0.4) return 'Next time, level off before the beach'; if (caught < 12) return 'Next time, go and fetch the ones waving'; if (slid > 4) return 'Next time, lean less and lean sooner'; return near < 4 ? 'Next time, cut it closer. They cheer' : aboard > 49 ? 'Next time, all fifty six' : 'Next time, bring everybody';
}
export const BELLS = [10, 35, 50]; // how many it takes to ring one bell, two, three
export const FAR = { meadow: 'Barely off the ground', clouds: 'Got as far as the clouds', needles: 'Got as far as the tall stones', weather: 'Got as far as the storm', herd: 'Got as far as the big dragons', home: 'So close to the lighthouse!' };
export const HINT = { lean: { touch: 'Slide your finger to lean', mouse: 'Move the mouse to lean', keys: 'Arrow keys to lean' }, other: 'Now the other way', duck: { touch: 'Duck! Slide down', mouse: 'Duck! Mouse down', keys: 'Duck! Down key' } };
export const WORDS = {
  poke: 'Poke the hill', level: 'Nearly home. Keep it level', paused: 'Paused', pausedLine: 'The tea is going cold', on: 'Carry on', again: 'Fly again', restart: 'Start over', wander: 'Keep flying', share: 'Share', save: 'Save the card', copied: 'Copied', lost: 'The hill went back to sleep', wake: 'Wake it again', soundOn: 'Sound is on', soundOff: 'Sound is off', aboard: 'aboard', land: 'Head home',
};
