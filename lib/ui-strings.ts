// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.
//
// The site's to write and extend: the starter ships it empty.

/** Every string the site's code uses, in the primary language. */
const primary = {
  msgName:'Name',msgEmail:'Reply email',msgText:'Message',msgSending:'Sending…',msgSend:'Send message',msgStored:'Message saved. Thank you for getting in touch.',msgFailed:'Could not save your message. Check the fields and try again.',
  monthChoice:'Monthly',yearChoice:'Yearly',billingLabel:'Billing period',noSale:'Coming soon',requestRefund:'Contact support',

  product:'Product price list',delivery:'Receiving sheet',pricesHint:'SKU or barcode and price',deliveryHint:'SKU or barcode and received quantity',
  formatHint:'Drop XLSX or CSV files here. Both stay in your browser.',addBoth:'Add both files',addPrice:'Add a price list',addReceipt:'Add a receiving sheet',
  match:'Match delivery',matching:'Matching rows…',options:'More options',mapping:'Choose separate ID and value columns in More options.',noRows:'No receiving rows. Check the header setting or choose a different sheet.',
  deliveryID:'Receiving ID',receiptHeader:'Receiving sheet has a header',make:'Make printable label PDF',print:'Open PDF to print',retryPrint:'Download the PDF and print from your PDF reader.',
  reviewOne:'row to review',reviewMany:'rows to review',labelOne:'label',approved:'approved',preview:'Print preview',allRows:'All rows',issuesOnly:'Review only',change:'Change file',
  samplePrice:'Price list',sampleDelivery:'Received',sampleOrdered:'Ordered',sampleSKU:'SKU',sampleCost:'$8.75',sampleCode:'TEA-054',sampleCaption:'Sample delivery',
  chooseCol:'Choose column',printing:'Preparing print…',
  badFile: 'Choose a nonempty CSV or XLSX file with readable rows on its first sheet.',
  badCSV: 'Check the quote marks in the CSV or save it as XLSX and try again.',
  loadSheet: 'The spreadsheet reader could not load. Check your connection and choose the file again.',
  loadPDF: 'The PDF writer could not load. Check your connection and retry.',
  failedPDF: 'The PDF could not be created. Your rows are still here. Try again.',
  missingID: 'Blank ID', badID: 'Use printable ASCII characters', longID: 'Too wide for this label', noMatch: 'No matching price', multiple: 'Duplicate price entries', badPrice: 'Check price', badCount: 'Check received quantity',
  skip: 'Skip to content', menu: 'Menu', credit: 'Built with ShipSite', navLabel: 'Main navigation',
  input: 'Input', paste: 'Paste IDs', file: 'CSV or XLSX file', choose: 'Choose file', paper: 'Paper', ids: 'One ID per line', placeholder: '00123\nBIN-B2', column: 'ID column', header: 'First row is a header', clear: 'Clear',
  needIDs: 'Add IDs to download', needFile: 'Choose a file to download', download: 'Download PDF', reading: 'Reading spreadsheet…', processing: 'Drawing labels…', saving: 'Saving PDF…', saved: 'PDF ready. Print at actual size.',
  priceFile: 'Match a price list', quantity: 'Received quantity', each: 'One each', priceID: 'Price list ID', price: 'Price column', priceHeader: 'Price list has a header', remove: 'Remove price list',
  label: 'Label PDF', row: 'Row', labels: 'labels', flagged: 'flagged', excluded: 'excluded', exclude: 'Exclude', include: 'Restore', previous: 'Previous', next: 'Next', review: 'Review rows', invalid: 'Fix a flagged row or restore a valid ID to print.',
  sample: 'Sample', try: 'Try sample', undo: 'Return to my batch', again: 'Make barcode labels', hint: 'Code 128 labels. Up to 1,000 rows free per batch.', limit: 'Free batches include 1,000 source rows. Split this list into smaller batches.', countLimit: 'Reduce quantities to print up to 20,000 labels in one file.', perBatch: 'Source rows',
  faqTitle:"Printing questions",skipLink:"Skip to content",menuTitle:"Menu",creditLink:"Built with ShipSite",backTitle:"Match a delivery",
  sampleIDs: '00123\nBIN-B2', wrongType: 'Choose a CSV or XLSX file.', printExcel: 'Print Barcode Labels from Excel', fileHint: 'Drop your delivery sheet here', feedback: 'Send feedback',
  // toolErrorTooLarge: "This file is over {limit}. Trim it or pick a smaller one.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
