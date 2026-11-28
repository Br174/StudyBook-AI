import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:4179,strictPort:true},logLevel:'error'});
await server.listen();
let browser;
try{
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 for(const [width,height] of [[320,640],[360,740],[393,852],[412,915],[740,360],[915,412]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4179')||r.request().url().startsWith('blob:')||r.request().url().startsWith('data:')?r.continue():r.abort());
  await page.goto('http://127.0.0.1:4179/scripts/lab147-layout-fixture.html');
  await page.waitForFunction(()=>window.fixtureReady===true);
  for(const [screen,selector] of Object.entries({home:'.sb-home-screen',library:'.sb-library-screen',studio:'.sb-studio-screen',independent:'.sb-independent146',reader:'.sb-explained-reader',settings:'.sb-settings-screen',scanner:'.sb-crop145'})){
   await page.evaluate(s=>window.renderLab147(s),screen);
   await page.locator(selector).first().waitFor({state:'visible'});
   if(screen==='reader')await page.locator('.sb-explained-toolbar').waitFor({state:'visible'});
   if(screen==='scanner')await page.locator('.sb-crop145-handle').first().waitFor({state:'visible'});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const result=await page.evaluate(({selector,screen})=>{
    const root=document.querySelector(selector),vw=document.documentElement.clientWidth;
    const boxes=[...document.querySelectorAll('.sb-app-frame,.sb-topbar,.sb-job146,.sb-bottom-nav,'+selector),
     ...root.querySelectorAll('.sb-open-book-workspace,.sb-open-book-overview,.sb-quality-card,.sb-book-actions,.sb-home-primary,.sb-resume-panel,.sb-download-book-content,.sb-v122-page-progress,.sb-explained-toolbar,.sb-explained-page-controls,.sb-explained-sheet,.sb-library-folder-grid,.sb-settings-card,.sb-crop145 footer,.sb-independent146-header,.sb-independent146-footer')];
    const bad=boxes.filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.left<-.75||r.right>vw+.75||e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflowX!=='auto')}).map(e=>({class:e.className,width:e.getBoundingClientRect().width,scroll:e.scrollWidth,client:e.clientWidth}));
    const titles=[...document.querySelectorAll('.sb-job146>strong')].map(e=>({wrap:getComputedStyle(e).whiteSpace,height:e.getBoundingClientRect().height,line:parseFloat(getComputedStyle(e).lineHeight)||parseFloat(getComputedStyle(e).fontSize),scroll:e.scrollWidth,client:e.clientWidth}));
    return {bad,titles,width:vw,doc:document.documentElement.scrollWidth,body:document.body.scrollWidth,section:root.scrollWidth,sectionClient:root.clientWidth};
   },{selector,screen});
   assert.deepEqual(result.bad,[],width+' '+screen+' outside viewport '+JSON.stringify(result));
   assert.ok(result.doc<=width+1&&result.body<=width+1&&result.section<=result.sectionClient+2,width+' '+screen+' overflow '+JSON.stringify(result));
   assert.ok(result.titles.every(x=>x.wrap==='normal'&&x.scroll<=x.client+1&&x.height>x.line*1.5),'Long title must actually wrap, not be hidden');
   assert.deepEqual(errors,[],screen+' runtime errors');
   console.log('LAB147 browser PASS '+width+'x'+height+' '+screen+'; viewport and inner bounds verified');
  }
  await page.evaluate(()=>window.renderLab147('typography'));
  await page.locator('.sb-term148').first().waitFor({state:'visible'});
  const style=await page.evaluate(()=>{
   const root=document.querySelector('.sb-explained-reader');
   const nodes=[...root.querySelectorAll('h2,h3,.sb-term148,.sb-explained-sidebar-title,.sb-explained-definition>strong')];
   return {nodes:nodes.map(e=>({text:e.textContent,term:e.matches('.sb-term148,.sb-explained-definition>strong'),color:getComputedStyle(e).color,weight:Number(getComputedStyle(e).fontWeight)})),body:root.querySelector('.sb-explained-body p').textContent,bodyColor:getComputedStyle(root.querySelector('.sb-explained-body p')).color,definitionColor:getComputedStyle(root.querySelector('.sb-explained-definition>p')).color,definitionWeight:Number(getComputedStyle(root.querySelector('.sb-explained-definition>p')).fontWeight)};
  });
  assert.equal(style.nodes.length,6);
  assert.equal(style.nodes.filter(n=>n.term).length,3);
  assert.ok(style.nodes.every(n=>n.color===(n.term?'rgb(32, 33, 36)':'rgb(23, 103, 171)')&&n.weight>=700),JSON.stringify(style));
  assert.equal(style.definitionColor,'rgb(32, 33, 36)');
  assert.equal(style.definitionWeight,400);
  assert.equal(style.body,'La validità e l’efficacia. 2 * 3.');
  assert.equal(style.bodyColor,'rgb(32, 33, 36)');
  console.log('LAB149 browser PASS '+width+'x'+height+' black bold terms, blue headings and normal definitions');
  await page.close();
 }
}finally{await browser?.close();await server.close();}
