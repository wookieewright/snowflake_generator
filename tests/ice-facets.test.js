import{test}from'node:test';import assert from'node:assert/strict';import{boundaryDistance,facetPixels,icePalette}from'../src/ice-facets.js';
test('separable distance field agrees with brute-force Euclidean distances on a branched mask with a hole',()=>{
 const w=23,h=19,a=new Uint8Array(w*h);
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++)if((x>8&&x<15)||(y>6&&y<11))a[y*w+x]=255;
 a[8*w+11]=0;
 const d=boundaryDistance(a,w,h),outside=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!a[y*w+x])outside.push([x,y]);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const expected=Math.min(...outside.map(([xx,yy])=>Math.hypot(x-xx,y-yy)));assert.ok(Math.abs(d[y*w+x]-expected)<1e-5);}
});
test('empty field stays at zero; facet plane is opaque and has blue/lit faces rather than a white interior',()=>{
 const w=64,a=new Uint8Array(w*w);assert.ok(boundaryDistance(a,w).every(v=>v===0));
 for(let y=3;y<61;y++)for(let x=14;x<50;x++)a[y*w+x]=255;
 const p=facetPixels(boundaryDistance(a,w),w),left=(32*w+19)*4,right=(32*w+44)*4;
 assert.ok(p[left]>p[right]+20,'opposing slopes must produce visibly distinct faces');
 assert.ok(p[right+2]-p[right]>45,'shadow face must stay blue');
 for(let i=3;i<p.length;i+=4)assert.equal(p[i],255);
 assert.deepEqual(icePalette.blue,[149,199,236]);assert.deepEqual(icePalette.light,[175,227,255]);
});
