// Optional development check: npm install --no-save playwright; npx playwright install chromium.
// No server needed: fulfill the real site files at a private test origin.
const {chromium}=require(process.env.SNOW_PLAYWRIGHT_PATH||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.SNOW_CHROMIUM_PATH?{executablePath:process.env.SNOW_CHROMIUM_PATH}:{})});
 try{
 const context=await browser.newContext({viewport:{width:1280,height:900},deviceScaleFactor:1});
 await context.route('https://snowflake.test/**',async route=>{
  const name=new URL(route.request().url()).pathname;
  const file=name==='/src/render-before.js'&&process.env.SNOW_BASELINE_RENDER?process.env.SNOW_BASELINE_RENDER:path.join(root,name==='/'?'index.html':name);
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'}[path.extname(file)]||'application/octet-stream';
  try{await route.fulfill({contentType:mime,body:fs.readFileSync(file)});}catch{await route.fulfill({status:404,body:'Not found'});}
 });
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('https://snowflake.test/');
 await page.getByRole('textbox',{name:'Run seed ↻',exact:true}).fill('winter-garden-2026');
 await page.getByRole('button',{name:'❄ Grow a 64-flake gallery VARIED PRESET',exact:true}).click();
 await page.waitForFunction(()=>window.lastRun?.accepted.length===64,{},{timeout:180000});
 assert.equal(await page.locator('#gallery figure').count(),64);
 const initial=await page.evaluate(()=>JSON.stringify({seed:lastRun.seed,elapsed:lastRun.elapsedMs,attempts:lastRun.attempts,accepted:lastRun.accepted.map(({points,seed,index,closestMatch})=>({points,seed,index,closestMatch}))}));
 const report={finishVersion:'faceted-height-v3',browser:await browser.version(),viewport:{desktop:1280,mobile:390},restyle:{},restylePasses:[],exports:{}};
 for(const style of ['blue-ice','classic','blue-ice']){
  const start=Date.now();await page.getByRole('combobox',{name:'Render style',exact:true}).selectOption(style);
  await page.waitForFunction(()=>!document.querySelector('#gallery').hasAttribute('aria-busy')&&document.querySelectorAll('#gallery figure').length===64,{},{timeout:60000});
  report.restyle[style]={elapsedMs:Date.now()-start,flakes:64};report.restylePasses.push({style,...report.restyle[style]});
  assert.equal(await page.evaluate(()=>JSON.stringify({seed:lastRun.seed,elapsed:lastRun.elapsedMs,attempts:lastRun.attempts,accepted:lastRun.accepted.map(({points,seed,index,closestMatch})=>({points,seed,index,closestMatch}))})),initial);
 }
 console.log('PASS live 64-flake restyling, same run, masks and uniqueness');
 await page.locator('#style-comparison summary').click();
 await page.locator('#style-comparison').screenshot({path:path.join(root,'examples/render-generator-comparison.png')});
 await page.setViewportSize({width:390,height:844});
 await page.locator('#style-comparison').screenshot({path:path.join(root,'examples/render-generator-mobile.png')});
 await page.setViewportSize({width:1280,height:900});
 const individual=page.waitForEvent('download',{timeout:180000});await page.getByRole('button',{name:'PNG',exact:true}).first().click();await(await individual).saveAs(path.join(root,'examples/render-individual.png'));
 const sheetDownload=page.waitForEvent('download',{timeout:180000});await page.getByRole('button',{name:'Contact sheet PNG',exact:true}).click();await(await sheetDownload).saveAs(path.join(root,'examples/render-live-contact-sheet.png'));
 const exportStart=Date.now();const download=page.waitForEvent('download',{timeout:180000});await page.getByRole('button',{name:'Download collection ZIP',exact:true}).click();await(await download).saveAs(path.join(root,'examples/render-live-batch.zip'));report.collectionExportMs=Date.now()-exportStart;
 // Repeatable 64-flake benchmark, same browser, no simultaneous UI screenshot work.
 const variants=process.env.SNOW_SKIP_BENCHMARK?[]:process.env.SNOW_BASELINE_RENDER?['previous','revised']:['revised'];
 for(const variant of variants){
  report.exports[variant]=await page.evaluate(async variant=>{
   const renderer=await import(variant==='previous'?'/src/render-before.js':'/src/render.js?v=blue-ice-4');
   const {zip}=await import('/src/zip.js');
   const [flakes,meta]=await Promise.all([fetch('/examples/masks.json').then(r=>r.json()),fetch('/examples/manifest.json').then(r=>r.json())]);
   const start=performance.now(),files=[];
   for(let i=0;i<flakes.length;i++){
    const c=renderer.render(flakes[i].points,768,'blue-ice');files.push({name:meta.flakes[i].pngFilename,blob:await renderer.png(c)});c.width=c.height=0;
   }
   const sheet=renderer.contactSheet(flakes,'blue-ice');files.push({name:'contact-sheet.png',blob:await renderer.png(sheet)});sheet.width=sheet.height=0;
   files.push({name:'manifest.json',blob:new Blob([JSON.stringify({...meta,renderStyle:'blue-ice'})])});
   const archive=await zip(files);return{elapsedMs:performance.now()-start,zipBytes:archive.size,files:files.length};
  },variant);
  console.log(variant,report.exports[variant]);
 }
 assert.deepEqual(errors,[]);report.passed=true;
 fs.writeFileSync(path.join(root,'examples/render-facet-verification.json'),JSON.stringify(report,null,2)+'\n');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
