import { describe, it, expect } from 'vitest';
import { lttbUltra, lttbUltraWithIndices, lttbUltraBatched } from './lttb-ultra.js';
import { lttb } from './lttb.js';

describe('Ultra LTTB Correctness', () => {
  describe('basic functionality', () => {
    it('should handle edge cases correctly', () => {
      const data = new Float32Array([1, 2, 3, 4, 5]);
      
      // Should return copy when threshold >= length
      const result1 = lttbUltra(data, 10);
      expect(result1).toEqual(data);
      
      // Should return first and last for threshold = 2
      const result2 = lttbUltra(data, 2);
      expect(result2).toEqual(new Float32Array([1, 5]));
    });
    
    it('should always include first and last points', () => {
      const data = new Float32Array([10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
      const result = lttbUltra(data, 5);
      
      expect(result[0]).toBe(10);
      expect(result[result.length - 1]).toBe(100);
      expect(result.length).toBe(5);
    });
    
    it('should maintain data shape', () => {
      // Create a sine wave
      const size = 1000;
      const data = new Float32Array(size);
      for (let i = 0; i < size; i++) {
        data[i] = Math.sin(i * Math.PI * 2 / 100);
      }
      
      const result = lttbUltra(data, 100);
      expect(result.length).toBe(100);
      
      // Should preserve peaks and troughs
      const maxOriginal = Math.max(...data);
      const minOriginal = Math.min(...data);
      const maxResult = Math.max(...result);
      const minResult = Math.min(...result);
      
      // Downsampled should preserve approximate range
      expect(Math.abs(maxResult - maxOriginal)).toBeLessThan(0.1);
      expect(Math.abs(minResult - minOriginal)).toBeLessThan(0.1);
    });
  });
  
  describe('comparison with generic implementation', () => {
    it('should produce similar results to generic version', () => {
      const size = 100;
      const data = new Float32Array(size);
      for (let i = 0; i < size; i++) {
        data[i] = Math.sin(i / 10) * 50 + Math.random() * 10;
      }
      
      // Convert to number array for generic version
      const numberData = Array.from(data);
      
      const genericResult = lttb(numberData, 20);
      const ultraResult = lttbUltra(data, 20);
      
      // Both should have same length
      expect(ultraResult.length).toBe(genericResult.data.length);
      
      // First and last should match exactly
      expect(ultraResult[0]).toBe(genericResult.data[0].y);
      expect(ultraResult[ultraResult.length - 1]).toBe(
        genericResult.data[genericResult.data.length - 1].y
      );
      
      // Calculate mean squared error
      let mse = 0;
      for (let i = 0; i < ultraResult.length; i++) {
        const diff = ultraResult[i] - genericResult.data[i].y;
        mse += diff * diff;
      }
      mse /= ultraResult.length;
      
      // Results should be very similar (allowing for floating point differences)
      expect(mse).toBeLessThan(0.01);
    });
  });
  
  describe('with indices', () => {
    it('should return correct indices', () => {
      const data = new Float32Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      const result = lttbUltraWithIndices(data, 5);
      
      expect(result.values.length).toBe(5);
      expect(result.indices.length).toBe(5);
      
      // First and last indices should be 0 and length-1
      expect(result.indices[0]).toBe(0);
      expect(result.indices[4]).toBe(9);
      
      // Values should match data at indices
      for (let i = 0; i < result.indices.length; i++) {
        expect(result.values[i]).toBe(data[result.indices[i]]);
      }
      
      // Indices should be in ascending order
      for (let i = 1; i < result.indices.length; i++) {
        expect(result.indices[i]).toBeGreaterThan(result.indices[i - 1]);
      }
    });
  });
  
  describe('batched version', () => {
    it('should produce identical results to non-batched', () => {
      const data = new Float32Array(1000);
      for (let i = 0; i < 1000; i++) {
        data[i] = Math.sin(i / 50) * 100 + Math.cos(i / 30) * 50;
      }
      
      const standard = lttbUltra(data, 100);
      const batched = lttbUltraBatched(data, 100);
      
      expect(batched.length).toBe(standard.length);
      
      // Results should be identical
      for (let i = 0; i < standard.length; i++) {
        expect(Math.abs(batched[i] - standard[i])).toBeLessThan(1e-6);
      }
    });
    
    it('should handle non-multiple of batch size', () => {
      const data = new Float32Array(317); // Prime number
      for (let i = 0; i < 317; i++) {
        data[i] = i * 0.1;
      }
      
      const result = lttbUltraBatched(data, 47); // Another prime
      expect(result.length).toBe(47);
      expect(result[0]).toBe(data[0]);
      expect(result[46]).toBe(data[316]);
    });
  });
  
  describe('performance characteristics', () => {
    it('should handle large datasets efficiently', () => {
      const data = new Float32Array(1_000_000);
      for (let i = 0; i < 1_000_000; i++) {
        data[i] = Math.sin(i / 1000) * 100;
      }
      
      const start = performance.now();
      const result = lttbUltra(data, 1000);
      const duration = performance.now() - start;
      
      expect(result.length).toBe(1000);
      // Should complete in reasonable time (< 100ms for 1M points)
      expect(duration).toBeLessThan(100);
    });
  });
});