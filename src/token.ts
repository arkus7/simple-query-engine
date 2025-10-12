export enum TokenType {
  Project = 'project',
  Filter = 'filter',
  Identifier = 'identifier',
  String = 'string',
  Number = 'number',
  Comma = 'comma',
  Operator = 'operator',
  Eof = 'eof',
}

export enum Operator {
  Gt = 'gt',
  Gte = 'gte',
  Lt = 'lt',
  Lte = 'lte',
  Eq = 'eq',
  Ne = 'ne',
}

export type Token =
  | { type: TokenType.Number; value: number }
  | { type: TokenType.String; value: string }
  | { type: TokenType.Identifier; value: string }
  | { type: TokenType.Operator; value: Operator }
  | {
      type: Exclude<TokenType, TokenType.Number | TokenType.String | TokenType.Identifier | TokenType.Operator>;
    };
