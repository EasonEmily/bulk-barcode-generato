import {Closing,Points,Section} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import type {NativeRouteProps} from './registry';
import styles from '@/app/csv-label-printing/guide.module.css';

const priceCsv = ["SKU,Price", "TEA-054,$8.75"].join("\n");
const receivingCsv = ["SKU,Received,Ordered", "TEA-054,2,5"].join("\n");

export default function CsvLabelPrintingGuidePage({config,content,route}: NativeRouteProps) {
  const heading = content.h1 || "CSV label printing from two original files";
  const hint = content.heroText || "Check the column match, which rows can print, and how many labels to make.";
  return <>
    <SiteHeader config={config} currentPath={route.path}/>
    <main id="main" className="inner">
      <article>
        <Section level={1} title={heading} lead={hint}/>
        <Section id="example" title="TEA-054, ordered 5, received 2" lead="The price list shows a selling price of $8.75 for TEA-054. The receiving sheet shows ordered 5 and received 2. Print 2 Code 128 labels that show $8.75 and encode TEA-054. Do not print 5 labels for the ordered quantity.">
          <div className={styles.samples}>
            <figure className={styles.sheet}>
              <figcaption>Price list, original CSV</figcaption>
              <pre>{priceCsv}</pre>
            </figure>
            <figure className={styles.sheet}>
              <figcaption>Receiving sheet, original CSV</figcaption>
              <pre>{receivingCsv}</pre>
            </figure>
          </div>
        </Section>
        <Section id="columns" title="How the original columns line up" lead="Match SKU to SKU, or barcode to barcode when that is the column in both files. Take the selling price from the price list. Take the label count from the receiving sheet's received column, not the ordered column.">
          <div className="ss-scroll">
            <table>
              <caption>Original column names and what they are for</caption>
              <thead>
                <tr><th>Purpose</th><th>Price list</th><th>Receiving sheet</th></tr>
              </thead>
              <tbody>
                <tr><td>Identifier</td><td>SKU, or Barcode if both files use barcodes</td><td>SKU, or Barcode if both files use barcodes</td></tr>
                <tr><td>Selling price</td><td>Price ($8.75 for TEA-054)</td><td>Not used</td></tr>
                <tr><td>Labels to print</td><td>Not used</td><td>Received (2 for TEA-054)</td></tr>
                <tr><td>Order quantity, not the print count</td><td>Not used</td><td>Ordered (5 for TEA-054)</td></tr>
              </tbody>
            </table>
          </div>
        </Section>
        <Section id="hold" title="When to wait before printing" lead="Hold printing until the two original files agree. You do not need to merge the CSVs, and you do not need to copy a row once for each unit.">
          <Points items={[
            {title: "No matching price", text: "The receiving SKU or barcode is missing from the price list, or the price cell is empty. A similar product name is not a match. Wait and correct the price list."},
            {title: "Duplicate price records", text: "The same SKU or barcode appears on more than one price-list row. Wait until that code has one price. Do not pick between duplicate price records on the label."},
            {title: "Missing required columns", text: "Wait if the two files do not share a SKU column or a barcode column, if the price list has no price column, or if the receiving sheet has no received-quantity column."},
          ]}/>
          <p>Leave both files in their original shape. Do not merge the price list and the receiving sheet into one CSV, and do not expand TEA-054 into two rows or five rows. A received quantity of 2 already means 2 Code 128 labels.</p>
        </Section>
        <Closing id="try" title="Try this same example" line={"Open the [receiving label tool](/#tool) and choose Try sample. That sample is TEA-054 at $8.75, ordered 5, received 2. Press Match delivery, confirm 2 labels rather than 5, then press Make printable label PDF. You can also drop these two original CSVs onto Product price list and Receiving sheet. No plug-in and no store connection."} action={<a className="ss-primary" href="/#tool">Try this example in the receiving label tool</a>}/>
      </article>
    </main>
    <SiteFooter config={config}/>
  </>;
}
