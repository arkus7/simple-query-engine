import { describe, expect, test } from 'vitest';
import { ColumnSchemaInference } from '../src/column-schema-inference';

describe('ColumnSchemaInference', () => {
  describe('empty and edge cases', () => {
    test('should return empty map for empty array', () => {
      const result = ColumnSchemaInference.infer([]);
      expect(result.size).toBe(0);
    });

    test('should infer columns from single row', () => {
      const data = [{ name: 'test', age: 25 }];
      const result = ColumnSchemaInference.infer(data);

      expect(result.size).toBe(2);
      expect(result.get('name')).toBe('string');
      expect(result.get('age')).toBe('number');
    });

    test('should infer columns from two rows', () => {
      const data = [
        { id: 1, name: 'Alice', age: 25 },
        { name: 'Bob', age: 30 },
      ];
      const result = ColumnSchemaInference.infer(data);

      expect(result.size).toBe(3);
      expect(result.get('id')).toBe('number');
      expect(result.get('name')).toBe('string');
      expect(result.get('age')).toBe('number');
    });
  });

  describe('type inference', () => {
    test('should infer string columns', () => {
      const data = [
        { firstName: 'Alice', lastName: 'Smith' },
        { firstName: 'Bob', lastName: 'Jones' },
      ];
      const result = ColumnSchemaInference.infer(data);

      expect(result.size).toBe(2);
      expect(result.get('firstName')).toBe('string');
      expect(result.get('lastName')).toBe('string');
    });

    test('should infer number columns', () => {
      const data = [
        { age: 25, score: 95.5 },
        { age: 30, score: 88.0 },
      ];
      const result = ColumnSchemaInference.infer(data);

      expect(result.size).toBe(2);
      expect(result.get('age')).toBe('number');
      expect(result.get('score')).toBe('number');
    });

    test('should infer mixed string and number columns', () => {
      const data = [
        { name: 'Alice', age: 25, city: 'NYC', score: 95.5 },
        { name: 'Bob', age: 30, city: 'LA', score: 88.0 },
      ];
      const result = ColumnSchemaInference.infer(data);

      expect(result.size).toBe(4);
      expect(result.get('name')).toBe('string');
      expect(result.get('age')).toBe('number');
      expect(result.get('city')).toBe('string');
      expect(result.get('score')).toBe('number');
    });
  });

  describe('unsupported types', () => {
    test('should skip boolean columns', () => {
      const data = [
        { name: 'Alice', isActive: true },
        { name: 'Bob', isActive: false },
      ];
      const result = ColumnSchemaInference.infer(data);

      expect(result.size).toBe(1);
      expect(result.get('name')).toBe('string');
      expect(result.has('isActive')).toBe(false);
    });

    test('should handle mixed supported and unsupported types', () => {
      const data = [
        { name: 'Alice', age: 25, isActive: true, verified: false },
        { name: 'Bob', age: 30, isActive: false, verified: true },
      ];
      const result = ColumnSchemaInference.infer(data);

      expect(result.size).toBe(2);
      expect(result.get('name')).toBe('string');
      expect(result.get('age')).toBe('number');
      expect(result.has('isActive')).toBe(false);
      expect(result.has('verified')).toBe(false);
    });
  });

  describe('sampling strategy', () => {
    test('should use first-middle-last sampling strategy', () => {
      // prettier-ignore
      const data = [
        { col1: 'first' },
        {},
        {},
        {},
        {},
        { col2: 'middle' },
        {},
        {},
        {},
        { col3: 'last' },
      ];

      const result = ColumnSchemaInference.infer(data);

      expect(result.size).toBe(3);
      expect(result.get('col1')).toBe('string');
      expect(result.get('col2')).toBe('string');
      expect(result.get('col3')).toBe('string');
    });

    test('should sample first-middle-last with different types', () => {
      // prettier-ignore
      const data = [
        { id: 1 },
        {},
        {},
        {},
        {},
        { name: 'middle' },
        {},
        {},
        {},
        { score: 99.5 },
      ];

      const result = ColumnSchemaInference.infer(data);

      expect(result.size).toBe(3);
      expect(result.get('id')).toBe('number');
      expect(result.get('name')).toBe('string');
      expect(result.get('score')).toBe('number');
    });
  });

  describe('column discovery', () => {
    test('should discover union of columns across sampled rows', () => {
      const data = [
        { id: 1, name: 'Alice' },
        { id: 2, age: 25 },
        { id: 3, city: 'NYC' },
      ];

      const result = ColumnSchemaInference.infer(data);

      expect(result.size).toBe(4);
      expect(result.get('id')).toBe('number');
      expect(result.get('name')).toBe('string');
      expect(result.get('age')).toBe('number');
      expect(result.get('city')).toBe('string');
    });

    test('should handle undefined values in sampled rows', () => {
      const data = [
        { name: 'Alice', age: undefined },
        { name: 'Bob', age: undefined },
        { name: 'Charlie', age: 30 },
      ];

      const result = ColumnSchemaInference.infer(data);

      expect(result.size).toBe(2);
      expect(result.get('name')).toBe('string');
      expect(result.get('age')).toBe('number');
    });

    test('should use first non-undefined value for type', () => {
      // prettier-ignore
      const data = [
        { value: undefined },
        { value: undefined },
        {},
        {},
        {},
        { value: 42 },
        {},
        {},
        {},
        { value: 'test' },
      ];

      const result = ColumnSchemaInference.infer(data);

      expect(result.size).toBe(1);
      expect(result.get('value')).toBe('number');
    });
  });
});
