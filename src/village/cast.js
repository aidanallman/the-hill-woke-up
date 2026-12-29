// Who is aboard, who is drifting about out there, and what each of them is like.
// kind decides how they slide. look decides how they are built.
export const SHEEP = [
  { name: 'Doris', line: 'Runs the flock. Nobody remembers voting.' },
  { name: 'Old Mabel', line: 'Nineteen. Has seen worse.', look: 'old' },
  { name: 'Button', line: 'Three weeks old and already late.', look: 'lamb' },
  { name: 'Quiet Colin', line: 'Has never once been surprised.', look: 'calm' },
  { name: 'Bramwell', line: 'Follows whoever left first.', look: 'black' },
  { name: 'Hazel', line: 'Chews things over, twice.' },
  { name: 'Lord Fluffington', line: 'Inherited the good grass.', look: 'grand' },
  { name: 'Pudding', line: 'Heavier than she looks, she says.', look: 'round' },
  { name: 'Agnes', line: 'Afraid of heights. Nobody asked.', look: 'black' },
  { name: 'Kevin', line: 'Just Kevin.' },
  { name: 'Marmalade', line: 'Got into the paint once.', look: 'ginger' },
  { name: 'Nettie', line: 'Will tell the vicar about this.' },
  { name: 'Turnip', line: 'Named after his best day.' },
  { name: 'Flo', line: 'Has a cousin who is a cloud.' },
  { name: 'Mister Socks', line: 'Four white feet and one opinion.', look: 'black' },
  { name: 'Dumpling', line: 'Sleeps through everything but lunch.', look: 'round' },
  { name: 'Ivy', line: 'Clings to things.' },
  { name: 'Bernard', line: 'Practising his brave face.' },
  { name: 'Clementine', line: 'Counts people to fall asleep.' },
  { name: 'Moth', line: 'Ate a jumper. Felt odd about it.', look: 'grey' },
  { name: 'Peggy', line: 'Leans the other way, on principle.' },
  { name: 'Wilf', line: 'Would like it noted that he said so.', look: 'black' },
];
export const PEOPLE = [
  { name: 'Dot Crumb', line: 'The baker. That cake is for Saturday.', look: 'baker', chute: 'gingham' },
  { name: 'Reverend Moss', line: 'Has been asking for a sign. Oh dear.', look: 'vicar', chute: 'black' },
  { name: 'Pip Nettle', line: 'A twin. The quiet one, says Pip.', look: 'pip', chute: 'leaf' },
  { name: 'Pop Nettle', line: 'The other twin. It was his idea.', look: 'pop', chute: 'leaf' },
  { name: 'Mister Tubbs', line: 'Has been getting out of the bath since Tuesday.', look: 'bath', kind: 'bath', chute: 'curtain' },
  { name: 'Hettie Vale', line: 'Wedding is at noon. Dress works in all weathers.', look: 'bride', chute: 'dress' },
  { name: 'Mrs Flannel', line: 'Those are clean sheets, thank you.', look: 'washer', chute: 'bloomers' },
  { name: 'Wick', line: 'The shepherd. Can count to twenty one.', look: 'shepherd', chute: 'green' },
  { name: 'Mayor Plum', line: 'Is taking full credit for the view.', look: 'mayor', chute: 'gold' },
];
export const THINGS = [
  { name: 'Duchess', line: 'A cow. Will move when she is ready.', kind: 'cow' },
  { name: 'Biscuit', line: 'Good dog. The best one. Busy.', kind: 'dog' },
  { name: 'Hamlet', line: 'A pig. Thinks this is a ride.', kind: 'pig' },
  { name: 'The turnip cart', line: 'One good wheel and a lot of confidence.', kind: 'cart', look: 'veg' },
  { name: 'The hay cart', line: 'Smells of summer. Brakes sold separately.', kind: 'cart', look: 'hay' },
  { name: 'The piano', line: 'Delivery was meant to be the easy part.', kind: 'piano' },
  { name: 'Big Norah', line: 'The chapel bell. Loud, but she means well.', kind: 'bell' },
  { name: "Dot's chimney", line: 'Smells of buns.', kind: 'chimney', look: 'bakery' },
  { name: "The Nettles' chimney", line: 'Has been about to fall off for forty years.', kind: 'chimney', look: 'nettle' },
];
// Out there already, minding their own business. Two of each so a long flight never runs dry.
export const STRANGERS = {
  goat: [{ name: 'Gerald', line: 'A goat on a balloon. Will not discuss it.' }, { name: 'Philippa', line: 'Another goat, another balloon.' }],
  postman: [{ name: 'Mister Penny', line: 'Second class post, first class umbrella.' }, { name: 'Nell Franks', line: 'Neither wind nor rain, she said.' }],
  cloudsheep: [{ name: 'Nod', line: 'Asleep on a cloud. Do not wake.' }, { name: 'Dilys', line: 'Dreaming about a hill that flies.' }],
  granny: [{ name: 'Granny Osk', line: 'One more row, then she will look down.' }, { name: 'Great Aunt Bea', line: 'Knitting something very long.' }],
  boat: [{ name: 'Captain Hobb', line: 'Rowing home. Has missed the sea.' }, { name: 'Mrs Teal', line: 'The tide went out. So did she.' }],
  hens: [{ name: 'The Misses Peck', line: 'Three hens, one kite, no plan.' }, { name: 'The Other Misses Peck', line: 'They heard it was good up here.' }],
  bed: [{ name: 'Little Tom', line: 'Told to go straight to bed. Did.' }, { name: 'Wren', line: 'Five more minutes.' }],
  cat: [{ name: 'Admiral Whisker', line: 'A cat in a picnic basket. The ham is gone.' }, { name: 'Soot', line: 'Meant to do that.' }],
};
// Who leaves when the hill gets up, in three volleys. The rest hold on to something.
export const VOLLEYS = [
  ['Mayor Plum', 'Pudding', 'Hazel', 'Button', 'Flo'],
  ['Hettie Vale', 'Mister Tubbs', 'Doris', 'Moth', 'Lord Fluffington'],
  ['The piano', 'Duchess', 'Pip Nettle', 'Pop Nettle', 'Clementine', 'Marmalade'],
];
export const STRANGER_KINDS = Object.keys(STRANGERS);
