export interface Point {
  x: number;
  y: number;
}

export interface DataPoint<T = unknown> extends Point {
  data?: T;
}

export interface LTTBOptions {
  threshold?: number;
  xAccessor?: string | ((item: unknown) => number);
  yAccessor?: string | ((item: unknown) => number);
}

export interface LTTBResult<T = unknown> {
  data: DataPoint<T>[];
  originalLength: number;
  downsampledLength: number;
  compressionRatio: number;
}