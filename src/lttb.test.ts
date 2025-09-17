import { describe, it, expect } from 'vitest';
import { lttb, LTTBDownsampler } from './lttb.js';
import type { Point } from './types.js';

describe('LTTB Downsampler', () => {
  describe('input validation', () => {
    it('should throw error for non-array input', () => {
      expect(() => lttb(null as any, 10)).toThrow('Data must be an array');
    });

    it('should throw error for empty array', () => {
      expect(() => lttb([], 10)).toThrow('Data array cannot be empty');
    });

    it('should throw error for invalid threshold', () => {
      expect(() => lttb([1, 2, 3], 1)).toThrow('Threshold must be an integer >= 2');
      expect(() => lttb([1, 2, 3], 1.5)).toThrow('Threshold must be an integer >= 2');
    });

    it('should throw error when threshold >= data length', () => {
      expect(() => lttb([1, 2, 3], 5)).toThrow('Threshold must be less than data length');
    });
  });

  describe('simple number arrays', () => {
    it('should downsample simple number array', () => {
      const data = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const result = lttb(data, 5);
      
      expect(result.data).toHaveLength(5);
      expect(result.originalLength).toBe(10);
      expect(result.downsampledLength).toBe(5);
      expect(result.compressionRatio).toBe(2);
      expect(result.data[0]).toEqual({ x: 0, y: 1, data: 1 });
      expect(result.data[4]).toEqual({ x: 9, y: 10, data: 10 });
    });

    it('should return all points when threshold >= data length', () => {
      const data = [1, 2, 3];
      const result = lttb(data, 5);
      
      expect(result.data).toHaveLength(3);
      expect(result.compressionRatio).toBe(1);
    });
  });

  describe('Point objects', () => {
    it('should downsample Point objects', () => {
      const data: Point[] = [
        { x: 0, y: 1 },
        { x: 1, y: 2 },
        { x: 2, y: 1 },
        { x: 3, y: 3 },
        { x: 4, y: 2 },
        { x: 5, y: 4 }
      ];
      
      const result = lttb(data, 4);
      
      expect(result.data).toHaveLength(4);
      expect(result.data[0]).toEqual({ x: 0, y: 1, data: { x: 0, y: 1 } });
      expect(result.data[3]).toEqual({ x: 5, y: 4, data: { x: 5, y: 4 } });
    });
  });

  describe('custom accessors', () => {
    it('should use string accessors', () => {
      const data = [
        { time: 0, value: 1 },
        { time: 1, value: 2 },
        { time: 2, value: 1 },
        { time: 3, value: 3 },
        { time: 4, value: 2 }
      ];
      
      const result = lttb(data, 3, {
        xAccessor: 'time',
        yAccessor: 'value'
      });
      
      expect(result.data).toHaveLength(3);
      expect(result.data[0].x).toBe(0);
      expect(result.data[0].y).toBe(1);
    });

    it('should use function accessors', () => {
      const data = [
        { timestamp: 0, measurement: 1 },
        { timestamp: 1, measurement: 2 },
        { timestamp: 2, measurement: 1 },
        { timestamp: 3, measurement: 3 },
        { timestamp: 4, measurement: 2 }
      ];
      
      const result = lttb(data, 3, {
        xAccessor: (d) => d.timestamp,
        yAccessor: (d) => d.measurement
      });
      
      expect(result.data).toHaveLength(3);
      expect(result.data[0].x).toBe(0);
      expect(result.data[0].y).toBe(1);
    });
  });

  describe('edge cases', () => {
    it('should handle data with same y values', () => {
      const data = [1, 1, 1, 1, 1];
      const result = lttb(data, 3);
      
      expect(result.data).toHaveLength(3);
    });

    it('should throw error for infinite values', () => {
      const data = [1, 2, Infinity, 4, 5];
      expect(() => lttb(data, 3)).toThrow('x and y values must be finite numbers');
    });

    it('should throw error for NaN values', () => {
      const data = [1, 2, NaN, 4, 5];
      expect(() => lttb(data, 3)).toThrow('x and y values must be finite numbers');
    });
  });

  describe('algorithm correctness', () => {
    it('should always include first and last points', () => {
      const data = Array.from({ length: 100 }, (_, i) => i * Math.sin(i / 10));
      const result = lttb(data, 10);
      
      expect(result.data[0].x).toBe(0);
      expect(result.data[0].y).toBe(data[0]);
      expect(result.data[result.data.length - 1].x).toBe(99);
      expect(result.data[result.data.length - 1].y).toBe(data[99]);
    });

    it('should maintain x-value ordering', () => {
      const data = Array.from({ length: 50 }, (_, i) => ({ x: i, y: Math.random() }));
      const result = lttb(data, 10);
      
      for (let i = 1; i < result.data.length; i++) {
        expect(result.data[i].x).toBeGreaterThan(result.data[i - 1].x);
      }
    });
  });
});