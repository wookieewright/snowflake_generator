import {defaults} from './model.js';import{runBatch,manifest,workerDefault}from'./run.js?v=blue-ice-1';import{render,png,contactSheet,download,normalizeStyle}from'./render.js?v=blue-ice-4';import{zip}from'./zip.js';
const $=id=>document.getElementById(id), fields=[['grid','Grid size',65,257,2],['steps','Simulation steps',100,3000,1],['vapor','Vapor level',.1,1,.01],['diffusion','Diffusion rate',.1,1,.01],['threshold','Attachment threshold',.3,4,.05],['noise','Local noise',0,1,.01],['png','PNG size',128,2048,1],['workers','Worker count',1,12,1],['near','Near-duplicate IoU',.1,1,.01]];
for(const[id,label,min,max,step]of fields){const l=document.createElement('label');l.textContent=label;const i=document.createElement('input');Object.assign(i,{id,type:'number',min,max,step,value:id==='workers'?workerDefault():defaults[id],required:true});l.append(i);$('advanced').append(l);}
function freshSeed(){const a=new Uint32Array(2);crypto.getRandomValues(a);return Array.from(a,x=>x.toString(16).padStart(8,'0')).join('');}
$('seed').value=freshSeed();$('new-seed').onclick=()=>{$('seed').value=freshSeed();$('fresh').checked=false;};$('seed').oninput=()=>$('fresh').checked=false;
let current=null,controller=null,shown=0,busy=false,renderRevision=0;
function clearGallery(){for(const c of $('gallery').querySelectorAll('canvas'))c.width=c.height=0;$('gallery').replaceChildren();}
try{$('render-style').value=normalizeStyle(localStorage.getItem('snow-crystal-style'));}catch{}
function updateComparison(){
 if(!current?.accepted.length)return;
 $('style-comparison').hidden=false;
 if(!$('style-comparison').open)return;
 $('comparison-canvases').replaceChildren();
 for(const [style,label]of [['classic','Classic'],['blue-ice','Blue ice']]){
  const fig=document.createElement('figure'),c=render(current.accepted[0].points,512,style),cap=document.createElement('figcaption');
  c.setAttribute('role','img');c.setAttribute('aria-label',`First snowflake in ${label} style`);cap.textContent=label;fig.append(c,cap);$('comparison-canvases').append(fig);
 }
}
$('style-comparison').ontoggle=updateComparison;
$('render-style').onchange=async()=>{
 const style=normalizeStyle($('render-style').value);
 try{localStorage.setItem('snow-crystal-style',style);}catch{}
 if(!current)return;
 const run=current,revision=++renderRevision;run.renderStyle=style;
 clearGallery();$('gallery').setAttribute('aria-busy','true');
 for(let i=0;i<run.accepted.length;i++){
  if(revision!==renderRevision||run!==current)return;
  addFlake(run.accepted[i],i);
  if(i%4===3)await new Promise(resolve=>requestAnimationFrame(resolve));
 }
 if(revision===renderRevision){$('gallery').removeAttribute('aria-busy');updateComparison();}
};
function getSettings(){return {...Object.fromEntries(fields.filter(f=>f[0]!=='workers').map(([id])=>[id,Number($(id).value)])),randomize:$('randomize').checked};}
function busyUI(value){busy=value;for(const el of $('controls').elements)el.disabled=value;$('cancel').disabled=false;$('cancel').hidden=!value;for(const id of['zip','sheet','replay'])$(id).disabled=value||!current?.accepted.length;}
function addFlake(f,i){const fig=document.createElement('figure'),c=render(f.points,Math.min(current.requested>1?256:512,current.settings.png),current.renderStyle),cap=document.createElement('figcaption'),label=document.createElement('span'),b=document.createElement('button');label.textContent=`${String(i+1).padStart(2,'0')} · ${f.seed}`;b.textContent='PNG';b.title=`Download snowflake ${i+1}`;b.onclick=async()=>download(await png(render(f.points,current.settings.png,current.renderStyle)),f.filename);cap.append(label,b);fig.append(c,cap);$('gallery').append(fig);}
async function generate(replay=null){
 if(busy)return;if(!replay&&!$('controls').reportValidity())return;
 const count=replay?.requested??Number($('count').value),settings=replay?.settings??getSettings();
 if(!replay&&$('fresh').checked)$('seed').value=freshSeed();const seed=replay?.seed??$('seed').value.trim();if(!seed)return;
 $('seed').value=seed;renderRevision++;current={seed,settings,requested:count,renderStyle:normalizeStyle($('render-style').value),accepted:[]};shown=0;$('style-comparison').hidden=true;$('comparison-canvases').replaceChildren();clearGallery();$('gallery').removeAttribute('aria-busy');$('gallery').classList.toggle('single',count===1);$('empty').hidden=true;$('progress').max=count;$('progress').value=0;$('result-title').textContent='Growing crystals…';$('used-seed').textContent=`Seed used: ${seed}`;controller=new AbortController();busyUI(true);
 try{
  const result=await runBatch({seed,count,settings,workers:Number($('workers').value),signal:controller.signal,onProgress:p=>{
   $('progress').value=p.accepted;$('status').textContent=`${p.accepted} / ${count} accepted · ${p.attempts} evaluated · ${p.rejected} rejected`;
   if(p.accepted>shown){current.accepted.push(p.flake);addFlake(p.flake,shown++);}
  }});result.renderStyle=current.renderStyle;current=result;updateComparison();
  $('result-title').textContent=`${result.accepted.length} ${result.accepted.length===1?'snow crystal':'snow crystals'}`;
  $('status').textContent=`${result.cancelled?'Cancelled. ':''}${result.accepted.length} / ${count} accepted · ${result.attempts} attempts · ${result.rejected} rejected · ${(result.elapsedMs/1000).toFixed(1)}s.${result.shortfall?' Shortfall: '+result.shortfall+'.':''}${result.deterministic&&count>1?' Both randomness sources are off: these settings can produce only one distinct shape.':''}`;
  try{localStorage.setItem('snow-crystal-last',JSON.stringify({seed,settings,requested:count}));}catch{}window.lastRun=result;
 }catch(e){$('status').textContent=`Generation failed: ${e.message}`;current=null;}finally{busyUI(false);}
}
$('controls').onsubmit=e=>{e.preventDefault();generate();};$('cancel').onclick=()=>controller?.abort();
$('preset').onclick=()=>{for(const[id]of fields)$(id).value=id==='workers'?workerDefault():defaults[id];$('randomize').checked=true;$('count').value=64;generate();};
$('replay').onclick=()=>{if(current)generate({seed:current.seed,settings:current.settings,requested:current.requested});};
$('sheet').onclick=async()=>{if(current?.accepted.length)download(await png(contactSheet(current.accepted,current.renderStyle)),'contact-sheet.png');};
$('zip').onclick=async()=>{const run=current?{...current,renderStyle:current.renderStyle}:null;if(!run?.accepted.length)return;$('zip').disabled=true;$('zip').textContent='Packing PNGs…';try{const files=[];for(const f of run.accepted)files.push({name:f.filename,blob:await png(render(f.points,run.settings.png,run.renderStyle))});files.push({name:'contact-sheet.png',blob:await png(contactSheet(run.accepted,run.renderStyle))},{name:'manifest.json',blob:new Blob([JSON.stringify(manifest(run),null,2)],{type:'application/json'})});download(await zip(files),'snow-crystals.zip');}finally{$('zip').textContent='Download collection ZIP';$('zip').disabled=false;}};
try{const last=JSON.parse(localStorage.getItem('snow-crystal-last'));if(last){$('replay').disabled=false;$('replay').textContent='Replay saved run';$('replay').onclick=()=>generate(current??last);}}catch{}
// Deliberate browser verification hook; all operations use the production modules.
window.snowLab={runBatch,manifest,render,png,contactSheet,zip,defaults};
