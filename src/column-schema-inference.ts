const SUPPORTED_COLUMN_TYPES = ['string', 'number'] as const;
const SUPPORTED_TYPES_SET = new Set<string>(SUPPORTED_COLUMN_TYPES);
export type ColumnType = (typeof SUPPORTED_COLUMN_TYPES)[number];

function isValidColumnType(type: string): type is ColumnType {
  return SUPPORTED_TYPES_SET.has(type);
}

export class ColumnSchemaInference {
  public static infer<T extends Record<string, any>>(data: T[]): Map<string, ColumnType> {
    const sampleIndices = this.getSampleIndices(data.length);
    const columnNames = this.getColumnNames(data, sampleIndices);
    return this.inferColumnTypes(columnNames, sampleIndices, data);
  }

  private static inferColumnTypes<T extends Record<string, any>>(
    columnNames: Set<string>,
    sampleIndices: number[],
    data: T[]
  ): Map<string, ColumnType> {
    const schema = new Map<string, ColumnType>();

    for (const columnName of columnNames) {
      const columnType = this.inferColumnType(columnName, sampleIndices, data);
      if (columnType) {
        schema.set(columnName, columnType);
      }
    }

    return schema;
  }

  private static inferColumnType<T extends Record<string, any>>(
    columnName: string,
    sampleIndices: number[],
    data: T[]
  ): ColumnType | undefined {
    for (const index of sampleIndices) {
      const element = data[index];
      const value = element?.[columnName];

      if (value === undefined) {
        continue;
      }

      const type = typeof value;
      return isValidColumnType(type) ? type : undefined;
    }

    return undefined;
  }

  /**
   * Returns sample indices for type inference using a first-middle-last strategy.
   * This provides a representative sample while minimizing processing time.
   * @param length - The length of the data array
   * @returns Array of indices to sample (up to 3: first, middle, last)
   */
  private static getSampleIndices(length: number): number[] {
    if (length === 0) return [];
    if (length === 1) return [0];
    if (length === 2) return [0, 1];

    const first = 0;
    const middle = Math.floor(length / 2);
    const last = length - 1;

    return [first, middle, last];
  }

  private static getColumnNames<T extends Record<string, any>>(data: T[], sampleIndices: number[]): Set<string> {
    const allKeys = new Set<string>();

    for (const index of sampleIndices) {
      const element = data[index];
      if (element) {
        Object.keys(element).forEach(key => allKeys.add(key));
      }
    }
    return allKeys;
  }
}
