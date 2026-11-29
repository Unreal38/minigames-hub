// Makes Mini Golf Party's random holes on their own thread, so testing a hard hole never stalls the other tables.
import { parentPort } from 'node:worker_threads';
import { makeHole } from './golf.js';

parentPort.on('message', ({ key, used, diff }) => {
  let spec = null;
  try { spec = makeHole([...(used || [])], diff); } catch { spec = null; }
  parentPort.postMessage({ key, spec });
});
