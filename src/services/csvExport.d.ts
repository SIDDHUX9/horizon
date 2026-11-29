export interface CsvColumn<T = Record<string, unknown>> {
  readonly key: keyof T & string;
  readonly label: string;
}

export function serializeRowsToCsv<T extends Record<string, unknown>>(
  columns: ReadonlyArray<CsvColumn<T>>,
  rows: ReadonlyArray<T>
): string;

export function triggerCsvDownload(filename: string, csvContent: string): void;
