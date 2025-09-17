import { bench, describe } from 'vitest';
import { lttb } from './lttb.js';
import { lttbFloat32 } from './lttb-float32.js';
import { lttbUltra, lttbUltraBatched } from './lttb-ultra.js';

// Generate test data
const generateFloat32Data = (size: number): Float32Array => {
  const data = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    data[i] = Math.sin(i / 100) * 100 + Math.random() * 20;
  }
  return data;
};

const generateNumberArray = (size: number): number[] => {
  return Array.from({ length: size }, (_, i) => 
    Math.sin(i / 100) * 100 + Math.random() * 20
  );
};

describe('LTTB Performance Comparison', () => {
  // Test different data sizes
  const sizes = [1000, 10000, 100000, 1000000];
  const thresholds = [100, 500, 1000];
  
  sizes.forEach(size => {
    thresholds.forEach(threshold => {
      if (threshold < size) {
        const float32Data = generateFloat32Data(size);
        const numberData = generateNumberArray(size);
        
        bench(`Generic LTTB: ${size.toLocaleString()} → ${threshold}`, () => {
          lttb(numberData, threshold);
        });
        
        bench(`Float32 LTTB: ${size.toLocaleString()} → ${threshold}`, () => {
          lttbFloat32(float32Data, threshold);
        });
        
        bench(`Ultra LTTB: ${size.toLocaleString()} → ${threshold}`, () => {
          lttbUltra(float32Data, threshold);
        });
        
        bench(`Ultra Batched: ${size.toLocaleString()} → ${threshold}`, () => {
          lttbUltraBatched(float32Data, threshold);
        });
      }
    });
  });
  
  // Extreme performance test
  describe('Extreme Dataset (10M points)', () => {
    const hugeData = generateFloat32Data(10_000_000);
    
    bench('Ultra LTTB: 10M → 1000', () => {
      lttbUltra(hugeData, 1000);
    });
    
    bench('Ultra Batched: 10M → 1000', () => {
      lttbUltraBatched(hugeData, 1000);
    });
  });
  
  // Memory allocation test
  describe('Memory Efficiency', () => {
    const testData = generateFloat32Data(100000);
    
    bench('Memory Test: Ultra (should be minimal allocations)', () => {
      for (let i = 0; i < 100; i++) {
        lttbUltra(testData, 500);
      }
    });
  });
});