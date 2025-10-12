import { describe, expect, test } from 'vitest';
import { QueryEngine, QueryResult } from '../src/query-engine';
import { QueryError, QueryErrorType } from '../src/errors/query-error';

type TestData = {
  id: number;
  name: string;
  continent: string;
  capital: string;
  populationInMillions: number;
};

const testData: TestData[] = [
  { id: 1, name: 'China', continent: 'Asia', capital: 'Beijing', populationInMillions: 1400.0 },
  { id: 2, name: 'India', continent: 'Asia', capital: 'New Delhi', populationInMillions: 1300.0 },
  { id: 3, name: 'United States', continent: 'North America', capital: 'Washington', populationInMillions: 330.0 },
  { id: 4, name: 'Russia', continent: 'Europe', capital: 'Moscow', populationInMillions: 145.0 },
  { id: 5, name: 'Brazil', continent: 'South America', capital: 'Brasilia', populationInMillions: 210.0 },
  { id: 6, name: 'Singapore', continent: 'Asia', capital: 'Singapore', populationInMillions: 5.8 },
  { id: 7, name: 'Canada', continent: 'North America', capital: 'Ottawa', populationInMillions: 38.0 },
  { id: 8, name: 'Germany', continent: 'Europe', capital: 'Berlin', populationInMillions: 83.0 },
  { id: 9, name: 'Japan', continent: 'Asia', capital: 'Tokyo', populationInMillions: 125.0 },
  { id: 10, name: 'France', continent: 'Europe', capital: 'Paris', populationInMillions: 67.0 },
  { id: 25, name: 'Australia', continent: 'Australia', capital: 'Canberra', populationInMillions: 25.0 },
];

describe('QueryEngine', () => {
  describe('#query', () => {
    function executeQuery(query: string): QueryResult<Partial<TestData>> {
      return new QueryEngine(testData).execute(query);
    }

    describe('projection', () => {
      test('should return only columns defined in projection', () => {
        const { data } = executeQuery('project id, name');
        expect(data).toHaveLength(testData.length);
        data.forEach(d => {
          const keys = Object.keys(d);
          expect(keys).toHaveLength(2);
          expect(keys).toEqual(['id', 'name']);
        });
      });

      test('should return error when requested non-existing column in projection', () => {
        expect(() => executeQuery('project id2')).toThrowError(/Unknown column/);
      });

      test('should handle single column projection', () => {
        const { data } = executeQuery('project name');
        expect(data).toHaveLength(testData.length);
        data.forEach(d => {
          const keys = Object.keys(d);
          expect(keys).toHaveLength(1);
          expect(keys).toEqual(['name']);
        });
      });

      test('should deduplicate columns in projection', () => {
        const { data } = executeQuery('project id, name, id');
        expect(data).toHaveLength(testData.length);
        data.forEach(d => {
          const keys = Object.keys(d);
          expect(keys).toHaveLength(2);
          expect(keys).toEqual(['id', 'name']);
        });
      });

      test('should work without filter clause', () => {
        const { data } = executeQuery('project id, name, continent');
        expect(data).toHaveLength(testData.length);
        data.forEach((d, idx) => {
          expect(d.id).toBe(testData[idx].id);
          expect(d.name).toBe(testData[idx].name);
          expect(d.continent).toBe(testData[idx].continent);
          expect(d.capital).toBeUndefined();
          expect(d.populationInMillions).toBeUndefined();
        });
      });
    });

    describe('filtering', () => {
      test.each([
        ['id = 25', 1],
        ['id < 5', 4],
        ['id <= 1', 1],
        ['id > 20', 1],
        ['id >= 10', 2],
        ['id != 100', 11],
      ])('should filter by a number literal - %s', (filter, expectedResults) => {
        const query = `project id filter ${filter}`;
        const { data } = executeQuery(query);
        expect(data).toHaveLength(expectedResults);
      });

      test.each([
        ['continent = "Asia"', 4],
        ['name > "Singapore"', 1],
        ['name >= "Singapore"', 2],
        ['continent != "Asia"', 7],
        ['name < "France"', 4],
        ['name <= "France"', 5],
      ])('should filter by string literal - %s', (filter, expectedResults) => {
        const query = `project id filter ${filter}`;
        const { data } = executeQuery(query);
        expect(data).toHaveLength(expectedResults);
      });

      test.each([
        ['name = capital', 1],
        ['name > capital', 4],
        ['name >= capital', 5],
        ['name != capital', 10],
        ['name < continent', 2],
        ['name <= continent', 3],
      ])('should filter by a column of string type - %s', (filter, expectedResults) => {
        const query = `project id filter ${filter}`;
        const { data } = executeQuery(query);
        expect(data).toHaveLength(expectedResults);
      });

      test.each([
        ['id = populationInMillions', 1],
        ['id < populationInMillions', 9],
        ['id <= populationInMillions', 10],
        ['id > populationInMillions', 1],
        ['id >= populationInMillions', 2],
        ['id != populationInMillions', 10],
      ])('should filter by a column of number type - %s', (filter, expectedResults) => {
        const query = `project id filter ${filter}`;
        const { data } = executeQuery(query);
        expect(data).toHaveLength(expectedResults);
      });

      test('should return empty array when no rows match filter', () => {
        const { data } = executeQuery('project id filter id = 999');
        expect(data).toHaveLength(0);
      });

      test('should return all rows when all match filter', () => {
        const { data } = executeQuery('project id filter id != 999');
        expect(data).toHaveLength(testData.length);
      });

      test('should handle filter with special characters in string values', () => {
        const specialTestData = [
          { id: 1, name: "O'Brien", value: 100 },
          { id: 2, name: 'Smith & Co.', value: 200 },
          { id: 3, name: 'Normal', value: 300 },
        ];
        const engine = new QueryEngine(specialTestData);
        const { data } = engine.execute('project id, name filter name = "O\'Brien"');
        expect(data).toHaveLength(1);
        expect(data[0].name).toBe("O'Brien");
      });
    });

    describe('error handling', () => {
      describe('syntax errors', () => {
        test.each([
          ['missing project keyword', 'id, name'],
          ['missing projection columns', 'project'],
          ['unexpected token after projection', 'project id name'],
          ['incomplete filter condition', 'project id filter'],
          ['filter missing operator', 'project id filter name'],
          ['filter missing value', 'project id filter name ='],
        ])('should throw syntax error for %s', (_, query) => {
          expect(() => executeQuery(query)).toThrowError(/Syntax error/);
        });
      });

      describe('lexer errors', () => {
        test('should throw error with details for unexpected character @', () => {
          try {
            executeQuery('project id @ name');
            expect.fail('Should have thrown an error');
          } catch (error) {
            expect(error).toBeInstanceOf(QueryError);
            const queryError = error as QueryError;
            expect(queryError.details.type).toBe(QueryErrorType.Syntax);
            if (queryError.details.type === QueryErrorType.Syntax) {
              expect(queryError.details.errors).toHaveLength(1);
              expect(queryError.details.errors[0].message).toContain('Unexpected character');
              expect(queryError.details.errors[0].message).toContain('@');
              expect(queryError.details.errors[0].position).toBeDefined();
              expect(queryError.details.errors[0].context).toBeDefined();
            }
          }
        });

        test('should throw error with details for standalone ! without =', () => {
          try {
            executeQuery('project id filter name ! value');
            expect.fail('Should have thrown an error');
          } catch (error) {
            expect(error).toBeInstanceOf(QueryError);
            const queryError = error as QueryError;
            expect(queryError.details.type).toBe(QueryErrorType.Syntax);
            if (queryError.details.type === QueryErrorType.Syntax) {
              expect(queryError.details.errors).toHaveLength(1);
              expect(queryError.details.errors[0].message).toContain('Unexpected character');
              expect(queryError.details.errors[0].message).toContain('!');
              expect(queryError.details.errors[0].position).toBeDefined();
              expect(queryError.details.errors[0].context).toBeDefined();
            }
          }
        });

        test('should throw error with details for unterminated string', () => {
          try {
            executeQuery('project id filter name = "unclosed');
            expect.fail('Should have thrown an error');
          } catch (error) {
            expect(error).toBeInstanceOf(QueryError);
            const queryError = error as QueryError;
            expect(queryError.details.type).toBe(QueryErrorType.Syntax);
            if (queryError.details.type === QueryErrorType.Syntax) {
              expect(queryError.details.errors).toHaveLength(1);
              expect(queryError.details.errors[0].message).toContain('Unterminated string');
              expect(queryError.details.errors[0].position).toBeDefined();
              expect(queryError.details.errors[0].context).toBeDefined();
            }
          }
        });
      });

      test.each([
        ['in filter column', 'unknownColumn = 5'],
        ['in filter value (column reference)', 'id = unknownColumn'],
      ])('should throw error for unknown column %s', (_, filter) => {
        expect(() => executeQuery(`project id filter ${filter}`)).toThrowError(/Unknown column/);
      });

      test.each([
        ['number column with string literal', 'id = "text"'],
        ['string column with number literal', 'name = 123'],
        ['string column with number column', 'name = id'],
        ['number column with string column', 'id = name'],
      ])('should throw error for type mismatch - %s', (_, filter) => {
        expect(() => executeQuery(`project id filter ${filter}`)).toThrowError(/Type mismatch/);
      });
    });

    describe('data edge cases', () => {
      test('should return empty results for empty dataset', () => {
        const emptyEngine = new QueryEngine([]);
        const { data } = emptyEngine.execute('project id');
        expect(data).toHaveLength(0);
        expect(data).toEqual([]);
      });

      test('should handle dataset with single row', () => {
        const singleRowEngine = new QueryEngine([{ id: 1, name: 'Test' }]);
        const { data } = singleRowEngine.execute('project id, name');
        expect(data).toHaveLength(1);
        expect(data[0]).toEqual({ id: 1, name: 'Test' });
      });

      test('should handle rows with undefined values', () => {
        const dataWithUndefined = [
          { id: 1, name: 'Alice', age: 30 },
          { id: 2, name: 'Bob', age: undefined },
        ];
        const engine = new QueryEngine(dataWithUndefined);
        const { data } = engine.execute('project id, name, age');
        expect(data).toHaveLength(2);
        expect(data[1].age).toBeUndefined();
      });

      test('should handle numeric boundary values', () => {
        const boundaryData = [
          { id: 1, value: 0 },
          { id: 2, value: -1 },
          { id: 3, value: Number.MAX_SAFE_INTEGER },
          { id: 4, value: Number.MIN_SAFE_INTEGER },
        ];
        const engine = new QueryEngine(boundaryData);
        const { data } = engine.execute('project id filter value >= 0');
        expect(data).toHaveLength(2);
      });

      test('should handle empty strings', () => {
        const emptyStringData = [
          { id: 1, name: '' },
          { id: 2, name: 'Test' },
        ];
        const engine = new QueryEngine(emptyStringData);
        const { data } = engine.execute('project id filter name != ""');
        expect(data).toHaveLength(1);
        expect(data[0].id).toBe(2);
      });
    });

    describe('data integrity', () => {
      test('should not mutate original data during query execution', () => {
        const originalData = [
          { id: 1, name: 'Alice', age: 30 },
          { id: 2, name: 'Bob', age: 40 },
        ];
        const clonedData = JSON.parse(JSON.stringify(originalData));
        const engine = new QueryEngine(originalData);

        engine.execute('project id, name filter age > 25');

        expect(originalData).toEqual(clonedData);
      });

      test('should handle multiple queries on same engine instance', () => {
        const engine = new QueryEngine(testData);

        const result1 = engine.execute('project id filter id < 5');
        const result2 = engine.execute('project name filter continent = "Asia"');
        const result3 = engine.execute('project continent');

        expect(result1.data).toHaveLength(4);
        expect(result2.data).toHaveLength(4);
        expect(result3.data).toHaveLength(testData.length);
      });

      test('should return new array instances for each query', () => {
        const engine = new QueryEngine(testData);

        const result1 = engine.execute('project id');
        const result2 = engine.execute('project id');

        expect(result1.data).not.toBe(result2.data);
        expect(result1.data).toEqual(result2.data);
      });
    });
  });
});
