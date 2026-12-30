import {HeroTool,Section,Points,Faq,Closing} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {LabelTool} from './LabelTool';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';
export default function HomePage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main">
 <HeroTool title={content.h1} intro={content.heroText}><LabelTool t={t}/></HeroTool>
 {content.sections.map((s,i)=><Section key={s.id} id={s.id==="tool"?"receiving-guide":s.id} title={s.title} lead={s.body} band={i%2===1}>{s.steps?.length?<Points ordered items={s.steps.map(({title,body})=>({title,text:body}))}/>:null}{s.items?.length?<Points items={s.items.map(({title,body})=>({title,text:body}))}/>:null}{s.id==="columns"?<>
 <p><strong>Are your price list and receiving sheet on different tabs in one workbook?</strong> The tool reads only the first worksheet, even if you select the same file twice. Keep the original and copy each tab into its own new workbook. <a href="/print-labels-from-excel/">See how to print labels from Excel using the two copies</a>.</p>
 <p><a href="/csv-label-printing/">CSV label printing guide: match a price list and a receiving sheet without merging the files</a></p>
 </>:null}</Section>)}
 {content.faq?.length?<Section title={t.faqTitle}><Faq items={content.faq}/></Section>:null}
 <Closing title={t.printExcel} action={<a className="ss-primary" href="#tool">{t.backTitle}</a>}/>
 </main><SiteFooter config={config}/></>
}
