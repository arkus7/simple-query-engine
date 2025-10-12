import { describe, expect, test } from 'vitest';
import { CsvLoader } from '../src/csv-loader';
import * as path from 'path';

describe('CsvLoader', () => {
  function fixturesPath(filename: string): string {
    return path.join(__dirname, 'fixtures', filename);
  }

  describe('#load', () => {
    test('should load CSV with all columns', async () => {
      const data = await CsvLoader.load(fixturesPath('countries.csv'));

      expect(data).toHaveLength(5);
      expect(data[0]).toEqual({
        id: 1,
        name: 'China',
        continent: 'Asia',
        population: 1400,
      });

      expect(typeof data[0].id).toBe('number');
      expect(typeof data[0].name).toBe('string');
      expect(typeof data[0].population).toBe('number');
    });

    test('should handle CSV with only headers (no data rows)', async () => {
      const data = await CsvLoader.load(fixturesPath('empty.csv'));

      expect(data).toHaveLength(0);
      expect(data).toEqual([]);
    });

    test('should handle negative numbers', async () => {
      const data = await CsvLoader.load(fixturesPath('negative-numbers.csv'));
      expect(data[0].score).toBeLessThan(0);
    });

    test('should handle decimal numbers', async () => {
      const data = await CsvLoader.load(fixturesPath('countries.csv'));
      expect(data[4].population).toBe(210.5);
      expect(typeof data[4].population).toBe('number');
    });

    test('should throw error for non-existent file', async () => {
      await expect(CsvLoader.load(fixturesPath('non-existent.csv'))).rejects.toThrow();
    });
  });
});
