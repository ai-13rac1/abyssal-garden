// Procedural meshes: rocks, coral, the ship, the animals and the life on the sea floor
// (part of one script: the files are joined in the order of FILES in build.mjs)

// ---------------------------------------------------------------- procedural meshes
function meshChunk(sd, sub = 2, det = sub > 2) {
  if (LV > 1 && sub > 1) sub--; // Low: a quarter of the triangles
  rseed(100 + sd);
  const pl = []; for (let i = 0; i < 4; i++) { const q = qRand(); pl.push([q[0], q[1], q[2], rr(0.8, 0.98)]); const l = hypot(q[0], q[1], q[2]) || 1; pl[i][0] /= l; pl[i][1] /= l; pl[i][2] /= l; }
  return icosphere(sub, (x, y, z) => {
    let r = 1 + (fbm(x * 1.6 + sd, y * 1.6, z * 1.6, 2) - 0.5) * 0.9 + (det ? (fbm(x * 4 + sd, y * 4, z * 4, 2) - 0.5) * 0.25 : 0);
    let px = x * r, py = y * r * 0.8, pz = z * r;
    for (const p of pl) { const d = px * p[0] + py * p[1] + pz * p[2] - p[3]; if (d > 0) { px -= p[0] * d; py -= p[1] * d; pz -= p[2] * d; } }
    return [px, py, pz];
  });
}
function meshLathe(prof, seg, lump, ribs = 0) {
  const m = new Mesh(), rings = [];
  for (const [r, h, ao] of prof) { const ring = []; for (let s = 0; s < seg; s++) { const a = s / seg * TAU, rl = r * (1 + lump * (fbm(cos(a) * 1.5 + h * 2, h * 3, sin(a) * 1.5, 2) - 0.5) + 0.07 * cos(ribs * a + h * 1.5)); ring.push(m.v(cos(a) * rl, h, sin(a) * rl, ao)); } rings.push(ring); }
  for (let k = 0; k < rings.length - 1; k++) for (let s = 0; s < seg; s++) { const s2 = (s + 1) % seg; m.quad(rings[k][s], rings[k + 1][s], rings[k + 1][s2], rings[k][s2]); }
  return m;
}
function meshCoral(fan, lo = LV > 1) {
  rseed(200 + fan);
  const m = new Mesh();
  const nrm = (v) => { const l = hypot(...v) || 1; return v.map((c) => c / l); };
  const br = (p, d, r, len, depth) => {
    const pts = [p]; let q = p;
    for (let i = 0; i < 3; i++) { d = nrm([d[0] + rr(-0.3, 0.3), d[1] + rr(-0.1, 0.3), d[2] + (fan ? rr(-0.05, 0.05) : rr(-0.3, 0.3))]); q = [q[0] + d[0] * len / 3, q[1] + d[1] * len / 3, q[2] + d[2] * len / 3]; pts.push(q); }
    if (!depth) pts.push([q[0] + d[0] * r * 1.6, q[1] + d[1] * r * 1.6, q[2] + d[2] * r * 1.6]);
    if (lo) m.tube(depth ? [pts[0], pts[3]] : [pts[0], pts[3], pts[4]], (k) => (k > 1 ? r * 0.36 : r * (1 - 0.22 * k)) * 1.25, 3, true, (k) => clamp(1 - (depth + 1 - k) / 5, 0, 1));
    else m.tube(pts, (k) => k > 3 ? r * 0.36 : r * (1 - 0.22 * k / 3), fan ? 5 : 6, true, (k) => clamp(1 - (depth + 1 - k / 3) / 5, 0, 1));
    if (depth > 0) { const n = 2 + (rnd() < 0.5); for (let i = 0; i < n; i++) br(q, nrm([d[0] + rr(-0.8, 0.8), d[1] + rr(-0.1, 0.5), d[2] + (fan ? rr(-0.08, 0.08) : rr(-0.8, 0.8))]), r * 0.78, len * 0.8, depth - 1); }
  };
  const n0 = fan ? 1 : 2 + (rnd() * 2 | 0);
  for (let i = 0; i < n0; i++) br([rr(-0.08, 0.08), 0, rr(-0.08, 0.08)], nrm([rr(-0.5, 0.5), 1, fan ? 0 : rr(-0.5, 0.5)]), fan ? 0.06 : 0.08, fan ? 0.5 : 0.45, 3);
  return m;
}
function meshTubes() {
  rseed(210);
  const m = new Mesh();
  for (let i = 0; i < 9; i++) {
    const a = rnd() * TAU, r0 = rr(0, 0.28), h = rr(0.45, 1.1), rad = rr(0.07, 0.12), lean = rr(0.05, 0.3), pts = [];
    for (let k = 0; k <= 4; k++) pts.push([cos(a) * (r0 + lean * k / 4 * h), h * k / 4, sin(a) * (r0 + lean * k / 4 * h)]);
    m.tube(pts, (k) => rad * (0.8 + 0.25 * k / 4), 12, false, (k) => 0.35 + 0.65 * k / 4);
    // rim + dark throat
    const e = pts[4], n = m.p.length / 3, c = m.v(e[0], e[1] - rad * 1.2, e[2], 0.05);
    for (let s2 = 0; s2 < 12; s2++) m.tri(n - 12 + s2, n - 12 + (s2 + 1) % 12, c);
  }
  return m;
}
// stone whale fluke: SDF of tapered capsules -> surface nets
function meshFluke() {
  const C = [];
  const chain = (pts, zs) => { for (let i = 0; i < pts.length - 1; i++) C.push([...pts[i], ...pts[i + 1], zs]); };
  chain([[0, -1.6, 3.7, 1.2], [0, 1.8, 2.35, 0.98], [0, 4.6, 1.0, 0.76], [0, 6.9, 0.1, 0.6]], 0.8);
  chain([[0, 6.6, 0.1, 0.72], [1.9, 7.9, 0, 0.98], [3.9, 8.8, -0.1, 0.9], [5.7, 9.8, -0.25, 0.64], [7.0, 11.2, -0.4, 0.38], [7.7, 12.8, -0.55, 0.2], [7.9, 14.1, -0.65, 0.1]], 0.18);
  chain([[0, 6.6, 0.1, 0.72], [-1.7, 8.3, 0.05, 0.96], [-3.3, 9.7, -0.05, 0.88], [-4.7, 11.2, -0.2, 0.64], [-5.6, 12.9, -0.4, 0.38], [-6.0, 14.6, -0.5, 0.2], [-5.9, 15.9, -0.6, 0.1]], 0.18);
  const sdf = (x, y, z) => {
    let d = 1e9;
    for (const c of C) {
      const zs = c[8], pz = z / zs, az = c[2] / zs, bz = c[6] / zs;
      const bax = c[4] - c[0], bay = c[5] - c[1], baz = bz - az, pax = x - c[0], pay = y - c[1], paz = pz - az;
      const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1);
      const e = (hypot(pax - bax * h, pay - bay * h, paz - baz * h) - mix(c[3], c[7], h)) * zs;
      const k = 0.45, hh = max(k - abs(d - e), 0) / k;
      d = min(d, e) - hh * hh * k * 0.25;
    }
    return d;
  };
  const vs = 0.09, ox = -7.6, oy = -2.6, oz = -2.2, nx = 186, ny = 216, nz = 76, D = new Float32Array(nx * ny * nz);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) D[x + nx * (y + ny * z)] = -sdf(ox + x * vs, oy + y * vs, oz + z * vs);
  const sn = surfaceNets(D, nx, ny, nz), smp = sampler3(D, nx, ny, nz);
  const vb = new ArrayBuffer(sn.nv * 16), f = new Float32Array(vb), s = new Int8Array(vb);
  for (let k = 0; k < sn.nv; k++) {
    const x = sn.pos[k * 3], y = sn.pos[k * 3 + 1], z = sn.pos[k * 3 + 2], e = 0.7;
    let ax = smp(x - e, y, z) - smp(x + e, y, z), ay = smp(x, y - e, z) - smp(x, y + e, z), az = smp(x, y, z - e) - smp(x, y, z + e);
    const l = hypot(ax, ay, az) || 1;
    f[k * 4] = ox + x * vs; f[k * 4 + 1] = oy + y * vs; f[k * 4 + 2] = oz + z * vs;
    s[k * 16 + 12] = round(ax / l * 127); s[k * 16 + 13] = round(ay / l * 127); s[k * 16 + 14] = round(az / l * 127); s[k * 16 + 15] = 127;
  }
  return { vb, ib: new Uint32Array(sn.idx), nv: sn.nv };
}
// sunken ship (bow at +x): keel with stem and stern posts, curved ribs, hull planking with a breach,
// raised stern castle with transom, deck remnants, two masts with yards, bowsprit
function meshShip() {
  rseed(220);
  const m = new Mesh(), Lh = 17, B = 5.6, Dp = 7.6;
  const hb = (x) => B * pow(max(1 - pow(abs(x / Lh), x < 0 ? 3.6 : 2.6), 0), 0.5);
  const dp = (x) => Dp * (1 - 0.36 * pow(abs(x / Lh), 2.5));
  const sheer = (x) => 0.5 + (x > 0 ? 3.0 : 3.8) * pow(abs(x / Lh), 2.2);
  const pt = (x, ph, off = 0) => { const b = hb(x) + off, d = dp(x) + off, s = sheer(x); return [x, s - (d + s) * pow(max(cos(ph), 0), 0.66), b * Math.sign(ph) * pow(abs(sin(ph)), 0.8)]; };
  const out = (p) => { const l = hypot(p[1] + 0.5, p[2] * 1.3) || 1; return [0, (p[1] + 0.5) / l, p[2] * 1.3 / l]; };
  const up = () => [0, 1, 0];
  const keel = [];
  for (let i = 0; i <= 44; i++) { const x = mix(-Lh - 1.0, Lh + 2.4, i / 44), e = max(abs(x) / Lh - 0.78, 0) * 4.2; keel.push([x, -dp(clamp(x, -Lh, Lh)) - 0.3 + e * e * e * 4.2, 0]); }
  m.sweep(keel, 0.55, 0.95, up);
  for (let x = -Lh + 0.7; x < Lh - 0.3; x += 0.8) {
    const a0 = rnd() < 0.1 ? rr(-0.9, -0.2) : -PI / 2, a1 = rnd() < 0.1 ? rr(0.2, 0.9) : PI / 2, pts = [];
    for (let i = 0; i <= 16; i++) pts.push(pt(x, mix(a0, a1, i / 16)));
    m.sweep(pts, 0.24, 0.3, out);
  }
  const holeX = rr(-6, 2), holeS = rnd() < 0.5 ? 1 : -1;
  const BR = [[holeX, holeS * 0.8, 3.2, 0.42], [7, -holeS * 0.95, 2.4, 0.34], [12, holeS * 0.5, 1.7, 0.28], [-11, -holeS * 0.55, 2.1, 0.3]];
  const holed = (x, ph) => { for (const h of BR) { const a = (x - h[0]) / h[2], b = (ph - h[1]) / h[3]; if (a * a + b * b < 1 + 0.45 * sin(x * 3.1 + ph * 9)) return true; } return false; };
  const NS = 14, xs = []; for (let x = -Lh + 0.35; x <= Lh - 0.3; x += 0.85) xs.push(x);
  for (let j = 0; j < NS; j++) {
    const p0 = mix(-1.5, 1.5, j / NS), p1 = mix(-1.5, 1.5, (j + 1) / NS), sg = p0 + p1 < 0 ? -1 : 1, lo = sg < 0 ? p1 : p0, hi = sg < 0 ? p0 : p1;
    let pv = null;
    for (const x of xs) {
      const cu = [m.v(...pt(x, lo, 0.27)), m.v(...pt(x, hi, 0.14)), m.v(...pt(x, lo, 0.1)), m.v(...pt(x, hi, 0.1))];
      if (pv && !holed(x - 0.42, (p0 + p1) / 2)) {
        if (sg > 0) { m.quad(pv[0], pv[1], cu[1], cu[0]); m.quad(pv[2], cu[2], cu[3], pv[3]); }
        else { m.quad(pv[0], cu[0], cu[1], pv[1]); m.quad(pv[2], pv[3], cu[3], cu[2]); }
      }
      pv = cu;
    }
  }
  for (const sgn of [-1, 1]) {
    let pts = []; for (let x = -Lh + 0.6; x <= Lh - 0.6; x += 1) pts.push(pt(x, sgn * PI / 2, 0.2)); m.sweep(pts, 0.3, 0.28, up);
    // stern castle bulwarks
    for (let j = 0; j < 3; j++) { pts = []; for (let x = -Lh + 0.4; x <= -Lh + 8.5 - j; x += 0.9) pts.push([x, sheer(x) + 0.55 + j * 0.86, sgn * (max(hb(x), 2.6) + 0.15)]); m.sweep(pts, 0.82, 0.09, () => [0, 0, sgn]); }
  }
  // transom
  for (let y = -3; y < sheer(-Lh) + 3; y += 0.86) { const w = max(1.2, 2.9 * sstep(-4.5, 1.5, y)); if (rnd() < 0.9) m.sweep([[-Lh + 0.35, y, -w], [-Lh + 0.35, y, w]], 0.82, 0.1, () => [1, 0, 0]); }
  for (let x = -Lh + 2; x < Lh - 2; x += rr(1.8, 3.2)) m.sweep([[x, sheer(x) - 0.25, -hb(x)], [x, sheer(x) - 0.2, 0], [x, sheer(x) - 0.25, hb(x)]], 0.26, 0.26, up);
  for (let z = -3.9; z <= 3.9; z += 0.62) { let x = -Lh + rr(1, 5); while (x < Lh - 4) { const x1 = min(x + rr(3, 9), Lh - 3.5); if (rnd() < 0.6) { const pts = []; for (let xx = x; xx <= x1; xx += 1) if (hb(xx) > abs(z) + 0.3) pts.push([xx, sheer(xx) - 0.05, z]); if (pts.length > 1) m.sweep(pts, 0.56, 0.07, up); } x = x1 + rr(0.5, 3); } }
  // foremast with yard, broken main mast, bowsprit
  m.sweep([[7, -Dp + 0.6, 0], [7.1, 1, 0], [7.4, 8, 0.3], [7.8, 15, 0.8]], (k) => 0.62 - k * 0.1, (k) => 0.62 - k * 0.1, () => [1, 0, 0]);
  m.sweep([[7.5, 9.5, -5.2], [7.5, 9.6, 0.3], [7.5, 9.2, 5.6]], 0.26, 0.26, up);
  m.sweep([[7.7, 13.2, -3.2], [7.7, 13.3, 3.6]], 0.2, 0.2, up);
  m.sweep([[-3, -Dp + 0.6, 0], [-3.2, 1, 0.2], [-3.9, 6, 1.0], [-5.2, 9.5, 2.6]], (k) => 0.74 - k * 0.1, (k) => 0.74 - k * 0.1, () => [1, 0, 0]);
  m.sweep([[Lh + 1.4, 2.6, 0], [Lh + 8, 5.2, 0.2]], 0.34, 0.34, up);
  return m;
}
// manta ray: span along x (half span = 1), nose +z; aux = span coordinate for the flap animation
function meshManta() {
  const m = new Mesh(), NU = 72, M = 22, rings = [];
  for (let j = 0; j <= NU; j++) {
    const u = j / NU * 2 - 1, au = abs(u);
    let zl = 0.52 - 0.74 * pow(au, 1.35) + 0.07 * exp(-pow((au - 0.13) / 0.05, 2)) - 0.05 * exp(-pow(au / 0.05, 2)) - 0.08 * pow(au, 5);
    const zt = -0.5 + 0.3 * pow(au, 0.8) + 0.02 - 0.08 * pow(au, 5);
    if (zl < zt + 0.004) zl = zt + 0.004;
    const th = 0.08 * pow(1 - au, 1.15) + 0.004 + 0.12 * exp(-pow(u / 0.2, 2)), ring = [];
    for (let k = 0; k < M; k++) { const a = k / M * TAU; ring.push(m.v(u, th * sin(a) * (0.62 + 0.38 * cos(a)), mix(zt, zl, 0.5 + 0.5 * cos(a)), u)); }
    rings.push(ring);
  }
  for (let j = 0; j < NU; j++) for (let k = 0; k < M; k++) { const k2 = (k + 1) % M; m.quad(rings[j][k], rings[j + 1][k], rings[j + 1][k2], rings[j][k2]); }
  const tail = []; for (let i = 0; i <= 8; i++) tail.push([0, 0, -0.42 - i * 0.19]);
  const n0 = m.p.length / 3;
  m.tube(tail, (k) => 0.016 * (1 - k / 9), 4, true);
  for (let k = n0; k < m.aux.length; k++) m.aux[k] = 0;
  for (const sx of [-1, 1]) { // cephalic fins
    const n1 = m.p.length / 3;
    m.tube([[sx * 0.12, -0.02, 0.48], [sx * 0.135, -0.05, 0.6], [sx * 0.115, -0.09, 0.69], [sx * 0.085, -0.125, 0.74]], (k) => 0.045 * (1 - k / 4.4), 6, true);
    for (let k = n1; k < m.aux.length; k++) m.aux[k] = sx * 0.1;
  }
  return m;
}
// seagull: length ~1.4 along z (beak +z), wing span 2.2 (x); aux = signed span position on the wings (0 on the body), the legs are the
// vertices below y = -0.2. Small, so it is built from a few tubes and two flat wings
function meshGull() {
  const m = new Mesh(), z0 = () => 0;
  const bz = [-0.55, -0.4, -0.2, 0, 0.2, 0.35, 0.5, 0.62], br = [0.03, 0.075, 0.14, 0.18, 0.17, 0.125, 0.095, 0.085], by = [0.02, 0.01, 0, 0, 0.01, 0.03, 0.06, 0.07];
  m.tube(bz.map((z, k) => [0, by[k], z]), (k) => br[k], 10, true, z0);
  m.tube([[0, 0.07, 0.6], [0, 0.075, 0.7], [0, 0.065, 0.76]], (k) => [0.085, 0.07, 0.04][k], 8, true, z0);          // head
  m.tube([[0, 0.06, 0.74], [0, 0.055, 0.82], [0, 0.04, 0.9]], (k) => [0.036, 0.026, 0.006][k], 6, true, z0);       // beak
  const t0 = m.v(0, 0.025, -0.34, 0), t1 = m.v(-0.11, 0.0, -0.72, 0), t2 = m.v(0.11, 0, -0.72, 0), t3 = m.v(0, -0.005, -0.76, 0);
  m.tri(t0, t1, t3); m.tri(t0, t3, t2); m.tri(t0, t3, t1); m.tri(t0, t2, t3);                                       // the tail fan
  for (const sx of [-1, 1]) m.tube([[sx * 0.06, -0.1, 0.0], [sx * 0.06, -0.27, 0.03], [sx * 0.06, -0.43, 0.07]], 0.014, 5, true, z0);  // legs
  for (const sg of [-1, 1]) {
    const NS = 12, rows = [];
    for (let i = 0; i <= NS; i++) {
      const s = i / NS, x = sg * (0.1 + 1.0 * s), au = sg * (0.04 + 0.96 * s), lead = 0.3 - 0.24 * s * s - 0.05 * s, trail = -0.17 - 0.03 * s + 0.12 * s * s * s, y = 0.035 + 0.02 * sin(s * 3.1);
      rows.push([0, 1, 2].map((j) => m.v(x, y - 0.012 * j, lead + (trail - lead) * j / 2, au)));
    }
    for (let i = 0; i < NS; i++) for (let j = 0; j < 2; j++) { const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j + 1], d = rows[i + 1][j]; m.quad(a, b, c, d); m.quad(a, d, c, b); }
  }
  return m;
}
// scuba diver, swimming prone, human size (1.75 m + fins): head +z, feet -z, back (twin tanks) +y, hips at the origin. aux = the bone, in
// twentieths: 0 torso + neck, 1 vest, 2 head, 3 mask glass, 4 tanks, 5 hoses, 6-8 left upper arm / forearm / hand (palm, fingers, thumb),
// 9-11 the same on the right, 12-14 left thigh / shin + boot / fin, 15-17 the same on the right, 18 rubber (mask frame and strap,
// mouthpiece, hose end; moves with the head). The vertex shader turns each bone about its joint (hip, knee, ankle, shoulder, elbow,
// neck): the pivots below must match it
function meshDiver() {
  const m = new Mesh(), B = (b) => () => b / 20;
  // a tube for bone b; sx / sy (a number, or one per path point) widen or flatten each ring about its own centre: the body is not round
  const part = (b, pts, rad, sides, sx = 1, sy = 1) => {
    const i0 = m.p.length / 3, n = pts.length, f = (a, k) => (Array.isArray(a) ? a[k] : a);
    m.tube(pts, Array.isArray(rad) ? (k) => rad[k] : rad, sides, true, B(b));
    for (let v = i0; v < m.p.length / 3; v++) { const k = min(floor((v - i0) / sides), n - 1), c = pts[k]; m.p[v * 3] = c[0] + (m.p[v * 3] - c[0]) * f(sx, k); m.p[v * 3 + 1] = c[1] + (m.p[v * 3 + 1] - c[1]) * f(sy, k); }
  };
  const ball = (b, c, r) => part(b, [-1, -0.7, 0, 0.7, 1].map((u) => [c[0], c[1], c[2] + u * r]), [0.02, 0.71, 1, 0.71, 0.02].map((u) => u * r), 8);
  // torso: pelvis, waist, deeper and broader chest, shoulders; the vest over it; the neck and the yoke of the shoulders
  part(0, [[0, 0, -0.1], [0, 0, -0.03], [0, 0, 0.06], [0, 0, 0.2], [0, 0.004, 0.34], [0, 0.01, 0.46], [0, 0.015, 0.54], [0, 0.02, 0.6]], [0.12, 0.155, 0.16, 0.135, 0.15, 0.175, 0.185, 0.11], 16, 1, [0.8, 0.78, 0.72, 0.7, 0.74, 0.78, 0.72, 0.9]);
  part(1, [[0, 0, 0.12], [0, 0, 0.22], [0, 0.004, 0.34], [0, 0.01, 0.46], [0, 0.013, 0.52]], [0.17, 0.157, 0.17, 0.2, 0.205], 16, 1, [0.72, 0.7, 0.74, 0.78, 0.76]);
  part(0, [[0, 0.015, 0.52], [0, 0.035, 0.62], [0, 0.055, 0.72]], [0.095, 0.076, 0.07], 12);
  part(0, [[-0.215, 0.015, 0.54], [0, 0.035, 0.56], [0.215, 0.015, 0.54]], [0.075, 0.09, 0.075], 10);
  // head: hooded, a chin; the mask (rubber frame, then the glass) with its strap, the mouthpiece and the end of the hose
  part(2, [[0, 0.085, 0.67], [0, 0.085, 0.72], [0, 0.085, 0.78], [0, 0.085, 0.84], [0, 0.085, 0.89], [0, 0.08, 0.93]], [0.075, 0.095, 0.102, 0.098, 0.075, 0.04], 14, 1, [1.05, 1.12, 1.1, 1, 0.95, 0.8]);
  part(18, [[0, 0.108, 0.85], [0, 0.108, 0.915]], 0.082, 14, 1.25, 0.72);
  part(3, [[0, 0.108, 0.91], [0, 0.108, 0.94]], 0.07, 14, 1.25, 0.72);
  part(18, [[0.1, 0.108, 0.87], [0.112, 0.1, 0.8], [0.09, 0.07, 0.72], [0, 0.06, 0.69], [-0.09, 0.07, 0.72], [-0.112, 0.1, 0.8], [-0.1, 0.108, 0.87]], 0.009, 5);
  part(18, [[0, 0.03, 0.86], [0, 0.03, 0.93], [0, 0.03, 0.975]], [0.016, 0.02, 0.036], 8, 1.3, 0.7);
  part(18, [[0.13, 0.1, 0.56], [0.14, 0.06, 0.68], [0.12, 0, 0.82], [0.05, 0, 0.93], [0, 0.03, 0.95]], 0.013, 6);
  // twin tanks on the back with their valves, the manifold and first stage, the hoses (main, and the gauge on a hose to the left hip)
  for (const sx of [-1, 1]) {
    part(4, [[sx * 0.1, 0.23, -0.1], [sx * 0.1, 0.23, -0.05], [sx * 0.1, 0.23, 0.2], [sx * 0.1, 0.23, 0.45], [sx * 0.1, 0.23, 0.53]], [0.01, 0.07, 0.088, 0.088, 0.04], 12);
    part(5, [[sx * 0.1, 0.27, 0.53], [sx * 0.1, 0.3, 0.55], [sx * 0.1, 0.33, 0.55]], [0.022, 0.02, 0.026], 8);
  }
  part(5, [[-0.1, 0.285, 0.52], [0.1, 0.285, 0.52]], 0.026, 8);
  part(5, [[0, 0.29, 0.52], [0, 0.32, 0.5]], 0.034, 8);
  part(5, [[0.03, 0.31, 0.5], [0.12, 0.22, 0.53], [0.13, 0.1, 0.56]], 0.013, 6);
  part(5, [[-0.03, 0.3, 0.5], [-0.15, 0.22, 0.4], [-0.24, 0.04, 0.3], [-0.22, -0.02, 0.14], [-0.2, -0.04, 0.06]], 0.01, 6);
  ball(5, [-0.2, -0.04, 0.05], 0.03);
  for (const sg of [-1, 1]) {
    // arm, a little bent at the elbow, hanging along the body: the shoulder (sg*.225, -.01, .52), elbow (sg*.25, -.05, .26), wrist (sg*.16, -.11, .06)
    const a = sg < 0 ? 6 : 9, S = [sg * 0.225, -0.01, 0.52], E = [sg * 0.25, -0.05, 0.26], W = [sg * 0.16, -0.11, 0.06];
    ball(a, S, 0.072);
    part(a, [S, [sg * 0.238, -0.03, 0.39], E], [0.062, 0.055, 0.046], 10);
    ball(a + 1, E, 0.048);
    part(a + 1, [E, [sg * 0.205, -0.08, 0.16], W], [0.047, 0.043, 0.033], 10);
    // the hand goes on from the wrist (d = the way the fingers point), as on a swimmer with relaxed arms: the palm faces up (its hollow up, the
    // fingers a little curled upward), the thumb is on the inner side, towards the body, and the index finger is the inner one next to it
    const d = [-sg * 0.3, -0.2, -0.93], at = (o, k, y = 0, x = 0) => [o[0] + d[0] * k + x, o[1] + d[1] * k + y, o[2] + d[2] * k];
    const K = at(W, 0.088), M = at(W, 0.044);
    part(a + 2, [W, M, K], [0.03, 0.036, 0.034], 8, 1.35, 0.6);
    [0.07, 0.08, 0.075, 0.06].forEach((L, f) => {
      const x = sg * (-0.027 + 0.018 * f), b = at(K, 0, 0.004, x), mid = at(K, L * 0.55, 0.012, x), e = at(K, L, 0.028, x);
      part(a + 2, [b, mid, e], [0.0115, 0.0095, 0.0075], 6);
    });
    const T0 = at(W, 0.03, 0.002, -sg * 0.032);
    part(a + 2, [T0, at(T0, 0.032, 0.008, -sg * 0.012), at(T0, 0.058, 0.018, -sg * 0.02)], [0.015, 0.012, 0.009], 6);
    // leg: the hip (sg*.09, 0, -.02), knee (sg*.09, -.015, -.47), ankle (sg*.09, -.03, -.9); a calf; the boot to the toes, then the fin blade
    const l = sg < 0 ? 12 : 15, x = sg * 0.09;
    ball(l, [x, 0, -0.02], 0.09);
    part(l, [[x, 0, -0.02], [x, -0.005, -0.12], [x, -0.012, -0.3], [x, -0.015, -0.47]], [0.092, 0.088, 0.072, 0.054], 12);
    ball(l + 1, [x, -0.015, -0.47], 0.055);
    part(l + 1, [[x, -0.015, -0.47], [x, -0.02, -0.58], [x, -0.026, -0.74], [x, -0.03, -0.9]], [0.055, 0.064, 0.05, 0.04], 12);
    part(l + 1, [[x, -0.03, -0.9], [x, -0.034, -0.95], [x, -0.04, -1.02], [x, -0.045, -1.08]], [0.043, 0.05, 0.045, 0.034], 10, 1, [1, 0.85, 0.8, 0.8]);
    const rows = [], fa = l / 20 + 2 / 20;
    for (let i = 0; i <= 8; i++) { const u = i / 8, z = -1.04 - 0.5 * u, w = 0.045 + 0.12 * pow(u, 0.6) * (1 - 0.3 * u * u), cx = x + sg * 0.015 * u, y = -0.05 - 0.03 * u; rows.push([m.v(cx - w, y + 0.012, z, fa), m.v(cx, y - 0.008, z, fa), m.v(cx + w, y + 0.012, z, fa)]); }
    for (let i = 0; i < 8; i++) for (let c = 0; c < 2; c++) m.quad(rows[i][c], rows[i][c + 1], rows[i + 1][c + 1], rows[i + 1][c]);
  }
  return m;
}
// shark (great white): length 2 along z (nose +z, tail -z), local y up. A dense, smooth body with a carved open mouth,
// gill slits and teeth, plus thin aerofoil-section fins. aux (normal.w) = how deep inside a mouth / gill slit a
// vertex is (0..1), -1 on teeth; the shader darkens and whitens by it
function meshShark() {
  const m = new Mesh(), M = 72;
  //             z      half-height  half-width
  const ST = [[1.0, 0.0, 0.0], [0.985, 0.022, 0.03], [0.95, 0.05, 0.06], [0.88, 0.085, 0.095], [0.78, 0.115, 0.125], [0.64, 0.15, 0.15], [0.45, 0.19, 0.18], [0.25, 0.215, 0.195], [0.05, 0.21, 0.18], [-0.2, 0.175, 0.15], [-0.45, 0.125, 0.105], [-0.68, 0.08, 0.068], [-0.85, 0.052, 0.05], [-0.95, 0.045, 0.052], [-0.99, 0.042, 0.045]];
  const cr = (p0, p1, p2, p3, t) => 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  const at = (z) => {
    let i = 0; while (i < ST.length - 2 && z < ST[i + 1][0]) i++;
    const t = clamp((ST[i][0] - z) / (ST[i][0] - ST[i + 1][0]), 0, 1), g = (k) => ST[clamp(k, 0, ST.length - 1)];
    return [1, 2].map((c) => max(0, cr(g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c], t)) * 1.08);
  };
  const mz = (x) => 0.74 - 4.6 * x * x; // the mouth line on the underside of the snout
  // carve the mouth (a groove at the lip line, the lower jaw dropped a little), and five gill slits, into a body point
  const carve = (x, y, z) => {
    let oy = 0, rd = 0, ax = 0; const w = abs(x);
    if (z > 0.4 && w < 0.17) {
      const dz = z - mz(x), k = sstep(0.15, 0.115, w) * sstep(0.04, -0.03, y);
      oy -= 0.005 * sstep(0.003, -0.012, dz) * (1 - sstep(-0.05, -0.17, dz)) * k;
      rd += 0.006 * exp(-pow(dz / 0.007, 2)) * k;
      ax = max(ax, exp(-pow((dz + 0.002) / 0.009, 2)) * k * 1.0);
    }
    if (w > 0.07 && z > 0.2 && z < 0.54) for (let g = 0; g < 5; g++) {
      const dz = z - (0.5 - 0.042 * g - 0.15 * y), k = sstep(0.07, 0.1, w) * sstep(0.15, 0.1, y) * sstep(-0.13, -0.09, y);
      rd += 0.008 * exp(-pow(dz / 0.009, 2)) * k; ax = max(ax, exp(-pow(dz / 0.011, 2)) * k * 0.45);
    }
    const l = hypot(x, y) || 1;
    return [x - x / l * rd, y + oy - y / l * rd, z, ax];
  };
  const zs = []; for (let z = 0.995; z > 0.15; z -= 0.007) zs.push(z); for (let z = 0.15; z > -0.985; z -= 0.016) zs.push(z); zs.push(-0.99);
  const surf = (a, z) => { const [h, wd] = at(z), sy = sin(a), cx = cos(a); return carve(wd * cx * (1 - 0.14 * sy), (sy > 0 ? h * sy : -h * 0.8 * pow(-sy, 0.45)) - 0.02 * sstep(0.5, 1, z), z); };
  const NS = zs.length, rings = [];
  for (let j = 0; j < NS; j++) { const r = []; for (let k = 0; k < M; k++) { const p = surf(k / M * TAU, zs[j]); r.push(m.v(p[0], p[1], p[2], p[3])); } rings.push(r); }
  const nose = m.v(0, -0.004, 1.0, 0);
  for (let k = 0; k < M; k++) m.tri(rings[0][(k + 1) % M], rings[0][k], nose);
  for (let j = 0; j < NS - 1; j++) for (let k = 0; k < M; k++) { const k2 = (k + 1) % M; m.quad(rings[j][k], rings[j + 1][k], rings[j + 1][k2], rings[j][k2]); }
  const last = rings[NS - 1], c0 = m.v(0, 0, -0.99, 0); for (let k = 0; k < M; k++) m.tri(last[(k + 1) % M], last[k], c0);
  // teeth: small serrated-looking cones along both lips
  const NT = 31;
  for (let i = 0; i < NT; i++) {
    const u = i / (NT - 1) * 2 - 1, x = u * 0.112, len = 0.0065 - 0.003 * u * u, hw = 0.0036;
    for (const up of [1, 0]) {
      const z = mz(x) + (up ? 0.0015 : -0.006), [h, wd] = at(z), cx = clamp(x / (wd * 1.14), -1, 1), sy = -sqrt(1 - cx * cx);
      const b = carve(x, -h * 0.8 * pow(-sy, 0.45) - 0.02 * sstep(0.5, 1, z), z), dx = 8 * x * hw * 0.5, tl = hypot(1, dx) ;
      const A = m.v(b[0] - hw / tl, b[1], b[2] + dx * hw / tl, -1), B = m.v(b[0] + hw / tl, b[1], b[2] - dx * hw / tl, -1);
      const C = m.v(b[0], b[1], b[2] + 0.5 * hw * 1.2, -1), D = m.v(b[0] + x * 0.1, b[1] + (up ? -len : len * 0.85), b[2] + (up ? 0.003 : 0.006), -1);
      if (up) { m.tri(A, B, D); m.tri(B, C, D); m.tri(C, A, D); } else { m.tri(B, A, D); m.tri(C, B, D); m.tri(A, C, D); }
    }
  }
  // aerofoil-section fin: leading edge F(s) and trailing edge R(s) from root (s=0) to tip (s=1), thick along nrm
  const wing = (F, R, nrm, th, NSp = 16, NC = 10, fa = 1) => {
    const up = [];
    for (let i = 0; i <= NSp; i++) {
      const s = i / NSp, f = F(s), r = R(s), row = [];
      for (let j = 0; j <= NC; j++) { const c = j / NC, cc = c * c * (3 - 2 * c) * 0.35 + c * 0.65, t = th * (sqrt(cc) * (1 - cc) / 0.385) * (1 - s * 0.88) * (1 + 2.4 * exp(-s * 9)), fl = exp(-s * 8) * fa; row.push([mix(f[0], r[0], cc), mix(f[1], r[1], cc), mix(f[2] + 0.07 * fl, r[2] - 0.11 * fl, cc), t]); }
      up.push(row);
    }
    const id = [[], []];
    for (let g = 0; g < 2; g++) for (let i = 0; i <= NSp; i++) {
      id[g].push(up[i].map((q, j) => (g && (j === 0 || j === NC || i === NSp)) ? id[0][i][j] : m.v(q[0] + nrm[0] * q[3] * (g ? -1 : 1), q[1] + nrm[1] * q[3] * (g ? -1 : 1), q[2] + nrm[2] * q[3] * (g ? -1 : 1), 0)));
    }
    const tri3 = (a, b, c, d) => {
      const P = m.p, ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
      return (uy * vz - uz * vy) * d[0] + (uz * vx - ux * vz) * d[1] + (ux * vy - uy * vx) * d[2] >= 0;
    };
    for (let g = 0; g < 2; g++) for (let i = 0; i < NSp; i++) for (let j = 0; j < NC; j++) {
      const a = id[g][i][j], b = id[g][i + 1][j], c = id[g][i + 1][j + 1], d = id[g][i][j + 1], dir = g ? [-nrm[0], -nrm[1], -nrm[2]] : nrm;
      for (const [p, q, r] of [[a, b, c], [a, c, d]]) if (p !== q && q !== r && p !== r) { if (tri3(p, q, r, dir)) m.tri(p, q, r); else m.tri(p, r, q); }
    }
  };
  const X = [1, 0, 0], Y = [0, 1, 0];
  wing((s) => [0, 0.17 + 0.46 * s, 0.30 - 0.50 * pow(s, 1.1)], (s) => [0, 0.16 + 0.45 * s, -0.12 - 0.08 * pow(s, 2.5)], X, 0.022, 20, 12);        // first dorsal
  wing((s) => [0, 0.06 + 0.14 * s, -0.55 - 0.15 * s], (s) => [0, 0.055 + 0.13 * s, -0.7 - 0.05 * s], X, 0.008, 8, 8, 2);                           // second dorsal
  wing((s) => [0, -0.06 - 0.14 * s, -0.54 - 0.14 * s], (s) => [0, -0.055 - 0.13 * s, -0.69 - 0.04 * s], X, 0.008, 8, 8, 2);                        // anal
  wing((s) => [0, 0.045 + 0.42 * s, -0.93 - 0.42 * pow(s, 1.1)], (s) => [0, 0.04 + 0.41 * s, -1.2 - 0.2 * pow(s, 1.6)], X, 0.018, 20, 12);    // tail, upper lobe
  wing((s) => [0, 0.045 - 0.3 * s, -0.93 - 0.22 * s], (s) => [0, 0.03 - 0.3 * s, -1.15 - 0.05 * pow(s, 1.7)], X, 0.014, 14, 12);               // tail, lower lobe
  for (const sg of [-1, 1]) {
    wing((s) => [sg * (0.16 + 0.5 * s), -0.14 - 0.28 * s, 0.34 - 0.5 * pow(s, 1.2)], (s) => [sg * (0.17 + 0.53 * s), -0.12 - 0.31 * s, 0.04 - 0.22 * s * s], Y, 0.016, 20, 12); // pectorals
    wing((s) => [sg * (0.05 + 0.19 * s), -0.09 - 0.1 * s, -0.3 - 0.1 * s], (s) => [sg * (0.055 + 0.19 * s), -0.085 - 0.1 * s, -0.46 - 0.04 * s], Y, 0.008, 8, 8, 2);  // pelvics
  }
  return m;
}
// nurse shark (tawny, Indo-Pacific): length ~2.7 along z (nose +z, tail -z), y up. Flat belly, broad flat head with barbels, two
// equal dorsal fins far back, rounded paddle fins, long low tail. Same scheme as meshShark: aux = how deep in a groove (mouth,
// gill slits, spiracles), 0..1
// nurse shark body profile (z, half-height, half-width), shared by the mesh and by the placement that lays each shark on the ground
const NURSE_ST = [[1.0, 0.0, 0.0], [0.9985, 0.006, 0.034], [0.992, 0.015, 0.068], [0.978, 0.027, 0.098], [0.957, 0.04, 0.121], [0.93, 0.048, 0.138], [0.9, 0.056, 0.155], [0.85, 0.07, 0.177], [0.8, 0.082, 0.197], [0.72, 0.097, 0.218], [0.65, 0.108, 0.232], [0.45, 0.122, 0.205], [0.2, 0.125, 0.175], [-0.1, 0.118, 0.15], [-0.4, 0.1, 0.122], [-0.7, 0.078, 0.092], [-1.0, 0.058, 0.064], [-1.3, 0.046, 0.048], [-1.55, 0.04, 0.042]];
const nurseCR = (p0, p1, p2, p3, t) => 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
const nurseAt = (z) => {
  const ST = NURSE_ST; let i = 0; while (i < ST.length - 2 && z < ST[i + 1][0]) i++;
  const t = clamp((ST[i][0] - z) / (ST[i][0] - ST[i + 1][0]), 0, 1), g = (k) => ST[clamp(k, 0, ST.length - 1)];
  return [1, 2].map((c) => max(0, nurseCR(g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c], t)) * 1.08);
};
// the snout is stretched: everything of the head ahead of z = 0.65 is drawn 1.5 times as far forward (nose at z = 1.175)
const NOSE = 1.175, nurseZ = (z) => (z > 0.65 ? 0.65 + (z - 0.65) * 1.5 : z), nurseZ0 = (z) => (z > 0.65 ? 0.65 + (z - 0.65) / 1.5 : z);
// stations along the body where each sleeping shark stores how far the ground is from its straight rest pose
const NURSE_ZK = [1.12, 0.75, 0.3, -0.15, -0.6, -1.1, -1.6, -2.2];
const nurseOffAt = (a, o, z) => { // world-space vertical offset at body z for the instance starting at a[o] (16 floats)
  if (z >= NURSE_ZK[0]) return a[o + 8]; if (z <= NURSE_ZK[7]) return a[o + 15];
  let k = 0; while (z < NURSE_ZK[k + 1]) k++;
  const t = (NURSE_ZK[k] - z) / (NURSE_ZK[k] - NURSE_ZK[k + 1]), s = t * t * (3 - 2 * t);
  return a[o + 8 + k] * (1 - s) + a[o + 9 + k] * s;
};
function meshNurse() {
  const m = new Mesh(), M = 56;
  const at = nurseAt;
  const mz = (x) => 0.93 - 1.5 * x * x; // the small mouth, on the underside of the front of the head
  // the eyes: small round eyeballs on the sides of the head, a little forward of the spiracles, under a slight brow ridge
  const EYE = [-1, 1].map((s) => { let best = null; for (let k = 0; k < 720; k++) { const an = k / 720 * TAU, [h, wd] = at(0.86), sy = sin(an), cx = cos(an), lower = sy < 0, ys = lower ? -h * 0.52 * pow(-sy, 0.75) : h * sy, xs = wd * cx * (lower ? 1 + 0.1 * (-sy) : 1 - 0.1 * sy); if (ys > 0.02 && ys < 0.075) { const d = abs(s * xs - 0.145); if (!best || d < best[0]) best = [d, xs, ys]; } } return [best[1], best[2], 0.86]; });
  const carve = (x, y, z) => {
    let rd = 0, ax = 0; const w = abs(x);
    if (z > 0.8 && w < 0.09) { const dz = z - mz(x), k = sstep(0.09, 0.06, w) * sstep(0.0, -0.05, y); rd += 0.007 * exp(-pow(dz / 0.008, 2)) * k; ax = max(ax, exp(-pow(dz / 0.011, 2)) * k * 0.7); }
    if (w > 0.1 && z > 0.42 && z < 0.64) for (let g = 0; g < 5; g++) { // five gill slits
      const dz = z - (0.6 - 0.036 * g - 0.1 * y), k = sstep(0.1, 0.13, w) * sstep(0.08, 0.03, y) * sstep(-0.06, -0.02, y);
      rd += 0.007 * exp(-pow(dz / 0.008, 2)) * k; ax = max(ax, exp(-pow(dz / 0.01, 2)) * k * 0.55);
    }
    for (const e of EYE) { // the brow: a raised arch over the top (inboard side) of each eye, running from in front of it to behind it
      const dx = x - e[0], dz = z - e[2], d = hypot(dx, dz), inb = -(e[0] < 0 ? -1 : 1) * dx; // inb > 0 towards the middle of the head
      if (d < 0.05 && y > 0.0) { const arch = exp(-pow((d - 0.024) / 0.008, 2)) * sstep(-0.01, 0.012, inb); rd -= 0.017 * arch; ax = max(ax, 0); }
      if (d < 0.04 && y > 0.0) rd += 0.0025 * exp(-pow((d - 0.017) / 0.005, 2)) * sstep(0.004, -0.014, inb); // a faint lid crease below
    }
    for (const s of [-1, 1]) { // spiracles: small slits just behind the eyes
      const dx = x - s * 0.105, dz = z - 0.745, k = exp(-(dx * dx + dz * dz * 0.25) / 0.00018) * sstep(0.05, 0.09, y);
      rd += 0.006 * k; ax = max(ax, k * 0.8);
    }
    const l = hypot(x, y) || 1;
    return [x - x / l * rd, y - y / l * rd, z, ax];
  };
  // dense rings along the head, coarser behind
  const zs = []; for (let z = 0.9985; z > 0.93; z -= 0.0035) zs.push(z); for (let z = 0.93; z > 0.4; z -= 0.007) zs.push(z); for (let z = 0.4; z > -1.545; z -= 0.016) zs.push(z); zs.push(-1.55);
  const base = (a, z) => {
    const [h, wd] = at(z), sy = sin(a), cx = cos(a);
    // flat belly: the lower half is squashed and squared off
    const lower = sy < 0, ys = lower ? -h * 0.52 * pow(-sy, 0.75) : h * sy, xs = wd * cx * (lower ? 1 + 0.1 * (-sy) : 1 - 0.1 * sy);
    return [xs, ys];
  };
  const surf = (a, z) => { const b = base(a, z); return carve(b[0], b[1], z); };
  const NS = zs.length, rings = [];
  for (let j = 0; j < NS; j++) { const r = []; for (let k = 0; k < M; k++) { const p = surf(k / M * TAU, zs[j]); r.push(m.v(p[0], p[1], nurseZ(p[2]), p[3])); } rings.push(r); }
  const nose = m.v(0, -0.006, NOSE, 0);
  for (let k = 0; k < M; k++) m.tri(rings[0][(k + 1) % M], rings[0][k], nose);
  for (let j = 0; j < NS - 1; j++) for (let k = 0; k < M; k++) { const k2 = (k + 1) % M; m.quad(rings[j][k], rings[j + 1][k], rings[j + 1][k2], rings[j][k2]); }
  const last = rings[NS - 1], c0 = m.v(0, 0, -1.55, 0); for (let k = 0; k < M; k++) m.tri(last[(k + 1) % M], last[k], c0);
  for (const e of EYE) { // eyeballs
    const R = 0.0115, lx = e[0], ly = e[1], lz = nurseZ(e[2]), ol = hypot(lx, ly) || 1, cxe = lx - lx / ol * 0.003, cye = ly - ly / ol * 0.003, ids = [];
    for (let la = 0; la <= 8; la++) { const row = []; for (let lo = 0; lo < 14; lo++) { const th = la / 8 * Math.PI, ph = lo / 14 * TAU; row.push(m.v(cxe + R * sin(th) * cos(ph), cye + R * cos(th), lz + R * sin(th) * sin(ph), -1)); } ids.push(row); }
    for (let la = 0; la < 8; la++) for (let lo = 0; lo < 14; lo++) { const l2 = (lo + 1) % 14; m.quad(ids[la][lo], ids[la + 1][lo], ids[la + 1][l2], ids[la][l2]); }
  }
  // two barbels at the nostrils, in front of the mouth
  for (const s of [-1, 1]) m.tube([[s * 0.042, -0.02, nurseZ(0.955)], [s * 0.046, -0.055, nurseZ(0.975)], [s * 0.05, -0.085, nurseZ(0.985)]], (k) => 0.011 * (1 - k * 0.18), 7, true, () => 0);
  // aerofoil-section fin: leading edge F(s) and trailing edge R(s), root (s = 0) to tip (s = 1), thick along nrm
  const wing = (F, R, nrm, th, NSp = 14, NC = 9) => {
    const up = [];
    for (let i = 0; i <= NSp; i++) {
      const s = i / NSp, f = F(s), r = R(s), row = [];
      for (let j = 0; j <= NC; j++) { const c = j / NC, cc = c * c * (3 - 2 * c) * 0.35 + c * 0.65, t = th * (sqrt(cc) * (1 - cc) / 0.385) * (1 - s * 0.85); row.push([mix(f[0], r[0], cc), mix(f[1], r[1], cc), mix(f[2], r[2], cc), t]); }
      up.push(row);
    }
    const id = [[], []];
    for (let g = 0; g < 2; g++) for (let i = 0; i <= NSp; i++) {
      id[g].push(up[i].map((q, j) => (g && (j === 0 || j === NC || i === NSp)) ? id[0][i][j] : m.v(q[0] + nrm[0] * q[3] * (g ? -1 : 1), q[1] + nrm[1] * q[3] * (g ? -1 : 1), q[2] + nrm[2] * q[3] * (g ? -1 : 1), 0)));
    }
    const tri3 = (a, b, c, d) => {
      const P = m.p, ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
      return (uy * vz - uz * vy) * d[0] + (uz * vx - ux * vz) * d[1] + (ux * vy - uy * vx) * d[2] >= 0;
    };
    for (let g = 0; g < 2; g++) for (let i = 0; i < NSp; i++) for (let j = 0; j < NC; j++) {
      const a = id[g][i][j], b = id[g][i + 1][j], c = id[g][i + 1][j + 1], d = id[g][i][j + 1], dir = g ? [-nrm[0], -nrm[1], -nrm[2]] : nrm;
      for (const [p, q, r] of [[a, b, c], [a, c, d]]) if (p !== q && q !== r && p !== r) { if (tri3(p, q, r, dir)) m.tri(p, q, r); else m.tri(p, r, q); }
    }
  };
  const X = [1, 0, 0], Y = [0, 1, 0];
  // fins are pointed and swept back, like the real animal's: chord(s) tapers to a point, the centre line runs back, the
  // leading edge bulges forward and the trailing edge is a little concave. Every root starts well inside the body.
  const tap = (s, full, tip, pw = 0.9) => tip + full * pow(max(1 - s, 0), pw);
  const lead = (s, a) => a * sin(Math.PI * s);
  wing((s) => [0, 0.075 + 0.39 * s, -0.05 - 0.5 * s + tap(s, 0.4, 0.02) / 2 + lead(s, 0.035)], (s) => [0, 0.07 + 0.385 * s, -0.05 - 0.5 * s - tap(s, 0.4, 0.02) / 2 + lead(s, 0.07)], X, 0.021, 20, 10);          // first dorsal
  wing((s) => [0, 0.03 + 0.24 * s, -0.84 - 0.24 * s + tap(s, 0.3, 0.02) / 2 + lead(s, 0.025)], (s) => [0, 0.025 + 0.235 * s, -0.84 - 0.24 * s - tap(s, 0.3, 0.02) / 2 + lead(s, 0.05)], X, 0.017, 16, 9);           // second dorsal
  wing((s) => [0, -0.01 - 0.15 * s, -1.0 - 0.12 * s + tap(s, 0.17, 0.015) / 2], (s) => [0, -0.015 - 0.15 * s, -1.0 - 0.12 * s - tap(s, 0.17, 0.015) / 2 + lead(s, 0.02)], X, 0.012, 10, 8);                    // anal
  wing((s) => [0, -0.01 + 0.2 * s, -1.4 - 0.9 * s + tap(s, 0.3, 0.015) / 2 + lead(s, 0.02)], (s) => [0, -0.015 + 0.195 * s, -1.4 - 0.9 * s - tap(s, 0.3, 0.015) / 2 + lead(s, 0.04)], X, 0.02, 26, 10);              // tail, upper lobe
  wing((s) => [0, -0.01 - 0.11 * s, -1.4 - 0.4 * s + tap(s, 0.2, 0.015) / 2], (s) => [0, -0.015 - 0.11 * s, -1.4 - 0.4 * s - tap(s, 0.2, 0.015) / 2], X, 0.014, 12, 8);                                   // tail, lower lobe
  for (const sg of [-1, 1]) {
    wing((s) => [sg * (0.05 + 0.74 * s), -0.045 - 0.075 * s, 0.5 - 0.5 * s + tap(s, 0.34, 0.03) / 2 + lead(s, 0.05)], (s) => [sg * (0.06 + 0.74 * s), -0.04 - 0.075 * s, 0.5 - 0.5 * s - tap(s, 0.34, 0.03) / 2 + lead(s, 0.09)], Y, 0.017, 20, 10);   // pectorals
    wing((s) => [sg * (0.03 + 0.4 * s), -0.04 - 0.045 * s, -0.4 - 0.2 * s + tap(s, 0.2, 0.02) / 2 + lead(s, 0.025)], (s) => [sg * (0.04 + 0.4 * s), -0.035 - 0.045 * s, -0.4 - 0.2 * s - tap(s, 0.2, 0.02) / 2 + lead(s, 0.04)], Y, 0.013, 14, 8); // pelvics
  }
  return m;
}
// --- things that live on the sea floor and reef (each roughly one metre or less across at scale 1)
function meshUrchin() {
  const m = icosphere(2, (x, y, z) => [x * 0.085, y * 0.07, z * 0.085]), ico = icosphere(1);
  for (let k = 0; k < ico.p.length; k += 3) { const x = ico.p[k], y = ico.p[k + 1], z = ico.p[k + 2]; if (y < -0.35) continue; m.tube([[x * 0.07, y * 0.06, z * 0.07], [x * 0.15, y * 0.13, z * 0.15], [x * 0.26, y * 0.22, z * 0.26]], (q) => [0.011, 0.007, 0.002][q], 4, true); }
  return m;
}
function meshStarfish() {
  const m = new Mesh(), NA = 40, NR = 7, rings = [];
  for (let j = 0; j <= NR; j++) {
    const r = j / NR, ring = [];
    for (let k = 0; k < NA; k++) { const a = k / NA * TAU, R = 0.32 + 0.68 * pow(abs(cos(2.5 * a)), 1.5), rr_ = r * R * 0.16; ring.push(m.v(cos(a) * rr_, 0.012 + 0.03 * pow(1 - r, 1.2) * (0.6 + 0.4 * R), sin(a) * rr_)); }
    rings.push(ring);
  }
  const bot = []; for (let k = 0; k < NA; k++) { const a = k / NA * TAU, R = 0.32 + 0.68 * pow(abs(cos(2.5 * a)), 1.5); bot.push(m.v(cos(a) * R * 0.16, 0.002, sin(a) * R * 0.16)); } rings.push(bot);
  for (let j = 0; j <= NR; j++) for (let k = 0; k < NA; k++) { const k2 = (k + 1) % NA; m.quad(rings[j][k], rings[j + 1][k], rings[j + 1][k2], rings[j][k2]); }
  const c = m.v(0, 0.002, 0); for (let k = 0; k < NA; k++) m.tri(bot[k], bot[(k + 1) % NA], c);
  return m;
}
function meshShell() { // a scallop: a ribbed fan
  const m = new Mesh(), NA = 28, NR = 6, rows = [];
  for (let j = 0; j <= NR; j++) { const r = j / NR, row = []; for (let k = 0; k <= NA; k++) { const a = (k / NA * 2 - 1) * 1.15; row.push(m.v(sin(a) * r * 0.11, 0.004 + r * 0.045 * (1 + 0.12 * cos(a * 12)) * (1 - 0.3 * r), cos(a) * r * 0.11)); } rows.push(row); }
  for (let j = 0; j < NR; j++) for (let k = 0; k < NA; k++) m.quad(rows[j][k], rows[j + 1][k], rows[j + 1][k + 1], rows[j][k + 1]);
  return m;
}
function meshCucumber() {
  const m = new Mesh(), P = []; for (let k = 0; k < 9; k++) P.push([k * 0.04 - 0.16, 0.04 + 0.01 * sin(k * 0.8), 0.02 * sin(k * 0.6)]);
  m.tube(P, (k) => (0.036 + 0.014 * sin(k * 2.3)) * (k === 0 || k === 8 ? 0.6 : 1), 8, true);
  return m;
}
function meshEel() { // a garden eel: a thin standing tube; aux = height (the sway grows with it)
  const m = new Mesh();
  m.tube([[0, 0, 0], [0, 0.2, 0], [0, 0.45, 0], [0, 0.7, 0], [0, 0.9, 0], [0, 1.0, 0]], (k) => [0.02, 0.02, 0.018, 0.018, 0.02, 0.026][k], 7, true, (k) => k / 5);
  return m;
}
function meshTable() { // table coral: a stalk and a wavy plate
  const m = new Mesh(); m.tube([[0, 0, 0], [0, 0.18, 0], [0, 0.36, 0]], (k) => [0.09, 0.065, 0.06][k], 7, false);
  const NA = 48, NR = 8, top = [], under = [];
  for (let j = 0; j <= NR; j++) { const r = j / NR, a1 = [], a2 = []; for (let k = 0; k < NA; k++) { const a = k / NA * TAU, R = 0.75 * (1 + 0.12 * sin(7 * a) + 0.06 * sin(13 * a + 1)) * r, y = 0.38 - 0.12 * r * r + 0.02 * r * sin(a * 5); a1.push(m.v(cos(a) * R, y + 0.012, sin(a) * R)); a2.push(m.v(cos(a) * R, y - 0.022, sin(a) * R)); } top.push(a1); under.push(a2); }
  for (let j = 0; j < NR; j++) for (let k = 0; k < NA; k++) { const k2 = (k + 1) % NA; m.quad(top[j][k], top[j + 1][k], top[j + 1][k2], top[j][k2]); m.quad(under[j][k], under[j][k2], under[j + 1][k2], under[j + 1][k]); }
  for (let k = 0; k < NA; k++) { const k2 = (k + 1) % NA; m.quad(top[NR][k], top[NR][k2], under[NR][k2], under[NR][k]); }
  return m;
}
function meshBrain() { return icosphere(3, (x, y, z) => { const yy = max(y, -0.15), lump = 1 + 0.08 * sin(x * 9) * sin(z * 9); return [x * 0.34 * lump, yy * 0.26 * lump, z * 0.34 * lump]; }); }
function meshAnemone() { // a column of soft tentacles; aux = how far along the tentacle (the sway)
  const m = new Mesh();
  m.tube([[0, 0, 0], [0, 0.06, 0], [0, 0.12, 0]], (k) => [0.07, 0.065, 0.05][k], 8, false);
  for (let k = 0; k < 56; k++) { const a = k * 2.4, rr_ = 0.012 * sqrt(k + 1) * 1.1, bx = cos(a) * rr_, bz = sin(a) * rr_; m.tube([[bx, 0.1, bz], [bx * 1.5, 0.19, bz * 1.5], [bx * 2.1, 0.27, bz * 2.1]], (q) => [0.013, 0.009, 0.004][q], 4, true, (q) => q / 2); }
  return m;
}
function meshJelly() { // a jellyfish in unit bell radius: aux 0..0.5 = down the bell (apex to rim), 0.5..1 = down the tentacles and arms
  const m = new Mesh(), NA = 28, NU = 11, outer = [], inner = [];
  for (let j = 0; j <= NU; j++) {
    const u = j / NU, th = u * 1.72, ro = [], ri = [];
    for (let k = 0; k < NA; k++) {
      const a = k / NA * TAU, sc = 1 + 0.05 * u * u * sin(a * 14) + 0.05 * pow(u, 8), r = sin(th) * sc, y = cos(th) * 0.62;
      ro.push(m.v(cos(a) * r, y, sin(a) * r, u * 0.5)); ri.push(m.v(cos(a) * r * 0.9, y * 0.9 - 0.05, sin(a) * r * 0.9, u * 0.5));
    }
    outer.push(ro); inner.push(ri);
  }
  for (let j = 0; j < NU; j++) for (let k = 0; k < NA; k++) { const k2 = (k + 1) % NA; m.quad(outer[j][k], outer[j + 1][k], outer[j + 1][k2], outer[j][k2]); m.quad(inner[j][k], inner[j][k2], inner[j + 1][k2], inner[j + 1][k]); }
  for (let k = 0; k < NA; k++) { const k2 = (k + 1) % NA; m.quad(outer[NU][k], outer[NU][k2], inner[NU][k2], inner[NU][k]); }
  for (let q = 0; q < 4; q++) { const a = q / 4 * TAU + 0.4, pts = []; for (let k = 0; k < 8; k++) pts.push([cos(a + k * 0.25) * (0.16 + 0.07 * sin(k * 1.3)), -0.03 - k * 0.2, sin(a + k * 0.25) * (0.16 + 0.07 * sin(k * 1.3))]);
    m.tube(pts, (k) => 0.075 * (1 - k / 9) + 0.012, 4, true, (k) => 0.5 + 0.5 * k / 7); }
  for (let q = 0; q < 20; q++) { const a = q / 20 * TAU, x = cos(a) * 1.03, z = sin(a) * 1.03, pts = []; for (let k = 0; k < 6; k++) pts.push([x * (1 - k * 0.04), -0.09 - k * 0.5, z * (1 - k * 0.04)]);
    m.tube(pts, 0.012, 3, true, (k) => 0.5 + 0.5 * k / 5); }
  return m;
}
function meshFish() {
  const m = new Mesh();
  const X = [0.5, 0.3, 0.05, -0.22, -0.34], H = [0.01, 0.13, 0.17, 0.09, 0.035], Wd = [0.01, 0.05, 0.065, 0.03, 0.012], rings = [];
  for (let i = 0; i < 5; i++) { const r = []; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; r.push(m.v(X[i], sin(a) * H[i], cos(a) * Wd[i])); } rings.push(r); }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) { const k2 = (k + 1) % 6; m.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2]); }
  const a = m.v(-0.33, 0, 0), b = m.v(-0.56, 0.2, 0), c = m.v(-0.47, 0, 0), d = m.v(-0.56, -0.2, 0);
  m.tri(a, b, c); m.tri(a, c, d);
  return m;
}
