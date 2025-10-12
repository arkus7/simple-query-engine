export interface SyntaxErrorDetail {
  message: string;
  position?: number;
  context?: string;
}

export enum QueryErrorType {
  Syntax = 'Syntax',
  UnknownColumn = 'UnknownColumn',
  InvalidDataType = 'InvalidDataType',
}

export type QueryErrorDetails =
  | { type: QueryErrorType.Syntax; errors: SyntaxErrorDetail[] }
  | { type: QueryErrorType.UnknownColumn; columnName: string }
  | {
      type: QueryErrorType.InvalidDataType;
      column: string;
      expectedType: string;
      receivedType: string;
      valueColumn: string | undefined;
    };

export class QueryError extends Error {
  constructor(public readonly details: QueryErrorDetails) {
    super(QueryError.formatMessage(details));
    this.name = 'QueryError';
  }

  private static formatMessage(details: QueryErrorDetails): string {
    switch (details.type) {
      case QueryErrorType.Syntax:
        return `Syntax error: ${details.errors.map(e => e.message).join('; ')}`;
      case QueryErrorType.UnknownColumn:
        return `Unknown column: ${details.columnName}`;
      case QueryErrorType.InvalidDataType:
        if (details.valueColumn) {
          return `Type mismatch in filter: column '${details.column}' (${details.expectedType}) cannot be compared with column '${details.valueColumn}' (${details.receivedType})`;
        }
        return `Type mismatch in filter: column '${details.column}' (${details.expectedType}) cannot be compared with value of type ${details.receivedType}`;
    }
  }
}
