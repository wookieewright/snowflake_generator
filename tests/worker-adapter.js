import {Worker as NodeWorker} from 'node:worker_threads';
// Execute the real browser worker module under Node's worker_threads transport.
export function installWorkers(){globalThis.Worker=class {constructor(){const env={...process.env};delete env.NODE_TEST_CONTEXT;this.w=new NodeWorker(new URL('./node-worker.js',import.meta.url),{env});this.w.on('message',data=>this.onmessage?.({data}));this.w.on('error',e=>this.onerror?.(e));}postMessage(data){this.w.postMessage(data);}terminate(){this.w.terminate();}};}
