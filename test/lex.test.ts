import { describe, expect, test } from 'vitest';
import { Lexer, LexerResult, Token, TokenType } from '../src/lex';

describe('Lexer', () => {
  function lex(input: string): LexerResult {
    return new Lexer(input).lex();
  }

  function expectTokens(result: LexerResult, ...tokens: Token[]): void {
    expect(result.tokens).toEqual([...tokens, { type: TokenType.Eof }]);
  }

  describe('Token', () => {
    describe('Project', () => {
      test.each(['PROJECT', 'project', 'Project', 'PrOjEcT', 'pROJECT'])('should tokenize project - %s', input => {
        const res = lex(input);
        expectTokens(res, { type: TokenType.Project });
      });
    });

    describe('Filter', () => {
      test.each(['FILTER', 'filter', 'Filter', 'FiLtEr', 'fILTER'])('should tokenize filter - %s', input => {
        const res = lex(input);
        expectTokens(res, { type: TokenType.Filter });
      });
    });

    describe('Identifier', () => {
      test.each([
        'col1',
        'column_name',
        'myColumn',
        'user_id',
        'a',
        'A',
        'col123',
        '_private',
        'camelCase',
        'snake_case',
      ])('should tokenize identifier - %s', input => {
        const res = lex(input);
        expectTokens(res, { type: TokenType.Identifier, value: input });
      });
    });

    describe('String', () => {
      test.each([
        ['"hello"', 'hello'],
        ["'world'", 'world'],
        ['""', ''],
        ["''", ''],
        ['"with spaces"', 'with spaces'],
        ["'single quotes'", 'single quotes'],
        ['"mixed\'quotes"', "mixed'quotes"],
        ["'mixed\"quotes'", 'mixed"quotes'],
      ])('should tokenize string - %s', (input, expected) => {
        const res = lex(input);
        expectTokens(res, { type: TokenType.String, value: expected });
      });
    });

    describe('Number', () => {
      test.each([
        ['123', 123],
        ['0', 0],
        ['42', 42],
        ['3.14', 3.14],
        ['0.5', 0.5],
        ['100.0', 100.0],
        ['999.999', 999.999],
        ['0.0', 0],
        ['007', 7],
        ['00.5', 0.5],
        ['-5', -5],
        ['-3.14', -3.14],
      ])('should tokenize number - %s', (input, expected) => {
        const res = lex(input);
        expectTokens(res, { type: TokenType.Number, value: expected });
      });
    });

    describe('Comma', () => {
      test('should tokenize comma', () => {
        const res = lex(',');
        expectTokens(res, { type: TokenType.Comma });
      });
    });

    describe('Operators', () => {
      test('should tokenize greater than', () => {
        const res = lex('>');
        expectTokens(res, { type: TokenType.Gt });
      });

      test('should tokenize greater than or equal', () => {
        const res = lex('>=');
        expectTokens(res, { type: TokenType.Gte });
      });

      test('should tokenize less than', () => {
        const res = lex('<');
        expectTokens(res, { type: TokenType.Lt });
      });

      test('should tokenize less than or equal', () => {
        const res = lex('<=');
        expectTokens(res, { type: TokenType.Lte });
      });

      test('should tokenize equal', () => {
        const res = lex('=');
        expectTokens(res, { type: TokenType.Eq });
      });

      test('should tokenize not equal', () => {
        const res = lex('!=');
        expectTokens(res, { type: TokenType.Ne });
      });
    });
  });

  describe('Basic tokenization', () => {
    test('should tokenize identifiers separated by comma', () => {
      const res = lex('col1, col2');
      expectTokens(
        res,
        { type: TokenType.Identifier, value: 'col1' },
        { type: TokenType.Comma },
        { type: TokenType.Identifier, value: 'col2' }
      );
    });

    test('should tokenize filter with comparison', () => {
      const res = lex('FILTER col3 > 5');
      expectTokens(
        res,
        { type: TokenType.Filter },
        { type: TokenType.Identifier, value: 'col3' },
        { type: TokenType.Gt },
        { type: TokenType.Number, value: 5 }
      );
    });

    test('should tokenize full query', () => {
      const res = lex('PROJECT col1, col2 FILTER col3 > "value"');
      expectTokens(
        res,
        { type: TokenType.Project },
        { type: TokenType.Identifier, value: 'col1' },
        { type: TokenType.Comma },
        { type: TokenType.Identifier, value: 'col2' },
        { type: TokenType.Filter },
        { type: TokenType.Identifier, value: 'col3' },
        { type: TokenType.Gt },
        { type: TokenType.String, value: 'value' }
      );
    });
  });
});
