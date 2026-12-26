import {Section,Points,Faq,Closing} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {MessageForm} from './MessageForm';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';
export default function TermsPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inner terms"><article>
 <Section level={1} title={content.h1} lead={content.heroText}></Section>
 {content.sections.map((s,i)=><Section id={s.id} key={s.id} band={i===1} title={s.title} lead={s.body}>{s.items?.length?<Points items={s.items}/>:null}{i===content.sections.length-1?<><a href="/">{t.printExcel}</a></>:null}</Section>)}
 </article></main><SiteFooter config={config}/></>
}
