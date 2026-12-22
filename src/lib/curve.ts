/**
 * Smooth curve through the points (xs, ys), flat before the first and after the last
 * (monotone cubic, Fritsch-Carlson). Its speed never jumps and it never overshoots: between
 * two points it only moves from one value to the other, and equal neighbours are a full stop.
 */
export function monotoneCurve(xs: number[], ys: number[]) {
  const n = xs.length;
  const slope = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
  const m = xs.map((_, i) => {
    if (i === 0 || i === n - 1 || slope[i - 1] * slope[i] <= 0) return 0;
    const before = xs[i] - xs[i - 1];
    const after = xs[i + 1] - xs[i];
    const w1 = 2 * after + before;
    const w2 = after + 2 * before;
    return (w1 + w2) / (w1 / slope[i - 1] + w2 / slope[i]);
  });
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const u = 1 - t;
    return (
      u * u * (1 + 2 * t) * ys[i] +
      t * t * (3 - 2 * t) * ys[i + 1] +
      h * t * u * (u * m[i] - t * m[i + 1])
    );
  };
}
