import { Operator, Token, TokenType } from './token';

export enum FilterOperator {
  Gt = '>',
  Gte = '>=',
  Lt = '<',
  Lte = '<=',
  Eq = '=',
  Ne = '!=',
}

export interface FilterCondition {
  column: string;
  op: FilterOperator;
  value: string | number;
}

export interface Query {
  projection: string[];
  filter?: FilterCondition;
}

export class QueryParserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'QueryParserError';
  }
}

export class QueryParser {
  private position = 0;
  private tokens: Token[];

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  public parse(): Query {
    this.consume(TokenType.Project);

    const projection: Set<string> = new Set();
    const condition: Partial<FilterCondition> = {};

    while (true) {
      const ident = this.consume(TokenType.Identifier);
      projection.add(ident.value);

      if (this.peek()?.type === TokenType.Comma) {
        this.consume(TokenType.Comma);
        continue;
      }
      break;
    }

    if (this.peek()?.type === TokenType.Filter) {
      this.consume(TokenType.Filter);

      const ident = this.consume(TokenType.Identifier);
      const op = this.consume(TokenType.Operator);
      const value = this.consume();
      if (!value) {
        return this.unexpectedEnd();
      }
      switch (value.type) {
        case TokenType.Number:
        case TokenType.String:
          condition.value = value.value;
          break;
        default:
          return this.unexpectedTokenType({ expected: [TokenType.String, TokenType.Number], received: value.type });
      }

      condition.column = ident.value;
      condition.op = this.toFilterOperator(op.value);
    }

    this.consume(TokenType.Eof);

    const query: Query = {
      projection: [...projection.values()],
    };

    if (Object.keys(condition).length > 0) {
      query.filter = condition as FilterCondition;
    }

    return query;
  }

  private peek(): Token | undefined {
    return this.tokens[this.position];
  }

  private consume<TT extends TokenType>(expectedTokenType?: TT): Extract<Token, { type: TT }> {
    const token = this.tokens[this.position++];
    if (!token) {
      return this.unexpectedEnd();
    }

    if (expectedTokenType && token.type !== expectedTokenType) {
      return this.unexpectedTokenType({ received: token.type, expected: [expectedTokenType] });
    }

    return token as Extract<Token, { type: TT }>;
  }

  private toFilterOperator(op: Operator): FilterOperator {
    switch (op) {
      case Operator.Gt:
        return FilterOperator.Gt;
      case Operator.Gte:
        return FilterOperator.Gte;
      case Operator.Lt:
        return FilterOperator.Lt;
      case Operator.Lte:
        return FilterOperator.Lte;
      case Operator.Eq:
        return FilterOperator.Eq;
      case Operator.Ne:
        return FilterOperator.Ne;
      default:
        const _exhaustiveCheck: never = op;
        throw new Error('Unhandled operator token: ' + op);
    }
  }

  private unexpectedEnd(): never {
    throw new QueryParserError('Unexpected end of input');
  }

  private unexpectedTokenType({ received, expected }: { received: TokenType; expected: TokenType[] }): never {
    let message: string;
    if (expected.length > 1) {
      message = `Expected one of ${expected.join(',')} token, got ${received}`;
    } else {
      message = `Expected ${expected[0]} token, got ${received}`;
    }

    throw new QueryParserError(message);
  }
}
