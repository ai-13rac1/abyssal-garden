// World generation: the seabed, the tunnel, the viewpoints, the camera path and the one-time bakes
// (part of one script: the files are joined in the order of FILES in build.mjs)

// ---------------------------------------------------------------- world generation
await say('Sculpting the seabed…', 0.25, 1200);
// marks a load in progress (quality.js); leaving the page before it ends is not a crash
keep('abyssalLoad', 1);
addEventListener('pagehide', () => keep('abyssalLoad', ''));
// Easter egg: a geyser (a little volcano on the sea floor in shallow water, throwing up big bubbles and, past the surface, spray). It simmers;
// swim over it and it throws you 100 m up, and gravity brings you back
let GEY = false, GX = 0, GZ = 0, GY = 0, fly = 0, gCool = 0, gJet = 0, gAcc = 0, ibGey = null, nGey = 0, gJx = 0, gJz = 0, sbT0 = 0, ibSB = null;
// more easter eggs: the message at the end of the long tunnel, the whale spot, the downdraft in the tunnel's first shaft
const GP = []; // seagull perches (x, top, z, yaw), found on the rocks that stand out of the water
let ibMsg = null, nMsg = 0, WHALE = null, ibVent = null, nVent = 0, trip = null;
const TUN = [];
let D;
{
  const prims = primBuffer();
  const m = mod(W_DENS), p = device.createComputePipeline({ layout: 'auto', compute: { module: m, entryPoint: 'main' } });
  const size = NX * NY * NZ * 4;
  const u = new ArrayBuffer(48), uu = new Uint32Array(u), uf = new Float32Array(u);
  uu[0] = NX; uu[1] = NY; uu[2] = NZ; uf[4] = OX; uf[5] = OY; uf[6] = OZ; uf[7] = VS;
  uu[8] = MESAS.length; uu[9] = ARCHES.length; uu[10] = HOLES.length; uu[11] = CLEARS.length;
  const bu = buf(new Uint8Array(u), BU.UNIFORM), bp = buf(prims, BU.STORAGE);
  const bd = device.createBuffer({ size, usage: BU.STORAGE | BU.COPY_SRC }), br = device.createBuffer({ size, usage: BU.MAP_READ | BU.COPY_DST });
  const bg = device.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: bu } }, { binding: 1, resource: { buffer: bd } }, { binding: 2, resource: { buffer: bp } }] });
  const e = device.createCommandEncoder(), c = e.beginComputePass();
  c.setPipeline(p); c.setBindGroup(0, bg); c.dispatchWorkgroups(NX / 4, NY / 4, NZ / 4); c.end();
  e.copyBufferToBuffer(bd, 0, br, 0, size);
  Q.submit([e.finish()]);
  await br.mapAsync(GPUMapMode.READ);
  D = new Float32Array(br.getMappedRange().slice(0));
  br.unmap(); br.destroy(); bd.destroy();
  // the walls around the world get a natural crest: its height wanders with noise (smoothly, never a flat plateau), so the
  // ring breaks up into rocky islets and low reefs with gaps of open sea between them
  for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
    const wx = OX + x * VS, wz = OZ + z * VS, w = sstep(136, 152, hypot(wx, wz));
    if (!w) continue;
    const cap = -5 + 11 * fbm(wx * 0.035, 5, wz * 0.035, 4) + 2.2 * (fbm(wx * 0.17, 9, wz * 0.17, 3) - 0.5), ro = 140 * sstep(190, 200, hypot(wx, wz) + RINGN(Math.atan2(wz, wx)) + 6 * (fbm(wx * 0.05, 3, wz * 0.05, 3) - 0.5)); // (the ring ends in a circle, not in the square edge of the world)
    for (let y = 0; y < NY; y++) { const i = x + NX * (y + NY * z), c = cap - (OY + y * VS) + (1 - w) * 60 - ro; if (c < D[i]) D[i] = c; }
  }
  // the geyser: the flattest bit of shallow sea (about 3 m deep) gets a small volcano cone with a crater
  const colTop = (wx, wz) => { const ix = round((wx - OX) / VS), iz = round((wz - OZ) / VS); for (let y = NY - 2; y > 0; y--) { const i = ix + NX * (y + NY * iz); if (D[i] > 0) return OY + (y + D[i] / (D[i] - D[i + NX])) * VS; } return -99; };
  // gull perches: the flat tops of rocks standing out of the water, two gulls on each of up to seven of the highest, well apart
  {
    const cand = [];
    for (let r = 0; r < 186; r += 3) for (let a = 0; a < 6.28; a += r > 0 ? 3 / r : 7) {
      const x = r * cos(a), z = r * sin(a), h = colTop(x, z);
      if (h < 1.2 || h > 15) continue;
      let ok = true; for (const [ox, oz] of [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) if (abs(colTop(x + ox, z + oz) - h) > 0.6) { ok = false; break; }
      if (ok) cand.push([x, h, z]);
    }
    cand.sort((p, q) => q[1] - p[1] + (Math.random() - 0.5) * 3);
    const sp = []; for (const c of cand) { if (sp.length >= 7) break; if (sp.every((q) => hypot(q[0] - c[0], q[2] - c[2]) > 16)) sp.push(c); }
    for (const q of sp) for (let k = 0; k < 2; k++) { const an = Math.random() * 6.28, x = q[0] + cos(an) * 0.9 * k, z = q[2] + sin(an) * 0.9 * k, h = colTop(x, z); GP.push([x, h > 0.5 ? h : q[1], z, Math.random() * 6.28]); }
  }
  {
    let best = 1e9;
    for (let r = 12; r < 140; r += 4) for (let a = 0; a < 6.28; a += 0.1) {
      const x = r * cos(a), z = r * sin(a), g = colTop(x, z); if (g > -1.4 || g < -7) continue;
      let sc = abs(g + 3) + r * 0.004; for (const [ox, oz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { const h = colTop(x + ox, z + oz); sc += abs(h - g) * 0.5 + (h > -0.6 ? 3 : 0); }
      if (sc < best) { best = sc; GEY = true; GX = x; GZ = z; GY = g; }
    }
    if (GEY) {
      const H = 2.2, x0 = round((GX - OX) / VS), z0 = round((GZ - OZ) / VS), n = 9;
      for (let z = z0 - n; z <= z0 + n; z++) for (let x = x0 - n; x <= x0 + n; x++) {
        const rr = hypot(OX + x * VS - GX, OZ + z * VS - GZ); if (rr > 5.2) continue;
        const prof = sstep(4.6, 1.0, rr), ys = GY + H * prof - 0.9 * sstep(1.0, 0.25, rr) * prof;
        for (let y = 0; y < NY; y++) { const i = x + NX * (y + NY * z), dc = ys - (OY + y * VS) - 2.5 * (1 - sstep(0, 0.2, prof)); if (dc > D[i]) D[i] = dc; }
      }
      // big bubbles out of the crater, rising to the surface where they pop (vsBub loops them: xyz + size | phase, speed, height, wobble)
      const nb = 190, gb = new Float32Array(nb * 8), y0 = GY + H - 0.9 + 0.1;
      for (let k = 0; k < nb; k++) {
        const s = pow(Math.random(), 1.6), o = k * 8, an = Math.random() * 6.2832, rd = 0.3 * sqrt(Math.random());
        gb[o] = GX + cos(an) * rd; gb[o + 1] = y0; gb[o + 2] = GZ + sin(an) * rd; gb[o + 3] = 0.2 + 0.6 * s;
        gb[o + 4] = Math.random(); gb[o + 5] = 2.1 - 0.9 * s; gb[o + 6] = -y0 + 0.9; gb[o + 7] = 0.06 + 0.06 * Math.random();
      }
      ibGey = buf(gb, BU.VERTEX); nGey = nb;
    }
  }
  // the whale spot: a quiet, flat, deep bit of sea floor far from the geyser
  {
    let best = 1e9;
    for (let r = 70; r < 128; r += 6) for (let a = 0; a < 6.28; a += 0.12) {
      const x = r * cos(a), z = r * sin(a), g = colTop(x, z); if (g > -42 || g < -48) continue;
      let sc = abs(g + 45) + (GEY ? max(0, 70 - hypot(x - GX, z - GZ)) * 0.1 : 0); for (const [ox, oz] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) sc += abs(colTop(x + ox, z + oz) - g) * 0.6;
      if (sc < best) { best = sc; WHALE = [x, g, z]; }
    }
  }
  // a very long tunnel under the sea floor, from one end of the world to the other (a winding bore, about 4.4 m wide, with a few shafts
  // up to open floor so it can be entered)
  {
    const TP = LTP, TY = LTY, TR = LTR;
    const carve = (ax, ay, az, bx, by, bz, r0, wob) => {
      const x0 = floor((min(ax, bx) - r0 - 3 - OX) / VS), x1 = floor((max(ax, bx) + r0 + 3 - OX) / VS), y0 = max(0, floor((min(ay, by) - r0 - 3 - OY) / VS)), y1 = min(NY - 1, floor((max(ay, by) + r0 + 3 - OY) / VS)), z0 = floor((min(az, bz) - r0 - 3 - OZ) / VS), z1 = floor((max(az, bz) + r0 + 3 - OZ) / VS);
      const dx = bx - ax, dy = by - ay, dz = bz - az, ll = dx * dx + dy * dy + dz * dz;
      for (let z = max(1, z0); z <= min(NZ - 2, z1); z++) for (let y = y0; y <= y1; y++) for (let x = max(1, x0); x <= min(NX - 2, x1); x++) {
        const px = OX + x * VS, py = OY + y * VS, pz = OZ + z * VS;
        let h = ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / ll; h = h < 0 ? 0 : h > 1 ? 1 : h;
        // a natural passage: the axis wanders, the bore swells and pinches, and the walls are lumpy at three scales (all functions of
        // the world position, so the pieces join seamlessly)
        const cx = ax + dx * h, cy = ay + dy * h, cz = az + dz * h;
        const wx = wob * 9 * sin(cz * 0.11 + cy * 0.23) + wob * 4 * sin(cz * 0.37 - cx * 0.21), wy = wob * 6 * sin(cx * 0.13 + cz * 0.09 + 1.3) + wob * 3 * sin(cx * 0.41 + cz * 0.33);
        const sw = sin(cx * 0.09 + cz * 0.07 + sin(cz * 0.05) * 2) * 0.5 + sin(cx * 0.21 - cz * 0.17 + 2) * 0.3;
        const lump = sin(px * 0.55 + py * 0.8 + sin(pz * 0.7) * 1.5) * 0.5 + sin(pz * 0.63 - py * 0.71 + sin(px * 0.9)) * 0.5, ln2 = sin(px * 1.9 + pz * 1.3 + py * 1.7) * 0.5 + sin(py * 2.3 - px * 1.1 + pz * 0.9) * 0.5, ln3 = sin(px * 0.23 + py * 0.41) * sin(pz * 0.29 + py * 0.19);
        const r = max(r0 * 1.18, r0 * (1.25 + wob * (sw * 1.0 + lump * 1.0 + ln2 * 0.4 + ln3 * 0.6))); // (never narrower than the plain bore: it stays passable)
        const d = hypot(px - cx - wx, (py - cy - wy) * (1 - 0.12 * (0.5 + 0.5 * sin(cz * 0.15 + cx * 0.1 + 1))), pz - cz) - r, i = x + NX * (y + NY * z);
        if (d < D[i]) D[i] = d;
      }
    };
    for (let k = 0; k + 1 < TP.length; k++) {
      const [ax, az] = TP[k], [bx, bz] = TP[k + 1], n = Math.ceil(hypot(bx - ax, bz - az) / 8);
      for (let j = 0; j < n; j++) { const f0 = j / n, f1 = (j + 1) / n; carve(ax + (bx - ax) * f0, TY + 1.2 * sin((k + f0) * 1.7), az + (bz - az) * f0, ax + (bx - ax) * f1, TY + 1.2 * sin((k + f1) * 1.7), az + (bz - az) * f1, TR, 0.17); }
    }
    // shafts: near the start, the middle and the end, at the nearest open sea floor
    for (const k of [0, 3, 7]) {
      let bx = 0, bz = 0, bt = -99, bs = 1e9;
      for (let r = 0; r < 14; r += 2) for (let a = 0; a < 6.28; a += 0.5) { const x = TP[k][0] + r * cos(a), z = TP[k][1] + r * sin(a), g = colTop(x, z); if (g < -47 || g > -36) continue; const s = r + abs(g + 43); if (s < bs) { bs = s; bx = x; bz = z; bt = g; } }
      if (bt > -90 && bs < 1e8) { carve(bx, TY, bz, bx, bt + 3, bz, 3, 0.1); carve(TP[k][0], TY, TP[k][1], bx, TY, bz, TR, 0.17); TUN.push([bx, bt, bz]); }
    }
    TUN.start = TP[0];
    // the far end opens into a round chamber
    const E = TUNNELS.find((t) => t.id === 'E').pts, ep = E[E.length - 1];
    carve(ep[0], ep[1], ep[2], ep[0] + 0.01, ep[1], ep[2], 5, 0.04);
    TUN.end = ep;
    if (TUN.length) { // the first shaft is a downdraft: a curtain of bubbles falling into it
      const [vx0, vt, vz0] = TUN[0], nb = 150, gb = new Float32Array(nb * 8), top = vt + 13;
      for (let k = 0; k < nb; k++) { const o = k * 8, an = Math.random() * 6.2832, rd = k < 90 ? 2.4 + Math.random() * 0.5 : Math.random() * 1.6; gb[o] = vx0 + cos(an) * rd; gb[o + 1] = top; gb[o + 2] = vz0 + sin(an) * rd; gb[o + 3] = 0.14 + 0.2 * Math.random(); gb[o + 4] = Math.random(); gb[o + 5] = -(2.6 + 2 * Math.random()); gb[o + 6] = -(top - TY); gb[o + 7] = 0.04; }
      ibVent = buf(gb, BU.VERTEX); nVent = nb;
    }
  }
  // rock connected to the seabed: each column's unbroken run up from the bottom is, and the rock above a gap
  // (overhangs, specks) is when it touches rock that is. What never connects is a speck of noise floating in
  // the water (surface nets would make it a small box), so it becomes water
  const S = NX * NY, R = new Uint8Array(D.length), O = [1, -1, NX, -NX, S, -S], b = new Uint8Array(NX), L = [];
  for (let i = 0; i < D.length;) { b.fill(1); for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++, i++) if (D[i] <= 0) b[x] = 0; else if (b[x]) R[i] = 1; else L.push(i); }
  for (let k = 1; k; L.reverse()) { k = 0; for (const i of L) if (!R[i] && O.some((o) => R[i + o])) R[i] = k = 1; }
  for (const i of L) if (!R[i]) D[i] = -D[i];
}
// Distance to the rock for collide(), in 1/127 m (> 0 in rock, clamped to ±1 m), kept only in the 4x4x4-voxel
// bricks near the surface within the camera's reach (~2 MB). CI per brick: 0 all water, 1 all rock, n brick n-2 in CG.
const CO = 52, CN = 102, CI = new Uint16Array(CN * CN * NY / 4);
let CG = new Int8Array(64 * 65534);
{
  let n = 0;
  for (let bz = 0; bz < CN; bz++) for (let by = 1; by < NY / 4; by++) for (let bx = 0; bx < CN; bx++) {
    if (hypot(bx - CN / 2 + 0.5, bz - CN / 2 + 0.5) > 52) continue; // more than 156 m out: never reached
    let lo = 127, hi = -127;
    for (let z = 0; z < 4; z++) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const i = CO + bx * 4 + x + NX * (by * 4 + y + NY * (CO + bz * 4 + z)), gz = D[i + NX * NY] - D[i - NX * NY];
      const gx = D[i + 1] - D[i - 1], g = D[i + NX] - D[i - NX], l = sqrt(gx * gx + g * g + gz * gz) / 1.5;
      const q = round(clamp(D[i] / max(l, 0.05), -1, 1) * 127);
      CG[n * 64 + x + 4 * y + 16 * z] = q; if (q < lo) lo = q; if (q > hi) hi = q;
    }
    CI[bx + CN * (by + NY / 4 * bz)] = lo === hi && lo * lo === 16129 ? +(lo > 0) : (n++, n + 1);
  }
  CG = CG.slice(0, n * 64);
}
await say('Carving canyons…', 0.32, 400);
const T = buildTerrain(D);

// preset viewpoints (position, look-at), keys 1-6; the world generator dresses the scene around them
const POSES = [
  [10, 1.3, 7, -9, -31, -10],
  [50, 1.3, 34, 58, -23, 8],
  [-26, 2.2, -100, 0, -9, -108],
  [-55, 1.5, -18, -60, -30, 8],
  [10, 1.2, -62, 6, -22, -90],
  [3, 1.6, 62, 1, -28, 100],
];
// 60 s camera path (position + look-at, Catmull-Rom): the world generator keeps it clear, dev.js flies along it
const FLY = new Float32Array([
  10, -42.2, 7, -9, -31, -10,
  7.5, -41.8, 5.5, -10, -31, -12,
  9, -40.5, 18, 17, -37, 42,
  22, -39.2, 40, 48, -36, 45,
  38, -39.2, 46, 57, -27, 18,
  50, -40.4, 35, 58, -24, 8,
  55, -39, 20, 60, -18, -10,
  58, -34, -12, 40, -26, -60,
  50, -30, -44, 10, -26, -80,
  30, -30, -70, 4, -28, -90,
  12, -38.5, -62, 6, -27, -90,
  -4, -36.5, -70, 0, -14, -100,
  -16, -37, -84, 0, -22, -108,
  -29, -38, -90, -44, -34, -60,
  -41, -38, -70, -56, -34, -40,
  -53, -38, -50, -60, -34, -20,
  -58, -38, -28, -60, -32, 0,
  -57, -38, -10, -60, -30, 16,
  -60, -38, 10, -50, -36, 40,
  -52, -37, 36, -20, -35, 44,
  -22, -38, 43, 4, -38, 52,
  -6, -39.2, 44.5, 4, -37, 70,
  3, -40.6, 53, 3, -35, 84,
  3, -41.5, 62, 1, -30, 100,
  4, -39, 76, 3, -22, 100,
]);
const FLYN = FLY.length / 6, FLYT = 60, LUTN = 1024, flyLUT = new Float32Array(LUTN + 1);
const flyPts = [];
// per-frame float state lives in one preallocated array, so the frame loop allocates no heap numbers
const F = new Float64Array(32), P6 = new Float64Array(6);
const CX = 0, CY = 1, CZ = 2, YAW = 3, PIT = 4, FX = 5, FY = 6, FZ = 7, RX = 8, RZ = 9, UX = 10, UY = 11, UZ = 12, VX = 13, VY = 14, VZ = 15, TIME = 16, FLT = 17, LAST = 18, GPU = 19, HUDT = 20, SPL = 21, MX = 22, MY = 23, MZ = 24;
// aim the camera from P6 = position + look-at point
function aim() {
  const dx = P6[3] - P6[0], dy = P6[4] - P6[1], dz = P6[5] - P6[2];
  F[CX] = P6[0]; F[CY] = P6[1]; F[CZ] = P6[2];
  F[YAW] = atan2(dx, -dz); F[PIT] = atan2(dy, sqrt(dx * dx + dz * dz));
}
const lookAt = (x, y, z, tx, ty, tz) => { P6[0] = x; P6[1] = y; P6[2] = z; P6[3] = tx; P6[4] = ty; P6[5] = tz; aim(); };
// camera spline (Catmull-Rom over position + look-at) at parameter F[SPL]
function flyRaw() {
  const s = F[SPL]; let i = floor(s) | 0; if (i > FLYN - 2) i = FLYN - 2;
  const u = s - i, i0 = (i > 0 ? i - 1 : 0) * 6, i1 = i * 6, i2 = (i + 1) * 6, i3 = (i + 2 < FLYN ? i + 2 : FLYN - 1) * 6;
  for (let o = 0; o < 6; o++) {
    const a = FLY[i0 + o], b = FLY[i1 + o], c = FLY[i2 + o], d = FLY[i3 + o];
    P6[o] = 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
  }
  aim();
}
{ // arc-length table: flyLUT[k] = spline parameter at fraction k/LUTN of the total path length
  const M = 4096, len = new Float32Array(M + 1); let px = 0, py = 0, pz = 0;
  for (let k = 0; k <= M; k++) { F[SPL] = k / M * (FLYN - 1); flyRaw(); if (k) len[k] = len[k - 1] + hypot(F[CX] - px, F[CY] - py, F[CZ] - pz); px = F[CX]; py = F[CY]; pz = F[CZ]; }
  for (let k = 0, j = 0; k <= LUTN; k++) { const d = k / LUTN * len[M]; while (j < M - 1 && len[j + 1] < d) j++; flyLUT[k] = (j + (d - len[j]) / max(len[j + 1] - len[j], 1e-6)) / M * (FLYN - 1); }
}
// camera on the scripted path at time F[FLT]
function flyAt() {
  let s = F[FLT] / FLYT; s = s < 0 ? 0 : s > 1 ? 1 : s; s = s * s * (3 - 2 * s) * 0.25 + s * 0.75;
  s *= LUTN; let k = floor(s) | 0; if (k > LUTN - 1) k = LUTN - 1;
  F[SPL] = flyLUT[k] + (flyLUT[k + 1] - flyLUT[k]) * (s - k); flyRaw();
}
for (let t = 0; t <= FLYT; t += 0.1) { F[FLT] = t; flyAt(); flyPts.push([F[CX], F[CY], F[CZ]]); }
for (const p of POSES) flyPts.push([p[0], -40, p[2]]);

await say('Growing kelp…', 0.73, 2500);
const Wd = makeWorld(D, T, flyPts, POSES);
// extra instances the easter eggs move about: a school of glow fish that gathers in the torch beam, and a shark that comes to visit
const NGF = 28, FISH0 = Wd.fish.length / 8, SHK0 = Wd.sharks.length / 8;
Wd.fish = Float32Array.from([...Wd.fish, ...Array.from({ length: NGF }, (_, k) => [0, -300, 0, 1.7, 0.31 + k * 0.0371 % 0.6, 1.2 + (k % 5) * 0.08, 0.1 + (k % 4) * 0.012, 3.37]).flat()]);
Wd.sharks = Float32Array.from([...Wd.sharks, 0, -300, 0, 7, 0, 0.32, 2.2, 0.41]);
const JELLY0 = Float32Array.from(Wd.jelly);
for (const p of POSES) p[1] += Wd.gy(p[0], p[2]);
D = Wd.gy = T.smp = null; // with gy goes the generator's working memory (about 200 MB)

await say('Building set pieces…', 0.94, 1200);
// mesh ids: 0-3 boulders, 4-6 sponges, 7-8 coral, 9 tube sponge, 10 whale fluke, 11 ship, 12 manta, 13 fish,
// 14-20 rock chunks + pebbles, 21-22 coral LOD, 23-25 far LOD of the large rock chunks, 26 shark, 27 nurse shark, 28-35 floor life: urchin, starfish, shell, sea cucumber, garden eel, table coral, brain coral, anemone
const meshes = [meshChunk(1, 3), meshChunk(7, 3), meshChunk(13, 3), meshChunk(22, 3),
  meshLathe([[0, 0, 0.5], [0.34, 0, 0.6], [0.5, 0.2, 0.85], [0.6, 0.6, 1], [0.55, 0.95, 1], [0.47, 1.08, 1], [0.38, 1.1, 0.9], [0.3, 1.0, 0.45], [0.26, 0.6, 0.15], [0, 0.35, 0.05]], 18, 0.3, 9),
  meshLathe([[0, 0, 0.5], [0.2, 0, 0.6], [0.26, 0.5, 0.85], [0.4, 1.25, 1], [0.4, 1.42, 1], [0.33, 1.48, 0.9], [0.26, 1.38, 0.4], [0.18, 0.8, 0.12], [0, 0.5, 0.05]], 16, 0.35, 8),
  meshLathe([[0, 0, 0.5], [0.5, 0, 0.7], [0.72, 0.18, 1], [0.74, 0.38, 1], [0.62, 0.5, 0.9], [0.48, 0.42, 0.45], [0.4, 0.2, 0.15], [0, 0.14, 0.06]], 18, 0.25, 10),
  meshCoral(0), meshCoral(1), meshTubes()].map((m) => m.build());
meshes.push(meshFluke(), meshShip().build(), meshManta().build(), meshFish().build(),
  meshChunk(3).build(), meshChunk(11).build(), meshChunk(29).build(), meshChunk(5, 3).build(), meshChunk(17, 3).build(), meshChunk(41, 3).build(), meshChunk(9, 1).build(), meshCoral(0, 1).build(), meshCoral(1, 1).build(), meshChunk(5, 2, 1).build(), meshChunk(17, 2, 1).build(), meshChunk(41, 2, 1).build(), meshShark().build(), meshNurse().build(),
  meshUrchin().build(), meshStarfish().build(), meshShell().build(), meshCucumber().build(), meshEel().build(), meshTable().build(), meshBrain().build(), meshAnemone().build(), meshJelly().build(), meshGull().build(), meshDiver().build());
let nV = 0, nI = 0;
for (const m of meshes) { m.v0 = nV; m.i0 = nI; nV += m.nv; nI += m.ib.length; }
const allV = new Uint8Array(nV * 16), allI = new Uint32Array(nI);
for (const m of meshes) { allV.set(new Uint8Array(m.vb), m.v0 * 16); allI.set(m.ib, m.i0); }
const vbMesh = buf(allV, BU.VERTEX), ibMesh = buf(allI, BU.INDEX);
const vbTerrain = buf(new Uint8Array(T.vb), BU.VERTEX), ibTerrain = buf(T.ib, BU.INDEX);
const nSolid = Wd.solids.data.length / 12;
const solidData = new Float32Array((nSolid + 1) * 12); solidData.set(Wd.solids.data); solidData.set([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0], nSolid * 12);
const ibSolids = buf(solidData, BU.VERTEX);
const ibChunk = Wd.chunks.map((c) => buf(c.data, BU.VERTEX)), ibProp = Wd.props.map((c) => buf(c.data, BU.VERTEX));
const ibBig = buf(new Uint8Array(Wd.big.buf), BU.VERTEX), ibBigF = buf(new Uint8Array(Wd.bigF.buf), BU.VERTEX), ibSmall = buf(new Uint8Array(Wd.small.buf), BU.VERTEX);
const ibFish = buf(Wd.fish, BU.VERTEX), ibManta = buf(Wd.mantas, BU.VERTEX), ibShark = buf(Wd.sharks, BU.VERTEX), ibNurse = buf(Wd.nurse, BU.VERTEX), ibPup = device.createBuffer({ size: max(32, Wd.pups.byteLength), usage: BU.VERTEX | BU.COPY_DST }), ibPupB = device.createBuffer({ size: max(16, Wd.pups.byteLength / 2), usage: BU.VERTEX | BU.COPY_DST }), ibBubbles = buf(Wd.bubbles, BU.VERTEX), ibSnowB = buf(Wd.snow, BU.VERTEX), ibJelly = buf(Wd.jelly, BU.VERTEX);
const ibGl = buf(Wd.glints, BU.VERTEX), nGl = Wd.glints.length / 8;
const nFish = Wd.fish.length / 8, nManta = Wd.mantas.length / 8, nShark = Wd.sharks.length / 8, nNurse = Wd.nurse.length / 16, nPup = Wd.pups.length / 8, nBub = Wd.bubbles.length / 8, nSnow = Wd.snow.length / 4, nJelly = Wd.jelly.length / 8;
const MANTA = meshes[12], FISH = meshes[13], SHARK = meshes[26], NURSE = meshes[27], JELLY = meshes[36], GULL = meshes[37], DIVER = meshes[38];
const NGU = 14, GU = new Float32Array(NGU * 8), ibGull = device.createBuffer({ size: NGU * 32, usage: BU.VERTEX | BU.COPY_DST });
const NDB = 400, DB = new Float32Array(NDB * 8), ibDB = device.createBuffer({ size: NDB * 32, usage: BU.VERTEX | BU.COPY_DST }), ibDiver = device.createBuffer({ size: 64, usage: BU.VERTEX | BU.COPY_DST }); // the divers and their bubbles
const ibFloorL = Wd.floorL.map((a) => (a.length ? buf(a, BU.VERTEX) : null));
// the map circle: the arena picture from the world generator, with viewpoints 1-6, the player and where they look
const mmBg = document.createElement('canvas'); mmBg.width = mmBg.height = 128; mmBg.getContext('2d').putImageData(new ImageData(Wd.mapImg, 128, 128), 0, 0);
const mm = $('mm'), mx = mm.getContext('2d'); let mapT = 1e9;
// where the sleeping nurse shark groups lie (instances that are within 9 m of each other are one group), for the key-7 tour
const nurseGroups = [];
for (let i = 0; i < Wd.nurse.length; i += 16) {
  const x = Wd.nurse[i], z = Wd.nurse[i + 2], g = nurseGroups.find((q) => hypot(q[0] / q[2] - x, q[1] / q[2] - z) < 9);
  if (g) { g[0] += x; g[1] += z; g[2]++; } else nurseGroups.push([x, z, 1]);
}
mm.width = mm.height = Math.round(150 * min(devicePixelRatio || 1, 2));
// key 7: jump to the next sleeping group of nurse sharks, a few metres off to the side of it, looking at it
let nurseI = 0;
function nurseTour() {
  if (!nurseGroups.length) return;
  const g = nurseGroups[nurseI++ % nurseGroups.length], cx = g[0] / g[2], cz = g[1] / g[2];
  let cy = -43, yaw = 0; for (let o = 0; o < Wd.nurse.length; o += 16) if (hypot(Wd.nurse[o] - cx, Wd.nurse[o + 2] - cz) < 9) { cy = Wd.nurse[o + 1]; yaw = Wd.nurse[o + 3]; break; }
  for (let k = 0; k < 8; k++) {
    const a = yaw + 1.5708 + k * 0.785, px = cx + sin(a) * 7.5, pz = cz + cos(a) * 7.5;
    F[CX] = px; F[CY] = cy + 2.4; F[CZ] = pz; sd(0);
    if (CS[0] < -0.8) { lookAt(px, cy + 2.4, pz, cx, cy, cz); return; }
  }
  lookAt(cx + 7, cy + 4, cz, cx, cy, cz);
}
// key 8: jump to a spot on the path of the next blacktip reef shark (they cruise fast, so you wait for it to come to you), looking at it
let pupI = 0;
function pupTour() {
  const n = PUP.length / 8; if (!n) return;
  const o = (pupI++ % n) * 8, x = PUP[o], y = PUP[o + 1], z = PUP[o + 2], yaw = PUP[o + 3], hx = sin(yaw), hz = cos(yaw);
  for (const [d, side] of [[14, 2.5], [10, 2.5], [14, -2.5], [18, 4], [10, -4], [8, 6], [8, -6]]) {
    const cx = x + hx * d + hz * side, cz = z + hz * d - hx * side, cy = y + 0.4;
    if (sdAt(cx, cy, cz) < -0.9) { lookAt(cx, cy, cz, x, y, z); return; }
  }
  lookAt(x + hz * 7, y + 1, z - hx * 7, x, y, z);
}
function drawMap() {
  const S = mm.width, u = S / 320, px = (F[CX] + 160) * u, pz = (F[CZ] + 160) * u, a = F[YAW];
  mx.clearRect(0, 0, S, S); mx.save(); mx.beginPath(); mx.arc(S / 2, S / 2, S / 2, 0, 6.2832); mx.clip();
  mx.imageSmoothingQuality = 'high'; mx.drawImage(mmBg, 0, 0, S, S);
  mx.font = `${S * 0.06 | 0}px system-ui, sans-serif`; mx.textAlign = 'center'; mx.textBaseline = 'middle';
  POSES.forEach((p, i) => { const x = (p[0] + 160) * u, z = (p[2] + 160) * u; mx.fillStyle = '#03222dcc'; mx.beginPath(); mx.arc(x, z, S * 0.032, 0, 6.2832); mx.fill(); mx.fillStyle = '#e8fbff'; mx.fillText(i + 1, x, z + 0.5); });
  // tunnel mouths: an orange dot with the tunnel's letter at each end (you go in at one and have to find the other)
  for (const t of TUNNELS) if (!t.nomap) for (const e of [t.pts[0], t.pts[t.pts.length - 1]]) {
    const x = (e[0] + 160) * u, z = (e[2] + 160) * u; mx.fillStyle = '#ff9d3c'; mx.strokeStyle = '#03222d'; mx.lineWidth = S * 0.012;
    mx.beginPath(); mx.arc(x, z, S * 0.036, 0, 6.2832); mx.fill(); mx.stroke(); mx.fillStyle = '#03222d'; mx.fillText(t.id, x, z + 0.5);
  }
  mx.translate(px, pz); mx.rotate(a);
  mx.fillStyle = '#ffffff30'; mx.beginPath(); mx.moveTo(0, 0); mx.arc(0, 0, S * 0.17, -1.57 - 0.6, -1.57 + 0.6); mx.closePath(); mx.fill(); // what you look at
  mx.fillStyle = '#ffd34d'; mx.strokeStyle = '#03222d'; mx.lineWidth = S * 0.014; mx.beginPath(); mx.moveTo(0, -S * 0.045); mx.lineTo(S * 0.032, S * 0.032); mx.lineTo(0, S * 0.014); mx.lineTo(-S * 0.032, S * 0.032); mx.closePath(); mx.fill(); mx.stroke();
  mx.restore();
  mx.fillStyle = '#e8fbff'; mx.shadowColor = '#000'; mx.shadowBlur = S * 0.03; mx.font = `600 ${S * 0.07 | 0}px system-ui, sans-serif`; mx.fillText(F[CY] > 0 ? 'surface' : (-F[CY] | 0) + ' m', S / 2, S * 0.9);
}
Q.writeTexture({ texture: tVol }, Wd.volD, { bytesPerRow: NX * 2, rowsPerImage: NY / 2 }, [NX / 2, NY / 2, NZ / 2]);
Q.writeTexture({ texture: tMap }, Wd.gm, { bytesPerRow: 4096 }, [1024, 1024]);

// ---------------------------------------------------------------- one-time bakes: detail texture, shadow map
{
  const m = mod(W_DETAIL), p = device.createRenderPipeline({ layout: 'auto', vertex: { module: m, entryPoint: 'vs' }, fragment: { module: m, entryPoint: 'fs', targets: [{ format: 'rgba8unorm' }] } });
  const e = device.createCommandEncoder();
  let r = e.beginRenderPass({ colorAttachments: [colorAtt(tDetail.createView({ baseMipLevel: 0, mipLevelCount: 1 }), true)] });
  r.setPipeline(p); r.draw(3); r.end();
  for (let i = 1; i < 11; i++) {
    r = e.beginRenderPass({ colorAttachments: [colorAtt(tDetail.createView({ baseMipLevel: i, mipLevelCount: 1 }), true)] });
    r.setPipeline(pMip8); r.setBindGroup(0, blitBG(tDetail.createView({ baseMipLevel: i - 1, mipLevelCount: 1 }))); r.draw(3); r.end();
  }
  r = e.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: tShadow.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } });
  r.setBindGroup(0, bg0s);
  r.setPipeline(pTerrSh);
  r.setVertexBuffer(0, vbTerrain); r.setVertexBuffer(1, ibSolids); r.setIndexBuffer(ibTerrain, 'uint32');
  r.drawIndexed(T.ib.length, 1, 0, 0, nSolid);
  r.setPipeline(pSolidSh); r.setVertexBuffer(0, vbMesh); r.setIndexBuffer(ibMesh, 'uint32');
  for (let i = 0; i < 12; i++) { const g = Wd.solids.ranges[i]; if (g[1]) r.drawIndexed(meshes[i].ib.length, g[1], meshes[i].i0, meshes[i].v0, g[0]); }
  // small rocks, sponges and corals (~35M triangles) only on High: too much for a phone's driver
  if (!LV) for (let i = 0; i < NCHUNK; i++) { r.setVertexBuffer(1, ibChunk[i]); r.drawIndexed(meshes[14 + i].ib.length, Wd.chunks[i].n, meshes[14 + i].i0, meshes[14 + i].v0, 0); }
  if (!LV) for (let i = 0; i < 6; i++) if (Wd.props[i].n) { r.setVertexBuffer(1, ibProp[i]); r.drawIndexed(meshes[4 + i].ib.length, Wd.props[i].n, meshes[4 + i].i0, meshes[4 + i].v0, 0); }
  r.setPipeline(pLeafSh); r.setVertexBuffer(0, ibBig); r.draw(6, Wd.big.n);
  r.end();
  Q.submit([e.finish()]);
}
// the GPU has its own copies now: let go of the generator's (about 300 MB)
for (const o of [Wd.big, Wd.bigF, Wd.small, ...Wd.chunks, ...Wd.props]) o.buf = o.data = 0;
Wd.glints = Wd.volD = Wd.gm = T.vb = T.ib = T.wp = T.wn = 0;
