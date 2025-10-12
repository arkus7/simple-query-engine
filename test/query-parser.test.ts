import { describe, expect, test } from 'vitest';
import { Operator, Token, TokenType } from '../src/token';
import { ColumnValue, FilterConditionValueType, FilterOperator, LiteralValue, Query, QueryParser, QueryParserError } from '../src/query-parser';

describe('QueryParser', () => {
  describe('#parse', () => {
    function parse(tokens: Token[]): Query {
      return new QueryParser(tokens).parse();
    }

    describe('basic parsing', () => {
      test('should parse simple projection query', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Eof },
        ];

        const result = parse(tokens);

        expect(result.projection).toEqual(['col1']);
        expect(result.filter).toBeUndefined();
      });

      test('should parse query with literal in filter', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Filter },
          { type: TokenType.Identifier, value: 'col2' },
          { type: TokenType.Operator, value: Operator.Eq },
          { type: TokenType.Number, value: 42 },
          { type: TokenType.Eof },
        ];

        const result = parse(tokens);

        expect(result.projection).toEqual(['col1']);
        expect(result.filter).not.toBeUndefined();
        expect(result.filter?.column).toEqual('col2');
        expect(result.filter?.op).toEqual(FilterOperator.Eq);
        expect(result.filter?.value.type).toEqual(FilterConditionValueType.Literal);
        expect((result.filter?.value as LiteralValue).literal).toEqual(42);
      });

      test('should parse query with column name in filter', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Filter },
          { type: TokenType.Identifier, value: 'col2' },
          { type: TokenType.Operator, value: Operator.Eq },
          { type: TokenType.Identifier, value: 'col3' },
          { type: TokenType.Eof },
        ];

        const result = parse(tokens);

        expect(result.projection).toEqual(['col1']);
        expect(result.filter).not.toBeUndefined();
        expect(result.filter?.column).toEqual('col2');
        expect(result.filter?.op).toEqual(FilterOperator.Eq);
        expect(result.filter?.value.type).toEqual(FilterConditionValueType.Column);
        expect((result.filter?.value as ColumnValue).columnName).toEqual('col3');
      });

      test('should parse multiple columns in projection', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Comma },
          { type: TokenType.Identifier, value: 'col2' },
          { type: TokenType.Comma },
          { type: TokenType.Identifier, value: 'col3' },
          { type: TokenType.Comma },
          { type: TokenType.Identifier, value: 'col4' },
          { type: TokenType.Eof },
        ];

        const result = parse(tokens);

        expect(result.projection).toEqual(['col1', 'col2', 'col3', 'col4']);
      });
    });

    describe('error handling', () => {
      test('should throw error when no tokens were passed', () => {
        expect(() => parse([])).toThrowError(/Unexpected end of input/);
      });

      test('should throw error when project is not the first token', () => {
        const tokens: Token[] = [{ type: TokenType.Identifier, value: 'col1' }, { type: TokenType.Eof }];
        expect(() => parse(tokens)).toThrowError(/Expected <project> token, got <identifier>/);
      });

      test('should throw error when column name is passed as string', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.String, value: 'col1' },
          { type: TokenType.Eof },
        ];
        expect(() => parse(tokens)).toThrowError(/Expected <identifier> token, got <string>/);
      });

      test('should throw error when there are some tokens left after parsing query', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Identifier, value: 'col2' },
          { type: TokenType.Eof },
        ];

        expect(() => parse(tokens)).toThrowError(/Expected <eof> token, got <identifier>/);
      });
    });

    describe('filter operations', () => {
      test.each([
        [Operator.Gt, FilterOperator.Gt],
        [Operator.Gte, FilterOperator.Gte],
        [Operator.Lt, FilterOperator.Lt],
        [Operator.Lte, FilterOperator.Lte],
        [Operator.Eq, FilterOperator.Eq],
        [Operator.Ne, FilterOperator.Ne],
      ])('should parse operator to filter operator - "%s" to "%s"', (op, filterOp) => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Filter },
          { type: TokenType.Identifier, value: 'age' },
          { type: TokenType.Operator, value: op },
          { type: TokenType.Number, value: 18 },
          { type: TokenType.Eof },
        ];

        const result = parse(tokens);

        expect(result.filter?.op).toEqual(filterOp);
      });

      test('should parse string value in filter', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'age' },
          { type: TokenType.Filter },
          { type: TokenType.Identifier, value: 'name' },
          { type: TokenType.Operator, value: Operator.Eq },
          { type: TokenType.String, value: 'John' },
          { type: TokenType.Eof },
        ];

        const result = parse(tokens);

        expect(result.filter?.op).toEqual(FilterOperator.Eq);
        expect(result.filter?.value.type).toEqual(FilterConditionValueType.Literal);
        expect((result.filter?.value as LiteralValue).literal).toEqual('John');
      });

      test('should parse number value in filter', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'name' },
          { type: TokenType.Filter },
          { type: TokenType.Identifier, value: 'age' },
          { type: TokenType.Operator, value: Operator.Eq },
          { type: TokenType.Number, value: 18 },
          { type: TokenType.Eof },
        ];

        const result = parse(tokens);

        expect(result.filter?.op).toEqual(FilterOperator.Eq);
        expect(result.filter?.value.type).toEqual(FilterConditionValueType.Literal);
        expect((result.filter?.value as LiteralValue).literal).toEqual(18);
      });
    });

    describe('filter error handling', () => {
      test('should throw error when filter token is present but no column name follows', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Filter },
          { type: TokenType.Eof },
        ];

        expect(() => parse(tokens)).toThrowError(/Unexpected end of input/);
      });

      test('should throw error when operator is missing after column name in filter', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Filter },
          { type: TokenType.Identifier, value: 'col2' },
          { type: TokenType.Eof },
        ];

        expect(() => parse(tokens)).toThrowError(/Unexpected end of input/);
      });

      test('should throw error when value is missing after operator in filter', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Filter },
          { type: TokenType.Identifier, value: 'col2' },
          { type: TokenType.Operator, value: Operator.Eq },
          { type: TokenType.Eof },
        ];

        expect(() => parse(tokens)).toThrowError(/Unexpected end of input/);
      });

      test('should throw error when non-identifier is used as column name in filter', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Filter },
          { type: TokenType.String, value: 'col2' },
          { type: TokenType.Operator, value: Operator.Eq },
          { type: TokenType.Number, value: 42 },
          { type: TokenType.Eof },
        ];

        expect(() => parse(tokens)).toThrowError(/Expected <identifier> token, got <string>/);
      });

      test('should throw error when non-operator is used in filter', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Filter },
          { type: TokenType.Identifier, value: 'col2' },
          { type: TokenType.String, value: 'invalid' },
          { type: TokenType.Number, value: 42 },
          { type: TokenType.Eof },
        ];

        expect(() => parse(tokens)).toThrowError(/Expected <operator> token, got <string>/);
      });
    });

    describe('edge cases', () => {
      test('should return unique column names for projection', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Comma },
          { type: TokenType.Identifier, value: 'col2' },
          { type: TokenType.Comma },
          { type: TokenType.Identifier, value: 'col2' },
          { type: TokenType.Comma },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Eof },
        ];

        const result = parse(tokens);

        expect(result.projection).toHaveLength(2);
        expect(result.projection).toEqual(['col1', 'col2']);
      });

      test('should return projection in the same order as specified in query', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col2' },
          { type: TokenType.Comma },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Comma },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Comma },
          { type: TokenType.Identifier, value: 'col3' },
          { type: TokenType.Comma },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Eof },
        ];

        const result = parse(tokens);

        expect(result.projection).toHaveLength(3);
        expect(result.projection).toStrictEqual(['col2', 'col1', 'col3']);
      });

      test('should handle filter with zero value', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Filter },
          { type: TokenType.Identifier, value: 'count' },
          { type: TokenType.Operator, value: Operator.Eq },
          { type: TokenType.Number, value: 0 },
          { type: TokenType.Eof },
        ];

        const result = parse(tokens);

        expect(result.filter?.value.type).toEqual(FilterConditionValueType.Literal);
        expect((result.filter?.value as LiteralValue).literal).toEqual(0);
      });

      test('should handle filter with empty string value', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Filter },
          { type: TokenType.Identifier, value: 'name' },
          { type: TokenType.Operator, value: Operator.Eq },
          { type: TokenType.String, value: '' },
          { type: TokenType.Eof },
        ];

        const result = parse(tokens);

        expect(result.filter?.value.type).toEqual(FilterConditionValueType.Literal);
        expect((result.filter?.value as LiteralValue).literal).toEqual('');
      });
    });

    describe('error message validation', () => {
      test('should provide specific error message for unexpected token types', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.String, value: 'col1' },
          { type: TokenType.Eof },
        ];

        expect(() => parse(tokens)).toThrowError('Expected <identifier> token, got <string>');
      });

      test('should provide specific error message for multiple expected token types', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Filter },
          { type: TokenType.Identifier, value: 'col2' },
          { type: TokenType.Operator, value: Operator.Eq },
          { type: TokenType.Comma },
          { type: TokenType.Eof },
        ];

        expect(() => parse(tokens)).toThrowError('Expected one of <string,number,identifier> token, got <comma>');
      });

      test('should provide specific error message for unexpected end of input', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Filter },
        ];

        expect(() => parse(tokens)).toThrowError('Unexpected end of input');
      });
    });
  });
});
