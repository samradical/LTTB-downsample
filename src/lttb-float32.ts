/**
 * Optimized LTTB implementation for Float32Array with implicit X-coordinates
 * This version assumes X values are array indices (0, 1, 2, ...)
 */
export class LTTBFloat32 {
  /**
   * Downsample Float32Array using LTTB algorithm
   * @param data - Input Float32Array where index is X and value is Y
   * @param threshold - Target number of output points
   * @returns Downsampled Float32Array
   */
  static downsample(data: Float32Array, threshold: number): Float32Array {
    if (!(data instanceof Float32Array)) {
      throw new Error('Data must be a Float32Array');
    }
    
    if (data.length === 0) {
      throw new Error('Data array cannot be empty');
    }
    
    if (!Number.isInteger(threshold) || threshold < 2) {
      throw new Error('Threshold must be an integer >= 2');
    }
    
    if (threshold >= data.length) {
      return new Float32Array(data);
    }

    const sampled = new Float32Array(threshold);
    const bucketSize = (data.length - 2) / (threshold - 2);
    
    // Always keep first point
    sampled[0] = data[0];
    
    // Previous selected point
    let prevX = 0;
    let prevY = data[0];
    
    for (let i = 0; i < threshold - 2; i++) {
      // Calculate average point for next bucket (for triangle area calculation)
      const avgRangeStart = Math.floor((i + 1) * bucketSize) + 1;
      const avgRangeEnd = Math.floor((i + 2) * bucketSize) + 1;
      const avgRangeLength = avgRangeEnd - avgRangeStart;
      
      let avgX = 0;
      let avgY = 0;
      
      for (let j = avgRangeStart; j < avgRangeEnd && j < data.length; j++) {
        avgX += j;
        avgY += data[j];
      }
      avgX /= avgRangeLength;
      avgY /= avgRangeLength;
      
      // Point selection range for current bucket
      const rangeStart = Math.floor(i * bucketSize) + 1;
      const rangeEnd = Math.floor((i + 1) * bucketSize) + 1;
      
      let maxArea = -1;
      let maxAreaIndex = rangeStart;
      
      // Find point with largest triangle area
      for (let j = rangeStart; j < rangeEnd && j < data.length; j++) {
        // Calculate triangle area using the determinant formula
        // Area = |x1(y2 - y3) + x2(y3 - y1) + x3(y1 - y2)| / 2
        const area = Math.abs(
          prevX * (data[j] - avgY) + 
          j * (avgY - prevY) + 
          avgX * (prevY - data[j])
        );
        
        if (area > maxArea) {
          maxArea = area;
          maxAreaIndex = j;
        }
      }
      
      // Store selected point
      sampled[i + 1] = data[maxAreaIndex];
      prevX = maxAreaIndex;
      prevY = data[maxAreaIndex];
    }
    
    // Always keep last point
    sampled[threshold - 1] = data[data.length - 1];
    
    return sampled;
  }
  
  /**
   * Downsample Float32Array and return indices of selected points
   * Useful when you need to know which original points were selected
   */
  static downsampleWithIndices(
    data: Float32Array, 
    threshold: number
  ): { values: Float32Array; indices: Uint32Array } {
    if (!(data instanceof Float32Array)) {
      throw new Error('Data must be a Float32Array');
    }
    
    if (data.length === 0) {
      throw new Error('Data array cannot be empty');
    }
    
    if (!Number.isInteger(threshold) || threshold < 2) {
      throw new Error('Threshold must be an integer >= 2');
    }
    
    if (threshold >= data.length) {
      return {
        values: new Float32Array(data),
        indices: new Uint32Array(Array.from({ length: data.length }, (_, i) => i))
      };
    }

    const sampledValues = new Float32Array(threshold);
    const sampledIndices = new Uint32Array(threshold);
    const bucketSize = (data.length - 2) / (threshold - 2);
    
    // Always keep first point
    sampledValues[0] = data[0];
    sampledIndices[0] = 0;
    
    // Previous selected point
    let prevX = 0;
    let prevY = data[0];
    
    for (let i = 0; i < threshold - 2; i++) {
      // Calculate average point for next bucket
      const avgRangeStart = Math.floor((i + 1) * bucketSize) + 1;
      const avgRangeEnd = Math.floor((i + 2) * bucketSize) + 1;
      const avgRangeLength = avgRangeEnd - avgRangeStart;
      
      let avgX = 0;
      let avgY = 0;
      
      for (let j = avgRangeStart; j < avgRangeEnd && j < data.length; j++) {
        avgX += j;
        avgY += data[j];
      }
      avgX /= avgRangeLength;
      avgY /= avgRangeLength;
      
      // Point selection range for current bucket
      const rangeStart = Math.floor(i * bucketSize) + 1;
      const rangeEnd = Math.floor((i + 1) * bucketSize) + 1;
      
      let maxArea = -1;
      let maxAreaIndex = rangeStart;
      
      // Find point with largest triangle area
      for (let j = rangeStart; j < rangeEnd && j < data.length; j++) {
        const area = Math.abs(
          prevX * (data[j] - avgY) + 
          j * (avgY - prevY) + 
          avgX * (prevY - data[j])
        );
        
        if (area > maxArea) {
          maxArea = area;
          maxAreaIndex = j;
        }
      }
      
      // Store selected point and its index
      sampledValues[i + 1] = data[maxAreaIndex];
      sampledIndices[i + 1] = maxAreaIndex;
      prevX = maxAreaIndex;
      prevY = data[maxAreaIndex];
    }
    
    // Always keep last point
    sampledValues[threshold - 1] = data[data.length - 1];
    sampledIndices[threshold - 1] = data.length - 1;
    
    return {
      values: sampledValues,
      indices: sampledIndices
    };
  }
}

/**
 * Convenience function for downsampling Float32Array
 */
export function lttbFloat32(data: Float32Array, threshold: number): Float32Array {
  return LTTBFloat32.downsample(data, threshold);
}

/**
 * Convenience function for downsampling Float32Array with indices
 */
export function lttbFloat32WithIndices(
  data: Float32Array, 
  threshold: number
): { values: Float32Array; indices: Uint32Array } {
  return LTTBFloat32.downsampleWithIndices(data, threshold);
}