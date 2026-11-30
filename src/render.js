export const renderStyles = ['classic', 'blue-ice'];
export const normalizeStyle = style => renderStyles.includes(style) ? style : 'classic';
const canvas = size => {const c=document.createElement('canvas');c.width=c.height=size;return c;};

// The same path and framing serve both finishes. Rendering never changes points.
export function renderIce(points,size=768,style='classic') {
 const mask=canvas(size),ctx=mask.getContext('2d');
 const xy=points.map(([q,r])=>[q+r/2,r*Math.sqrt(3)/2]);
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const[x,y]of xy){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 const scale=size*.82/Math.max(maxX-minX+1.2,maxY-minY+1.2),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
 ctx.fillStyle='#dcf7ff';ctx.beginPath();
 for(const[x,y]of xy){for(let k=0;k<6;k++){const a=(30+k*60)*Math.PI/180,px=size/2+(x-cx+Math.cos(a)*.59)*scale,py=size/2+(y-cy+Math.sin(a)*.59)*scale;if(k===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}ctx.closePath();}ctx.fill();
 if(normalizeStyle(style)==='classic')return mask;
 const surface=canvas(size),s=surface.getContext('2d');
 // An opaque color plane is shaded first, then masked once. This preserves the
 // original antialiased alpha exactly, including one-cell tips and side branches.
 // Keep a broad, pale face between the two directional bevel bands.
 const light=s.createLinearGradient(0,0,size,size);
 light.addColorStop(0,'#f1fbff');light.addColorStop(1,'#d8edf9');
 s.fillStyle=light;s.fillRect(0,0,size,size);
 const edge=canvas(size),e=edge.getContext('2d');
 // Opposing offsets expose the lower-right and upper-left contours. Width is
 // proportional to output size (2.8 px at 256), so bands survive gallery scaling.
 const bevel=size*.011,soften=Math.max(.35,size*.0007);
 function band(color,offset,opacity){
  e.globalCompositeOperation='source-over';e.clearRect(0,0,size,size);
  e.fillStyle=color;e.fillRect(0,0,size,size);
  e.globalCompositeOperation='destination-out';e.filter=`blur(${soften}px)`;
  e.drawImage(mask,offset,offset);e.filter='none';
  s.globalAlpha=opacity;s.drawImage(edge,0,0);
 }
 band('#438fc5',-bevel,.92); // Blue, lower-right-facing branch walls.
 band('#ffffff',bevel*.6,.98); // Near-white upper-left; rescues the finest tips.
 s.globalAlpha=1;
 s.globalCompositeOperation='destination-in';s.drawImage(mask,0,0);
 // Release temporary large buffers before another flake is rendered.
 mask.width=mask.height=edge.width=edge.height=0;
 return surface;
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
