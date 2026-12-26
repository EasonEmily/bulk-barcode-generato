import Papa from 'papaparse';
import JsBarcode from 'jsbarcode';
import type {UiStrings} from './ui-strings';

export type Sheet = {name:string; rows:string[][]};
export function letter(n:number):string {return (n>=26 ? letter(Math.floor(n/26)-1) : '') + String.fromCharCode(65+n%26)}
export function columns(rows:string[][]) {return Array.from({length:rows.reduce((n,row)=>Math.max(n,row.length),0)},(_,i)=>letter(i))}
export function detect(row:string[],kind:'id'|'price'|'qty') {
 const keys={id:/^(sku|item(id|code|number)?|barcode|id|product(id|code)|stockcode|code|ean|upc|gtin)$/i,price:/^(unit|retail|sale|selling|list)?price$/i,qty:/^(actual)?(received|received(qty|quantity|units)|(qty|quantity|units)received|accepted|delivered|receivedcount)$/i};
 if(kind==='qty'&&!row.some(v=>keys.qty.test((v||'').replace(/[ _-]/g,''))))return row.findIndex(v=>/^(quantity|qty|units)$/i.test((v||'').trim()));
 return row.findIndex(v=>keys[kind].test((v||'').replace(/[ _-]/g,'')))
}
export async function readSheet(file:File,t:UiStrings):Promise<Sheet>{
 if(!/\.(csv|xlsx)$/i.test(file.name))throw Error(t.wrongType);
 let rows:string[][]=[];
 if(/\.xlsx$/i.test(file.name)){
  const excel=await import('exceljs').catch(()=>{throw Error(t.loadSheet)});
  try{
   const book=new excel.Workbook();await book.xlsx.load(await file.arrayBuffer());
   const sheet=book.worksheets[0];
   sheet.eachRow({includeEmpty:true},(row,no)=>{
    const data:string[]=[];
    row.eachCell({includeEmpty:true},(cell,col)=>{
     const value=cell.result??cell.value;
     let s=cell.text;
     if(typeof value==='number' && /^0+$/.test(cell.numFmt||''))s=String(value).padStart(cell.numFmt.length,'0');
     data[col-1]=s;
    });rows[no-1]=data;
   });
  }catch{throw Error(t.badFile)}
 }else{
  const csv=Papa.parse<string[]>((await file.text()).replace(/(?:\r\n|\r|\n)$/,''),{delimitersToGuess:[',','\t',';','|']});
  if(csv.errors.some(e=>e.type==='Quotes'))throw Error(t.badCSV);
  rows=csv.data;
 }
 if(!rows.some(r=>r.some(v=>v.trim())))throw Error(t.badFile);
 return {name:file.name,rows};
}
export type Mapping={id:number;skip:boolean;qty:number;priceID:number;price:number;skipPrice:boolean};
export type Label={row:number;id:string;price:string;qty:number;issue:string;bits:string};
export function bits(id:string){
 const data={encodings:[] as {data:string}[]};
 JsBarcode(data,id,{format:'CODE128'});return data.encodings.map(x=>x.data).join('');
}
export const initial:Mapping={priceID:0,price:1,id:0,qty:1,skip:true,skipPrice:true};
export function infer(prices:Sheet|null,delivery:Sheet|null):Mapping{
 const p=prices?.rows[0]||[],d=delivery?.rows[0]||[];
 const category=(s:string)=>/barcode|ean|upc|gtin/i.test(s)?'barcode':'sku';
 const ids=(r:string[])=>r.map((v,i)=>detect([v],'id')===0?i:-1).filter(i=>i>=0);
 const a=ids(p),b=ids(d);
 const id=b.find(j=>a.some(i=>category(p[i])===category(d[j])))??b[0]??0;
 const priceID=a.find(i=>category(p[i])===category(d[id]))??a[0]??0;
 const price=detect(p,'price'),qty=detect(d,'qty');
 return {id,priceID,price:price<0&&!a.length?1:price,qty:qty<0&&!b.length?1:qty,skip:b.length>0||qty>=0,skipPrice:a.length>0||price>=0};
}
export function check(rows:string[][],map:Mapping,prices:Sheet|null,t:UiStrings):Label[]{
 const lookup=new Map<string,string|null>();
 prices?.rows.forEach((r,i)=>{
  if(!i && map.skipPrice)return;
  const key=r[map.priceID];if(key)lookup.set(key,lookup.has(key)?null:(r[map.price]||'').trim());
 });
 const output:Label[]=[];
 rows.forEach((r,i)=>{
  if((!i&&map.skip)||!r.some(v=>v.trim()))return;
  const id=r[map.id]||'',value=lookup.get(id),price=prices&&value?value:'',count=(r[map.qty]||'').trim();
  let issue='',pattern='';
  if(!id.trim())issue=t.missingID;
  else if(/[^ -~]/.test(id))issue=t.badID;
  else if(id.length>80)issue=t.longID;
  else {
   try{pattern=bits(id)}catch{issue=t.badID}
   if(pattern.length>360)issue=t.longID;
   else if(prices&&value===undefined)issue=t.noMatch;
   else if(prices&&value===null)issue=t.multiple;
   else if(prices&&!/^(?:[$£€]\s*)?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(price))issue=t.badPrice;
   else if(price.length>24)issue=t.badPrice;
   else if(!/^\d+$/.test(count)||!Number.isSafeInteger(+count)||+count<1)issue=t.badCount;
  }
  output.push({row:i+1,id,qty:+count,issue,price,bits:pattern});
 });return output;
}
export function bars(pattern:string){return Array.from(pattern.matchAll(/1+/g),m=>({x:m.index!,w:m[0].length}))}
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
export async function pdf(labels:Label[], paper:string, t:UiStrings, progress:(n:number)=>void){
 const {PDFDocument,StandardFonts}=await import('pdf-lib').catch(()=>{throw Error(t.loadPDF)});
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica);
 const [width,height]=paper==='Letter'?[612,792]:[595.28,841.89];
 const across=2,down=7,cw=(width-48)/across,ch=(height-48)/down,total=labels.reduce((a,b)=>a+b.qty,0);
 let page,idx=0;
 for(const item of labels){
  const strokes=bars(item.bits),moduleWidth=Math.min(2,(cw-18)/(item.bits.length+24));
  const path=strokes.map(({x,w})=>`M${x} 0h${w}v${45/moduleWidth}h-${w}Z`).join('');
  const caption=item.id,size=Math.min(13,(cw-20)/font.widthOfTextAtSize(caption,1));
  for(let n=0;n<item.qty;n++,idx++){
   if(!page||idx%(across*down)===0)page=pdf.addPage([width,height]);
   const x=24+(idx%across+.5)*cw,y=height-24-(Math.floor(idx/across)%down+.5)*ch;
   const ps=Math.min(18,(cw-20)/font.widthOfTextAtSize(item.price,1));
   page.drawText(item.price,{font,size:ps,x:x-font.widthOfTextAtSize(item.price,ps)/2,y:y+27});
   page.drawSvgPath(path,{x:x-item.bits.length*moduleWidth/2,y:y+20,scale:moduleWidth});
   page.drawText(caption,{font,size,x:x-font.widthOfTextAtSize(caption,size)/2,y:y-42});
   if(idx%70===0){progress(Math.floor(idx*90/total));await tick()}
  }
 }
 progress(95);await tick();const bytes=await pdf.save({objectsPerTick:40});
 return new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
}
