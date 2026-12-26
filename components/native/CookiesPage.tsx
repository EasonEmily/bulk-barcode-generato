import {Section} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';
export default function CookiesPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inner cookies"><article>
 <Section level={1} title={content.h1} lead={content.heroText}></Section>
 {content.sections.map((s,i)=><Section id={s.id} key={s.id} band={i===0} title={s.title} lead={s.body}>{i===content.sections.length-1?<><a href="/#tool">{t.printExcel}</a></>:null}</Section>)}
 </article></main><SiteFooter config={config}/></>
}
