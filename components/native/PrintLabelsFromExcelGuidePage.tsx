import {Points, Section} from '@/components/Layout';
import {SiteHeader, SiteFooter} from '@/components/site/SiteChrome';
import {ExcelSplitExample} from './ExcelSplitExample';
import type {NativeRouteProps} from './registry';

export default function PrintLabelsFromExcelGuidePage({config, content, route}: NativeRouteProps) {
  return <>
    <SiteHeader config={config} currentPath={route.path}/>
    <main id="main" className="inner">
      <article>
        <Section level={1} title={content.h1} lead={content.heroText}/>
        {content.sections.map(section => (
          <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
            {section.steps?.length ? <Points ordered items={section.steps.map(({title, body}) => ({title, text: body}))}/> : null}
            {section.items?.length ? <Points items={section.items.map(({title, body}) => ({title, text: body}))}/> : null}
            {section.id === 'example' ? <ExcelSplitExample/> : null}
          </Section>
        ))}
        <Section id="print" title="Check the label count and make your PDF">
          <p>In the <a href="/#tool">receiving label tool</a>, choose your price-list workbook for <strong>Product price list</strong> and your delivery workbook for <strong>Receiving sheet</strong>. Match SKU to SKU, take the selling price from the price list and use the received quantity from the receiving sheet.</p>
          <p>If you correct either workbook, select the updated file and run <strong>Match delivery</strong> again. Add up the units actually received on the approved rows you have included. That sum should equal the label count, not the number of rows or the total ordered.</p>
          <p>Check the SKU and selling price in the barcode preview, choose A4 or Letter to match your paper, then select <strong>Make printable label PDF</strong>. Print one Code 128 label for each approved unit received.</p>
          <p>Already have two CSV files? See the <a href="/csv-label-printing/">CSV label printing guide</a> to match them without merging the files.</p>
        </Section>
      </article>
    </main>
    <SiteFooter config={config}/>
  </>;
}
