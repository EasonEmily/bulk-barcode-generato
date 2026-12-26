import { chromium, webkit } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import ExcelJS from 'exceljs';
import {PDFDocument} from 'pdf-lib';
const url=process.env.SHIPSITE_URL, engine=process.env.SHIPSITE_BROWSER||'chromium';
const browser=await ({chromium,webkit})[engine].launch();
const controls=[],downloads=[],overflow=[],consoleErrors=[],failedRequests=[],realInput=[];
function check(name,ok,detail=''){controls.push({name,ok:!!ok,detail});if(!ok)throw Error(name+': '+detail)}
async function workbook(name,rows){const book=new ExcelJS.Workbook();const sheet=book.addWorksheet('Inventory');sheet.addRows(rows);return {name,mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(await book.xlsx.writeBuffer())}}
async function run(phone){
 const width=phone?390:1440,height=phone?844:900;
 const page=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone});
 if(phone)await page.addInitScript(()=>{delete Navigator.prototype.gpu});
 page.setDefaultTimeout(60000);
 page.on('console',m=>{if(m.type()==='error'&&!/report.only/i.test(m.text()))consoleErrors.push(m.text().slice(0,160))});
 page.on('pageerror',e=>consoleErrors.push(e.message));
 const same=r=>r.url().startsWith(url);page.on('requestfailed',r=>{if(same(r))failedRequests.push(`${r.url()} ${r.failure()?.errorText} ${page.url()} ${r.postData()?.slice(0,45)}`)});page.on('response',r=>{if(same(r)&&r.status()>=400)failedRequests.push(`${r.url()} ${r.status()}`)});
 async function measure(state){let size=await page.evaluate(()=>document.documentElement.scrollWidth);if(size>width)overflow.push({state,width,size});if(process.env.SHOTS)await page.screenshot({path:`shots/${state}${width}.jpg`})}
 const $=s=>page.locator(s), click=name=>page.getByRole('button',{name,exact:true}).first().click();
 const proof=$('.proof'),status=async()=>await proof.innerText();
 async function download(name,count,paper='A4'){
  const pending=page.waitForEvent('download',{timeout:480000});await click('Download PDF');const file=await pending,bytes=await fs.readFile(await file.path());const doc=await PDFDocument.load(bytes);const pages=doc.getPageCount(),type=bytes.subarray(0,4).toString();
  const ok=bytes.length>500&&type==='%PDF'&&pages===Math.ceil(count/14)&&doc.getPages().every(p=>Math.abs(p.getHeight()-(paper==='Letter'?792:841.89))<.1&&p.node.Contents());
  downloads.push({name,bytes:bytes.length,type,ok});check(name,ok,`${pages} ${paper} pages for ${count} labels`)
 }
 await page.goto(url,{waitUntil:'networkidle'});await measure('empty');
 if(!phone&&engine==='chromium'&&process.env.SHIPSITE_FIXTURES){const m=JSON.parse(await fs.readFile(process.env.SHIPSITE_FIXTURES,'utf8'));const key=m.assignments.find(a=>a.tool==='labels').fixture;const text=await fs.readFile(path.join(process.cwd(),m.dir,m.fixtures[key].file),'utf8');const start=Date.now();await $('#ids').fill(text);const lines=text.replace(/\r?\n$/,'').split(/\r?\n/);const visible=await status();const count=+visible.match(/(\d+) labels/)[1], flagged=+visible.match(/(\d+) flagged/)[1];check('source rows',count+flagged===lines.length&&flagged>=lines.filter(v=>!v.trim()||/[^ -~]/.test(v)||v.length>80).length,visible.slice(0,64));if(count)await download('story lines',count);else check('all prose invalid',await $('.composer .ss-primary').getAttribute('aria-disabled')==='true');realInput.push({tool:'labels',fixtures:[key],ok:true,finished:true,seconds:(Date.now()-start)/1000,detail:`${lines.length} lines: ${count} valid IDs, ${flagged} invalid`})}
 await $('#ids').fill('SKU\n00025\nSHOE-26\nBIN-7\nHAT-RED\nWALL-9');await $('.composer input[type=checkbox]:visible').first().check();check('header',(await status()).includes('5 labels'));
 await click('Exclude');check('exclude',(await status()).includes('4 labels'));await click('Restore');check('restore',(await status()).includes('5 labels'));await click('Next');check('next',(await status()).includes('Row 6'));await click('Previous');check('previous',(await status()).includes('Row 2'));
 await $('#paper').selectOption('Letter');await download('paste',5,'Letter');await measure('paste');
 if(!phone){await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(400);const bounds=await page.$$eval('#mode,#paper,#ids,.composer .ss-primary,.proof,.proof button',els=>els.map(e=>Math.ceil(e.getBoundingClientRect().bottom)));check('first screen',bounds.every(n=>n<=900&&n>0),bounds.join(','))}
 await click('Try sample');check('sample',(await status()).includes('00123'));await click('Return to my batch');check('undo',(await status()).includes('00025'));await $('.composer button.quiet').first().click();check('clear',!(await $('#ids').inputValue()));
 await $('#paper').selectOption('A4');await $('#mode').selectOption('file');
 const products=Array.from({length:80},(_,i)=>['RACK-'+(300+i),'$'+(i+10)+'.95']);
 const delivery=await workbook('delivery.xlsx',[['SKU','Received quantity'],[products[0][0],3],['NOT-LISTED',7],['DOUBLE',1],['DAMAGED',0],...products.slice(1).map(([sku])=>[sku,2])]);
 const prices=await workbook('retail.xlsx',[['SKU','Price'],...products,['DOUBLE',2],['DOUBLE',3],['DAMAGED',9]]);
 await $('#file').setInputFiles(delivery);await $('#column').waitFor();await $('#qty').selectOption({index:0});check('one each',(await status()).includes('83 labels'));await $('#qty').selectOption('B');await $('#column').selectOption('B');await $('#column').selectOption('A');await $('#prices').setInputFiles(prices);await $('#price').waitFor();await $('#priceID').selectOption('B');await $('#priceID').selectOption('A');await $('#price').selectOption('A');await $('#price').selectOption('B');const headers=$('.sheetControls input[type=checkbox]');for(const h of await headers.all()){await h.uncheck();await h.check()}
 const summary=await status();check('match',summary.includes('161 labels')&&summary.includes('3 flagged')&&summary.includes('$10.95')&&summary.includes('Row 2'),summary.slice(0,180));await measure('match');await download('receipt',161);await click('Exclude');check('omit receipt',(await status()).includes('158 labels'));await click('Restore');await click('Remove price list');check('remove price list',(await status()).includes('169 labels'));
 await page.waitForTimeout(2500);
 for(const route of ['pricing','about','terms','privacy','cookies','refund','contact']){await page.goto(new URL('/'+route+'/',url).href,{waitUntil:'networkidle'});await measure(route);await page.waitForTimeout(3500)}
 if(!phone){await $('#sender').fill('Preview QA');await $('#reply').fill('qa@example.org');await $('#question').fill('Automated preview form check. No reply requested.');const response=page.waitForResponse(r=>r.url().endsWith('/api/_site/contact'));await $('form[data-shipsite-contact] button').click();const r=await response;await page.waitForFunction(()=>document.querySelector('#question').value==='');check('contact',r.ok(),await $('[data-shipsite-status]').innerText())}
 await page.waitForTimeout(3500);await page.close()
}
try{await run(false);if(engine==='chromium')await run(true)}catch(e){console.error(e);process.exitCode=1}finally{await browser.close();console.log('VERIFY_LIVE '+JSON.stringify({controls,downloads,overflow,consoleErrors,failedRequests,realInput}));if(overflow.length||consoleErrors.length||failedRequests.length||downloads.some(d=>!d.ok))process.exitCode=1}
