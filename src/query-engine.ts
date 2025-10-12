import { Lexer, LexerError } from './lex';
import { FilterCondition, FilterConditionValueType, FilterOperator, Query, QueryParser } from './query-parser';

export type ColumnType = 'string' | 'number';

export interface QueryResult<T> {
  data: T[];
}

export class QueryEngine<T extends Record<string, any>> {
  private data: T[];
  private columns: Map<string, ColumnType> = new Map();

  constructor(data: T[]) {
    this.data = data;
    this.initializeColumns(data);
  }

  public execute(query: string): QueryResult<Partial<T>> {
    const internalQuery = this.parseQuery(query);

    this.validateColumnsExistence(internalQuery);
    if (internalQuery.filter) {
      this.validateFilterTypes(internalQuery.filter);
    }

    const results: Partial<T>[] = [];

    for (const elem of this.data) {
      if (internalQuery.filter && !this.matches(elem, internalQuery.filter)) {
        continue;
      }

      const projected = this.project(elem, internalQuery.projection);
      results.push(projected);
    }

    return {
      data: results,
    }
  }

  private initializeColumns(data: T[]): void {
    const sampleIndices = this.getSampleIndices(data.length);
    const columnNames = this.getColumnNames(data, sampleIndices);
    this.storeColumnsWithTypes(columnNames, sampleIndices, data);
  }

  private storeColumnsWithTypes(columnNames: Set<string>, sampleIndices: number[], data: T[]): void {
    for (const name of columnNames) {
      for (const index of sampleIndices) {
        const element = data[index];
        if (element && element[name] !== undefined) {
          this.columns.set(name, typeof element[name] as ColumnType);
          // first non-undefined value found is fine since the data should not have mixed types
          break;
        }
      }
    }
  }

  private getColumnNames(data: T[], sampleIndices: number[]): Set<string> {
    const allKeys = new Set<string>();

    for (const index of sampleIndices) {
      const element = data[index];
      if (element) {
        Object.keys(element).forEach(key => allKeys.add(key));
      }
    }
    return allKeys;
  }

  private getSampleIndices(length: number): number[] {
    if (length === 0) return [];
    if (length === 1) return [0];
    if (length === 2) return [0, 1];
    
    const first = 0;
    const middle = Math.floor(length / 2);
    const last = length - 1;
    
    const indices = [first, middle, last];
    return [...new Set(indices)];
  }

  private parseQuery(query: string): Query {
    const lexer = new Lexer(query);
    const { tokens, errors } = lexer.lex();

    if (errors.length > 0) {
      // TODO: handle errors, custom error
      throw new Error(errors.map(e => LexerError.mapToString(e)).join(','));
    }

    return new QueryParser(tokens).parse();
  }

  private validateColumnsExistence(query: Query): void {
    const columnsInQuery = new Set<string>();
    for (const col of query.projection) {
      columnsInQuery.add(col);
    }
    if (query.filter) {
      columnsInQuery.add(query.filter.column);

      if (query.filter.value.type === FilterConditionValueType.Column) {
        columnsInQuery.add(query.filter.value.columnName);
      }
    }

    for (const col of columnsInQuery.values()) {
      if (!this.columns.has(col)) {
        // TODO: custom error
        throw new Error(`Unknown column name '${col}'`);
      }
    }
  }

  private validateFilterTypes(filter: FilterCondition): void {
    const columnType = this.columns.get(filter.column);
    const valueType =
      filter.value.type === FilterConditionValueType.Column
        ? this.columns.get(filter.value.columnName)
        : typeof filter.value.literal;

    if (valueType !== columnType) {
      throw new Error(`Invalid type used in filter, expected <${columnType}>, got <${valueType}>`);
    }
  }

  private matches(elem: T, filter: FilterCondition): boolean {
    const lhs = elem[filter.column];
    const rhs = filter.value.type === FilterConditionValueType.Column ? elem[filter.value.columnName] : filter.value.literal;

    switch (filter.op) {
      case FilterOperator.Gt: return lhs > rhs;
      case FilterOperator.Gte: return lhs >= rhs;
      case FilterOperator.Lt: return lhs < rhs;
      case FilterOperator.Lte: return lhs <= rhs;
      case FilterOperator.Eq: return lhs === rhs;
      case FilterOperator.Ne: return lhs !== rhs;
      default:
        const _exhaustiveCheck: never = filter.op;
        throw new Error('Unhandled filter operator: ' + filter.op);
    }
  }

  private project(elem: T, projection: string[]): Partial<T> {
    const result: Partial<T> = {};
    for (const col of projection) {
      result[col as keyof T] = elem[col];
    }

    return result;
  }
}
