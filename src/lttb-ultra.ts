/**
 * Ultra-optimized LTTB implementation for Float32Array
 * 
 * Performance optimizations:
 * - Pre-calculated bucket boundaries
 * - Minimal memory allocation
 * - Direct array access without abstraction
 * - Optimized triangle area calculation
 * - Cached values to reduce array lookups
 * - No unnecessary Math operations
 */

export function lttbUltra(data: Float32Array, threshold: number): Float32Array {
  const dataLength = data.length;
  
  // Fast path: no downsampling needed
  if (threshold >= dataLength) {
    return new Float32Array(data);
  }
  
  // Edge case: very small threshold
  if (threshold === 2) {
    return new Float32Array([data[0], data[dataLength - 1]]);
  }
  
  const output = new Float32Array(threshold);
  const bucketSize = (dataLength - 2) / (threshold - 2);
  
  // Always include first and last points
  output[0] = data[0];
  output[threshold - 1] = data[dataLength - 1];
  
  // Pre-calculate bucket boundaries to avoid repeated Math.floor calls
  const buckets = new Uint32Array((threshold - 1) << 1); // Store start and end for each bucket
  let bucketIndex = 0;
  
  for (let i = 0; i < threshold - 2; i++) {
    buckets[bucketIndex++] = (i * bucketSize + 1) | 0;
    buckets[bucketIndex++] = ((i + 1) * bucketSize + 1) | 0;
  }
  
  // Track previous selected point for triangle calculation
  let prevIndex = 0;
  let prevValue = data[0];
  
  // Process each bucket
  for (let i = 0; i < threshold - 2; i++) {
    const rangeStart = buckets[i << 1];
    const rangeEnd = buckets[(i << 1) | 1];
    
    // Calculate average of next bucket for triangle calculation
    // This is the third point of our triangle
    const nextBucketStart = buckets[((i + 1) << 1)];
    const nextBucketEnd = i < threshold - 3 ? buckets[((i + 1) << 1) | 1] : dataLength;
    
    // Optimized average calculation with single pass
    let avgX = 0;
    let avgY = 0;
    let count = 0;
    
    for (let j = nextBucketStart; j < nextBucketEnd; j++) {
      avgX += j;
      avgY += data[j];
      count++;
    }
    
    // Avoid division if possible
    if (count > 0) {
      const invCount = 1 / count;
      avgX *= invCount;
      avgY *= invCount;
    }
    
    // Find point in current bucket that creates largest triangle
    let maxArea = -1;
    let selectedIndex = rangeStart;
    let selectedValue = data[rangeStart];
    
    // Optimized triangle area calculation
    // Since we only need relative comparison, we can skip division by 2
    // Area = |prevIndex * (currentY - avgY) + currentIndex * (avgY - prevY) + avgX * (prevY - currentY)|
    
    // Pre-calculate constants outside loop
    const term1 = prevIndex * avgY;
    const term2 = avgX * prevValue;
    const term3 = avgY - prevValue;
    
    for (let j = rangeStart; j < rangeEnd && j < dataLength; j++) {
      const currentValue = data[j];
      
      // Optimized triangle area (without division by 2 and abs)
      // We can skip abs() since we're only comparing magnitudes
      const area = prevIndex * currentValue - term1 + 
                   j * term3 + 
                   term2 - avgX * currentValue;
      
      // Track maximum (works with both positive and negative areas)
      const absArea = area < 0 ? -area : area;
      
      if (absArea > maxArea) {
        maxArea = absArea;
        selectedIndex = j;
        selectedValue = currentValue;
      }
    }
    
    // Store selected point
    output[i + 1] = selectedValue;
    
    // Update previous point for next iteration
    prevIndex = selectedIndex;
    prevValue = selectedValue;
  }
  
  return output;
}

/**
 * Ultra-optimized version that also returns the indices of selected points
 * Useful for maintaining correspondence with original data
 */
export function lttbUltraWithIndices(
  data: Float32Array, 
  threshold: number
): { values: Float32Array; indices: Uint32Array } {
  const dataLength = data.length;
  
  // Fast path
  if (threshold >= dataLength) {
    return {
      values: new Float32Array(data),
      indices: new Uint32Array(Array.from({ length: dataLength }, (_, i) => i))
    };
  }
  
  // Edge case
  if (threshold === 2) {
    return {
      values: new Float32Array([data[0], data[dataLength - 1]]),
      indices: new Uint32Array([0, dataLength - 1])
    };
  }
  
  const values = new Float32Array(threshold);
  const indices = new Uint32Array(threshold);
  const bucketSize = (dataLength - 2) / (threshold - 2);
  
  // First and last points
  values[0] = data[0];
  indices[0] = 0;
  values[threshold - 1] = data[dataLength - 1];
  indices[threshold - 1] = dataLength - 1;
  
  // Pre-calculate bucket boundaries
  const buckets = new Uint32Array((threshold - 1) << 1);
  let bucketIndex = 0;
  
  for (let i = 0; i < threshold - 2; i++) {
    buckets[bucketIndex++] = (i * bucketSize + 1) | 0;
    buckets[bucketIndex++] = ((i + 1) * bucketSize + 1) | 0;
  }
  
  let prevIndex = 0;
  let prevValue = data[0];
  
  for (let i = 0; i < threshold - 2; i++) {
    const rangeStart = buckets[i << 1];
    const rangeEnd = buckets[(i << 1) | 1];
    
    // Next bucket average
    const nextBucketStart = buckets[((i + 1) << 1)];
    const nextBucketEnd = i < threshold - 3 ? buckets[((i + 1) << 1) | 1] : dataLength;
    
    let avgX = 0;
    let avgY = 0;
    let count = 0;
    
    for (let j = nextBucketStart; j < nextBucketEnd; j++) {
      avgX += j;
      avgY += data[j];
      count++;
    }
    
    if (count > 0) {
      const invCount = 1 / count;
      avgX *= invCount;
      avgY *= invCount;
    }
    
    // Find maximum triangle
    let maxArea = -1;
    let selectedIndex = rangeStart;
    let selectedValue = data[rangeStart];
    
    const term1 = prevIndex * avgY;
    const term2 = avgX * prevValue;
    const term3 = avgY - prevValue;
    
    for (let j = rangeStart; j < rangeEnd && j < dataLength; j++) {
      const currentValue = data[j];
      const area = prevIndex * currentValue - term1 + j * term3 + term2 - avgX * currentValue;
      const absArea = area < 0 ? -area : area;
      
      if (absArea > maxArea) {
        maxArea = absArea;
        selectedIndex = j;
        selectedValue = currentValue;
      }
    }
    
    values[i + 1] = selectedValue;
    indices[i + 1] = selectedIndex;
    
    prevIndex = selectedIndex;
    prevValue = selectedValue;
  }
  
  return { values, indices };
}

/**
 * Experimental: SIMD-ready version for future optimization
 * Structured to potentially leverage SIMD operations when available
 */
export function lttbUltraBatched(data: Float32Array, threshold: number): Float32Array {
  const dataLength = data.length;
  
  if (threshold >= dataLength) {
    return new Float32Array(data);
  }
  
  if (threshold === 2) {
    return new Float32Array([data[0], data[dataLength - 1]]);
  }
  
  const output = new Float32Array(threshold);
  const bucketSize = (dataLength - 2) / (threshold - 2);
  
  output[0] = data[0];
  output[threshold - 1] = data[dataLength - 1];
  
  // Process in batches of 4 for potential SIMD optimization
  const BATCH_SIZE = 4;
  const numBatches = Math.ceil((threshold - 2) / BATCH_SIZE);
  
  let prevIndex = 0;
  let prevValue = data[0];
  
  for (let batch = 0; batch < numBatches; batch++) {
    const batchStart = batch * BATCH_SIZE;
    const batchEnd = Math.min(batchStart + BATCH_SIZE, threshold - 2);
    
    for (let i = batchStart; i < batchEnd; i++) {
      const rangeStart = (i * bucketSize + 1) | 0;
      const rangeEnd = ((i + 1) * bucketSize + 1) | 0;
      
      // Next bucket average calculation
      const nextStart = ((i + 1) * bucketSize + 1) | 0;
      const nextEnd = i < threshold - 3 ? ((i + 2) * bucketSize + 1) | 0 : dataLength;
      
      let sum = 0;
      let sumX = 0;
      const count = nextEnd - nextStart;
      
      // Unrolled loop for better performance
      let j = nextStart;
      const unrollEnd = nextStart + ((count >> 2) << 2);
      
      while (j < unrollEnd) {
        sum += data[j] + data[j + 1] + data[j + 2] + data[j + 3];
        sumX += j + (j + 1) + (j + 2) + (j + 3);
        j += 4;
      }
      
      // Handle remainder
      while (j < nextEnd) {
        sum += data[j];
        sumX += j;
        j++;
      }
      
      const avgY = sum / count;
      const avgX = sumX / count;
      
      // Find best point in current bucket
      let maxArea = -1;
      let selectedIndex = rangeStart;
      
      const term1 = prevIndex * avgY;
      const term2 = avgX * prevValue;
      const term3 = avgY - prevValue;
      
      for (let k = rangeStart; k < rangeEnd && k < dataLength; k++) {
        const val = data[k];
        const area = prevIndex * val - term1 + k * term3 + term2 - avgX * val;
        const absArea = area < 0 ? -area : area;
        
        if (absArea > maxArea) {
          maxArea = absArea;
          selectedIndex = k;
        }
      }
      
      output[i + 1] = data[selectedIndex];
      prevIndex = selectedIndex;
      prevValue = data[selectedIndex];
    }
  }
  
  return output;
}