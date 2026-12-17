// Collision of the camera with the rock and the animals
// (part of one script: the files are joined in the order of FILES in build.mjs)

// CS[j] = distance to the rock (metres, < 0 in water) at the camera + CE[3j..3j+2]: the camera, then ±0.375 m on
// each axis for the gradient
const CE = new Float64Array([0, 0, 0, .375, 0, 0, -.375, 0, 0, 0, .375, 0, 0, -.375, 0, 0, 0, .375, 0, 0, -.375]), CS = new Float64Array(7);
const cv = (x, y, z) => { const b = CI[(x >> 2) + CN * ((y >> 2) + NY / 4 * (z >> 2))]; return b > 1 ? CG[b * 64 - 128 + (x & 3) + 4 * (y & 3) + 16 * (z & 3)] : b * 254 - 127; };
function sd(j) {
  const x = (F[CX] + CE[j * 3] - OX) / VS - CO, y = (F[CY] + CE[j * 3 + 1] - OY) / VS, z = (F[CZ] + CE[j * 3 + 2] - OZ) / VS - CO;
  const ix = x | 0, iy = y | 0, iz = z | 0, u = x - ix, v = y - iy, a = cv(ix, iy, iz), b = cv(ix, iy + 1, iz), c = cv(ix, iy, iz + 1), d = cv(ix, iy + 1, iz + 1);
  const p = a + (cv(ix + 1, iy, iz) - a) * u, q = b + (cv(ix + 1, iy + 1, iz) - b) * u, r = c + (cv(ix + 1, iy, iz + 1) - c) * u, s = d + (cv(ix + 1, iy + 1, iz + 1) - d) * u;
  const e = p + (q - p) * v; CS[j] = (e + (r + (s - r) * v - e) * (z - iz)) / 127;
}
// Moves the camera by F[MX..MZ] in steps shorter than its radius CR (so it can't pass through thin rock), pushing it
// back out after each step and dropping velocity into the rock, so it slides along.
const CR = 0.5;
// Sharks and manta rays are solid too. Their motion is a formula run on the GPU (vsShark, vsManta), so the same formula runs
// here to find where each one is, and each body is a few ellipsoids in its own frame (centre, half-sizes, in body lengths).
// push the camera out of one body's ellipsoids and drop its velocity into them, so it slides along
function bodyPush(a, manta) {
  const E = manta ? MANTA_E : SHARK_E, t = F[TIME];
  for (let o = 0; o < a.length; o += 8) {
    const sz = a[o + 6]; if (hypot(F[CX] - a[o], F[CZ] - a[o + 2]) > a[o + 3] + sz * 3 + 6) continue; // far from its whole orbit
    bodyPose(a, o, t, manta);
    for (const e of E) {
      const dx = F[CX] - BP[0], dy = F[CY] - BP[1], dz = F[CZ] - BP[2], r = CR / sz;
      const lx = (dx * BP[3] + dy * BP[4] + dz * BP[5]) / sz - e[0], ly = (dx * BP[6] + dy * BP[7] + dz * BP[8]) / sz - e[1], lz = (dx * BP[9] + dy * BP[10] + dz * BP[11]) / sz - e[2];
      const ax = e[3] + r, ay = e[4] + r, az = e[5] + r, ux = lx / ax, uy = ly / ay, uz = lz / az, q = ux * ux + uy * uy + uz * uz;
      if (q >= 1 || q < 1e-9) continue;
      const k = 1 / sqrt(q) - 1, px = ux * k * ax * sz, py = uy * k * ay * sz, pz = uz * k * az * sz; // to the surface, in body axes
      const wx = BP[3] * px + BP[6] * py + BP[9] * pz, wy = BP[4] * px + BP[7] * py + BP[10] * pz, wz = BP[5] * px + BP[8] * py + BP[11] * pz;
      F[CX] += wx; F[CY] += wy; F[CZ] += wz;
      const wl = hypot(wx, wy, wz) || 1, vn = (F[VX] * wx + F[VY] * wy + F[VZ] * wz) / wl;
      if (vn < 0) { F[VX] -= vn * wx / wl; F[VY] -= vn * wy / wl; F[VZ] -= vn * wz / wl; }
    }
  }
}
// Sleeping nurse sharks are solid too: static bodies (yaw and pitch only), each a few ellipsoids in body units
const NURSE_E = [[0, 0, 1.05, .09, .06, .14], [0, 0, .85, .15, .085, .2], [0, 0, .6, .2, .11, .25], [0, 0, .35, .21, .13, .25], [0, 0, .1, .18, .13, .25], [0, 0, -.15, .15, .12, .25], [0, 0, -.4, .125, .1, .25], [0, 0, -.65, .1, .09, .25], [0, 0, -.9, .08, .075, .25], [0, 0, -1.2, .06, .06, .3], [0, 0, -1.5, .05, .05, .3], [0, 0, -1.85, .04, .05, .35], [0, 0, -2.15, .04, .08, .35],
  [.36, -.09, .25, .26, .04, .26], [-.36, -.09, .25, .26, .04, .26], [0, .2, -.3, .03, .2, .3], [0, .15, -.95, .03, .12, .2]];
function nursePush(a) {
  for (let o = 0; o < a.length; o += 16) {
    const sz = a[o + 5]; if (hypot(F[CX] - a[o], F[CZ] - a[o + 2]) > sz * 3 + 3) continue;
    const cy = cos(a[o + 3]), sy = sin(a[o + 3]), cp = cos(a[o + 4]), sp = sin(a[o + 4]);
    const Sx = cy, Sz = -sy, Ux = -sy * sp, Uy = cp, Uz = -cy * sp, Tx = sy * cp, Ty = sp, Tz = cy * cp;
    for (const e of NURSE_E) {
      const dx = F[CX] - a[o], dy = F[CY] - a[o + 1], dz = F[CZ] - a[o + 2], r = CR / sz;
      const lx = (dx * Sx + dz * Sz) / sz - e[0] - bendAt(e[2], a[o + 7]), ly = (dx * Ux + dy * Uy + dz * Uz) / sz - e[1], lz = (dx * Tx + dy * Ty + dz * Tz) / sz - e[2];
      const ax = e[3] + r, ay = e[4] + r, az = e[5] + r, ux = lx / ax, uy = ly / ay, uz = lz / az, q = ux * ux + uy * uy + uz * uz;
      if (q >= 1 || q < 1e-9) continue;
      const k = 1 / sqrt(q) - 1, px = ux * k * ax * sz, py = uy * k * ay * sz, pz = uz * k * az * sz;
      const wx = Sx * px + Ux * py + Tx * pz, wy = Uy * py + Ty * pz, wz = Sz * px + Uz * py + Tz * pz;
      F[CX] += wx; F[CY] += wy; F[CZ] += wz;
      const wl = hypot(wx, wy, wz) || 1, vn = (F[VX] * wx + F[VY] * wy + F[VZ] * wz) / wl;
      if (vn < 0) { F[VX] -= vn * wx / wl; F[VY] -= vn * wy / wl; F[VZ] -= vn * wz / wl; }
    }
  }
}
// Blacktip reef sharks (Wd.pups, 8 floats each: x y z yaw | pitch size tail-phase turn-rate). They swim along the sea
// floor at about twice the speed of the big sharks, always ~1.2 m above the ground, never into rock; every few seconds they
// swerve by up to 30 degrees in an instant, and they swerve at once when rock lies ahead.
const PUP = Wd.pups, PLANT = Wd.plantMap, pupSpeed = Array.from({ length: PUP.length / 8 }, () => 4 + Math.random() * 0.6), pupTimer = pupSpeed.map(() => 1 + Math.random() * 3), pupTarget = pupSpeed.map((_, i) => PUP[i * 8 + 3]), pupCool = pupSpeed.map(() => 0), pupDecide = pupSpeed.map(() => Math.random() * 0.1), pupVy = pupSpeed.map(() => 0);
const sdAt = (x, y, z) => { const cx = F[CX], cy = F[CY], cz = F[CZ]; F[CX] = x; F[CY] = y; F[CZ] = z; sd(0); const v = CS[0]; F[CX] = cx; F[CY] = cy; F[CZ] = cz; return v; };
const plantAt = (x, z) => { const i = floor((x + 160) / 2.5), j = floor((z + 160) / 2.5); return i < 0 || i >= 128 || j < 0 || j >= 128 || PLANT[i + 128 * j] >= PLANT_DENSE; }; // a very densely planted cell
const solidAt = (x, y, z, margin) => sdAt(x, y, z) > -margin || plantAt(x, z); // rock within `margin` metres (the field is clamped to 1 m), or plants
// height of the ground at (x, z): scanned down from y0 + 2.5 in 0.25 m steps, then refined by bisection (no stair-steps)
const groundAt = (x, z, y0) => {
  let prev = y0 + 2.5; if (sdAt(x, prev, z) > 0) return prev;
  for (let y = prev - 0.25; y > y0 - 4; y -= 0.25) {
    if (sdAt(x, y, z) > 0) { let a = prev, b = y; for (let k = 0; k < 5; k++) { const mid = (a + b) / 2; if (sdAt(x, mid, z) > 0) b = mid; else a = mid; } return (a + b) / 2; }
    prev = y;
  }
  return y0 - 4;
};
// top of the rock above (x, z) below y0 (scanned down in 0.5 m steps, then refined), or -99 if there is none
const rockTop = (x, z, y0) => { for (let y = y0; y > -1; y -= 0.5) if (sdAt(x, y, z) > 0) return groundAt(x, z, y - 2.5); return -99; };
const plantDens = (x, z) => { const i = floor((x + 160) / 2.5), j = floor((z + 160) / 2.5); return i < 0 || i >= 128 || j < 0 || j >= 128 ? 255 : PLANT[i + 128 * j]; };
const pupDir = pupSpeed.map(() => (Math.random() < 0.5 ? 1 : -1));
const PUPB = new Float32Array(PUP.length / 2); // per shark: the body's four sideways offsets (see vsPup)
// the path each head has left (points and the distance travelled when each was made), starting as a straight line behind it
const pupHist = pupSpeed.map((_, i) => { const o = i * 8, yaw = PUP[o + 3], h = { x: [], z: [], s: [], dist: 0 }; for (let k = 40; k >= 0; k--) { h.x.push(PUP[o] - sin(yaw) * k * 0.2); h.z.push(PUP[o + 2] - cos(yaw) * k * 0.2); h.s.push(40 * 0.2 - k * 0.2); } h.dist = 8; return h; });
// the same smooth curve through the stations as in latAt (offsets in metres; u in body lengths behind the middle)
const latJS = (u, o) => { if (u <= 0) return 0; if (u >= 1.6) return PUPB[o + 3]; const s = u / 0.4, k = floor(s), t = s - k, v = [0, 0, PUPB[o], PUPB[o + 1], PUPB[o + 2], PUPB[o + 3]], p0 = v[k], p1 = v[k + 1], p2 = v[k + 2], p3 = v[min(k + 3, 5)]; return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); };
const pupLift = pupSpeed.map(() => 0), pupLog = [], pupCommit = pupSpeed.map(() => 0), pupThru = pupSpeed.map(() => 0), pupStuck = pupSpeed.map(() => 0), pupLong = pupSpeed.map(() => 0), pupHome = Array.from(PUP.subarray ? PUP : PUP);
// is the whole body clear of rock when the middle of the shark is at (bx, by, bz) heading yw? (lat: the trail offsets of the bent body)
const PUP_PTS = [[1.0, 0, 0], [-1.4, 0, 0], [-1.45, 0, 0.35], [0.1, 0.78, -0.4], [0.1, -0.78, -0.4], [-0.5, 0.5, -0.1], [-0.5, -0.5, -0.1]];
const pupBodyClear = (bx, by, bz, yw, sz, i, margin) => {
  const hx = sin(yw), hz = cos(yw), sx = cos(yw), sz2 = -sin(yw);
  for (const [f, s, up] of PUP_PTS) { const lt = i >= 0 && f < 0 ? latJS(-f, i * 4) : 0; if (sdAt(bx + (hx * f + sx * s) * sz + sx * lt, by + up * sz, bz + (hz * f + sz2 * s) * sz + sz2 * lt) > -margin) return false; }
  return true;
};
// how far (m, up to maxD) the shark could swim along heading yw with its whole body clear
const pupRun = (x, y, z, yw, sz, maxD) => { let d = 0; for (; d < maxD; d += 1.2) if (!pupBodyClear(x + sin(yw) * (d + 1.2), y, z + cos(yw) * (d + 1.2), yw, sz, -1, 0.1)) break; return d; };
const wrapA = (a) => Math.atan2(sin(a), cos(a));
function pupStep(dt) {
  for (let i = 0; i < pupSpeed.length; i++) {
    const o = i * 8; let x = PUP[o], y = PUP[o + 1], z = PUP[o + 2], yaw = PUP[o + 3]; const sz = PUP[o + 5], v = pupSpeed[i];
    pupTimer[i] -= dt; pupCool[i] -= dt; pupDecide[i] -= dt; pupThru[i] -= dt; pupCommit[i] -= dt;
    const thru = pupThru[i] > 0, blk = (px, py, pz, mg) => sdAt(px, py, pz) > -mg || (!thru && plantAt(px, pz)); // boxed in earlier: plants are pushed through for a while
    if (pupDecide[i] <= 0 && (pupCommit[i] <= 0 || hypot(x, z) > 128)) { // steering is decided ten times a second, so it never twitches from frame to frame
      pupDecide[i] = 0.1;
      const ahead = (d, off) => { const a = yaw + off; return blk(x + sin(a) * d, y, z + cos(a) * d, 0.6); };
      const out = hypot(x, z) > 122 && x * sin(yaw) + z * cos(yaw) > 0; // heading out of the arena
      const inDense = !thru && plantAt(x, z);
      // a passage too narrow for the body (rock on both sides, within the width of the fins and tail) counts as blocked: turn away before going in
      const hx0 = sin(yaw), hz0 = cos(yaw), sx0 = cos(yaw), sz0 = -sin(yaw), nw = 1.45 * sz;
      const narrow = [2.5, 5, 8].some((d) => blk(x + hx0 * d + sx0 * nw, y, z + hz0 * d + sz0 * nw, 0.5) && blk(x + hx0 * d - sx0 * nw, y, z + hz0 * d - sz0 * nw, 0.5));
      const blocked = ahead(sz * 2.4, 0) || ahead(sz * 4.8, 0) || ahead(sz * 7, 0) || ahead(sz * 2.8, 0.4) || ahead(sz * 2.8, -0.4) || inDense || out || narrow;
      if (blocked && pupCool[i] <= 0) { // swerve 30 degrees towards whichever side is clearer (or back towards the middle) and hold it
        const L = !ahead(sz * 4, 0.5236) + !ahead(sz * 7, 0.5236) + !ahead(sz * 10, 0.5236), R = !ahead(sz * 4, -0.5236) + !ahead(sz * 7, -0.5236) + !ahead(sz * 10, -0.5236);
        let sgn = L === R ? pupDir[i] : L > R ? 1 : -1; // (when both sides are the same, keep the way it was turning: no dithering)
        if (out) sgn = (x * cos(yaw) - z * sin(yaw)) > 0 ? -1 : 1; // (the way that turns it back towards the middle)
        else if (inDense) { // inside a thickly planted cell: head for the thinner side
          const dl = plantDens(x + sin(yaw + 0.5) * 6, z + cos(yaw + 0.5) * 6) + plantDens(x + sin(yaw + 1) * 6, z + cos(yaw + 1) * 6), dr = plantDens(x + sin(yaw - 0.5) * 6, z + cos(yaw - 0.5) * 6) + plantDens(x + sin(yaw - 1) * 6, z + cos(yaw - 1) * 6);
          if (dl !== dr) sgn = dl < dr ? 1 : -1;
        }
        pupDir[i] = sgn; pupTarget[i] = yaw + sgn * 0.5236; pupCool[i] = 0.5; pupTimer[i] = 1.5 + Math.random() * 2;
      } else if (!blocked && pupCool[i] <= 0 && (ahead(sz * 1.6, 1.5708) || ahead(sz * 1.6, -1.5708))) { // rock or plants close at a flank: ease away
        const lb = ahead(sz * 1.6, 1.5708), rb = ahead(sz * 1.6, -1.5708);
        pupTarget[i] = yaw + (lb && !rb ? -1 : rb && !lb ? 1 : (Math.random() < 0.5 ? -1 : 1)) * 0.3; pupCool[i] = 0.6;
      } else if (!blocked && pupTimer[i] <= 0) { // now and then a sudden turn, 10 to 30 degrees either way
        // (towards the emptier side: the sharks roam where the plants are thin)
        const dl = plantDens(x + sin(yaw + 0.6) * 8, z + cos(yaw + 0.6) * 8) + plantDens(x + sin(yaw + 0.3) * 5, z + cos(yaw + 0.3) * 5), dr = plantDens(x + sin(yaw - 0.6) * 8, z + cos(yaw - 0.6) * 8) + plantDens(x + sin(yaw - 0.3) * 5, z + cos(yaw - 0.3) * 5);
        const sg = dl === dr ? (Math.random() < 0.5 ? 1 : -1) : dl < dr ? 1 : -1;
        pupTarget[i] = yaw + sg * (0.17 + Math.random() * 0.35); pupTimer[i] = 2.2 + Math.random() * 4;
      }
    }
    // heading eases towards the target (quick, 30 degrees in about a fifth of a second, but with no corners)
    const dyaw = wrapA(pupTarget[i] - yaw); let step = dyaw * Math.min(1, dt * 9); const lim = 2.6 * dt; step = step < -lim ? -lim : step > lim ? lim : step; yaw += step;
    PUP[o + 7] += (step / dt - PUP[o + 7]) * Math.min(1, dt * 3); // turn rate, smoothed: the body banks gently into the turn
    const nx = x + sin(yaw) * v * dt, nz = z + cos(yaw) * v * dt;
    let moved = false;
    // the whole body must stay clear of rock at the next position: nose, tail, the tail's tip and both pectoral tips
    const bodyOK = (bx, bz) => pupBodyClear(bx, y, bz, yaw, sz, i, 0.12);
    if (sdAt(nx, y, nz) <= -0.35 && bodyOK(nx, nz) && (thru || !plantAt(nx, nz) || plantAt(x, z))) { x = nx; z = nz; moved = true; } else { pupCool[i] = 0; pupDecide[i] = 0; } // (decide again at once; from inside a dense patch it may always move on, out of it)
    if (!moved) y += 0.5 * dt; // not moving: ease upwards out of whatever is holding it
    pupStuck[i] = moved ? 0 : pupStuck[i] + dt; pupLong[i] = moved ? Math.max(0, pupLong[i] - dt * 2) : pupLong[i] + dt;
    if (!moved && pupLong[i] > 0.9 && pupLong[i] < 0.9 + dt * 1.5) pupLog.push([+x.toFixed(1), +y.toFixed(1), +z.toFixed(1), +yaw.toFixed(2), i]); // (where they first get stuck)
    if (pupLong[i] > (hypot(x - F[CX], z - F[CZ]) > 25 ? 2.5 : 5)) { x = pupHome[o]; y = pupHome[o + 1]; z = pupHome[o + 2]; yaw = Math.random() * 6.2832; pupTarget[i] = yaw; pupLong[i] = 0; pupStuck[i] = 0; pupVy[i] = 0; const H0 = pupHist[i]; H0.x.length = H0.z.length = H0.s.length = 0; for (let k = 40; k >= 0; k--) { H0.x.push(x - sin(yaw) * k * 0.2); H0.z.push(z - cos(yaw) * k * 0.2); H0.s.push(8 - k * 0.2); } H0.dist = 8; PUP[o] = x; PUP[o + 2] = z; } // wedged for good: start over from where it began (quickly if out of sight)
    if (pupStuck[i] > 0.35) { // boxed in: take the heading (of 24) along which the whole body could swim furthest, and keep to it
      let best = -1, bestA = yaw;
      pupLift[i] = 1.3; // swim a little higher, out of the clutter near the floor, while getting out
      for (let k = 0; k < 24; k++) { const a = yaw + k * 0.2618, run = pupRun(x, y + 0.7, z, a, sz, 14) - 0.4 * Math.abs(wrapA(a - yaw)); if (run > best) { best = run; bestA = a; } }
      pupTarget[i] = bestA; pupCool[i] = 1; pupCommit[i] = 1.6; pupStuck[i] = 0; pupThru[i] = 2.5;
    }
    // height: a steady cruise about 1 m over the ground, following its overall slope (the mean of the ground over the next 8 m with
    // the highest point counted in), never its small bumps: so no bobbing, only a slow rise and fall with the sea floor
    const gs = [groundAt(x, z, y), groundAt(x + sin(yaw) * 3, z + cos(yaw) * 3, y), groundAt(x + sin(yaw) * 6, z + cos(yaw) * 6, y), groundAt(x + sin(yaw) * 9, z + cos(yaw) * 9, y)].map((q) => Math.min(q, y + 0.9)), // (one ledge or overhang never sends it up in a hurry)
       gmax = max(...gs), gmean = (gs[0] + gs[1] + gs[2] + gs[3]) / 4;
    pupLift[i] = Math.max(0, pupLift[i] - dt * 0.4);
    const want = min(0.4 * gmax + 0.6 * gmean + 1.1 * sz / 1.5 + pupLift[i], -34);
    const vy = max(-1.2, min(2.2, (want - y) * 1.2)); pupVy[i] += (vy - pupVy[i]) * Math.min(1, dt * 1.5); y += pupVy[i] * dt;
    if (sdAt(x, y, z) > -0.15) y += 0.03; // (a gentle nudge up if it ever gets that close to rock)
    const H = pupHist[i], ex = x - PUP[o], ez = z - PUP[o + 2];
    if (ex || ez) { H.dist += hypot(ex, ez); H.x.push(x); H.z.push(z); H.s.push(H.dist); if (H.s.length > 700) { H.x.splice(0, 300); H.z.splice(0, 300); H.s.splice(0, 300); } }
    // the body follows the trail of the head: where the trail was 0.4, 0.8, 1.2, 1.6 body lengths ago, measured sideways from the
    // line the shark now points along
    for (let k = 0; k < 4; k++) {
      const want = H.dist - 0.4 * (k + 1) * sz; let j = H.s.length - 1; while (j > 0 && H.s[j] > want) j--;
      const t = j < H.s.length - 1 ? (want - H.s[j]) / (H.s[j + 1] - H.s[j] || 1) : 0, px = H.x[j] + (H.x[j + 1 < H.s.length ? j + 1 : j] - H.x[j]) * t, pz = H.z[j] + (H.z[j + 1 < H.s.length ? j + 1 : j] - H.z[j]) * t;
      PUPB[i * 4 + k] = 0.9 * ((px - x) * cos(yaw) - (pz - z) * sin(yaw));
    }
    PUP[o] = x; PUP[o + 1] = y; PUP[o + 2] = z; PUP[o + 3] = yaw;
    PUP[o + 4] += (Math.atan2(pupVy[i], v) * 0.6 - PUP[o + 4]) * Math.min(1, dt * 2);
    PUP[o + 6] += dt * (1.6 + v * 0.35); // a slow, even tail beat
  }
  Q.writeBuffer(ibPup, 0, PUP); Q.writeBuffer(ibPupB, 0, PUPB);
}
// the blacktips are solid: the same ellipsoids as the big ones, in their own (yaw, pitch) frame
function pupPush(a) {
  for (let o = 0; o < a.length; o += 8) {
    const sz = a[o + 5]; if (hypot(F[CX] - a[o], F[CZ] - a[o + 2]) > sz * 3 + 3) continue;
    const cy = cos(a[o + 3]), sy = sin(a[o + 3]), cp = cos(a[o + 4]), sp = sin(a[o + 4]);
    const Sx = cy, Sz = -sy, Ux = -sy * sp, Uy = cp, Uz = -cy * sp, Tx = sy * cp, Ty = sp, Tz = cy * cp;
    for (const e of SHARK_E) {
      const dx = F[CX] - a[o], dy = F[CY] - a[o + 1], dz = F[CZ] - a[o + 2], r = CR / sz;
      const lx = (dx * Sx + dz * Sz) / sz - e[0] - latJS(-e[2], (o / 8) * 4) / sz, ly = (dx * Ux + dy * Uy + dz * Uz) / sz - e[1], lz = (dx * Tx + dy * Ty + dz * Tz) / sz - e[2];
      const ax = e[3] + r, ay = e[4] + r, az = e[5] + r, ux = lx / ax, uy = ly / ay, uz = lz / az, q = ux * ux + uy * uy + uz * uz;
      if (q >= 1 || q < 1e-9) continue;
      const k = 1 / sqrt(q) - 1, px = ux * k * ax * sz, py = uy * k * ay * sz, pz = uz * k * az * sz;
      const wx = Sx * px + Ux * py + Tx * pz, wy = Uy * py + Ty * pz, wz = Sz * px + Uz * py + Tz * pz;
      F[CX] += wx; F[CY] += wy; F[CZ] += wz;
      const wl = hypot(wx, wy, wz) || 1, vn = (F[VX] * wx + F[VY] * wy + F[VZ] * wz) / wl;
      if (vn < 0) { F[VX] -= vn * wx / wl; F[VY] -= vn * wy / wl; F[VZ] -= vn * wz / wl; }
    }
  }
}
function collide() {
  const n = floor(sqrt(F[MX] * F[MX] + F[MY] * F[MY] + F[MZ] * F[MZ]) / 0.4) + 1;
  for (let i = 0; i < n; i++) {
    F[CX] += F[MX] / n; F[CY] += F[MY] / n; F[CZ] += F[MZ] / n;
    for (let k = 0; k < 2; k++) {
      sd(0); const s = CS[0] + CR; if (s <= 0) break;
      for (let j = 1; j < 7; j++) sd(j);
      let gx = CS[1] - CS[2], gy = CS[3] - CS[4], gz = CS[5] - CS[6]; const l = sqrt(gx * gx + gy * gy + gz * gz);
      if (l < 0.075) break; // flat: deep in rock
      gx /= l; gy /= l; gz /= l; const vn = F[VX] * gx + F[VY] * gy + F[VZ] * gz;
      F[CX] -= gx * s; F[CY] -= gy * s; F[CZ] -= gz * s;
      if (vn > 0) { F[VX] -= gx * vn; F[VY] -= gy * vn; F[VZ] -= gz * vn; }
    }
    bodyPush(Wd.sharks, 0); bodyPush(Wd.mantas, 1); nursePush(Wd.nurse); pupPush(Wd.pups);
  }
}
