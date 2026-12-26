import {Section,Points} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';
export default function TermsPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inner terms"><article>
 <Section level={1} title={content.h1} lead={content.heroText}><nav className="policy-index">{content.sections.map(s=><a key={s.id} href={`#${s.id}`}>{s.title}</a>)}</nav></Section>
 {content.sections.map((s,i)=><Section id={s.id} key={s.id} band={i===1} title={s.title} lead={s.body}>{s.items?.length?<Points items={s.items.map(({title,body})=>({title,text:body}))}/>:null}{i===content.sections.length-1?<><a href="/#tool">{t.printExcel}</a></>:null}</Section>)}
 </article></main><SiteFooter config={config}/></>
}
