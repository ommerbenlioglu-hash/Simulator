export function getTerrainHeight(x: number, z: number): number {
  // Wide flat terrain covering all 3 neighborhoods, avenues, and forest benches so motorcycle can roam freely everywhere!
  const distFromCenter = Math.hypot(x, z);
  const flatRadius = 140.0;
  if (distFromCenter <= flatRadius) {
    return 0;
  }
  const t = (distFromCenter - flatRadius) / 24.0;
  return Math.pow(t, 1.8) * 6.0 + Math.sin(x * 0.06) * Math.cos(z * 0.06) * 0.55 * Math.min(1, t);
}
