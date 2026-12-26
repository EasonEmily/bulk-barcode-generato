'use client';
import {useMemo,useState} from 'react';
import {ToolFrame,Fields,Field,PrimaryAction} from '@/components/Layout';
import {check,readSheet,pdf,bars,columns,detect,letter,bits,type Sheet,type Mapping} from '@/lib/labels';
import type {UiStrings} from '@/lib/ui-strings';

const empty:Mapping={id:0,skip:false,qty:-1,priceID:0,price:1,skipPrice:true};
function Barcode({pattern,id,price=''}:{pattern:string;id:string;price?:string}){
 return <div className="ticket"><svg viewBox={`-12 0 ${pattern.length+24} 48`} preserveAspectRatio="none" aria-hidden="true">{bars(pattern).map(({x,w})=><rect key={x} x={x} width={w} height="48"/>)}</svg><span>{id}</span>{price&&<strong>{price}</strong>}</div>
}
export function LabelTool({t}:{t:UiStrings}){
 const [mode,setMode]=useState('paste'),[text,setText]=useState(''),[paper,setPaper]=useState('A4');
 const [file,setFile]=useState<Sheet|null>(null),[prices,setPrices]=useState<Sheet|null>(null);
 const [map,setMap]=useState(empty),[removed,setRemoved]=useState<number[]>([]),[page,setPage]=useState(0);
 const [alternate,setAlternate]=useState({map:empty,removed:[] as number[],page:0});
 const [loading,setLoading]=useState(''),[failure,setFailure]=useState({field:'',message:''}),[progress,setProgress]=useState(-1),[saved,setSaved]=useState(false),[over,setOver]=useState(false);
 const [backup,setBackup]=useState<null|{mode:string;text:string;file:Sheet|null;prices:Sheet|null;map:Mapping;removed:number[];paper:string;page:number;alternate:typeof alternate}>(null);
 const paste=mode==='paste',busy=!!loading||progress>=0;
 const rows=useMemo(()=>paste?(text?text.replace(/\r?\n$/,'').split(/\r?\n/).map(id=>[id]):[]):file?.rows||[],[paste,file,text]);
 const limit=rows.length-Number(map.skip)>1000;
 const labels=useMemo(()=>limit?[]:check(rows,map,paste?null:prices,t),[rows,map,prices,t,paste,limit]);
 const valid=labels.filter(l=>!l.issue&&!removed.includes(l.row)),count=valid.reduce((n,l)=>n+l.qty,0);
 const problem=limit?t.limit:count>20000?t.countLimit:labels.length&&!count?t.invalid:'';
 const ready=!problem&&count>0;
 const reset=()=>{setPage(0);setSaved(false);setFailure({field:'',message:''})};
 function update(changes:Partial<Mapping>){setMap({...map,...changes});reset()}
 function resetInput(){reset();setAlternate({map:empty,removed:[],page:0});setRemoved([]);setMap(empty);setPrices(null);setText('');setFile(null)}
 async function load(f:File|undefined,isPrice=false){
  if(!f||busy)return;
  const field=isPrice?'prices':'file';setLoading(field);setFailure({field:'',message:''});
  try{
   const sheet=await readSheet(f,t),header=sheet.rows[0],id=detect(header,'id'),qty=detect(header,'qty'),price=detect(header,'price');
   if(isPrice){setPrices(sheet);update({priceID:Math.max(0,id),price:price<0?Math.min(1,columns(sheet.rows).length-1):price,skipPrice:id>=0||price>=0})}
   else{setFile(sheet);setRemoved([]);update({id:Math.max(id,0),qty,skip:id>=0||qty>=0})}
  }catch(e){setFailure({field,message:e instanceof Error?e.message:t.badFile})}finally{setLoading('')}
 }
 async function download(){
  if(busy)return;
  if(!ready){document.getElementById(paste?'ids':file?'column':'file')?.focus();return}
  setProgress(0);setSaved(false);setFailure({field:'',message:''});
  try{
   const result=await pdf(valid,paper,t,setProgress);
   const url=URL.createObjectURL(result),a=document.createElement('a');a.href=url;a.download=`labels-${paper}.pdf`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);setSaved(true);
  }catch(e){setFailure({field:'pdf',message:e instanceof Error&&e.message===t.loadPDF?t.loadPDF:t.failedPDF})}finally{setProgress(-1)}
 }
 function sample(){
  if(busy)return;
  if(backup){setText(backup.text);setFile(backup.file);setMode(backup.mode);setPrices(backup.prices);setMap(backup.map);setRemoved(backup.removed);setPaper(backup.paper);reset();setPage(backup.page);setAlternate(backup.alternate);setBackup(null)}
  else{setBackup({mode,text,file,prices,map,removed,page,paper,alternate});resetInput();setMode('paste');setText(t.sampleIDs)}
  document.getElementById('tool')?.scrollIntoView({block:'start'});
 }
 function select(key:'id'|'qty'|'priceID'|'price',label:string,sheet:Sheet){
  const name=key==='id'?'column':key;
  return <Field label={label} htmlFor={name}><select id={name} value={letter(map[key])} onChange={e=>{update({[key]:e.target.selectedIndex-(key==='qty'?1:0)})}}>{key==='qty'&&<option value="">{t.each}</option>}{columns(sheet.rows).map((v,i)=><option key={v} value={v}>{v}{(sheet===file?map.skip:map.skipPrice)&&sheet.rows[0][i]?`: ${sheet.rows[0][i].slice(0,30)}`:''}</option>)}</select></Field>
 }
 const error=(field:string)=>failure.field===field?<p role="alert">{failure.message}</p>:loading===field?<p role="status">{t.reading}</p>:null;
 const stage=backup?'idle':progress>=0?'working':failure.field==='pdf'?'error':saved?'success':'idle';
 return <><div data-capability="labels" data-operation="labels" data-state={stage} data-error={stage==="error"?"pdf":undefined}><ToolFrame id="tool" label={t.input} error="pdf" state={stage} input={
 <fieldset disabled={busy} className="composer">
 <Fields columns={2}><Field label={t.input} htmlFor="mode"><select id="mode" data-tool-input="mode" value={mode} onChange={e=>{setAlternate({map,removed,page});setMode(e.target.value);reset();setMap(alternate.map);setRemoved(alternate.removed);setPage(alternate.page)}}><option value="paste">{t.paste}</option><option value="file">{t.file}</option></select></Field>
 <Field label={t.paper} htmlFor="paper"><select id="paper" data-tool-input="paper" value={paper} onChange={e=>{setPaper(e.target.value);setSaved(false)}}><option>A4</option><option>Letter</option></select></Field></Fields>
 <div hidden={!paste}><Field label={t.ids} htmlFor="ids"><textarea id="ids" data-tool-input="ids" spellCheck={false} placeholder={t.placeholder} value={text} rows={rows.length?3:7} onChange={e=>{setText(e.target.value);setRemoved([]);reset()}}/></Field></div>
 <div className="sheetControls" hidden={paste}>
 <label className={`fileSlot ${over?'drag':''} ${file?'loaded':''}`} onDragOver={e=>{e.preventDefault();setOver(true)}} onDragLeave={()=>setOver(false)} onDrop={e=>{e.preventDefault();setOver(false);void load(e.dataTransfer.files[0])}}>
 <input type="file" id="file" data-tool-input="file" accept=".csv,.xlsx" onChange={e=>{const input=e.currentTarget;Object.assign(input,{shipsiteFileReady:load(input.files?.[0])});input.value=''}}/><span>{file?.name||t.fileHint}</span><b>{t.choose}</b></label>{error('file')}
 {file&&<><Fields columns={2}>{select('id',t.column,file)}{select('qty',t.quantity,file)}</Fields><div className="tools"><label><input type="checkbox" checked={map.skip} onChange={e=>update({skip:e.target.checked})}/>{t.header}</label>
 <label className="pickPrice"><input type="file" id="prices" accept=".xlsx,.csv" onChange={e=>{void load(e.currentTarget.files?.[0],true);e.currentTarget.value=''}}/>{prices?.name||t.priceFile}</label></div>{error('prices')}
 {prices&&<><Fields columns={2}>{select('priceID',t.priceID,prices)}{select('price',t.price,prices)}</Fields><div className="tools"><label><input type="checkbox" checked={map.skipPrice} onChange={e=>update({skipPrice:e.target.checked})}/>{t.priceHeader}</label><button className="quiet" onClick={()=>{setPrices(null);reset()}}>{t.remove}</button></div></>}
 </>}
 </div>
 {problem&&<p role="alert">{problem}</p>}
 {rows.length>0&&<div className="tools">{paste&&<label><input type="checkbox" checked={map.skip} onChange={e=>update({skip:e.target.checked})}/>{t.header}</label>}<button type="button" className="quiet" onClick={resetInput}>{t.clear}</button></div>}
 <PrimaryAction aria-disabled={!ready||busy} onClick={download}>{loading?t.reading:progress>=95?t.saving:progress>=0?`${t.processing} ${progress}%`:ready?t.download:paste?t.needIDs:file?t.invalid:t.needFile}</PrimaryAction>
 {progress>=0&&<progress value={progress} max={100} aria-label={t.processing}/>}{error('pdf')}
 {saved&&<p role="status">{t.saved} {!backup&&<a href="/contact/">{t.feedback}</a>}</p>}
 {!rows.length&&<p className="smallprint">{t.hint}</p>}
 </fieldset>}
 result={labels.length>0&&<div className="proof" data-tool-output="labels" data-state="result">
 <div className="tools"><strong>{backup&&`${t.sample}: `}{count} {t.labels}</strong><span>{labels.filter(l=>l.issue).length} {t.flagged}, {removed.length} {t.excluded}</span></div>
 <div className="proofRows">{labels.slice(page*4,page*4+4).map(l=>{const out=removed.includes(l.row);return <div key={l.row} className="proofRow"><div className="tools"><span>{t.row} {l.row}{!l.issue&&` × ${l.qty}`}</span><button disabled={busy} className="quiet" onClick={()=>{setSaved(false);setRemoved(out?removed.filter(n=>n!==l.row):[...removed,l.row])}}>{out?t.include:t.exclude}</button></div>{out?<p>{l.id} ({t.excluded})</p>:l.issue?<p className="flag">{l.id} {l.issue}</p>:<Barcode pattern={l.bits} id={l.id} price={l.price}/>}</div>})}</div>
 {labels.length>4&&<div className="tools"><button className="quiet" disabled={!page} onClick={()=>setPage(page-1)}>{t.previous}</button><span>{page+1} / {Math.ceil(labels.length/4)}</span><button className="quiet" disabled={(page+1)*4>=labels.length} onClick={()=>setPage(page+1)}>{t.next}</button></div>}
 </div>} />
 </div>
 <div className="specimen" data-shipsite-sample="labels"><div><strong>{t.sample}</strong><pre>{t.sampleIDs}</pre></div>{t.sampleIDs.split('\n').map(id=><Barcode key={id} pattern={bits(id)} id={id}/>)}<button className="quiet" disabled={busy} onClick={sample}>{backup?t.undo:t.try}</button></div></>
}
