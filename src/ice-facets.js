// Rendering-only height field. Exact squared Euclidean distance transform,
// separable lower envelopes of parabolas (Felzenszwalb/Huttenlocher), O(w*h).
export function boundaryDistance(alpha,width,height=width){
 const area=width*height,field=new Float32Array(area),line=new Float32Array(Math.max(width,height)),out=new Float32Array(line.length),sites=new Int32Array(line.length),cuts=new Float32Array(line.length+1),far=width*width+height*height;
 function transform(n){
  let k=0;sites[0]=0;cuts[0]=-Infinity;cuts[1]=Infinity;
  for(let q=1;q<n;q++){
   let p=sites[k],s=((line[q]+q*q)-(line[p]+p*p))/(2*(q-p));
   while(s<=cuts[k]){k--;p=sites[k];s=((line[q]+q*q)-(line[p]+p*p))/(2*(q-p));}
   sites[++k]=q;cuts[k]=s;cuts[k+1]=Infinity;
  }
  k=0;for(let q=0;q<n;q++){while(cuts[k+1]<q)k++;const d=q-sites[k];out[q]=d*d+line[sites[k]];}
 }
 for(let x=0;x<width;x++){
  for(let y=0;y<height;y++)line[y]=alpha[y*width+x]>=128?far:0;
  transform(height);for(let y=0;y<height;y++)field[y*width+x]=out[y];
 }
 for(let y=0;y<height;y++){
  for(let x=0;x<width;x++)line[x]=field[y*width+x];
  transform(width);for(let x=0;x<width;x++)field[y*width+x]=Math.sqrt(out[x]);
 }
 return field;
}

// Blue, light and ridge are sampled from the actual Ready to grow snowflake.
// Shadow extends that palette; bevel is a sampled pale blue-white transition.
export const icePalette={shadow:[118,174,213],blue:[149,199,236],light:[175,227,255],bevel:[212,239,255],ridge:[254,254,254]};
export function facetPixels(distance,width,height=width){
 const pixels=new Uint8ClampedArray(width*height*4),smooth=new Float32Array(width*height);
 // Smooth the height, not the silhouette, to remove lattice stair-step normals.
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
  const i=y*width+x;smooth[i]=(distance[i]*4+(distance[i-1]+distance[i+1]+distance[i-width]+distance[i+width])*2+distance[i-width-1]+distance[i-width+1]+distance[i+width-1]+distance[i+width+1])/16;
 }
 const {shadow,blue,light,bevel,ridge}=icePalette;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y*width+x,j=i*4;
  const dx=x>0&&x<width-1?(smooth[i+1]-smooth[i-1])*.5:0,dy=y>0&&y<height-1?(smooth[i+width]-smooth[i-width])*.5:0;
  const slope=Math.hypot(dx,dy),illumination=(dx*.55+dy*.65+.42)/Math.sqrt(slope*slope+.49);
  let color=illumination<-.15?shadow:illumination<.45?blue:illumination<.86?light:bevel;
  // The rounded crest of the tent roof catches a narrow highlight. Keep it off
  // one-pixel branches: those use their lit and blue faces without turning white.
  const shine=distance[i]>1.7?Math.max(0,Math.min(1,(.5-slope)*2.5)):0;
  pixels[j]=color[0]+(ridge[0]-color[0])*shine;pixels[j+1]=color[1]+(ridge[1]-color[1])*shine;pixels[j+2]=color[2]+(ridge[2]-color[2])*shine;pixels[j+3]=255;
 }
 return pixels;
}
