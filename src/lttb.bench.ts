import { bench, describe } from 'vitest';
import { lttb } from './lttb.js';

const generateTimeSeriesData = (size: number) => {
  return Array.from({ length: size }, (_, i) => ({
    timestamp: i,
    value: Math.sin(i / 100) * 100 + Math.random() * 20
  }));
};

const generateSimpleData = (size: number) => {
  return Array.from({ length: size }, (_, i) => i * Math.sin(i / 100));
};

describe('LTTB Performance Benchmarks', () => {
  const sizes = [1000, 10000, 100000];
  const thresholds = [100, 500, 1000];

  sizes.forEach(size => {
    thresholds.forEach(threshold => {
      if (threshold < size) {
        bench(`Simple data: ${size} points → ${threshold} points`, () => {
          const data = generateSimpleData(size);
          lttb(data, threshold);
        });

        bench(`Time series data: ${size} points → ${threshold} points`, () => {
          const data = generateTimeSeriesData(size);
          lttb(data, threshold, {
            xAccessor: 'timestamp',
            yAccessor: 'value'
          });
        });
      }
    });
  });

  bench('Large dataset: 1M points → 1000 points', () => {
    const data = generateSimpleData(1000000);
    lttb(data, 1000);
  });
});