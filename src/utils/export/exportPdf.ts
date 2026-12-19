import footerUrl from '@/assets/images/pdf/footer.png';
import headerUrl from '@/assets/images/pdf/header.png';

import type { ExportColumn } from './export.types';

/** How long to keep the print frame if the browser never fires `afterprint`. */
const FRAME_CLEANUP_MS = 60_000;

export const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export type PrintOrientation = 'portrait' | 'landscape';

interface PdfOptions {
  /** Shown under the title, e.g. the filter and export date. */
  subtitle?: string;
  /** Becomes the suggested file name in the "Save as PDF" dialog. */
  filename: string;
}

const FOOTER_ALT =
  'Aetram Trades Private Limited, No. 113-134, Unit No.308, 3rd Floor, Beta wing-Raheja Towers, Anna salai, Chennai 600002.';

/** Wraps letter or table HTML with the Aetram header and footer on every printed page. */
export function documentHtml(
  filename: string,
  bodyHtml: string,
  orientation: PrintOrientation = 'landscape',
): string {
  const size = orientation === 'portrait' ? 'A4 portrait' : 'A4 landscape';
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(filename)}</title>
<style>
  @page { size: ${size}; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 12px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #0f172a; }
  .pdf-header, .pdf-footer {
    position: fixed; left: 0; right: 0; background: #000;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  .pdf-header { top: 0; }
  .pdf-footer { bottom: 0; }
  .pdf-header img, .pdf-footer img { display: block; width: 100%; height: 18mm; object-fit: contain; object-position: center; background: #000; }
  .pdf-body { padding: 22mm 14mm 22mm; }
  h1 { margin: 0 0 4px; font-size: 16px; }
  h2 { margin: 16px 0 6px; font-size: 13px; }
  p { margin: 0 0 10px; }
  .muted { color: #64748b; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; font-weight: 600; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  td.num, th.num { text-align: right; }
  tr { break-inside: avoid; }
  thead { display: table-header-group; }
</style></head><body>
<header class="pdf-header"><img src="${escapeHtml(headerUrl)}" alt="Aetram"></header>
<footer class="pdf-footer"><img src="${escapeHtml(footerUrl)}" alt="${escapeHtml(FOOTER_ALT)}"></footer>
<div class="pdf-body">${bodyHtml}</div>
</body></html>`;
}

export function toPrintableHtml<TRow>(
  title: string,
  rows: readonly TRow[],
  columns: readonly ExportColumn<TRow>[],
  { subtitle, filename }: PdfOptions,
): string {
  const head = columns.map((column) => `<th>${escapeHtml(column.header)}</th>`).join('');
  const body = rows
    .map(
      (row) =>
        `<tr>${columns
          .map((column) => {
            const value = column.display ? column.display(row) : column.value(row);
            return `<td>${escapeHtml(value === null || value === undefined ? '' : String(value))}</td>`;
          })
          .join('')}</tr>`,
    )
    .join('');

  return documentHtml(
    filename,
    `<h1>${escapeHtml(title)}</h1>${subtitle ? `<p class="muted">${escapeHtml(subtitle)}</p>` : ''}
<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`,
    'landscape',
  );
}

function openPrintFrame(srcdoc: string): void {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  const cleanup = () => frame.remove();

  frame.addEventListener('load', () => {
    const view = frame.contentWindow;
    const doc = view?.document;
    if (!view || !doc) return cleanup();
    const pending = [...doc.images].filter((image) => !image.complete);
    const ready =
      pending.length === 0
        ? Promise.resolve()
        : Promise.all(
            pending.map(
              (image) =>
                new Promise<void>((resolve) => {
                  image.addEventListener('load', () => resolve(), { once: true });
                  image.addEventListener('error', () => resolve(), { once: true });
                }),
            ),
          );
    void ready.then(() => {
      view.addEventListener('afterprint', cleanup, { once: true });
      window.setTimeout(cleanup, FRAME_CLEANUP_MS);
      view.focus();
      view.print();
    });
  });
  frame.srcdoc = srcdoc;
  document.body.append(frame);
}

/**
 * Opens the print dialog for a letter or statement. "Save as PDF" writes the file.
 * The Aetram header and footer repeat on every page.
 */
export function printDocument(
  filename: string,
  bodyHtml: string,
  orientation: PrintOrientation = 'portrait',
): void {
  openPrintFrame(documentHtml(filename, bodyHtml, orientation));
}

export interface StatementLine {
  label: string;
  value: string;
}

/** A one-page letter or statement: title, paragraphs and a label/value table. */
export function printStatement(options: {
  filename: string;
  title: string;
  subtitle?: string;
  paragraphs?: readonly string[];
  rows?: readonly StatementLine[];
}): void {
  const paragraphs = (options.paragraphs ?? []).map((line) => `<p>${escapeHtml(line)}</p>`).join('');
  const rows = (options.rows ?? [])
    .map((row) => `<tr><th>${escapeHtml(row.label)}</th><td>${escapeHtml(row.value)}</td></tr>`)
    .join('');
  printDocument(
    options.filename,
    `<h1>${escapeHtml(options.title)}</h1>${
      options.subtitle ? `<p class="muted">${escapeHtml(options.subtitle)}</p>` : ''
    }${paragraphs}${rows ? `<table>${rows}</table>` : ''}`,
  );
}

/**
 * Opens the browser's print dialog on a clean table of the rows, where "Save as PDF"
 * produces the file. Renders any language's text without bundling a PDF library.
 */
export function exportPdf<TRow>(
  title: string,
  rows: readonly TRow[],
  columns: readonly ExportColumn<TRow>[],
  options: PdfOptions,
): void {
  openPrintFrame(toPrintableHtml(title, rows, columns, options));
}
