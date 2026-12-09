/** Widths in px of the resized columns, by header value. The other columns share the free space */
export type ColumnWidths = Record<string, number>;

export const DEFAULT_COLUMN_WIDTH = 120;
export const MIN_COLUMN_WIDTH = 60;

interface ColumnHeader {
  value: string;
}

/** Width of the column, null if it shares the free space. When every column has a width, the last one fills the free space */
export function getColumnWidth(headers: ColumnHeader[], widths: ColumnWidths, index: number): number | null {
  const isLastFillingSpace = index === headers.length - 1 && headers.every(({ value }) => widths[value] != null);
  return isLastFillingSpace ? null : widths[headers[index].value] ?? null;
}

/** Below this width the table scrolls horizontally */
export function getTableMinWidth(headers: ColumnHeader[], widths: ColumnWidths): number {
  return headers.reduce((sum, { value }) => sum + (widths[value] ?? DEFAULT_COLUMN_WIDTH), 0);
}
