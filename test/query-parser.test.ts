import { describe, expect, test } from 'vitest';
import { Operator, Token, TokenType } from '../src/token';
import { FilterOperator, Query, QueryParser, QueryParserError } from '../src/query-parser';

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

      test('should parse query with filter', () => {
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
        expect(result.filter?.value).toEqual(42);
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
        expect(() => parse(tokens)).toThrowError(/Expected project token, got identifier/);
      });

      test('should throw error when column name is passed as string', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.String, value: 'col1' },
          { type: TokenType.Eof },
        ];
        expect(() => parse(tokens)).toThrowError(/Expected identifier token, got string/);
      });

      test('should throw error when there are some tokens left after parsing query', () => {
        const tokens: Token[] = [
          { type: TokenType.Project },
          { type: TokenType.Identifier, value: 'col1' },
          { type: TokenType.Identifier, value: 'col2' },
          { type: TokenType.Eof },
        ];

        expect(() => parse(tokens)).toThrowError(/Expected eof token, got identifier/);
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
    });
  });
});
