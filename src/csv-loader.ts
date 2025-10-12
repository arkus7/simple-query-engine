import * as fs from 'fs';
import { parse } from '@fast-csv/parse';

export type CsvRow = Record<string, string | number>;

export class CsvLoader {
  /**
   * Loads a CSV file and returns parsed data with automatic type inference.
   */
  public static async load(filePath: string): Promise<CsvRow[]> {
    return new Promise((resolve, reject) => {
      const rows: CsvRow[] = [];

      const stream = fs.createReadStream(filePath);

      stream
        .on('error', (error: Error) => reject(error))
        .pipe(parse({ headers: true, trim: true }))
        .on('error', (error: Error) => reject(error))
        .on('data', (row: Record<string, string>) => {
          const transformed: CsvRow = {};
          for (const [key, value] of Object.entries(row)) {
            if (value === '') {
              transformed[key] = value;
            } else {
              const num = Number(value);
              transformed[key] = !isNaN(num) && value.trim() !== '' ? num : value;
            }
          }
          rows.push(transformed);
        })
        .on('end', () => resolve(rows));
    });
  }
}
