import {Section,Points,Faq,Closing} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {MessageForm} from './MessageForm';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';
export default function ContactPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inner contact">
 <Section level={1} title={content.h1} lead={content.heroText}><MessageForm t={t}/></Section>
 {content.sections.map((s,i)=><Section id={s.id} key={s.id} band={false} title={s.title} lead={s.body}>{i===content.sections.length-1?<></>:null}</Section>)}
 </main><SiteFooter config={config}/></>
}
