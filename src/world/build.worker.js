// Works out shapes and land away from the page. One message in per job, arrays out.
import { make } from './shapes.js';
import { land } from './fields.js';
const all = { ...make, ...land };
onmessage = e => { const { id, f, a } = e.data, r = all[f](...a); if (id === undefined) return; postMessage({ id, r }, Object.values(r).filter(ArrayBuffer.isView).map(v => v.buffer)); };
