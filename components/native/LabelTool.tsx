'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {ToolFrame,Fields,Field,PrimaryAction} from '@/components/Layout';
import {check,readSheet,pdf,bars,columns,infer,initial,type Sheet,type Mapping,type Label} from '@/lib/labels';
import type {UiStrings} from '@/lib/ui-strings';

type Files={prices:Sheet|null;delivery:Sheet|null};
const blank:Files={prices:null,delivery:null};
const frame=()=>new Promise(resolve=>setTimeout(resolve,50));
function Barcode({item}:{item:Label}){
 return <div className="ticket"><strong>{item.price}</strong><svg viewBox={`-12 0 ${item.bits.length+24} 48`} preserveAspectRatio="none" aria-hidden="true">{bars(item.bits).map(({x,w})=><rect key={x} x={x} width={w} height="48"/>)}</svg><span>{item.id}</span></div>
}
function example(t:UiStrings){
 const prices={name:'tea-prices.csv',rows:[[t.sampleSKU,t.price],[t.sampleCode,t.sampleCost]]};
 const delivery={name:'tea-delivery.csv',rows:[[t.sampleSKU,t.sampleDelivery,t.sampleOrdered],[t.sampleCode,'2','5']]};
 return {prices,delivery};
}
const start={files:blank,map:initial,paper:'A4',removed:[] as number[],labels:[] as Label[],url:'',page:0,first:0,issues:false};
export function LabelTool({t}:{t:UiStrings}){
 const [batch,set]=useState(start),[backup,save]=useState<typeof start|null>(null);
 const {files,map,paper,labels,removed,page,first,issues,url}=batch;
 const amend=(values:Partial<typeof start>)=>set(old=>({...old,...values}));
 const [loading,load]=useState(''),[failure,fail]=useState({field:'',message:''}),[progress,advance]=useState(-1),[over,hover]=useState('');
 const options=useRef<HTMLDetailsElement>(null);
 const sample=useMemo(()=>example(t),[t]);
 const specimen=check(sample.delivery.rows,initial,sample.prices,t)[0];
 const busy=!!loading||progress>=0,matched=!!labels.length;
 const {prices,delivery}=files;
 const kept=labels.filter(l=>!l.issue&&!removed.includes(l.row)),flagged=labels.filter(l=>l.issue);
 const count=kept.reduce((n,l)=>n+l.qty,0),list=issues?flagged:labels;
 const units=useMemo(()=>count>20000?[]:kept.flatMap(l=>Array<Label>(l.qty).fill(l)),[labels,removed,count]);
 const ready=!!prices&&!!delivery,problem=count>20000?t.countLimit:!count?t.invalid:'';
 const clearError=()=>fail({field:'',message:''});
 const forget=()=>{if(url)setTimeout(()=>URL.revokeObjectURL(url),60000);clearError()};
 function reset(next:Files,mapping:Mapping){forget();amend({...start,paper,files:next,map:mapping})}
 function update(values:Partial<Mapping>){reset(files,{...map,...values})}
 function showError(field:string,message:string){fail({field,message})}
 function error(field:string){return failure.field===field?<p role="alert">{failure.message}</p>:null}
 useEffect(()=>{if(matched)document.getElementById('summary')?.scrollIntoView({block:'nearest'})},[matched]);
 async function choose(file:File|undefined,key:keyof Files){
  if(!file||busy)return;
  load(key);clearError();
  try{
   const sheet=await readSheet(file,t),next={...files,[key]:sheet};
   reset(next,infer(next.prices,next.delivery));
  }catch(e){showError(key,e instanceof Error&&[t.badFile,t.badCSV,t.wrongType,t.loadSheet].includes(e.message)?e.message:t.badFile)}finally{load('')}
 }
 async function match(){
  if(busy)return;
  if(!prices||!delivery){document.getElementById(!prices?'prices':'delivery')?.focus();return}
  if(map.id===map.qty||map.price===map.priceID||map.price<0||map.qty<0||map.price>=columns(prices.rows).length||map.qty>=columns(delivery.rows).length){
   if(options.current)options.current.open=true;showError('mapping',t.mapping);return;
  }
  if(options.current)options.current.open=false;
  clearError();load('match');await frame();
  try{const result=check(delivery.rows,map,prices,t);if(!result.length)showError('match',t.noRows);else amend({labels:result})}
  catch{showError('match',t.badFile)}finally{load('')}
 }
 async function make(){
  if(busy||problem)return;
  advance(0);clearError();
  try{await frame();const blob=await pdf(kept,paper,t,advance);amend({url:URL.createObjectURL(blob)})}
  catch(e){showError('pdf',e instanceof Error&&e.message===t.loadPDF?t.loadPDF:t.failedPDF)}finally{advance(-1)}
 }

 function demo(){
  if(busy)return;
  clearError();if(options.current)options.current.open=false;
  if(backup){forget();set(backup);save(null)}else{save(batch);set({...start,files:sample})}
  document.getElementById('tool')?.scrollIntoView({block:'start'});
 }
 function slot(key:keyof Files,title:string,hint:string){
  const sheet=files[key];
  return <div className="source"><label className={`fileSlot ${over===key?'drag':''} ${sheet?'loaded':''}`} onDragOver={e=>{e.preventDefault();hover(key)}} onDragLeave={()=>hover('')} onDrop={e=>{e.preventDefault();hover('');void choose(e.dataTransfer.files[0],key)}}>
   <input type="file" id={key} data-tool-input={key} aria-label={title} accept=".csv,.xlsx" onChange={e=>{const input=e.currentTarget;Object.assign(input,{shipsiteFileReady:choose(input.files?.[0],key)});input.value=''}}/>
   <strong>{title}</strong><span>{loading===key?t.reading:sheet?.name||hint}</span>
   <b><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 15V3m-6 6 6-6 6 6M4 14v6h16v-6"/></svg>{sheet?t.change:t.choose}</b></label>{error(key)}</div>
 }
 function select(key:'id'|'qty'|'priceID'|'price',label:string,sheet:Sheet){
  return <Field label={label} htmlFor={key}><select id={key} value={map[key]} onChange={e=>update({[key]:+e.target.value})}><option disabled value={-1}>{t.chooseCol}</option>{columns(sheet.rows).map((v,i)=><option key={v} value={i}>{v}{sheet.rows[0][i]?`: ${sheet.rows[0][i].slice(0,32)}`:''}</option>)}</select></Field>
 }
 function pager(index:number,len:number,size:number,move:(page:number)=>void){return len>size?<div className="tools pager"><button className="quiet" disabled={!index||busy} onClick={()=>move(index-1)}>{t.previous}</button><span>{index+1} / {Math.ceil(len/size)}</span><button className="quiet" disabled={busy||(index+1)*size>=len} onClick={()=>move(index+1)}>{t.next}</button></div>:null}
 const stage=backup?'idle':progress>=0||loading==='match'?'working':failure.field?'error':url?'success':matched?'result':'idle';
 return <><div className={`receiver ${matched?'matched':''}`} data-capability="receive" data-operation="receive" data-state={stage} data-error={failure.field||undefined} data-shipsite-sample={backup?'receive':undefined}><ToolFrame id="tool" label={t.input} state={stage} input={
 <fieldset disabled={busy} className="composer">
 <div className="sources">{slot('prices',t.product,t.pricesHint)}{slot('delivery',t.delivery,t.deliveryHint)}</div>
 {!matched&&<PrimaryAction aria-disabled={!ready||busy} onClick={match}>{loading==='match'?t.matching:loading?t.reading:ready?t.match:prices?t.addReceipt:delivery?t.addPrice:t.addBoth}</PrimaryAction>}
 {error('match')}
 {!prices&&!delivery?<p className="smallprint">{t.formatHint}</p>:<div className="settings"><details ref={options}><summary>{t.options}</summary>
 {prices&&<><Fields columns={2}>{select('priceID',t.priceID,prices)}{select('price',t.price,prices)}</Fields><label><input type="checkbox" checked={map.skipPrice} onChange={e=>update({skipPrice:e.target.checked})}/>{t.priceHeader}</label></>}
 {delivery&&<><Fields columns={2}>{select('id',t.deliveryID,delivery)}{select('qty',t.quantity,delivery)}</Fields><label><input type="checkbox" checked={map.skip} onChange={e=>update({skip:e.target.checked})}/>{t.receiptHeader}</label></>}
 {error('mapping')}<Field label={t.paper} htmlFor="paper"><select id="paper" value={paper} onChange={e=>{forget();amend({paper:e.target.value,url:''})}}><option>A4</option><option>Letter</option></select></Field></details>
 <button className="quiet" onClick={()=>{if(backup)demo();else reset(blank,initial)}}>{backup?t.undo:t.clear}</button></div>}
 </fieldset>}
 result={matched&&<div className="proof" data-tool-output="receive" data-state="result">
 <div className="tools" id="summary" role="status"><strong>{backup&&`${t.sample}: `}{count} {count===1?t.labelOne:t.labels}</strong><span>{kept.length} {t.approved}, {flagged.length} {flagged.length===1?t.reviewOne:t.reviewMany}, {removed.length} {t.excluded}</span></div>
 <div className="workbench"><div className="review">
 <div className="tools"><strong>{t.review}</strong>{flagged.length>0&&<button className="quiet" disabled={busy} onClick={()=>amend({issues:!issues,page:0})}>{issues?t.allRows:t.issuesOnly}</button>}</div>
 {list.slice(page*4,page*4+4).map(l=>{const out=removed.includes(l.row);return <div key={l.row} className={`line ${l.issue?'flag':''}`}><span>{t.row} {l.row}</span><b>{l.id}</b>{l.issue?<span>{l.issue}</span>:<><span>{out?t.excluded:`${l.price} × ${l.qty}`}</span><button disabled={busy} className="quiet" onClick={()=>{forget();amend({url:'',first:0,removed:out?removed.filter(n=>n!==l.row):[...removed,l.row]})}}>{out?t.include:t.exclude}</button></>}</div>})}
 {pager(page,list.length,4,p=>amend({page:p}))}</div>
 <div className="liner">{units.length>0&&<><div className="tools"><strong>{t.preview}</strong><span>{paper}</span></div><div className="proofRows">{units.slice(first*2,first*2+2).map((item,i)=><div key={i}><Barcode item={item}/><span>{t.row} {item.row}</span></div>)}</div>{pager(first,units.length,2,p=>amend({first:p}))}</>}
 {problem?<p role="alert">{problem}</p>:url?<><div className="tools"><a className="ss-primary" download={`labels-${paper}.pdf`} href={url}>{t.download}</a><a className="quiet" target="_blank" rel="noopener" href={url}>{t.print}</a></div><p role="status">{t.saved} {!backup&&<a href="/contact/">{t.feedback}</a>}</p></>:<PrimaryAction aria-disabled={busy} onClick={make}>{progress>=95?t.saving:progress>=0?`${t.processing} ${progress}%`:t.make}</PrimaryAction>}
 {progress>=0&&<progress value={progress} max={100} aria-label={t.processing}/>}{error('pdf')}</div></div>
 </div>}/></div>
 {!backup&&<div className="specimen" data-shipsite-sample="receive"><div><strong>{t.sampleCaption}</strong><p>{t.samplePrice}: {specimen.id}, {specimen.price}</p><p>{t.sampleOrdered}: 5, {t.sampleDelivery}: {specimen.qty}</p><button className="quiet" disabled={busy} onClick={demo}>{t.try}</button></div><Barcode item={specimen}/><Barcode item={specimen}/></div>}</>
}
