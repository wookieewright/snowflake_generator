// Mulberry32, with FNV-1a string seeds. All random draws are candidate-local.
export function hash(s) { let h=2166136261; for(const c of String(s)) h=Math.imul(h^c.charCodeAt(0),16777619); return h>>>0; }
export function rng(seed) { let a=seed>>>0; return ()=>{ a=(a+0x6D2B79F5)>>>0; let t=Math.imul(a^(a>>>15),1|a); t^=t+Math.imul(t^(t>>>7),61|t); return ((t^(t>>>14))>>>0)/4294967296; }; }
export const defaults={grid:129,steps:650,vapor:0.55,diffusion:0.85,threshold:1.4,noise:0.12,png:768,near:0.87,randomize:true};
export function candidateSeed(seed,index){ return hash(`${seed}:${index}`); }
export function effective(base,seed){
 const p={...base}; if(!p.randomize)return p;
 const r=rng(seed^0x9e3779b9), between=(a,b)=>a+(b-a)*r();
 p.vapor=between(0.25,0.75); p.diffusion=between(0.55,1); p.threshold=between(0.8,2.4); p.steps=Math.round(base.steps*between(0.65,1.4));
 // Boundary deposition and surface relaxation are fixed per crystal, not local noise.
 p.deposition=between(0.0002,0.008); p.relaxation=between(0,0.015); return p;
}
export const directions=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
export function simulate(base,seed){
 const p=effective(base,seed), n=p.grid, mid=n>>1, len=n*n, random=rng(seed);
 let vapor=new Float32Array(len).fill(p.vapor), next=new Float32Array(len);
 const mass=new Float32Array(len), ice=new Uint8Array(len), boundary=new Uint8Array(len), offsets=[1,n,n-1,-1,-n,1-n];
 ice[mid*n+mid]=1; vapor[mid*n+mid]=0;
 for(let t=0;t<p.steps;t++){
  boundary.fill(0);
  for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
   const i=y*n+x; if(ice[i]){next[i]=0;continue;}
   let sum=0,neighbors=0; for(const d of offsets){ if(ice[i+d]){neighbors++;sum+=vapor[i];}else sum+=vapor[i+d]; }
   boundary[i]=neighbors;
   next[i]=vapor[i]+p.diffusion*(sum/6-vapor[i]);
  }
  for(let i=0;i<n;i++){next[i]=next[len-n+i]=p.vapor;next[i*n]=next[i*n+n-1]=p.vapor;}
  [vapor,next]=[next,vapor];
  // Synchronous boundary accumulation: ice from this tick affects the next tick only.
  let edge=false;
  for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
   const i=y*n+x, k=boundary[i]; if(!k||ice[i])continue;
   const fluct=p.noise ? 1+p.noise*(2*random()-1):1;
   const capture=(vapor[i]+(p.deposition??0.002))*fluct;
   mass[i]+=capture+(p.relaxation??0.005)*Math.max(0,k-2); vapor[i]=Math.max(0,vapor[i]-capture);
   if(mass[i]>=p.threshold){ice[i]=1;vapor[i]=0;if(Math.abs(x-mid)>mid-5||Math.abs(y-mid)>mid-5)edge=true;}
  }
  if(edge)break;
 }
 const points=[]; for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(ice[y*n+x])points.push([x-mid,y-mid]);
 return {points,settings:p};
}
