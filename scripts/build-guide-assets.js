// Regenerate the guide's static SVGs from the production model. No browser work at page load.
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {simulate,defaults,candidateSeed,directions} from '../src/model.js';
const dir=new URL('../assets/how-it-works/',import.meta.url);mkdirSync(dir,{recursive:true});
const settings={...defaults,steps:650,noise:0.35,randomize:false};
const runSeed='how-ice-grows',otherSeed='another-winter',seed=candidateSeed(runSeed,0);
const times=[0,80,240,650],frames=times.map(steps=>simulate({...settings,steps},seed));
const second=simulate(settings,candidateSeed(otherSeed,0));
for(let i=1;i<frames.length;i++){const next=new Set(frames[i].points.map(p=>p.join(',')));assert(frames[i-1].points.every(p=>next.has(p.join(','))),'Snapshots must preserve previous ice');}
assert.notDeepEqual(frames.at(-1).points,second.points,'Seed comparison should differ');
const all=[...frames.at(-1).points,...second.points];let radius=0;for(const[q,r]of all)radius=Math.max(radius,Math.hypot(q+r/2,r*Math.sqrt(3)/2));
function flake(points,title){const scale=166/(radius+1);let path='';for(const[q,r]of points){for(let k=0;k<6;k++){const a=(30+60*k)*Math.PI/180;path+=`${k?'L':'M'}${(200+(q+r/2+Math.cos(a)*.59)*scale).toFixed(2)},${(200+(r*Math.sqrt(3)/2+Math.sin(a)*.59)*scale).toFixed(2)}`;}path+='Z';}return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img"><title>${title}</title>${points.length===1?'<circle cx="200" cy="200" r="16" fill="none" stroke="#93b8c8" stroke-dasharray="3 4"/>':''}<path d="${path}" fill="#dcf7ff"/></svg>`;}
for(let i=0;i<times.length;i++)writeFileSync(new URL(`growth-${times[i]}.svg`,dir),flake(frames[i].points,`Same seeded crystal after ${times[i]} simulation ticks`));
writeFileSync(new URL('other-seed.svg',dir),flake(second.points,'Same settings, different seed: another-winter'));
function grid(stage){
 let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 250" role="img"><title>'+['One frozen seed surrounded by vapor','Vapor exchanges with six neighbors','Boundary cells accumulate captured vapor','A boundary cell freezes; the frontier advances'][stage]+'</title><defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="#bbdbbf" stroke-opacity=".22"/></pattern></defs>';
 const ice=stage===3?[[0,0],[1,0]]:[[0,0]],has=(q,r)=>ice.some(p=>p[0]===q&&p[1]===r);
 for(let r=-2;r<=2;r++)for(let q=-2;q<=2;q++){if(Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))>2)continue;
 const x=150+(q+r/2)*47,y=125+r*40.7,isIce=has(q,r),isBoundary=stage>=2&&!isIce&&directions.some(([a,b])=>has(q+a,r+b)),type=isIce?'I':isBoundary?'B':'V';
 const poly=Array.from({length:6},(_,k)=>{const a=(30+k*60)*Math.PI/180;return `${(x+26*Math.cos(a)).toFixed(1)},${(y+26*Math.sin(a)).toFixed(1)}`;}).join(' ');
 s+=`<polygon points="${poly}" fill="${isIce?'#dcf7ff':isBoundary?'url(#hatch)':'#122c3a'}" stroke="${isIce?'#dcf7ff':isBoundary?'#d2e9b9':'#426272'}" stroke-width="${isBoundary?2:1}" ${isBoundary?'stroke-dasharray="4 3"':''}/><text x="${x}" y="${y+5}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="15" font-weight="600" fill="${isIce?'#102330':isBoundary?'#e3f1c9':'#b6ced9'}">${type}</text>`;
 }
 // Bidirectional exchange with six vapor neighbors, drawn between cell centers.
 if(stage===1)for(const[a,b]of directions){const x=150+(a+b/2)*47,y=125+b*40.7;s+=`<path d="M${x} ${y}l${(a+b/2)*23} ${b*20}" stroke="#b7e9e5" stroke-width="2" stroke-dasharray="2 3"/>`;}
 return s+'</svg>';
}
for(let i=0;i<4;i++)writeFileSync(new URL(['seed-grid.svg','diffusion-grid.svg','boundary-grid.svg','freeze-grid.svg'][i],dir),grid(i));
const metadata={model:'simplified-hex-GG-v1',runSeed,candidateIndex:0,candidateSeed:seed,settings,frames:times.map((ticks,i)=>({ticks,iceCells:frames[i].points.length})),comparison:{runSeed:otherSeed,candidateIndex:0,candidateSeed:candidateSeed(otherSeed,0),iceCells:second.points.length},framing:'Same center and scale in all growth and seed-comparison images. Grid diagrams are schematic.'};
writeFileSync(new URL('provenance.json',dir),JSON.stringify(metadata,null,2)+'\n');console.log(JSON.stringify(metadata,null,2));
