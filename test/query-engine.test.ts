import { describe, expect, test } from 'vitest';
import { QueryEngine, QueryResult } from '../src/query-engine';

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
    });
  });
});
