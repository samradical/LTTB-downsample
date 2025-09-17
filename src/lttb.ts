import { Point, DataPoint, LTTBOptions, LTTBResult } from './types.js';

export class LTTBDownsampler {
  private static validateInput<T>(data: T[], threshold: number): void {
    if (!Array.isArray(data)) {
      throw new Error('Data must be an array');
    }
    
    if (data.length === 0) {
      throw new Error('Data array cannot be empty');
    }
    
    if (!Number.isInteger(threshold) || threshold < 2) {
      throw new Error('Threshold must be an integer >= 2');
    }
    
    if (threshold >= data.length) {
      throw new Error('Threshold must be less than data length');
    }
  }

  private static extractPoint<T>(
    item: T,
    index: number,
    xAccessor?: string | ((item: T) => number),
    yAccessor?: string | ((item: T) => number)
  ): DataPoint<T> {
    let x: number;
    let y: number;

    if (typeof xAccessor === 'function') {
      x = xAccessor(item);
    } else if (typeof xAccessor === 'string' && item && typeof item === 'object') {
      x = (item as Record<string, unknown>)[xAccessor] as number;
    } else if (item && typeof item === 'object' && 'x' in item) {
      x = (item as Point).x;
    } else {
      x = index;
    }

    if (typeof yAccessor === 'function') {
      y = yAccessor(item);
    } else if (typeof yAccessor === 'string' && item && typeof item === 'object') {
      y = (item as Record<string, unknown>)[yAccessor] as number;
    } else if (item && typeof item === 'object' && 'y' in item) {
      y = (item as Point).y;
    } else if (typeof item === 'number') {
      y = item;
    } else {
      throw new Error('Unable to extract y value from data point');
    }

    if (typeof x !== 'number' || typeof y !== 'number') {
      throw new Error('Extracted x and y values must be numbers');
    }

    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error('x and y values must be finite numbers');
    }

    return { x, y, data: item };
  }

  private static calculateTriangleArea(
    a: Point,
    b: Point,
    c: Point
  ): number {
    return Math.abs(
      (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)) / 2
    );
  }

  static downsample<T>(
    data: T[],
    threshold: number,
    options: LTTBOptions = {}
  ): LTTBResult<T> {
    this.validateInput(data, threshold);

    const { xAccessor, yAccessor } = options;
    
    const points: DataPoint<T>[] = data.map((item, index) =>
      this.extractPoint(item, index, xAccessor, yAccessor)
    );

    if (points.length <= threshold) {
      return {
        data: points,
        originalLength: data.length,
        downsampledLength: points.length,
        compressionRatio: 1
      };
    }

    const sampled: DataPoint<T>[] = [];
    const bucketSize = (points.length - 2) / (threshold - 2);

    sampled.push(points[0]);

    for (let i = 0; i < threshold - 2; i++) {
      const avgRangeStart = Math.floor((i + 1) * bucketSize) + 1;
      const avgRangeEnd = Math.floor((i + 2) * bucketSize) + 1;
      const avgRangeLength = avgRangeEnd - avgRangeStart;

      let avgX = 0;
      let avgY = 0;
      
      for (let j = avgRangeStart; j < avgRangeEnd; j++) {
        avgX += points[j].x;
        avgY += points[j].y;
      }
      avgX /= avgRangeLength;
      avgY /= avgRangeLength;

      const rangeStart = Math.floor(i * bucketSize) + 1;
      const rangeEnd = Math.floor((i + 1) * bucketSize) + 1;

      const pointA = sampled[sampled.length - 1];
      const pointC = { x: avgX, y: avgY };

      let maxArea = -1;
      let maxAreaPoint: DataPoint<T> = points[rangeStart];

      for (let j = rangeStart; j < rangeEnd; j++) {
        const area = this.calculateTriangleArea(pointA, points[j], pointC);
        if (area > maxArea) {
          maxArea = area;
          maxAreaPoint = points[j];
        }
      }

      sampled.push(maxAreaPoint);
    }

    sampled.push(points[points.length - 1]);

    return {
      data: sampled,
      originalLength: data.length,
      downsampledLength: sampled.length,
      compressionRatio: data.length / sampled.length
    };
  }
}

export function lttb<T>(
  data: T[],
  threshold: number,
  options?: LTTBOptions
): LTTBResult<T> {
  return LTTBDownsampler.downsample(data, threshold, options);
}