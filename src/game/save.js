// What the hill remembers between visits. Private windows and full disks are allowed to say no.
const KEY = 'the-hill-woke-up';
let data = { best: 0, flights: 0, finished: false, muted: false, caught: false };
try { data = { ...data, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* starts fresh */ }
export const memory = data;
export function remember(change) { Object.assign(data, change); try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* carry on */ } }
