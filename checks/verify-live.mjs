import { chromium, webkit } from 'playwright';
import fs from 'node:fs/promises';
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
 async function measure(state){let size=await page.evaluate(()=>document.documentElement.scrollWidth);if(size>width)overflow.push({state,width,size});if(process.env.SHOTS)await page.screenshot({path:`.cache/shots/${state}${width}.jpg`})}
 const $=s=>page.locator(s), click=name=>page.getByRole('button',{name,exact:true}).first().click();
 const proof=$('.proof'),status=async()=>await proof.innerText();
 async function download(name,count,paper='A4'){
  await click('Make printable label PDF');
  const link=$('.proof a[download]');await link.waitFor({timeout:480000});
  check('print uses generated document',await link.getAttribute('href')===await $('.proof a[target]').getAttribute('href'));
  const pending=page.waitForEvent('download',{timeout:480000});await link.click();const file=await pending,bytes=await fs.readFile(await file.path());const doc=await PDFDocument.load(bytes);const pages=doc.getPageCount(),type=bytes.subarray(0,4).toString();
  const ok=bytes.length>500&&type==='%PDF'&&pages===Math.ceil(count/14)&&doc.getPages().every(p=>Math.abs(p.getHeight()-(paper==='Letter'?792:841.89))<.1&&p.node.Contents());
  downloads.push({name,bytes:bytes.length,type,ok});check(name,ok,`${pages} ${paper} pages for ${count} labels`)
 }
 await page.goto(url,{waitUntil:'networkidle'});await measure('empty');
 const select=async(id,n)=>$('#'+id).selectOption(String(n));
 const upload=async(id,file)=>{await $('#'+id).setInputFiles(file);await $('.fileSlot.loaded').filter({hasText:file.name}).waitFor()};
 const match=async()=>{await click('Match delivery');await proof.waitFor()};
 const top=async()=>{await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(400)};
 async function bounds(selector){await top();const edges=await page.$$eval(selector,els=>els.map(e=>Math.ceil(e.getBoundingClientRect().bottom)));check('first screen',edges.length>2&&edges.every(n=>n<=height&&n>0),edges.join(','))}
 await bounds('.fileSlot,.composer .ss-primary');
 const csv=(name,rows)=>({name,mimeType:'text/csv',buffer:Buffer.from(rows)});
 await upload('prices',csv('price.csv','SKU,Price\n00025,3.50\nBIN-7,7.25'));
 await upload('delivery',csv('receipt.csv','SKU,Ordered,Received\n00025,10,3\nBIN-7,9,2'));
 await match();check('received not ordered',(await status()).includes('5 labels')&&(await status()).includes('00025'),await status());
 await click('Try sample');await match();check('sample',(await status()).includes('TEA-054')&&(await status()).includes('2 labels'));await click('Return to my batch');check('undo',(await status()).includes('00025'));
 await $('.settings summary').click();await select('paper','Letter');await $('.settings summary').click();await download('CSV',5,'Letter');await measure('letter');
 await click('Clear');check('clear',await proof.count()===0&&await $('.loaded.fileSlot').count()===0);
 const start=Date.now();
 const products=Array.from({length:80},(_,i)=>['RACK-'+(300+i),'$'+(i+10)+'.95']);
 const delivery=await workbook('delivery.xlsx',[['SKU','Received quantity'],[products[0][0],3],['NOT-LISTED',7],['DOUBLE',1],['DAMAGED',0],...products.slice(1).map(([sku])=>[sku,2])]);
 const prices=await workbook('retail.xlsx',[['SKU','Price'],...products,['DOUBLE',2],['DOUBLE',3],['DAMAGED',9]]);
 await upload('delivery',delivery);await upload('prices',prices);
 await $('.settings summary').click();await select('paper','A4');
 for(const id of ['qty','id','priceID','price']){const original=await $('#'+id).inputValue();await select(id,1-Number(original));await select(id,original)}
 for(const h of await $('.settings input[type=checkbox]').all()){await h.uncheck();await h.check()}
 await top();await measure('options');await $('.settings summary').click();await measure('ready');await bounds('.fileSlot,.composer .ss-primary');
 await match();const summary=await status();check('match',summary.includes('161 labels')&&summary.includes('3 rows to review')&&summary.includes('$10.95')&&summary.includes('Row 2'),summary.slice(0,180));await top();await measure('match');
 await click('Review only');check('issues',await $('.line').count()===3&&!(await status()).includes('Row 2\nRACK-300'));await click('All rows');
 await click('Exclude');check('omit receipt',(await status()).includes('158 labels'));await click('Restore');check('restore',(await status()).includes('161 labels'));
 await click('Next');check('next',(await status()).includes('Row 6'));await click('Previous');check('previous',(await status()).includes('Row 2'));
 for(const [button,sku] of [['Next','RACK-301'],['Previous','RACK-300']]){await $('.liner').getByRole('button',{name:button}).click();check('preview '+button,(await $('.proofRows').innerText()).includes(sku))}
 await download('receipt',161);await top();await measure('pdf');
 if(!phone)await bounds('.fileSlot,.settings summary,.proof,.proof button,.proof a');
 realInput.push({tool:'receive',fixtures:[prices.name,delivery.name],ok:true,finished:true,seconds:(Date.now()-start)/1000,detail:'83 delivery rows, 80 approved, 3 flagged; 161 labels, 12 pages'});
 await page.waitForTimeout(2500);
 for(const route of ['pricing','about','terms','privacy','cookies','refund','contact']){await page.goto(new URL('/'+route+'/',url).href,{waitUntil:'networkidle'});await measure(route);await page.waitForTimeout(3500)}
 if(!phone){await $('#sender').fill('Preview QA');await $('#reply').fill('qa@example.org');await $('#question').fill('Automated preview form check. No reply requested.');const response=page.waitForResponse(r=>r.url().endsWith('/api/_site/contact'));await $('form[data-shipsite-contact] button').click();const r=await response;await page.waitForFunction(()=>document.querySelector('#question').value==='');check('contact',r.ok(),await $('[data-shipsite-status]').innerText())}
 await page.waitForTimeout(3500);await page.close()
}
try{await run(false);if(engine==='chromium')await run(true)}catch(e){console.error(e);process.exitCode=1}finally{await browser.close();console.log('VERIFY_LIVE '+JSON.stringify({controls,downloads,overflow,consoleErrors,failedRequests,realInput}));if(overflow.length||consoleErrors.length||failedRequests.length||downloads.some(d=>!d.ok))process.exitCode=1}
