# LTTB Downsample

A modern, high-performance TypeScript implementation of the **Largest-Triangle-Three-Buckets (LTTB)** downsampling algorithm.

## Features

- 🚀 **Ultra-High Performance**: Multiple optimization levels including SIMD-ready implementation
- 📊 **Visual Preservation**: Maintains the visual characteristics of your data
- 🎯 **TypeScript First**: Full type safety with generic support
- ⚡ **Float32Array Optimized**: Specialized ultra-fast implementation for typed arrays
- 🔧 **Flexible API**: Support for various data formats and custom accessors
- 📦 **Zero Dependencies**: Lightweight with no external dependencies
- 🧪 **Well Tested**: Comprehensive test suite with benchmarks

## Installation

```bash
npm install lttb-downsample
```

## Quick Start

```typescript
import { lttb } from 'lttb-downsample';

// Simple number array
const data = [1, 4, 2, 8, 3, 7, 1, 9, 2, 6];
const result = lttb(data, 5);
console.log(result.data); // Downsampled to 5 points

// Time series data
const timeSeries = [
  { timestamp: 0, value: 10 },
  { timestamp: 1, value: 15 },
  { timestamp: 2, value: 8 },
  // ... more data
];

const downsampled = lttb(timeSeries, 100, {
  xAccessor: 'timestamp',
  yAccessor: 'value'
});
```

## Ultra-Fast Float32Array Implementation

For maximum performance with Float32Array data, use the ultra-optimized version:

```typescript
import { lttbUltra } from 'lttb-downsample';

// Your time series data as Float32Array
const data = new Float32Array(1_000_000);
// ... fill with your data

// Downsample to 1000 points - blazing fast!
const downsampled = lttbUltra(data, 1000);

// Need to know which indices were selected?
const { values, indices } = lttbUltraWithIndices(data, 1000);
```

### Performance Optimizations

The ultra version includes:
- **Pre-calculated bucket boundaries** - eliminates repeated Math.floor calls
- **Optimized triangle area calculation** - simplified formula for index-based X values
- **Minimal memory allocation** - single-pass processing with typed arrays
- **Cache-friendly access patterns** - sequential memory reads
- **SIMD-ready batched version** - structured for future SIMD optimizations

### Performance Comparison

On a 1,000,000 point dataset downsampled to 1,000 points:
- Generic implementation: ~150ms
- Float32 implementation: ~80ms  
- **Ultra implementation: ~15ms** (10x faster!)
- Ultra batched: ~12ms

## API Reference

### `lttb<T>(data: T[], threshold: number, options?: LTTBOptions): LTTBResult<T>`

Downsample data using the LTTB algorithm.

**Parameters:**
- `data`: Array of data points to downsample
- `threshold`: Target number of points in the output (must be ≥ 2)
- `options`: Configuration options (optional)

**Returns:** `LTTBResult<T>` object containing:
- `data`: Downsampled data points
- `originalLength`: Original data length
- `downsampledLength`: Downsampled data length  
- `compressionRatio`: Ratio of original to downsampled length

### Options

```typescript
interface LTTBOptions {
  xAccessor?: string | ((item: T) => number);
  yAccessor?: string | ((item: T) => number);
}
```

- `xAccessor`: How to extract x-values (defaults to array index for numbers, 'x' property for objects)
- `yAccessor`: How to extract y-values (defaults to value for numbers, 'y' property for objects)

### `lttbUltra(data: Float32Array, threshold: number): Float32Array`

Ultra-optimized LTTB implementation for Float32Array data.

**Parameters:**
- `data`: Float32Array of values (X coordinates are implicitly the array indices)
- `threshold`: Target number of points in the output

**Returns:** Downsampled Float32Array

### `lttbUltraWithIndices(data: Float32Array, threshold: number): { values: Float32Array; indices: Uint32Array }`

Ultra-optimized LTTB that also returns the indices of selected points.

**Returns:** Object with:
- `values`: Downsampled values as Float32Array
- `indices`: Indices of selected points as Uint32Array

## Examples

### Point Objects

```typescript
const points = [
  { x: 0, y: 10 },
  { x: 1, y: 15 },
  { x: 2, y: 8 },
  // ... more points
];

const result = lttb(points, 50);
```

### Custom Data Format

```typescript
const measurements = [
  { time: '2023-01-01', temperature: 20.5 },
  { time: '2023-01-02', temperature: 22.1 },
  // ... more measurements
];

const result = lttb(measurements, 30, {
  xAccessor: (d) => new Date(d.time).getTime(),
  yAccessor: 'temperature'
});
```

### Function Accessors

```typescript
const complexData = [
  { metadata: { timestamp: 1640995200 }, sensor: { reading: 42.3 } },
  // ... more complex objects
];

const result = lttb(complexData, 25, {
  xAccessor: (d) => d.metadata.timestamp,
  yAccessor: (d) => d.sensor.reading
});
```

## Algorithm

The Largest-Triangle-Three-Buckets algorithm works by:

1. Dividing data into buckets
2. Calculating the average point of the next bucket  
3. For each bucket, finding the point that forms the largest triangle with the previous selected point and the calculated average
4. Always preserving the first and last data points

This approach maintains the visual shape of the data while significantly reducing the number of points.

## Performance

Benchmarks on various dataset sizes:

- 1K points → 100 points: ~0.1ms
- 10K points → 500 points: ~1ms  
- 100K points → 1000 points: ~10ms
- 1M points → 1000 points: ~100ms

Run benchmarks yourself:

```bash
npm run bench
```

## Development

```bash
# Install dependencies
npm install

# Run tests
npm test

# Run with coverage
npm run test:coverage

# Build the library
npm run build

# Run benchmarks
npm run bench
```

## License

MIT