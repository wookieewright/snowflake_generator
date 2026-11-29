import{installWorkers}from'./worker-adapter.js';import{runBatch,manifest}from'../src/run.js';import{defaults}from'../src/model.js';import{writeFileSync}from'node:fs';import{similarity}from'../src/shape.js';
installWorkers();const r=await runBatch({seed:'winter-garden-2026',settings:defaults,count:64,workers:8});
let best={iou:0,pair:null};for(let i=0;i<r.accepted.length;i++)for(let j=0;j<i;j++){const s=similarity(r.accepted[i].signature,r.accepted[j].signature);if(s>best.iou)best={iou:s,pair:[j+1,i+1]};}
const m={...manifest(r),closestAcceptedPair:best};writeFileSync('examples/manifest.json',JSON.stringify(m,null,2));writeFileSync('examples/masks.json',JSON.stringify(r.accepted.map(({points,index,seed})=>({points,index,seed}))));
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2272"><rect width="2048" height="2272" fill="#102330"/>';
for(let i=0;i<r.accepted.length;i++){
 const f=r.accepted[i],xy=f.points.map(([q,r])=>[q+r/2,r*Math.sqrt(3)/2]),xs=xy.map(p=>p[0]),ys=xy.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),s=256*.82/Math.max(maxX-minX+1.2,maxY-minY+1.2),cx=(minX+maxX)/2,cy=(minY+maxY)/2,ox=i%8*256+128,oy=Math.floor(i/8)*284+128;
 svg+='<path fill="#dcf7ff" d="';for(const[x,y]of xy){for(let k=0;k<6;k++){const a=(30+k*60)*Math.PI/180;svg+=`${k?'L':'M'}${(ox+(x-cx+Math.cos(a)*.59)*s).toFixed(2)},${(oy+(y-cy+Math.sin(a)*.59)*s).toFixed(2)}`;}svg+='Z';}svg+='"/>';
 svg+=`<text x="${i%8*256+16}" y="${Math.floor(i/8)*284+272}" fill="#93b8c8" font-family="monospace" font-size="13">${String(i+1).padStart(2,'0')} · ${f.seed}</text>`;
}
writeFileSync('examples/contact-sheet.svg',svg+'</svg>');console.log(JSON.stringify({accepted:r.accepted.length,attempts:r.attempts,rejected:r.rejected,elapsedMs:r.elapsedMs,closestAcceptedPair:best}));if(r.accepted.length!==64)process.exitCode=1;
