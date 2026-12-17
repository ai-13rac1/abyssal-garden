// The sand stirred up near the bottom, the easter eggs and the frame loop
// (part of one script: the files are joined in the order of FILES in build.mjs)

// ---------------------------------------------------------------- sand stirred up near the bottom
// Swimming close to the sand pushes the water about, and the sand with it: puffs are born on the ground around the swimmer
// (more the faster and the lower), are dragged back by the wake, then spread, drift with the current and settle.
const NPUF = 1700, PS = new Float32Array(NPUF * 11), PU = new Float32Array(NPUF * 8), ibPuf = device.createBuffer({ size: NPUF * 32, usage: BU.VERTEX | BU.COPY_DST });
let puN = 0, puAcc = 0;
const prn = Math.random;
// white spray (a puff with seed > 1.5): ballistic, dies at the water
function spray(x, y, z, vx, vy, vz, life, s0, s1) {
  const o = puN++ % NPUF * 11;
  PS[o] = x; PS[o + 1] = y; PS[o + 2] = z; PS[o + 3] = vx; PS[o + 4] = vy; PS[o + 5] = vz; PS[o + 6] = 0; PS[o + 7] = life; PS[o + 8] = s0; PS[o + 9] = s1; PS[o + 10] = 2 + prn();
}
const crown = (x, z, n, up, out) => { for (let i = 0; i < n; i++) { const a = prn() * 6.2832, r = out * (0.3 + prn() * 0.7); spray(x + cos(a) * 0.4, 0.05, z + sin(a) * 0.4, cos(a) * r, up * (0.4 + prn() * 0.6), sin(a) * r, 3, 0.2, 0.5 + prn() * 0.3); } };
// ---------------------------------------------------------------- easter eggs
let torchGrace = 0, stillT = 0, torchHold = 0, whCool = 0, whStill = 0, shT = 0, shSeen = 0, jelBloom = false, nightK = 0, fishK = 0;
const JB = [];
function whaleShow() {
    const a = prn() * 6.2832, hx = -cos(a), hz = -sin(a), sx = WHALE[0] + cos(a) * 55, sz = WHALE[2] + sin(a) * 55, y = WHALE[1] + 27;
  for (const [s, sz2, lat] of [[-13, 3.4, 3.5], [-13, 3.4, -3.5], [-10, 2.6, 0], [-5, 5, 0], [1, 7, 0], [7, 6.5, 0], [12, 5, 0], [16, 3.4, 0]]) {
    const o = puN++ % NPUF * 11, px = sx + hx * s - hz * lat, pz = sz + hz * s + hx * lat;
    PS[o] = px; PS[o + 1] = y; PS[o + 2] = pz; PS[o + 3] = hx * 2.6; PS[o + 4] = 0; PS[o + 5] = hz * 2.6; PS[o + 6] = 0; PS[o + 7] = 46; PS[o + 8] = sz2 * 0.8; PS[o + 9] = sz2; PS[o + 10] = 3 + prn() * 0.9;
  }
}
// The geyser's big throw: 400 m up (an S-curve, 9 s), then back down at a speed that the air limits (about 12 s), drifting to a
// landing on the water ~28 m from the geyser
const TRIP_H = 400;
function startTrip() {
  let lx = GX + 28, lz = GZ;
  for (const [rr, deep] of [[28, -7.9], [34, -7.9], [28, -3]]) { let ok = false; for (let k = 0; k < 24 && !ok; k++) { const an = k * 0.2618, x = GX + cos(an) * rr, z = GZ + sin(an) * rr; if (hypot(x, z) < 138 && groundAt(x, z, -4) <= deep) { lx = x; lz = z; ok = true; } } if (ok) break; }
  fly = 2; trip = { ph: 1, t: 0, alt: 0, lx, lz };
  F[VX] *= 0.3; F[VZ] *= 0.3; gJet = 1.4; gJx = GX; gJz = GZ; crown(GX, GZ, 160, 14, 7);
}
// one step of the trip: the camera's new position
function tripStep(dt) {
  const T = 9, tr = trip;
  if (tr.ph === 1) { tr.t += dt; const s = min(tr.t / T, 1); tr.alt = TRIP_H * s * s * (3 - 2 * s); if (s >= 1) { tr.ph = 2; tr.alt = TRIP_H; } return [GX, tr.alt, GZ]; }
  const a = 2 * TRIP_H / (T * T), v = min(sqrt(2 * a * (TRIP_H - tr.alt) + 1), 28 + 0.09 * tr.alt);
  tr.alt -= v * dt; const p = 1 - sqrt(max(tr.alt, 0) / TRIP_H);
  return [GX + (tr.lx - GX) * p, max(tr.alt, 0), GZ + (tr.lz - GZ) * p];
}
// the plunge: a swarm of bubbles from the entry point rising from down to ten metres (vsBub loops them, so they are switched off after one rise)
function splashBubbles(x, z) {
  const n = 170, a = new Float32Array(n * 8), t = F[TIME];
  for (let k = 0; k < n; k++) {
    const o = k * 8, an = prn() * 6.2832, rd = 2.2 * sqrt(prn()), y = -(0.3 + 9.5 * prn() * prn()), sp = 1.4 + 1.8 * prn(), rg = -y + 1.2;
    a[o] = x + cos(an) * rd; a[o + 1] = y; a[o + 2] = z + sin(an) * rd; a[o + 3] = 0.1 + 0.4 * prn() * prn();
    a[o + 4] = ((-t * sp / rg) % 1 + 1) % 1; a[o + 5] = sp; a[o + 6] = rg; a[o + 7] = 0.05 + 0.08 * prn();
  }
  if (!ibSB) ibSB = buf(a, BU.VERTEX); else Q.writeBuffer(ibSB, 0, a);
  sbT0 = t;
}
// seagulls: they rest on the rocks that stand out of the water; come within a few metres and they take off, circle high over the atoll,
// and settle again once you have gone. mode 0 perched, 1 taking off, 2 circling, 3 coming in to land
let gullScare = 10, gullTour = 0, gHold = 0; // (gHold: the V key keeps you from sinking back for a while, so you can look at the gulls)
const gulls = Array.from({ length: NGU }, (_, k) => ({ mode: GP.length && k < min(10, GP.length) ? 0 : 2, k, pi: GP.length && k < min(10, GP.length) ? k : -1, perch: GP.length && k < min(10, GP.length) ? GP[k] : null, pos: [0, 0, 0], yaw: 0, t0: 0, stay: 6 + Math.random() * 14, R: 40 + Math.random() * 70, alt: 12 + Math.random() * 14, dir: Math.random() < 0.5 ? -1 : 1, a0: Math.random() * 6.28, sz: 1.35 + Math.random() * 0.2, sd: Math.random(), fx: 0, fz: 0, st: [0, 0, 0], fly: 0 }));
const gOrbit = (g, t) => { const a = g.a0 + g.dir * 9 / g.R * t; return [g.R * cos(a), g.alt + 2.2 * sin(t * 0.3 + g.sd * 20), g.R * sin(a)]; };
const smooth01 = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
function gullStep(dt) {
  const t = F[TIME], cx = F[CX], cy = F[CY], cz = F[CZ];
  for (const g of gulls) {
    const pv = g.pos.slice(), P = g.perch;
    if (g.mode === 9) { const o = g.k * 8; GU[o] = g.pos[0]; GU[o + 1] = g.pos[1]; GU[o + 2] = g.pos[2]; GU[o + 3] = g.yaw; GU[o + 4] = g.fly; GU[o + 5] = g.sz; GU[o + 6] = g.sd; continue; } // (a gull held still by the dev hook)
    const dp = P ? hypot(cx - P[0], cy - P[1], cz - P[2]) : 1e9;
    if (g.mode === 0) { g.pos = [P[0], P[1] + 0.43 * g.sz, P[2]]; g.fly = 0; g.yaw = P[3]; if (g.pos[1] > 0 && dp < gullScare) g.mode = 4; }
    if (g.mode === 4) { // startled: away from you and up; the perch is free for anyone else
      const dx = P[0] - cx, dz = P[2] - cz, dl = hypot(dx, dz) || 1; g.fx = dx / dl; g.fz = dz / dl; g.st = g.pos.slice(); g.t0 = t; g.mode = 1;
      g.a0 = atan2(g.st[2], g.st[0]) - g.dir * 9 / g.R * t; g.stay = 6 + Math.random() * 14; g.pi = -1; g.perch = null;
    }
    if (g.mode === 1) {
      const e = t - g.t0, s = smooth01(e / 5), o = gOrbit(g, t), h = smooth01(e / 4);
      const fp = [g.st[0] + g.fx * 7 * e, g.st[1] + (g.alt - g.st[1]) * h, g.st[2] + g.fz * 7 * e];
      g.pos = [fp[0] + (o[0] - fp[0]) * s, fp[1] + (o[1] - fp[1]) * s, fp[2] + (o[2] - fp[2]) * s]; g.fly = smooth01(e / 0.4);
      if (e > 5) { g.mode = 2; g.t0 = t; }
    } else if (g.mode === 2) {
      g.pos = gOrbit(g, t); g.fly = 1;
      if (GP.length && t - g.t0 > g.stay) { // settle on the nearest free perch that is not close to you
        let bi = -1, bd = 1e9;
        GP.forEach((q, i) => { if (hypot(cx - q[0], cy - q[1], cz - q[2]) < gullScare * 1.8 || gulls.some((o) => o !== g && o.pi === i)) return; const d = hypot(q[0] - g.pos[0], q[2] - g.pos[2]); if (d < bd) { bd = d; bi = i; } });
        if (bi >= 0) { g.pi = bi; g.perch = GP[bi]; g.mode = 3; g.t0 = t; } else g.t0 = t - g.stay + 3;
      }
    } else if (g.mode === 3) {
      const e = t - g.t0, s = smooth01(e / 9), o = gOrbit(g, t), tp = [P[0], P[1] + 0.43 * g.sz, P[2]];
      g.pos = [o[0] + (tp[0] - o[0]) * s, o[1] + (tp[1] - o[1]) * Math.pow(s, 0.6), o[2] + (tp[2] - o[2]) * s]; g.fly = 1 - smooth01((s - 0.9) / 0.1);
      if (dp < gullScare * 0.8) { g.mode = 4; }
      else if (e > 9) { g.mode = 0; }
    }
    if (g.mode !== 0 && g.mode !== 4) {
      const vx = g.pos[0] - pv[0], vz = g.pos[2] - pv[2];
      if (hypot(vx, vz) > 1e-4 * max(dt, 0.001) * 60 && dt > 0) { let d = atan2(vx, vz) - g.yaw; d -= 6.2832 * Math.round(d / 6.2832); g.yaw += d * min(1, dt * 5); }
    }
    const o = g.k * 8; GU[o] = g.pos[0]; GU[o + 1] = g.pos[1]; GU[o + 2] = g.pos[2]; GU[o + 3] = g.yaw; GU[o + 4] = g.fly; GU[o + 5] = g.sz; GU[o + 6] = g.sd; GU[o + 7] = 0;
  }
  Q.writeBuffer(ibGull, 0, GU);
}
// scuba divers: two live in the sea, each on a long closed loop worked out once at startup so that it never meets rock (every point of the
// loop is checked for clear water round the whole body). The first, in black and yellow, cruises at mid-depth at a steady pace; the second,
// in pink, drifts more slowly just above the sea floor. They breathe out in bursts of bubbles from the regulator (each bubble is let go at
// the mouthpiece and climbs on its own; the ring buffer DB holds the last NDB of them)
const DIVERS = [], DVI = new Float32Array(16), DBT = new Float32Array(NDB * 2), SHIP = [59.5, -23, 6];
let dvBub = false, dbI = 0, diverTour = 0;
function planDivers() {
  const avoid = [[SHIP[0], SHIP[2], 22], [-5, -4, 9]]; if (GEY) avoid.push([GX, GZ, 9]); // (the ship and the whale tail are not solid to the camera, so keep clear of them by hand)
  const clear = (x, y, z) => sdAt(x, y, z) < -0.9, far = (x, z) => hypot(x, z) < 130 && avoid.every((q) => hypot(x - q[0], z - q[1]) > q[2]);
  const floorAt = (x, z, hint) => { // the sea floor under (x, z): near the last one, or searched for from the surface down
    if (hint !== undefined) return groundAt(x, z, hint);
    for (let y = -3; y > -52; y -= 1.5) if (sdAt(x, y, z) > 0) return groundAt(x, z, y + 1.5);
    return -52;
  };
  const NR = 48, STEP = 3.6, RMAX = 100, TAU = 6.2832;
  // the diver's height at a point: the first cruises between 6 and 13 m down; the second keeps 2.2 m over the floor
  // free water round a centre: how far it goes in each of NR directions at the diver's height, then a loop radius inside it
  const radii = (kind, cx, cz) => {
    let g0; if (kind) { g0 = floorAt(cx, cz); if (g0 > -7) return null; } else if (!clear(cx, -10, cz)) return null;
    const rho = [];
    for (let k = 0; k < NR; k++) {
      const a = k / NR * TAU, ca = cos(a), sa = sin(a); let r = STEP, gp = g0;
      for (; r <= RMAX; r += STEP) {
        const x = cx + ca * r, z = cz + sa * r; if (!far(x, z)) break;
        if (kind) { const g = groundAt(x, z, gp); if (g > -7 || abs(g - gp) > 3.2 || !clear(x, g + 2.2, z) || !clear(x, g + 2.9, z)) break; gp = g; }
        else if (!clear(x, -7, z) || !clear(x, -10, z) || !clear(x, -13, z)) break;
      }
      rho.push(max(0, r - STEP - 6)); // (kept 6 m back from the first rock: the path leans in and out)
    }
    const m = rho.map((v, k) => { let h = v; for (let d = -1; d <= 1; d++) h = min(h, rho[(k + d + NR) % NR]); return h; }); // (never beyond the least free of its neighbours)
    for (let pass = 0; pass < 3; pass++) { const c = m.slice(); for (let k = 0; k < NR; k++) m[k] = (c[(k + NR - 1) % NR] + 2 * c[k] + c[(k + 1) % NR]) / 4; }
    return m;
  };
  // the loop round a centre as a closed path (about every 2.2 m), with its height; null if the whole body does not fit all the way round
  const build = (kind, cx, cz, m, p3) => {
    let per = 0; for (let k = 0; k < NR; k++) per += hypot(m[k] * cos(k / NR * TAU) - m[(k + 1) % NR] * cos((k + 1) / NR * TAU), m[k] * sin(k / NR * TAU) - m[(k + 1) % NR] * sin((k + 1) / NR * TAU));
    const N = max(48, floor(per / 2.2)), xz = [];
    for (let i = 0; i < N; i++) { const u = i / N * NR, k = floor(u), f = u - k, r = m[k % NR] * (1 - f) + m[(k + 1) % NR] * f, th = i / N * TAU; xz.push([cx + r * cos(th), cz + r * sin(th), th]); }
    const pts = []; let gp;
    for (const [x, z, th] of xz) {
      let y; if (kind === 0) { const yb = -10 + 3 * sin(2 * th + p3); y = min(-4.5, max(yb, groundAt(x, z, yb) + 3.2)); } else { gp = floorAt(x, z, gp); y = min(-4.5, gp + 2.2); }
      pts.push([x, y, z]);
    }
    { const ys = pts.map((q) => q[1]); for (let i = 0; i < N; i++) { let h = -99; for (let k = -6; k <= 6; k++) h = max(h, ys[(i + k + N) % N]); pts[i][1] = min(-4.5, h); } } // (first up over every bump of the floor within 13 m, then smoothed: the loop rides over hills instead of through them)
    for (let pass = 0; pass < 4; pass++) { const ys = pts.map((q) => q[1]); for (let i = 0; i < N; i++) pts[i][1] = (ys[(i + N - 1) % N] + 2 * ys[i] + ys[(i + 1) % N]) / 4; }
    for (let i = 0; i < N; i++) { // the whole body must be in clear water: to either side, above (the tanks) and below (the fins)
      const q = pts[i], n = pts[(i + 1) % N], b = pts[(i + N - 1) % N], tx = n[0] - b[0], tz = n[2] - b[2], tl = hypot(tx, tz) || 1, lx = -tz / tl * 0.9, lz = tx / tl * 0.9;
      if (!far(q[0], q[2]) || !clear(q[0], q[1], q[2]) || !clear(q[0] + lx, q[1], q[2] + lz) || !clear(q[0] - lx, q[1], q[2] - lz) || !clear(q[0], q[1] + 0.7, q[2]) || !clear(q[0], q[1] - 0.55, q[2])) return null;
    }
    const cum = [0]; for (let i = 1; i < N; i++) cum.push(cum[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
    cum.push(cum[N - 1] + hypot(pts[0][0] - pts[N - 1][0], pts[0][1] - pts[N - 1][1], pts[0][2] - pts[N - 1][2]));
    return { pts, cum, tot: cum[N], c: [cx, cz] };
  };
  const others = [];
  for (const kind of [0, 1]) { // centres on a grid; the free space round each gives a loop; the longest loops that really fit are taken
    const cands = [], gs = kind ? 16 : 12;
    for (let cx = -120; cx <= 120; cx += gs) for (let cz = -120; cz <= 120; cz += gs) {
      if (!far(cx, cz) || others.some((o) => hypot(o[0] - cx, o[1] - cz) < 35)) continue;
      const m = radii(kind, cx, cz); if (!m) continue;
      let per = 0; for (let k = 0; k < NR; k++) per += m[k]; cands.push({ cx, cz, m, per });
    }
    cands.sort((a, b) => b.per - a.per);
    for (let k = 0; k < min(cands.length, 14); k++) {
      const c = cands[k], L = build(kind, c.cx, c.cz, c.m, 1.7 * k);
      if (L) { DIVERS.push({ ...L, sp: kind ? 0.65 : 1.2, s: (k * 97.3) % L.tot, sd: 0.37 + 0.41 * kind, pink: kind, off: 1.9 * kind, acc: 0 }); others.push(L.c); break; }
    }
  }
  diverStep(0);
}
// where a diver is after swimming s metres round its loop
function loopAt(d, s) {
  const n = d.pts.length; s = (s % d.tot + d.tot) % d.tot;
  let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (d.cum[m] <= s) lo = m; else hi = m - 1; }
  const a = d.pts[lo], b = d.pts[(lo + 1) % n], f = (s - d.cum[lo]) / (d.cum[lo + 1] - d.cum[lo] || 1);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
function diverStep(dt) {
  const t = F[TIME];
  DIVERS.forEach((d, k) => {
    d.s += d.sp * dt;
    const p = loopAt(d, d.s), a = loopAt(d, d.s - 2), b = loopAt(d, d.s + 2), yaw = atan2(b[0] - a[0], b[2] - a[2]), pit = atan2(b[1] - a[1], hypot(b[0] - a[0], b[2] - a[2]) || 1e-3), o = k * 8;
    DVI[o] = p[0]; DVI[o + 1] = p[1]; DVI[o + 2] = p[2]; DVI[o + 3] = yaw; DVI[o + 4] = pit; DVI[o + 5] = 1; DVI[o + 6] = d.sd; DVI[o + 7] = d.pink;
    // a breath every 5 s, breathing out for the first 1.5 s of it: a stream of bubbles from the mouthpiece (only while you are near enough to see it)
    const ph = (t + d.off) % 5;
    if (ph < 1.5 && hypot(F[CX] - p[0], F[CZ] - p[2]) < 70) {
      d.acc += (30 - 14 * ph / 1.5) * dt * (d.pink ? 0.8 : 1);
      const sp = sin(pit), cp = cos(pit), sy = sin(yaw), cy = cos(yaw);
      // the mouthpiece, where the head (which nods and looks about, as in the shader) has put it
      const hn = 0.08 * sin(t * 0.5 + d.sd * 4), hy = 0.4 * sin(t * 0.35 + d.sd * 7), ny = -0.01 * cos(hn) - 0.35 * sin(hn) + 0.04, nz = -0.01 * sin(hn) + 0.35 * cos(hn), mx = nz * sin(hy), mz = nz * cos(hy) + 0.62;
      while (d.acc >= 1) {
        d.acc -= 1;
        const ly = ny * cp + mz * sp, lz = mz * cp - ny * sp, i = dbI++ % NDB, q = i * 8, bx = p[0] + mx * cy + lz * sy + (prn() - 0.5) * 0.06, by = p[1] + ly + (prn() - 0.5) * 0.04, bz = p[2] - mx * sy + lz * cy + (prn() - 0.5) * 0.06;
        const rg = -by + 1.2, rad = 0.035 + 0.075 * prn() * prn() + 0.02 * prn(), spd = max(0.7 + rad * 5 + prn() * 0.25, rg / 22); // (deep ones rise quicker: no bubble lives longer than 22 s)
        DB[q] = bx; DB[q + 1] = by; DB[q + 2] = bz; DB[q + 3] = rad; DB[q + 4] = ((-t * spd / rg) % 1 + 1) % 1; DB[q + 5] = spd; DB[q + 6] = rg; DB[q + 7] = 0.05 + 0.07 * prn();
        DBT[i * 2] = t; DBT[i * 2 + 1] = rg / spd; dvBub = true;
      }
    } else d.acc = 0;
  });
  if (DIVERS.length) Q.writeBuffer(ibDiver, 0, DVI);
  if (dvBub) { // a bubble that has reached the surface is switched off (vsBub would loop it back to the mouthpiece)
    let live = false;
    for (let i = 0; i < NDB; i++) if (DBT[i * 2 + 1] > 0) { if (t - DBT[i * 2] > DBT[i * 2 + 1]) { DB[i * 8 + 3] = 0; DBT[i * 2 + 1] = 0; } else live = true; }
    Q.writeBuffer(ibDB, 0, DB);
    if (!live) dvBub = false;
  }
}
function eggStep(dt) {
  if (sbT0 && F[TIME] - sbT0 > 11) { sbT0 = 0; Q.writeBuffer(ibSB, 0, new Float32Array(170 * 8)); }
  if (menu) return;
  const cx = F[CX], cy = F[CY], cz = F[CZ], spd = sqrt(F[VX] * F[VX] + F[VY] * F[VY] + F[VZ] * F[VZ]), tt = F[TIME];
  stillT = spd < 1 && cy < -0.8 && !fly ? stillT + dt : 0;
  // the night sky above 60 m: dusk and stars on the way up from the geyser
  nightK = 0.92 * sstep(90, 340, cy); // the sky goes to dusk and stars as you climb
  // the downdraft in the tunnel's first shaft
  if (TUN.length && !fly) {
    const [vx, vt, vz] = TUN[0], dh = hypot(cx - vx, cz - vz);
    if (dh < 3.6 && cy > LTY + 1 && cy < vt + 14) { const k = sstep(3.6, 1.5, dh); F[VY] -= 26 * k * dt; if (F[VY] < -9) F[VY] = -9; F[VX] += (vx - cx) * 1.5 * dt; F[VZ] += (vz - cz) * 1.5 * dt; }
  }
  // whale song: stay by the quiet spot on the deep floor for a few seconds
  whCool -= dt;
  if (WHALE && whCool <= 0 && hypot(cx - WHALE[0], cz - WHALE[2]) < 6 && cy < WHALE[1] + 10) whStill += dt; else whStill = 0;
  if (whStill > 3) {
    whStill = 0; whCool = 120; whaleSong(); whaleShow();
  }
  // glow fish gather in the torch beam after a while in the dark
  torchGrace -= dt; torchHold = torchOn && spd < 4 ? torchHold + dt : torchGrace > 0 ? torchHold : 0;
  fishK += ((torchHold > 8 ? 1 : 0) - fishK) * (1 - exp(-dt * 1.2));
  { const o = FISH0 * 8, tx = cx + sin(F[YAW]) * cos(F[PIT]) * 3.2, ty = cy - sin(F[PIT]) * 3.2 * -1, tz = cz - cos(F[YAW]) * cos(F[PIT]) * 3.2;
    for (let k = 0; k < NGF; k++) { const j = o + k * 8; Wd.fish[j] += ((fishK > 0.05 ? tx : cx) - Wd.fish[j]) * (1 - exp(-dt * (fishK > 0.05 ? 1.6 : 0))); Wd.fish[j + 1] = fishK > 0.05 ? Wd.fish[j + 1] + (ty - Wd.fish[j + 1]) * (1 - exp(-dt * 1.6)) : -300; Wd.fish[j + 2] += (tz - Wd.fish[j + 2]) * (1 - exp(-dt * (fishK > 0.05 ? 1.6 : 0))); }
    if (fishK > 0.05 && Wd.fish[o + 1] < -299) for (let k = 0; k < NGF; k++) { const j = o + k * 8; Wd.fish[j] = cx + (prn() - 0.5) * 30; Wd.fish[j + 1] = cy + (prn() - 0.5) * 6; Wd.fish[j + 2] = cz + (prn() - 0.5) * 30; }
    Q.writeBuffer(ibFish, o * 4, Wd.fish, o, NGF * 8); }
  // a shark comes by if you hang still near the floor for a minute
  { const h = cy < -20 ? -CS[0] : 99; if (shT === 0) { shSeen = stillT > 60 && h < 9 ? shSeen + 1 : 0; if (shSeen > 0) { shT = 0.001; Wd.sharks[SHK0 * 8] = cx; Wd.sharks[SHK0 * 8 + 1] = cy; Wd.sharks[SHK0 * 8 + 2] = cz; Wd.sharks[SHK0 * 8 + 3] = 9; } }
    else { shT += dt; const o = SHK0 * 8, a = Wd.sharks;
      if (shT < 34) { // circles at least 3 m over the highest ground within its orbit
        const R = 9 - 3.5 * sstep(0, 6, shT); let hg = -99; for (let q = 0; q < 8; q++) { const g = groundAt(a[o] + cos(q * 0.7854) * R, a[o + 2] + sin(q * 0.7854) * R, a[o + 1]); if (g > hg) hg = g; }
        const ty = max(F[CY] - 0.5, hg + 3.4);
        a[o] += (F[CX] - a[o]) * (1 - exp(-dt * 0.5)); a[o + 1] += (ty - a[o + 1]) * (1 - exp(-dt * 0.8)); a[o + 2] += (F[CZ] - a[o + 2]) * (1 - exp(-dt * 0.5)); a[o + 3] = R; }
      else if (shT < 70) a[o + 3] += 3 * dt; else { a[o + 1] = -300; shT = 0; }
      Q.writeBuffer(ibShark, o * 4, a, o, 8); } }
  // jellyfish drift in to a slow ring round you when you hang still near the surface
  jelBloom = stillT > 20 && cy > -14 && cy < -0.8 ? true : spd > 1.6 ? false : jelBloom;
  { const nj = 12, st = Wd.jelly; if (JB.length === 0) for (let k = 0; k < nj; k++) JB.push(0);
    for (let k = 0; k < nj; k++) {
      const o = k * 8, kk = st[o + 4], ang = k / nj * 6.2832 + tt * 0.07, rr = 4.2 + (k % 3) * 1.1;
      const off = [sin(tt * 0.05 + kk * 20) * 5 + sin(tt * 0.13 + kk * 7) * 1.5, sin(tt * 0.5 + kk * 9) * 1.4, cos(tt * 0.045 + kk * 13) * 5 + cos(tt * 0.11 + kk * 5)];
      const gx = jelBloom ? cx + cos(ang) * rr - off[0] : JELLY0[o], gy = jelBloom ? cy + 0.6 * sin(k * 2.3) - off[1] : JELLY0[o + 1], gz = jelBloom ? cz + sin(ang) * rr - off[2] : JELLY0[o + 2];
      const dx = gx - st[o], dy = gy - st[o + 1], dz = gz - st[o + 2], dl = hypot(dx, dy, dz) || 1, sp = min(dl, (jelBloom ? 5 : 3) * dt);
      st[o] += dx / dl * sp; st[o + 1] += dy / dl * sp; st[o + 2] += dz / dl * sp;
    }
    Q.writeBuffer(ibJelly, 0, st, 0, nj * 8); }
}
function puffStep(dt) {
  if (GEY && !menu) {
    gAcc += 28 * dt; while (gAcc >= 1) { gAcc -= 1; const a = prn() * 6.2832, r = 0.6 * prn(), tall = prn() < 0.6; // the bubbles pop into a little spray
      spray(GX + cos(a) * r, 0.05, GZ + sin(a) * r, cos(a) * (tall ? 0.7 : 1.6), tall ? 4 + prn() * 4 : 1.5 + prn() * 2, sin(a) * (tall ? 0.7 : 1.6), 4, tall ? 0.25 : 0.6, tall ? 0.8 : 1.1); }
    if (gJet > 0) { gJet -= dt; for (let i = 0, n = 380 * dt; i < n; i++) { const a = prn() * 6.2832, r = 1.1 * prn(); spray(gJx + cos(a) * 0.3, 0.05, gJz + sin(a) * 0.3, cos(a) * r, 18 + prn() * 28, sin(a) * r, 9, 0.25, 0.7); } }
  }
  const sp = sqrt(F[VX] * F[VX] + F[VY] * F[VY] + F[VZ] * F[VZ]);
  let act = (sp - 0.9) / 3; act = act < 0 ? 0 : act > 1 ? 1 : act;
  if (act > 0 && F[CY] < -0.4 && !menu) {
    sd(0); const h = -CS[0];
    if (h < 2.2) {
      for (let j = 1; j < 7; j++) sd(j);
      let gx = CS[1] - CS[2], gy = CS[3] - CS[4], gz = CS[5] - CS[6]; const l = sqrt(gx * gx + gy * gy + gz * gz);
      if (l > 0.075 && -gy / l > 0.35) {
        gx /= l; gy /= l; gz /= l;
        let pr = (2.2 - h) / 1.6; pr = pr > 1 ? 1 : pr;
        puAcc += (28 + 70 * act) * act * pr * dt;
        const gpx = F[CX] + gx * h, gpy = F[CY] + gy * h, gpz = F[CZ] + gz * h;
        const hl = sqrt(F[VX] * F[VX] + F[VZ] * F[VZ]) || 1, dx = F[VX] / hl, dz = F[VZ] / hl;
        while (puAcc >= 1) {
          puAcc -= 1; const o = puN++ % NPUF * 11, a = prn() * 6.2832, rr = 0.2 + 1.5 * sqrt(prn()), ah = prn() * 1.4 - 0.4;
          let x = gpx + cos(a) * rr + dx * ah, z = gpz + sin(a) * rr + dz * ah, y = gpy + 0.1 + prn() * 0.25;
          const d = sdAt(x, y, z); if (d > -0.05) y += d + 0.2; // started inside a slope: lift it clear
          PS[o] = x; PS[o + 1] = y; PS[o + 2] = z;
          const sc = 0.22 + 0.2 * act; // the wake drags it back and spreads it sideways
          PS[o + 3] = -F[VX] * sc * 0.5 + (x - F[CX]) * 0.5 + (prn() - 0.5) * 0.6; PS[o + 4] = 0.12 + prn() * 0.4; PS[o + 5] = -F[VZ] * sc * 0.5 + (z - F[CZ]) * 0.5 + (prn() - 0.5) * 0.6;
          PS[o + 6] = 0; PS[o + 7] = 4 + prn() * 6; PS[o + 8] = 0.14 + prn() * 0.16; PS[o + 9] = 0.7 + prn() * 0.8; PS[o + 10] = prn();
        }
      }
    }
  }
  const tc = F[TIME], dr = exp(-dt * 1.5), cf = 1 - exp(-dt * 0.5);
  for (let i = 0; i < NPUF; i++) {
    const o = i * 11, u = i * 8, life = PS[o + 7];
    if (PS[o + 6] >= life) { PU[u + 3] = 0; continue; }
    const age = PS[o + 6] += dt;
    if (PS[o + 10] >= 3 && PS[o + 10] < 4) { PS[o] += PS[o + 3] * dt; PS[o + 1] += PS[o + 4] * dt; PS[o + 2] += PS[o + 5] * dt; } // (drifting silhouette)
    else if (PS[o + 10] > 1.5) { PS[o + 4] -= 9.81 * dt; PS[o] += PS[o + 3] * dt; PS[o + 1] += PS[o + 4] * dt; PS[o + 2] += PS[o + 5] * dt; if (PS[o + 1] < 0 && PS[o + 4] < 0) { PS[o + 6] = life; PU[u + 3] = 0; continue; } }
    else {
    PS[o + 3] = PS[o + 3] * dr + (0.14 - PS[o + 3] * dr) * cf; PS[o + 4] = PS[o + 4] * dr + (-0.03 - PS[o + 4] * dr) * cf; PS[o + 5] = PS[o + 5] * dr + (0.1 - PS[o + 5] * dr) * cf;
    PS[o] += PS[o + 3] * dt + sin(tc * 0.7 + i) * 0.003; PS[o + 1] += PS[o + 4] * dt; PS[o + 2] += PS[o + 5] * dt + cos(tc * 0.6 + i * 1.7) * 0.003; }
    const f = age / life, s0 = PS[o + 8], s1 = PS[o + 9];
    PU[u] = PS[o]; PU[u + 1] = PS[o + 1]; PU[u + 2] = PS[o + 2]; PU[u + 3] = s0 + (s1 - s0) * (1 - exp(-age * 0.8));
    let fi = age / 0.35; fi = fi > 1 ? 1 : fi; const fo = 1 - f;
    PU[u + 4] = (PS[o + 10] >= 3 && PS[o + 10] < 4 ? 0.9 * min(1, age / 4) * min(1, (life - age) / 4) : 0.62 * fi * fo * fo); PU[u + 5] = PS[o + 10];
  }
  Q.writeBuffer(ibPuf, 0, PU);
}

// Frame limit from the menu (Full, 60, 30; localStorage.abyssalFps): FCAP is the shortest time between two drawn frames,
// 0 for no limit. A frame is drawn on the first display frame within half a display frame of the next step of FCAP.
let FCAP = 0, fNext = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (FCAP) { if (now < fNext - min(vIv, 50) / 2) return; fNext = now - fNext > FCAP ? now + FCAP : fNext + FCAP; }
  const dtr = now - F[LAST]; F[LAST] = now;
  let dt = dtr / 1000; if (dt > 0.1) dt = 0.1;
  // Dynamic resolution: every second (0.4 s behind the menu) scale the load by k. The budget is one frame at 60 fps, or
  // longer when the display or the frame limit is slower (u = the budget / 16.7 ms). A display rate above 50 ms is taken as
  // a rounded clock (a browser that hides exact time), not as the display.
  if (dtr < 1e3 && (dynT += dtr) > 0 && (dynN++, dynT > (menu ? 400 : 1000))) {
    const a = dynT / dynN, g = dynGN ? dynG / dynGN : 0, u = max(vIv < 50 ? vIv : 0, FCAP, 1e3 / 60) * 0.06; let k = 1;
    // with GPU timing: keep it between 9.8 and 13.6 ms (times u)
    if (g) { if (g > 13.6 * u || g < 9.8 * u) k = 11.7 * u / g; }
    // without: slow for two periods in a row means fewer pixels, and twice as long before trying to go back up
    else if (a > 17.6 * u) { dynOk = 0; if (++dynBad > 1) { k = 15 * u / a; dynBad = 0; dynWait = min(dynWait * 2, 60); } }
    // at the display's rate there is no telling if there is room, so try a little more now and then
    else { dynBad = 0; if (a < 12.5 * u) k = 15 * u / a; else if (++dynOk > dynWait) { k = 1.17; dynOk = 0; } }
    k = k < 0.5 ? 0.5 : k > 1.7 ? 1.7 : k; const top = min(PIXMAX, DW * DH), mid = max(top / 2, PIXMIN), was = pix + det;
    // too slow: pixels down to `mid` first, then draw distance, then the remaining pixels; faster goes back the same way
    if (k < 1 ? pix > mid || det <= DETMIN : pix < mid || det >= 1) {
      const end = k < 1 ? (det > DETMIN ? mid : PIXMIN) : det < 1 ? mid : top;
      pix *= k; if (k < 1 ? pix < end : pix > end) pix = end;
    } else { det *= sqrt(k); det = det < DETMIN ? DETMIN : det > 1 ? 1 : det; }
    // only GPU timing is kept for the next visit: frame times alone can be slow for reasons that do not last
    if (g && was !== pix + det) keep('abyssal', [LV, pix < top ? pix | 0 : '', det]); // nothing kept at full resolution
    dynN = dynT = dynG = dynGN = 0; resize();
  }
  F[TIME] += dt;
  pupStep(dt);
  {
    // touch: holding the finger away from where it went down keeps turning, like a joystick
    if (tId >= 0) {
      const tr = 4 / (innerWidth < innerHeight ? innerWidth : innerHeight); let jx = (tx - tx0) * tr, jy = (ty - ty0) * tr;
      jx = jx > 1 ? 1 : jx < -1 ? -1 : jx; jy = jy > 1 ? 1 : jy < -1 ? -1 : jy;
      lkx += jx * 1.5 * dt; lky += jy * dt;
    }
    // mouse look through two cascaded low-pass stages
    const kq = 1 - exp(-dt * 30); lkx += mdx * 0.0022; lky += mdy * 0.0022; mdx = 0; mdy = 0;
    const ax = lkx * kq, ay = lky * kq; lkx -= ax; lky -= ay; l2x += ax; l2y += ay;
    const dyw = l2x * kq, dpt = l2y * kq; l2x -= dyw; l2y -= dpt;
    const yaw = F[YAW] + dyw; let pitch = F[PIT] - dpt; pitch = pitch < -1.55 ? -1.55 : pitch > 1.55 ? 1.55 : pitch;
    const sp = ks || ka || tN > 1 ? 26 : 7, k = 1 - exp(-dt * 4.5), mf = tId >= 0 ? 0.7 : kf - kb, mr = kr - kl, mu = ku - kd, cp = cos(pitch), sy = sin(yaw), cw = cos(yaw);
    // underwater current: one steady flow that pushes you very gently away (~0.18 m/s) while you also bob up and down (about
    // 0.4 m, every 6 s), as if floating. Near the edge of the arena the flow turns back toward the middle.
    const tc = F[TIME], cu = F[CY] < -0.4 ? (F[CY] < -1.5 ? 1 : (-F[CY] - 0.4) / 1.1) : 0, cr = sqrt(F[CX] * F[CX] + F[CZ] * F[CZ]), cw2 = cr > 105 ? (cr > 135 ? 1 : (cr - 105) / 30) : 0, cs = 0.18 * (1 + 0.15 * sin(tc * 0.09));
    const cvx = (0.8 * (1 - cw2) - F[CX] / (cr + 1) * cw2) * cs * cu, cvz = (0.6 * (1 - cw2) - F[CZ] / (cr + 1) * cw2) * cs * cu;
    const cvy = (0.42 * sin(tc * 1.05) + 0.1 * sin(tc * 2.3 + 1)) * cu;
    // setting off: no pause, the thrust builds up gradually over ~1.6 s, to a top speed of 67.5% of what it used to be
    swimT = mf !== 0 || mr !== 0 || mu !== 0 ? swimT + dt : 0; let sr = swimT / 1.6; sr = sr > 1 ? 1 : sr; sr = sr * (2 - sr); const spe = sp * 0.675 * sr;
    const vx = F[VX] + ((sy * cp * mf + cw * mr) * spe + cvx - F[VX]) * k, vy = F[VY] + ((sin(pitch) * mf + mu) * spe + cvy - F[VY]) * k, vz = F[VZ] + ((-cw * cp * mf + sy * mr) * spe + cvz - F[VZ]) * k;
    // out of the water, on top of rock: you walk (eye 1.7 m over the ground, slower, no flying); off a ledge you fall
    if (GEY && !fly) { gCool -= dt; if (gCool <= 0 && F[CY] > GY + 0.3 && F[CY] < 1.4 && hypot(F[CX] - GX, F[CZ] - GZ) < 1.8) startTrip(); }
    const gh = F[CY] > 0 && F[CY] < 14 ? groundAt(F[CX], F[CZ], F[CY] - 2.2) : -99, walk = F[CY] > 0 && gh > 0.15 && F[CY] - gh < 2.6;
    if (fly === 1 && (F[CY] < 0.2 || walk) && F[VY] < 0) { fly = 0; gCool = 4; if (F[CY] < 0.5) crown(F[CX], F[CZ], 200, 12, 8); }
    let wvx = vx, wvy = vy, wvz = vz;
    if (walk) {
      const sw = ks || ka ? 6.5 : 3.6, kw = 1 - exp(-dt * 8), fx = sy * mf + cw * mr, fz = -cw * mf + sy * mr, fl = hypot(fx, fz) || 1, m = fl > 1 ? 1 / fl : 1;
      wvx = F[VX] + (fx * m * sw - F[VX]) * kw; wvz = F[VZ] + (fz * m * sw - F[VZ]) * kw;
      wvy = (gh + 1.7 - F[CY]) * 8; wvy = wvy > 5 ? 5 : wvy < -9 ? -9 : wvy;
    }
    // swimming at the surface into rock that rises out of the water: you haul yourself up it (and over the top, into a walk)
    let climb = false;
    if (!walk && !fly && F[CY] > -0.8 && F[CY] < 15 && mf > 0) {
      const top = rockTop(F[CX] + sy * 1.2, F[CZ] - cw * 1.2, F[CY] + 3);
      if (top > 0.3 && top + 2 > F[CY]) { climb = true; wvy = (top + 1.9 - F[CY]) * 5; wvy = wvy > 4.5 ? 4.5 : wvy < -2 ? -2 : wvy; }
    }
    if (fly === 2) { const p = tripStep(dt); wvx = (p[0] - F[CX]) / dt; wvy = (p[1] - F[CY]) / dt; wvz = (p[2] - F[CZ]) / dt; if (trip.ph === 2 && p[1] <= 0.4) { fly = 0; gCool = 4; crown(p[0], p[2], 700, 24, 15); gJet = 0.7; gJx = p[0]; gJz = p[2]; splashBubbles(p[0], p[2]); trip = null; wvy = -45; wvx = 0; wvz = 0; } }
    else if (fly) { const kf2 = 1 - exp(-dt * 0.9), fx = sy * mf + cw * mr, fz = -cw * mf + sy * mr; wvx = F[VX] + (fx * 5 - F[VX]) * kf2; wvz = F[VZ] + (fz * 5 - F[VZ]) * kf2; wvy = F[VY] - 9.81 * dt; }
    const gr = !walk && !fly && !climb && F[CY] > 0.3 && F[TIME] > gHold ? 14 * dt : 0; // above the water you slowly sink back
    let x = F[CX] + wvx * dt, y = F[CY] + (wvy - gr) * dt, z = F[CZ] + wvz * dt;
    const rad = sqrt(x * x + z * z); if (rad > 150) { x *= 150 / rad; z *= 150 / rad; }
    const ymax = fly ? 4.5e5 : walk || climb ? 18 : 3.4; y = y < -52 ? -52 : y > ymax ? ymax : y;
    F[YAW] = yaw; F[PIT] = pitch; F[VX] = wvx; F[VY] = wvy - gr; F[VZ] = wvz; F[MX] = x - F[CX]; F[MY] = y - F[CY]; F[MZ] = z - F[CZ];
    if (F[CY] < 14) collide(); else { F[CX] += F[MX]; F[CY] += F[MY]; F[CZ] += F[MZ]; } // (above the rock there is nothing to hit)
  }
  eggStep(dt); gullStep(dt); diverStep(dt);
  puffStep(dt);
  render();
  if ((mapT += dtr) > 50) { mapT = 0; if (!menu && !mm.style.visibility) drawMap(); }
  if (hud) {
    hN++; if (dtr > hMax) hMax = dtr; if (dtr < hMin) hMin = dtr; if (dtr > hPer * 1.5) { hLate++; hTot++; }
    F[HUDT] += dtr / 1000;
    if (F[HUDT] > 0.5) { info.textContent = `${(hN / F[HUDT]).toFixed(0)} fps  ·  worst frame ${hMax.toFixed(1)} ms  ·  late frames ${hLate} (total ${hTot})  ·  GPU ${F[GPU].toFixed(2)} ms  ·  ${W}x${H} (${W * 100 / DW | 0}%)`; F[HUDT] = 0; hPer = hMin; hN = 0; hMax = 0; hMin = 1e9; hLate = 0; }
  }
}
