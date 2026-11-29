// Axial D6 transforms, then centroid/maximum-radius normalization and binary rasterization.
export function transform(points,rotation=0,mirror=false){return points.map(([q,r])=>{if(mirror)[q,r]=[r,q];for(let k=0;k<rotation;k++)[q,r]=[-r,q+r];return [q,r];});}
const RES=80, WORDS=RES*RES/32;
export function raster(points){
 const xy=points.map(([q,r])=>[q+r/2,r*Math.sqrt(3)/2]);
 let cx=0,cy=0;for(const [x,y]of xy){cx+=x;cy+=y;}cx/=xy.length;cy/=xy.length;
 let radius=0;for(const [x,y]of xy)radius=Math.max(radius,Math.hypot(x-cx,y-cy));
 const scale=35/Math.max(1,radius),bits=new Uint32Array(WORDS);
 // Fill the hexagonal Voronoi cell of each occupied lattice point.
 for(const [x,y]of xy){const a=(x-cx)*scale+40,b=(y-cy)*scale+40,rr=scale/Math.sqrt(3);
  for(let yy=Math.max(0,Math.floor(b-rr));yy<=Math.min(79,Math.ceil(b+rr));yy++)for(let xx=Math.max(0,Math.floor(a-scale/2));xx<=Math.min(79,Math.ceil(a+scale/2));xx++){
   const dx=Math.abs(xx+.5-a),dy=Math.abs(yy+.5-b);
   if(dx<=scale/2+.35&&dy<=rr+.35&&dy+dx/Math.sqrt(3)<=rr+.35){const i=yy*RES+xx;bits[i>>>5]|=1<<(i&31);}
  }
 }
 return bits;
}
export function signature(points){return Array.from({length:12},(_,i)=>raster(transform(points,i%6,i>=6)));}
function pop(x){x-=x>>>1&0x55555555;x=(x&0x33333333)+(x>>>2&0x33333333);return ((x+(x>>>4)&0x0f0f0f0f)*0x01010101)>>>24;}
export function similarity(a,b){let best=0;for(const bits of a){let inter=0,union=0;for(let i=0;i<bits.length;i++){inter+=pop(bits[i]&b[0][i]);union+=pop(bits[i]|b[0][i]);}best=Math.max(best,union?inter/union:1);}return best;}
export function closest(sig,accepted){let score=0,index=null;for(let i=0;i<accepted.length;i++){const s=similarity(sig,accepted[i].signature);if(index===null||s>score){score=s;index=i;}}return {score,index};}
