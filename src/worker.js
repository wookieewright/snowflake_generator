import {simulate} from './model.js';
import {signature} from './shape.js';
self.onmessage=({data:{index,seed,settings}})=>{try {const flake=simulate(settings,seed);self.postMessage({index,seed,...flake,signature:signature(flake.points)});}catch(e){self.postMessage({error:e.message,index});}};
