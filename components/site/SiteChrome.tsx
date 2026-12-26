'use client';
import {AccountArea} from '@/components/AccountArea';
import {Brand,Header,Footer} from '@/components/Layout';
import {usePathname} from 'next/navigation';
import type {SiteConfig} from '@/lib/site-config';
import {uiStringsFor} from '@/lib/ui-strings';
type Props={config:SiteConfig;currentPath?:string};
function Mark({config}:Props){return <Brand name={config.brandName} logo={config.brandLogo} href="/"/>}
export function SiteHeader({config}:Props){
 const currentPath=usePathname();
 const t=uiStringsFor(config.language);
 return <><a className="skip" href="#main">{t.skipLink}</a><Header actions={<AccountArea/>} brand={<Mark config={config}/>} menuLabel={t.menuTitle} links={config.nav.map(link=><a key={link.href} href={link.href} aria-current={link.href===currentPath?'page':undefined}>{link.label}</a>)}/></>
}
export function SiteFooter({config}:Props){
 const t=uiStringsFor(config.language);
 return <Footer smallprint={<><span>{config.footerNote}</span><a href="https://shipsite.ai/">{t.creditLink}</a></>}><Mark config={config}/>{config.footerGroups?.map(group=><div key={group.title} className="linkStack"><strong>{group.title}</strong>{group.links.map(link=><a key={link.href} href={link.href}>{link.label}</a>)}</div>)}</Footer>
}
