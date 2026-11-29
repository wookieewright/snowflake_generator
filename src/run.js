import {candidateSeed} from './model.js';
import {closest} from './shape.js';
export const workerDefault=()=>Math.max(1,Math.min(10,globalThis.navigator?.hardwareConcurrency||4));
export function runBatch({seed,settings,count,workers,onProgress=()=>{},signal}){
 const started=performance.now(), accepted=[], pending=new Map();
 const budget=(!settings.randomize&&settings.noise===0)?1:Math.max(32,count*20);
 let assigned=0,evaluated=0,rejected=0,settled=false;
 const pool=[];
 return new Promise((resolve,reject)=>{
  const stop=(cancelled=false,error)=>{if(settled)return;settled=true;pool.forEach(w=>w.terminate());signal?.removeEventListener('abort',cancel);
   if(error){reject(error);return;}
   resolve({seed,settings:{...settings},requested:count,workers:pool.length,accepted,rejected,attempts:evaluated,attemptBudget:budget,cancelled,elapsedMs:performance.now()-started,shortfall:count-accepted.length,deterministic:!settings.randomize&&settings.noise===0});};
  const cancel=()=>stop(true); if(signal?.aborted){stop(true);return;}signal?.addEventListener('abort',cancel,{once:true});
  function assign(w){if(assigned<budget){const index=assigned++;w.postMessage({index,seed:candidateSeed(seed,index),settings});}}
  function receive(w,data){if(settled)return;if(data.error){stop(false,new Error(data.error));return;}pending.set(data.index,data);
   while(pending.has(evaluated)){
    const flake=pending.get(evaluated);pending.delete(evaluated);evaluated++;
    const match=closest(flake.signature,accepted);
    if(match.index===null||match.score<settings.near){flake.closestMatch={acceptedIndex:match.index===null?null:match.index+1,iou:match.index===null?null:match.score};flake.filename=`snowflake-${String(accepted.length+1).padStart(3,'0')}.png`;accepted.push(flake);}else rejected++;
    onProgress({accepted:accepted.length,target:count,attempts:evaluated,rejected,flake:accepted.at(-1)});
    if(settled)return;
    if(accepted.length>=count||evaluated>=budget){stop();return;}
   }
   // Bounded reorder window: don't allocate unbounded candidate data behind a slow worker.
   for(const idle of pool)if(!idle.busy&&assigned<Math.min(budget,evaluated+pool.length*2)){idle.busy=true;assign(idle);}
  }
  for(let i=0;i<Math.min(12,Math.max(1,Math.floor(workers)),budget);i++){
   const w=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});pool.push(w);
   w.onmessage=e=>{w.busy=false;receive(w,e.data);};w.onerror=e=>stop(false,new Error(e.message||'Worker failed'));
  }
  pool.forEach(w=>{w.busy=true;assign(w);});
 });
}
export function manifest(run){return {formatVersion:1,renderStyle:run.renderStyle??'classic',model:'simplified-hex-GG-v1',prng:'FNV-1a + Mulberry32',runSeed:run.seed,effectiveSettings:run.settings,workerCount:run.workers,requested:run.requested,accepted:run.accepted.length,rejected:run.rejected,attempts:run.attempts,attemptBudget:run.attemptBudget,elapsedMs:run.elapsedMs,cancelled:run.cancelled,shortfall:run.shortfall,uniqueness:'Current batch; maximum D6-normalized silhouette IoU must be below threshold',flakes:run.accepted.map(({index,seed,settings,closestMatch,filename,points})=>({candidateIndex:index,seed,effectiveSettings:settings,closestMatch,pngFilename:filename,iceCells:points.length}))};}
