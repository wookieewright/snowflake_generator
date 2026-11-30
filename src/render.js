import {boundaryDistance,facetPixels} from './ice-facets.js';
export const renderStyles = ['classic', 'blue-ice'];
export const normalizeStyle = style => renderStyles.includes(style) ? style : 'classic';
const canvas = size => {const c=document.createElement('canvas');c.width=c.height=size;return c;};

// The same path and framing serve both finishes. Rendering never changes points.
function iceMask(points,size){
 const mask=canvas(size),ctx=mask.getContext('2d');
 const xy=points.map(([q,r])=>[q+r/2,r*Math.sqrt(3)/2]);
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const[x,y]of xy){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 const scale=size*.82/Math.max(maxX-minX+1.2,maxY-minY+1.2),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
 ctx.fillStyle='#dcf7ff';ctx.beginPath();
 for(const[x,y]of xy){for(let k=0;k<6;k++){const a=(30+k*60)*Math.PI/180,px=size/2+(x-cx+Math.cos(a)*.59)*scale,py=size/2+(y-cy+Math.sin(a)*.59)*scale;if(k===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}ctx.closePath();}ctx.fill();
 return mask;
}
const facetCache=new WeakMap();
function facetPlane(points){
 let plane=facetCache.get(points);if(plane)return plane;
 // Fixed, bounded working resolution; reused for preview, gallery and exports.
 // This field only supplies color. Final coverage always uses the output mask.
 const resolution=384,mask=iceMask(points,resolution),m=mask.getContext('2d'),rgba=m.getImageData(0,0,resolution,resolution).data,alpha=new Uint8Array(resolution*resolution);
 for(let i=0;i<alpha.length;i++)alpha[i]=rgba[i*4+3];
 const distance=boundaryDistance(alpha,resolution);
 plane=canvas(resolution);const c=plane.getContext('2d'),image=c.createImageData(resolution,resolution);image.data.set(facetPixels(distance,resolution));c.putImageData(image,0,0);
 mask.width=mask.height=0;facetCache.set(points,plane);return plane;
}
export function renderIce(points,size=768,style='classic'){
 const mask=iceMask(points,size);if(normalizeStyle(style)==='classic')return mask;
 const surface=canvas(size),s=surface.getContext('2d');
 // An opaque faceted color field, clipped once by the original antialiased mask.
 s.drawImage(facetPlane(points),0,0,size,size);
 s.globalCompositeOperation='destination-in';s.drawImage(mask,0,0);
 mask.width=mask.height=0;return surface;
}
export function render(points,size=768,style='classic'){
 const c=canvas(size),ctx=c.getContext('2d');ctx.fillStyle='#102330';ctx.fillRect(0,0,size,size);
 const ice=renderIce(points,size,style);ctx.drawImage(ice,0,0);ice.width=ice.height=0;return c;
}
export function contactSheet(flakes,style='classic'){
 const cols=flakes.length===64?8:Math.ceil(Math.sqrt(flakes.length)),rows=Math.ceil(flakes.length/cols),cell=256,label=28,c=document.createElement('canvas');c.width=cols*cell;c.height=rows*(cell+label);const ctx=c.getContext('2d');ctx.fillStyle='#102330';ctx.fillRect(0,0,c.width,c.height);
 flakes.forEach((f,i)=>{const x=i%cols*cell,y=Math.floor(i/cols)*(cell+label),tile=render(f.points,cell,style);ctx.drawImage(tile,x,y);tile.width=tile.height=0;ctx.fillStyle='#93b8c8';ctx.font='13px monospace';ctx.fillText(`${String(i+1).padStart(2,'0')} · ${f.seed}`,x+16,y+cell+16);});return c;
}
export const png=canvas=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG encoding failed')),'image/png'));
export function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),10000);}
