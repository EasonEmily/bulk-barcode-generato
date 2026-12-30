'use client';

import {useState} from 'react';
import {check, infer, type Sheet} from '@/lib/labels';
import {uiStringsFor} from '@/lib/ui-strings';
import styles from './ExcelSplitExample.module.css';

const t = uiStringsFor('en');
const samplePrices: Sheet = {
  name: 'prices.xlsx',
  rows: [
    ['SKU', 'Price'],
    ['00123', '$8.75'],
    ['00456', '$6.50'],
  ],
};
const sampleReceiving: Sheet = {
  name: 'receiving.xlsx',
  rows: [
    ['SKU', 'Ordered', 'Received'],
    ['00123', '5', '2'],
    ['00465', '4', '4'],
  ],
};

function isQuantity(header: string) {
  return header === 'Ordered' || header === 'Received';
}

async function downloadWorkbook(title: string, sheet: Sheet) {
  const excel = await import('exceljs');
  const book = new excel.Workbook();
  const page = book.addWorksheet(title);
  const [headers, ...rows] = sheet.rows;
  page.addRow(headers).font = {bold: true};
  headers.forEach((_, i) => { page.getColumn(i + 1).width = 18; });
  for (const values of rows) {
    const row = page.addRow(values.map((value, i) => {
      // Keep invalid quantities as entered so the tool can flag them on import.
      if (isQuantity(headers[i]) && /^\d+$/.test(value) && Number.isSafeInteger(Number(value))) {
        return Number(value);
      }
      return value;
    }));
    row.getCell(1).numFmt = '@';
  }
  const bytes = await book.xlsx.writeBuffer();
  const blob = new Blob([new Uint8Array(bytes)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = sheet.name;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}

type EditorProps = {
  title: string;
  sheet: Sheet;
  onChange: (sheet: Sheet) => void;
};

function SheetEditor({title, sheet, onChange}: EditorProps) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [headers, ...rows] = sheet.rows;

  function edit(row: number, column: number, value: string) {
    const next = sheet.rows.map((values, i) => i === row
      ? values.map((cell, j) => j === column ? value : cell)
      : values);
    onChange({...sheet, rows: next});
  }

  async function download() {
    setFailed(false);
    setSaving(true);
    try {
      await downloadWorkbook(title, sheet);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return <div className={styles.editor}>
    <table>
      <caption>{title}</caption>
      <thead>
        <tr>
          <th scope="col" aria-label="Excel row number">#</th>
          {headers.map(header => <th key={header} scope="col">{header}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((values, i) => <tr key={i}>
          <th scope="row">{i + 2}</th>
          {values.map((value, j) => <td key={headers[j]}>
            <input
              type="text"
              inputMode={isQuantity(headers[j]) ? 'numeric' : 'text'}
              aria-label={`${title}, row ${i + 2}, ${headers[j]}`}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={value}
              disabled={saving}
              onChange={event => edit(i + 1, j, event.currentTarget.value)}
            />
          </td>)}
        </tr>)}
      </tbody>
    </table>
    <button type="button" disabled={saving} onClick={download}>
      {saving ? 'Preparing' : 'Download'} {sheet.name}
    </button>
    {failed && <p role="alert">Could not create {sheet.name}. Please try downloading it again.</p>}
  </div>;
}

export function ExcelSplitExample() {
  const [prices, setPrices] = useState(samplePrices);
  const [receiving, setReceiving] = useState(sampleReceiving);
  const mapping = infer(prices, receiving);
  const labels = check(receiving.rows, mapping, prices, t);
  const approved = labels.filter(label => !label.issue);
  const count = approved.reduce((total, label) => total + label.qty, 0);
  const issues = labels.length - approved.length;
  const overLimit = count > 20000;

  return <div className={styles.example}>
    <p>Edit any cell to see how the match changes. Both files keep SKUs as text, including the leading zeros. Each download contains one worksheet with your current values.</p>
    <div className={styles.editors}>
      <SheetEditor title="Product price list" sheet={prices} onChange={setPrices}/>
      <SheetEditor title="Receiving sheet" sheet={receiving} onChange={setReceiving}/>
    </div>
    <div className={styles.result}>
      <div className={styles.summary} role="status" aria-live="polite" aria-atomic="true">
        <strong>{count} {count === 1 ? 'label' : 'labels'} {overLimit ? 'matched' : 'ready to print'}</strong>
        <span>{approved.length} {approved.length === 1 ? 'row' : 'rows'} approved · {issues} {issues === 1 ? 'row' : 'rows'} to review</span>
      </div>
      {overLimit && <p role="alert">{t.countLimit}</p>}
      {!labels.length && <p>{t.noRows}</p>}
      <ul className={styles.review}>
        {labels.map(label => {
          const ordered = receiving.rows[label.row - 1][1];
          const showCorrection = label.row === 3 && label.id === '00465' &&
            label.issue === t.noMatch && prices.rows[2][0] === '00456';
          return <li key={label.row} className={label.issue ? styles.issue : undefined}>
            <strong>Receiving row {label.row}{label.id && <> · SKU <code>{label.id}</code></>}</strong>
            {label.issue ? <>
              <span>{label.issue} · 0 labels</span>
              {showCorrection && <span>The packing slip for this example confirms SKU <code>00456</code>. Change <code>00465</code> to <code>00456</code> in receiving row 3 to include those units.</span>}
            </> : <span>{ordered || 'No quantity'} ordered, {label.qty} received → {label.qty} {label.qty === 1 ? 'label' : 'labels'} showing {label.price}.</span>}
          </li>;
        })}
      </ul>
      <p>Count one label per unit received, not per unit ordered. Rows with an issue contribute no labels. Check the original records before correcting a missing zero or changing a SKU.</p>
      <div className={styles.instructions}>
        <strong>Use these files in the receiving label tool</strong>
        <ol>
          <li>Download both files. Choose <b>prices.xlsx</b> for <b>Product price list</b> and <b>receiving.xlsx</b> for <b>Receiving sheet</b>. The tool reads only the first worksheet, so choosing the same workbook twice will not select two different tabs.</li>
          <li>Keep both header rows checked. Match <b>A: SKU</b> in both files. Use <b>B: Price</b> from the price list and <b>C: Received</b> from the receiving sheet, not <b>B: Ordered</b>.</li>
          <li>Select <b>Match delivery</b>. Compare the label count and review any flagged rows before making the printable PDF. If you edit a file here, download it again and select the new copy in the tool.</li>
        </ol>
        <a href="/#tool">Open the receiving label tool</a>
      </div>
    </div>
  </div>;
}

export default ExcelSplitExample;
