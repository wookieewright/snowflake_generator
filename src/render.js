export function render(points,size=768){
 const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d');
 ctx.fillStyle='#102330';ctx.fillRect(0,0,size,size);
 const xy=points.map(([q,r])=>[q+r/2,r*Math.sqrt(3)/2]);let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const[x,y]of xy){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 const scale=size*.82/Math.max(maxX-minX+1.2,maxY-minY+1.2),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
 ctx.fillStyle='#dcf7ff';ctx.beginPath();
 for(const[x,y]of xy){for(let k=0;k<6;k++){const a=(30+k*60)*Math.PI/180,px=size/2+(x-cx+Math.cos(a)*.59)*scale,py=size/2+(y-cy+Math.sin(a)*.59)*scale;if(k===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}ctx.closePath();}ctx.fill();return c;
}
export function contactSheet(flakes){const cols=flakes.length===64?8:Math.ceil(Math.sqrt(flakes.length)),rows=Math.ceil(flakes.length/cols),cell=256,label=28,c=document.createElement('canvas');c.width=cols*cell;c.height=rows*(cell+label);const ctx=c.getContext('2d');ctx.fillStyle='#102330';ctx.fillRect(0,0,c.width,c.height);flakes.forEach((f,i)=>{const x=i%cols*cell,y=Math.floor(i/cols)*(cell+label);ctx.drawImage(render(f.points,cell),x,y);ctx.fillStyle='#93b8c8';ctx.font='13px monospace';ctx.fillText(`${String(i+1).padStart(2,'0')} · ${f.seed}`,x+16,y+cell+16);});return c;}
export const png=canvas=>new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
export function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),10000);}
