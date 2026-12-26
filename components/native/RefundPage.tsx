import {Section} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';
export default function RefundPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inner refund"><article>
 <Section level={1} title={content.h1} lead={content.heroText}></Section>
 {content.sections.map((s,i)=><Section id={s.id} key={s.id} band={s.id==="refund"} title={s.title} lead={s.body}>{s.id==="refund"&&<><a className="ss-primary" href="/contact/">{t.requestRefund}</a></>}{i===content.sections.length-1?<><a href="/#tool">{t.printExcel}</a></>:null}</Section>)}
 </article></main><SiteFooter config={config}/></>
}
