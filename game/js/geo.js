// Polygon geometry. A polygon is a list of points; point i carries the flag of the edge from i to i+1.
export const SKIN = 0, RAW = 1, PLATE = 2;

export function area(p) {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j].x * p[i].y - p[i].x * p[j].y;
  return a / 2;
}
export function centroid(p) {
  let a = 0, x = 0, y = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const c = p[j].x * p[i].y - p[i].x * p[j].y; a += c; x += (p[j].x + p[i].x) * c; y += (p[j].y + p[i].y) * c; }
  return Math.abs(a) < 1e-6 ? { x: p[0].x, y: p[0].y } : { x: x / (3 * a), y: y / (3 * a) };
}
// The part of p with (v - o) . n >= off. The new edge gets `flag`.
export function half(p, ox, oy, nx, ny, off = 0, flag = RAW) {
  const out = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    const da = (a.x - ox) * nx + (a.y - oy) * ny - off, db = (b.x - ox) * nx + (b.y - oy) * ny - off;
    if (da >= 0) out.push({ x: a.x, y: a.y, f: a.f });
    if ((da >= 0) !== (db >= 0)) { const k = da / (da - db); out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, f: da >= 0 ? flag : a.f }); }
  }
  return out;
}
export function reach(p, c) { let r = 0; for (const v of p) r = Math.max(r, Math.hypot(v.x - c.x, v.y - c.y)); return r; }
export function inside(p, x, y) {
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].x - p[j].x) * (y - p[j].y) - (p[i].y - p[j].y) * (x - p[j].x) < 0) return false;
  return true;
}
export function segDist(x, y, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l));
  return Math.hypot(a.x + dx * t - x, a.y + dy * t - y);
}
export function polyDist(p, x, y) {
  if (inside(p, x, y)) return 0;
  let d = 1e9;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) d = Math.min(d, segDist(x, y, p[j], p[i]));
  return d;
}
// Where the line a + t*d runs through convex p: [t in, t out, edge in, edge out] or null.
export function chord(p, ax, ay, dx, dy) {
  let t0 = -1e9, t1 = 1e9, e0 = -1, e1 = -1;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], nx = b.y - a.y, ny = a.x - b.x; // outward
    const dn = dx * nx + dy * ny, k = (a.x - ax) * nx + (a.y - ay) * ny;
    if (Math.abs(dn) < 1e-9) { if (k < 0) return null; continue; }
    const t = k / dn;
    if (dn < 0) { if (t > t0) { t0 = t; e0 = i; } } else if (t < t1) { t1 = t; e1 = i; }
  }
  return t1 - t0 > 1e-6 ? [t0, t1, e0, e1] : null;
}
// Shortest push that takes convex a out of convex b, or null when they do not touch.
export function overlap(a, b) {
  let best = 1e9, bx = 0, by = 0;
  for (const [p, q, s] of [[a, b, 1], [b, a, -1]]) {
    for (let i = 0; i < p.length; i++) {
      const u = p[i], v = p[(i + 1) % p.length], l = Math.hypot(v.x - u.x, v.y - u.y);
      if (l < 1e-6) continue;
      const nx = (v.y - u.y) / l, ny = (u.x - v.x) / l;
      let m = 1e9;
      for (const w of q) m = Math.min(m, (w.x - u.x) * nx + (w.y - u.y) * ny);
      if (m >= 0) return null;
      if (-m < best) { best = -m; bx = -nx * s; by = -ny * s; }
    }
  }
  return { x: bx * best, y: by * best };
}
