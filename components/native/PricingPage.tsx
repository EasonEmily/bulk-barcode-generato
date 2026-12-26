import {Section, Plans, PlanCard, Faq} from '@/components/Layout';
import {SiteHeader, SiteFooter} from '@/components/site/SiteChrome';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';

export default function PricingPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 const limits=content.sections.find(s=>s.table)?.table;
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inner pricing">
 <Section level={1} title={content.h1} lead={content.heroText}/>
 {content.sections.map(s=><Section id={s.id} key={s.id} band={!!s.items} title={s.title} lead={s.body}>
 {s.items&&<Plans periods={{month:t.monthChoice,year:t.yearChoice,label:t.billingLabel}}>{s.items.map(({title,body},i)=>{
 const [,price,period,desc]=body.match(/^(\$[\d.]*\d)([^.]*)\. (.*)$/)??[];
 const col=limits?.columns.indexOf(title)??0;
 return <PlanCard key={i} name={title} price={price} period={period} terms={desc} billing={i>0&&i<5?(i%2?'month':'year'):undefined} featured={i===0} features={limits?.rows.slice(0,2).map(r=>`${r.cells[0]}: ${r.cells[col]}`)} action={i===0?<a href="/#tool" className="ss-primary">{content.ctas[0].label}</a>:<span>{t.noSale}</span>}/>;
 })}</Plans>}
 {s.table&&<div className="ss-scroll plan-matrix"><table><caption>{s.table.caption}</caption><thead><tr>{s.table.columns.map(c=><th scope="col" key={c}>{c}</th>)}</tr></thead><tbody>{s.table.rows.map(({cells})=><tr key={cells[0]}><th scope="row">{cells[0]}</th>{cells.slice(1).map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody></table></div>}
 {s.id==='payment'&&<Faq items={content.faq??[]}/>}
 </Section>)}
 </main><SiteFooter config={config}/></>
}
