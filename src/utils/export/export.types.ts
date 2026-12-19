export type ExportValue = string | number | boolean | null | undefined;

export interface ExportColumn<TRow> {
  header: string;
  /** Raw value; spreadsheets keep numbers as numbers. */
  value: (row: TRow) => ExportValue;
  /** Formatted text for printed exports (PDF), e.g. currency. Defaults to the raw value. */
  display?: (row: TRow) => string;
}
