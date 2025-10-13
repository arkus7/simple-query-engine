import { ColumnSchemaInference, ColumnType } from './column-schema-inference';
import { QueryError, QueryErrorType, SyntaxErrorDetail } from './errors/query-error';
import { QueryParserError } from './errors/query-parser-error';
import { Lexer } from './lex';
import { FilterCondition, FilterConditionValueType, FilterOperator, Query, QueryParser } from './query-parser';

export interface QueryResult<T> {
  data: T[];
}

export interface ColumnInfo {
  name: string;
  type: ColumnType;
}

export class QueryEngine<T extends Record<string, any> = Record<string, any>> {
  private data: T[];
  private columns: Map<string, ColumnType>;

  constructor(data: T[]) {
    this.data = data;
    this.columns = ColumnSchemaInference.infer(data);
  }

  public execute(query: string): QueryResult<Partial<T>> {
    const internalQuery = this.parseQuery(query);

    if (this.data.length === 0) {
      return { data: [] };
    }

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
    };
  }

  public getColumnsInfo(): ColumnInfo[] {
    return [...this.columns.entries()].map(([name, type]) => ({ name, type }));
  }

  private parseQuery(query: string): Query {
    const lexer = new Lexer(query);
    const { tokens, errors } = lexer.lex();

    if (errors.length > 0) {
      const syntaxErrors: SyntaxErrorDetail[] = errors.map(e => ({
        message: e.message,
        position: e.position,
        context: e.context,
      }));
      throw new QueryError({ type: QueryErrorType.Syntax, errors: syntaxErrors });
    }

    try {
      return new QueryParser(tokens).parse();
    } catch (e) {
      if (e instanceof QueryParserError) {
        throw new QueryError({
          type: QueryErrorType.Syntax,
          errors: [{ message: e.message }],
        });
      }
      throw e;
    }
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
        throw new QueryError({ type: QueryErrorType.UnknownColumn, columnName: col });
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
      throw new QueryError({
        type: QueryErrorType.InvalidDataType,
        column: filter.column,
        expectedType: columnType!,
        receivedType: valueType!,
        valueColumn: filter.value.type === FilterConditionValueType.Column ? filter.value.columnName : undefined,
      });
    }
  }

  private matches(elem: T, filter: FilterCondition): boolean {
    const lhs = elem[filter.column];
    const rhs =
      filter.value.type === FilterConditionValueType.Column ? elem[filter.value.columnName] : filter.value.literal;

    switch (filter.op) {
      case FilterOperator.Gt:
        return lhs > rhs;
      case FilterOperator.Gte:
        return lhs >= rhs;
      case FilterOperator.Lt:
        return lhs < rhs;
      case FilterOperator.Lte:
        return lhs <= rhs;
      case FilterOperator.Eq:
        return lhs === rhs;
      case FilterOperator.Ne:
        return lhs !== rhs;
      default:
        const exhaustiveCheck: never = filter.op;
        throw new Error('Unhandled filter operator: ' + exhaustiveCheck);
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
