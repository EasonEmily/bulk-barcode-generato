'use client';
import {Brand,Header,Footer} from '@/components/Layout';
import {usePathname} from 'next/navigation';
import {useLayoutEffect} from 'react';
import {automated,mayReport} from '@/lib/shipsite-events';
import {firstPartyOnly} from '@/lib/shipsite-measure-mode';
import type {SiteConfig} from '@/lib/site-config';
import {uiStringsFor} from '@/lib/ui-strings';
type Props={config:SiteConfig;currentPath?:string};

const plausibleSrc='https://plausible.shipsolo.io/js/script.js';
const pendingPlausible:unknown[][]=[];
const plausibleQueue=Object.assign((...args:unknown[])=>{
 if(mayReport())pendingPlausible.push(args);
},{q:pendingPlausible});

// The measurement kit owns permission and custom events. The standard
// Plausible script owns its automatic pageviews, including history changes.
function syncPlausible(domain:string){
 const w=window as Window & {plausible?:(...args:unknown[])=>void};
 const existing=Array.from(document.scripts).find(script=>script.src===plausibleSrc);
 const allowed=mayReport();
 if(!allowed){
  pendingPlausible.length=0;
  if(existing?.dataset.shipsitePlausible==='1'){
   // Removing an executed script does not remove its history listeners.
   // Only manage the vendor's opt-out if it wasn't already set by the visitor.
   try{
    if(localStorage.getItem('plausible_ignore')===null){
     localStorage.setItem('plausible_ignore','true');
     localStorage.setItem('shipsite_plausible_paused','1');
    }
   }catch{/* Browser storage may be unavailable. */}
  }
  return;
 }
 try{
  if(localStorage.getItem('shipsite_plausible_paused')==='1'){
   localStorage.removeItem('plausible_ignore');
   localStorage.removeItem('shipsite_plausible_paused');
  }
  if(localStorage.getItem('plausible_ignore')==='true')return;
 }catch{/* The kit still gates every custom event. */}
 if(existing||w.plausible)return;
 const script=document.createElement('script');
 script.src=plausibleSrc;
 script.dataset.domain=domain;
 script.dataset.shipsitePlausible='1';
 script.async=true;
 // Preserve permitted actions during the asynchronous vendor download.
 w.plausible=plausibleQueue;
 script.onerror=()=>{
  pendingPlausible.length=0;
  if(w.plausible===plausibleQueue)delete w.plausible;
 };
 script.onload=()=>{pendingPlausible.length=0;};
 document.head.appendChild(script);
}

function usePlausible(domain:string,path:string){
 useLayoutEffect(()=>{
  if(process.env.NEXT_PUBLIC_BUILD_ENV!=='production'||firstPartyOnly||automated()||
     domain!=='barcodelabelsfromexcel.com'||location.origin!==`https://${domain}`)return;
  const sync=()=>syncPlausible(domain);
  sync();
  window.addEventListener('shipsite:analytics-consent',sync);
  window.addEventListener('pageshow',sync);
  window.addEventListener('focus',sync);
  return ()=>{
   window.removeEventListener('shipsite:analytics-consent',sync);
   window.removeEventListener('pageshow',sync);
   window.removeEventListener('focus',sync);
  };
 },[domain,path]);
}
function Mark({config}:Props){return <Brand name={config.brandName} logo={config.brandLogo} href="/"/>}
export function SiteHeader({config}:Props){
 const currentPath=usePathname();
 usePlausible(config.domain,currentPath);
 const t=uiStringsFor(config.language);
 return <><a className="skip" href="#main">{t.skipLink}</a><Header brand={<Mark config={config}/>} menuLabel={t.menuTitle} links={config.nav.map(link=><a key={link.href} href={link.href} aria-current={link.href===currentPath?'page':undefined}>{link.label}</a>)}/></>
}
export function SiteFooter({config}:Props){
 const t=uiStringsFor(config.language);
 return <Footer smallprint={<><span>{config.footerNote}</span><a href="https://shipsite.ai/">{t.creditLink}</a></>}><Mark config={config}/>{config.footerGroups?.map(group=><div key={group.title} className="linkStack"><strong>{group.title}</strong>{group.links.map(link=><a key={link.href} href={link.href}>{link.label}</a>)}</div>)}</Footer>
}
