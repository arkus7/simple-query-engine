const MIN_COLUMN_WIDTH = 5;

export function displayResults(data: Record<string, any>[]): void {
  console.log();
  if (data.length === 0) {
    console.log('No results found.\n');
    return;
  }

  const columns = Object.keys(data[0]!);

  const columnWidths: Record<string, number> = {};
  for (const col of columns) {
    let maxWidth = col.length;
    for (const row of data) {
      const valueLength = String(row[col] ?? '').length;
      if (valueLength > maxWidth) {
        maxWidth = valueLength;
      }
    }
    columnWidths[col] = Math.max(maxWidth, MIN_COLUMN_WIDTH);
  }

  const header = columns.map(col => col.padEnd(columnWidths[col]!)).join(' | ');
  console.log(header);

  const separator = columns.map(col => '-'.repeat(columnWidths[col]!)).join('-+-');
  console.log(separator);

  for (const row of data) {
    const rowStr = columns.map(col => String(row[col] ?? '').padEnd(columnWidths[col]!)).join(' | ');
    console.log(rowStr);
  }

  console.log(`\n(${data.length} row${data.length === 1 ? '' : 's'})\n`);
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
