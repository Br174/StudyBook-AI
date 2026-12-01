import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({server:{host:'127.0.0.1',port:4181,strictPort:true},logLevel:'error'});
await server.listen();let browser;
try{
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4181/scripts/lab161-progress-fixture.html');
 await page.waitForFunction(()=>window.fixtureReady161===true);
 const status=page.getByRole('status');
 const set=async value=>{await page.evaluate(x=>window.setNotice161(x),value);if(value)await status.waitFor({state:'visible'});};
 const done={bookId:'a',title:'Libro A',done:55,total:55,complete:true,running:false};
 await set(done);assert.match(await status.textContent(),/55\/55.*Completato/);
 await page.waitForTimeout(500);assert.equal(await status.count(),1);
 await status.waitFor({state:'detached',timeout:4500});assert.equal(await page.getByTestId('saved-book').textContent(),'55 pagine salvate');
 await set(done);await page.waitForTimeout(600);
 await set({bookId:'b',title:'Libro B',done:3,total:50,running:true});
 await page.waitForTimeout(3300);assert.match(await status.textContent(),/Libro B.*Elaborazione automatica/);
 await set({bookId:'b',title:'Libro B',done:3,total:50,running:false,error:'Gemini occupato'});
 await page.waitForTimeout(3300);assert.match(await status.textContent(),/In attesa.*Riprendi/);
 await set({...done,bookId:'c',title:'Libro C',complete:false,suspended:true,error:'Sospensione volontaria'});
 await page.waitForTimeout(3300);assert.match(await status.textContent(),/Libro C.*Riprendi/);
 await set({...done,bookId:'d',title:'Libro D'});await status.waitFor({state:'detached',timeout:4500});
 assert.deepEqual(errors,[]);
 console.log('LAB161 browser PASS: success auto-dismissed; new job, cooldown, suspension and saved book unaffected.');
}finally{await browser?.close();await server.close();}
