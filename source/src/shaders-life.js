// WGSL: animals (fish, mantas, sharks, jellyfish, divers, gulls)
// (part of one script: the files are joined in the order of FILES in build.mjs)

// ---------------------------------------------------------------- fish + mantas
const W_ANIM = S_B + /*wgsl*/`
struct VI { @location(0) p: vec3f, @location(1) n: vec4f, @location(2) a: vec4f, @location(3) b: vec4f };
struct VO { @builtin(position) cp: vec4f, @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) op: vec3f, @location(3) @interpolate(flat) sd: f32, @location(4) lt: f32 };
@vertex fn vsFish(i: VI) -> VO {
  var o: VO;
  let s = i.b.x; let h = vec3f(hs(s), hs(s + .37), hs(s + .71));
  let R = i.a.w; let t = g.cam.w;
  let ta = t * i.b.y + i.b.w * 6.3 + (h.x - .5) * (26. / R);
  let ph = i.b.w * 17.;
  let ya = min(2.2, R * .35);
  let P = i.a.xyz + vec3f(R * cos(ta), ya * sin(3. * ta + ph), R * .6 * sin(ta));
  let T = normalize(vec3f(-R * sin(ta), 3. * ya * cos(3. * ta + ph), R * .6 * cos(ta))) * sign(i.b.y);
  let S = normalize(cross(vec3f(0., 1., 0.), T)); let Up = cross(T, S);
  let off = (S * ((h.y - .5) * 5. + sin(t * .6 + s * 40.) * .5) + Up * ((h.z - .5) * 3.2 + cos(t * .5 + s * 31.) * .4)) * min(1., R / 10.);
  var l = i.p * i.b.z * (.75 + .5 * h.z);
  l.z += sin(t * 9. + s * 50. + l.x * 5.) * .22 * (.25 * i.b.z - l.x);
  var c0 = P + off; let dc = c0 - g.cam.xyz; let dl = length(dc);
  c0 += dc / max(dl, .1) * 2.6 * ss(6., 1.2, dl);                                  // they shy away from a diver who comes close
  let w = c0 + T * l.x + Up * l.y + S * l.z;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = T * i.n.x + Up * i.n.y + S * i.n.z; o.op = i.p; o.sd = s + select(0., 10., i.b.w > 1.5) + select(0., 20., i.b.w > 3.);
  o.lt = shadow1(w);
  return o;
}
@fragment fn fsFish(i: VO) -> @location(0) vec4f {
  let n = normalize(i.n); let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  let z = zone(i.wp); let vv = vol(i.wp);
  var alb = mix(vec3f(.50, .68, .80), vec3f(.10, .22, .40), ss(-.05, .2, i.op.y));
  alb = mix(alb, vec3f(.95, .8, .3), step(.86, fract(i.sd * 7.7)) * .6);
  if (i.sd > 25.) { // a reef fish: yellow tang, blue tang, damsel or anthias
    let sp = floor(fract(i.sd * 9.1) * 4.);
    if (sp < 1.) { alb = vec3f(1., .78, .05); }
    else if (sp < 2.) { alb = mix(vec3f(.04, .22, .95), vec3f(1., .85, .1), ss(-.2, -.3, i.op.x)); alb = mix(alb, vec3f(.02, .02, .08), ss(.0, .05, abs(i.op.y - .02)) * 0.); }
    else if (sp < 3.) { alb = mix(vec3f(.05, .45, 1.), vec3f(.02, .03, .12), ss(.0, .15, i.op.y) * .8); }
    else { alb = mix(vec3f(1., .3, .5), vec3f(1., .6, .15), ss(-.1, .12, i.op.y)); }
    alb = alb * (.85 + .3 * ss(.0, -.2, i.op.y));
  } else if (i.sd > 5.) { // a clownfish: orange with two white bands edged in black
    alb = vec3f(1., .38, .04);
    let band = max(ss(.035, .02, abs(i.op.x - .17)), ss(.035, .02, abs(i.op.x + .1)));
    alb = mix(alb, vec3f(.03, .02, .02), max(ss(.065, .04, abs(i.op.x - .17)), ss(.065, .04, abs(i.op.x + .1))) * .85);
    alb = mix(alb, vec3f(.95, .95, .92), band);
  }
  let E = sunE(i.wp.y, z) * i.lt;
  var c = alb * (E * (.25 + .75 * sat(dot(n, L))) + amb(i.wp, n, vv.g, z) * 1.3);
  c += E * pow(sat(dot(n, normalize(V + L))), 24.) * 1.6 + vec3f(.3, .6, .7) * pow(1. - sat(dot(n, V)), 3.) * .25 * vv.g;
  c += alb * E * caus2(i.wp, length(i.wp - g.cam.xyz)) * .4;
  return fin(fog(c, i.wp, z));
}
@vertex fn vsJelly(i: VI) -> VO {
  var o: VO; let t = g.cam.w; let k = i.b.x; let sz = i.a.w;
  let P = i.a.xyz + vec3f(sin(t * .05 + k * 20.) * 5. + sin(t * .13 + k * 7.) * 1.5, sin(t * .5 + k * 9.) * 1.4, cos(t * .045 + k * 13.) * 5. + cos(t * .11 + k * 5.));
  let au = i.n.w;
  let u = min(au, .5) * 2.; let tn = max(au - .5, 0.) * 2.;
  let pu = sin(t * 1.3 + k * 17.);            // the bell contracts (pu > 0) and relaxes
  let rf = 1. + .17 * pu * (.25 + .75 * u);
  var lp = vec3f(i.p.x * rf, i.p.y * (1. - .12 * pu * (1. - u)), i.p.z * rf);
  // tentacles and arms trail and ripple
  let ph = t * 1.1 + k * 5. - lp.y * 2.4;
  lp = vec3f(lp.x + sin(ph) * .16 * tn * tn, lp.y + .05 * pu * tn, lp.z + cos(ph * .9 + 1.3) * .16 * tn * tn);
  let yw = k * 6.3 + t * .08; let cs = cos(yw); let sn = sin(yw);
  let rl = vec3f(cs * lp.x - sn * lp.z, lp.y, sn * lp.x + cs * lp.z);
  let w = P + rl * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w;
  o.n = vec3f(cs * i.n.x - sn * i.n.z, i.n.y, sn * i.n.x + cs * i.n.z);
  o.op = vec3f(au, i.p.x, i.p.z); o.sd = k; o.lt = shadow1(w);
  return o;
}
@fragment fn fsJelly(i: VO) -> @location(0) vec4f {
  var n = normalize(i.n); let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  if (dot(n, V) < 0.) { n = -n; }
  let z = zone(i.wp); let vv = vol(i.wp); let t = g.cam.w;
  let au = i.op.x; let isT = step(.5001, au); let u = min(au, .5) * 2.;
  let fr = pow(1. - sat(dot(n, V)), 2.5);
  let an = atan2(i.op.z, i.op.y + 1e-4);
  let canal = ss(.16, .0, abs(fract(an * 1.2732 + i.sd * 3.) - .5) - .3) * (1. - u * .5) * (1. - isT);   // 8 radial canals
  let gon = ss(.55, .2, length(vec2f(i.op.y, i.op.z))) * (1. - isT) * ss(.2, .6, 1. - u);                // the pale gonads
  var alb = mix(vec3f(.62, .56, .96), vec3f(.95, .5, .8), u * (1. - isT));
  alb = mix(alb, vec3f(.95, .75, .9), isT * .6);
  let E = sunE(i.wp.y, z) * i.lt;
  var c = alb * (E * (.2 + .5 * sat(dot(n, L))) + amb(i.wp, n, vv.g, z) * 1.1);
  c += alb * E * pow(sat(dot(-V, L)), 3.) * 1.2;                                                          // sunlight shining through
  c += vec3f(.9, .6, 1.) * (canal * .25 + gon * .35) * (E * .5 + .12);
  c += vec3f(.45, .35, .95) * ss(-12., -36., i.wp.y) * (.12 + .5 * fr + .35 * canal + .3 * isT * (.5 + .5 * sin(t * 2. + i.op.y * 40.)));
  c += vec3f(.5, .7, .9) * fr * .3 * vv.g;
  let a = clamp(mix(.24 + .5 * fr + canal * .2 + gon * .25, .55, isT), 0., .9);
  let f = min(max(fog(c, i.wp, z), vec3f(0.)), vec3f(30.));
  return vec4f(f * a, a);
}
@vertex fn vsShark(i: VI) -> VO {
  var o: VO;
  let t = g.cam.w; let R = i.a.w; let sz = i.b.z;
  let ta = t * i.b.y + i.b.x;
  let P = i.a.xyz + vec3f(R * cos(ta), 1.6 * sin(1.5 * ta + i.b.w * 6.), R * .8 * sin(ta));
  let T = normalize(vec3f(-R * sin(ta), 2.4 * cos(1.5 * ta + i.b.w * 6.), R * .8 * cos(ta))) * sign(i.b.y);
  var S = normalize(cross(vec3f(0., 1., 0.), T)); var Up = cross(T, S);
  let bank = -.1 * sign(i.b.y);
  let S2 = S * cos(bank) + Up * sin(bank); Up = Up * cos(bank) - S * sin(bank); S = S2;
  var l = i.p;
  // swimming: a lateral wave runs from head to tail, small at the head and growing towards the tail
  let q = clamp(.62 - l.z * .5, 0., 1.5); let amp = .015 + .15 * q * q;
  let ph = t * 2.3 + i.b.w * 40. - l.z * 2.6;
  l.x += amp * sin(ph);
  l.y += .012 * sin(t * .9 + i.b.w * 20.) * max(abs(i.p.x) - .15, 0.) * 4.; // pectorals flex gently
  let dx = -.15 * q * sin(ph) - 2.6 * amp * cos(ph); // d(l.x)/d(l.z), for the normals
  let th = atan(dx);
  let nl = vec3f(i.n.x * cos(th) + i.n.z * sin(th), i.n.y, -i.n.x * sin(th) + i.n.z * cos(th));
  let w = P + (S * l.x + Up * l.y + T * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = S * nl.x + Up * nl.y + T * nl.z; o.op = i.p; o.sd = i.b.w;
  o.lt = i.n.w; // shark: mouth / gill depth (0..1), -1 on teeth
  return o;
}
fn sharkShade(i: VO, pup: bool) -> vec4f {
  let dist = length(i.wp - g.cam.xyz);
  let ca = caus(i.wp, dist);
  let tx = textureSample(tD, sR, i.op.xz * 1.3 + i.sd);
  let ty = textureSample(tD, sR, i.op.zy * 3.1 + i.sd * 2.);
  let V = normalize(g.cam.xyz - i.wp);
  var nn = normalize(i.n); if (dot(nn, V) < 0.) { nn = -nn; }
  let n = normalize(nn + (vec3f(tx.r, ty.g, tx.g) - vec3f(.5)) * .22); let L = g.sun.xyz;
  let z = zone(i.wp); let vv = vol(i.wp);
  let p = i.op; let ax = abs(p.x);
  // countershading: slate grey above, white below, with a ragged boundary that dips towards the tail
  let edge = .12 + .25 * (tx.a - .5) + .12 * sin(p.z * 9. + ty.b * 3.) - .15 * ss(-.3, -.9, p.z);
  let top = ss(edge - .12, edge + .12, nn.y + (ty.a - .5) * .15);
  // (blacktip reef shark: brownish grey above, white below, a pale stripe along the flank)
  let back = select(mix(vec3f(.16, .185, .21), vec3f(.30, .33, .35), tx.b * .7 + ty.r * .3), mix(vec3f(.24, .22, .185), vec3f(.37, .34, .29), tx.b * .7 + ty.r * .3), pup);
  let belly = mix(vec3f(.80, .82, .82), vec3f(.62, .65, .68), ty.b * .4);
  var alb = mix(belly, back, top);
  // fins: pale undersides with dark tips and trailing edges
  // (the blacktip reef sharks: the first dorsal's tip jet black over a white band, black tips on the other fins too)
  let tipD = select(max(ss(.42, .56, p.y) * step(abs(p.z), .5), max(ss(.5, .7, ax) * step(p.y, -.2), ss(-1.15, -1.3, p.z) * .8)), ss(.44, .5, p.y) * step(abs(p.z), .5), pup);
  alb = mix(alb, select(vec3f(.05, .055, .07), vec3f(.008, .008, .01), pup), tipD * select(.5 + .5 * ss(0.2, 0.9, ty.a), 1., pup));
  if (pup) {
    let band = ss(.3, .35, p.y) * (1. - ss(.42, .45, p.y)) * step(abs(p.z), .5);                       // the white band under the black dorsal tip
    alb = mix(alb, vec3f(.9, .9, .88), band);
    let tips = max(ss(.4, .5, ax) * step(p.y, -.1), ss(-1.28, -1.4, p.z));                            // pectoral / pelvic tips, the tail's lobes
    alb = mix(alb, vec3f(.01, .01, .012), tips);
    alb = mix(alb, vec3f(.86, .86, .82), ss(.2, .0, abs(nn.y - .05)) * ss(-.9, -.2, p.z) * ss(.9, .5, p.z) * .35); // the pale flank stripe
  }
  // eyes, the inside of the mouth and gill slits (shaped in the mesh; i.lt says how deep), teeth
  alb *= 1. - .85 * ss(.017, .009, length(vec3f(ax - .126, p.y - .03, p.z - .8)));
  alb = mix(alb, vec3f(.012, .008, .01), sat(i.lt * 1.6) * .97);
  if (i.lt < -.5) { alb = vec3f(.74, .71, .64); }
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .3);
  var c = alb * (E * sat(dot(n, L)) * (.3 + ca) + amb(i.wp, vec3f(n.x, abs(n.y) * .55 + .25, n.z), vv.g, z) * 1.1 + side(i.wp, n, 1., z) * .8);
  c += E * pow(sat(dot(n, normalize(V + L))), 40.) * .4 * (.3 + ca) * (1. - top * .4);
  let sky = amb(i.wp, vec3f(0., 1., 0.), vv.g, z);
  c += alb * sky * ca * .4 * (1. - top) + sky * pow(1. - sat(dot(n, V)), 3.) * .3 * (.12 + .88 * sat(dot(alb, vec3f(.33)) * 2.5)); // (the rim light must not lift black parts)
  return fin(fog(c, i.wp, z));
}
@fragment fn fsShark(i: VO) -> @location(0) vec4f { return sharkShade(i, false); }
@fragment fn fsPup(i: VO) -> @location(0) vec4f { return sharkShade(i, true); }
// blacktip reef sharks that swim along the sea floor: the CPU steers them, an instance is x, y, z, yaw | pitch, size, tail phase,
// turn rate, plus four sideways offsets (metres) of the body at 0.4, 0.8, 1.2 and 1.6 body lengths behind the middle: the body
// follows the trail the head left, so a turn bends it in an S: nose first, the rest after
struct VP { @location(0) p: vec3f, @location(1) n: vec4f, @location(2) a: vec4f, @location(3) b: vec4f, @location(4) c: vec4f };
fn latAt(u: f32, c: vec4f) -> f32 { // sideways offset at u body lengths behind the middle (a smooth curve through the four stations)
  if (u <= 0.) { return 0.; }
  if (u >= 1.6) { return c.w; }
  let v = array<f32, 6>(0., 0., c.x, c.y, c.z, c.w);
  let s = u / .4; let k = i32(floor(s)); let t = s - f32(k);
  let p0 = v[k]; let p1 = v[k + 1]; let p2 = v[k + 2]; let p3 = v[min(k + 3, 5)];
  return .5 * (2. * p1 + (p2 - p0) * t + (2. * p0 - 5. * p1 + 4. * p2 - p3) * t * t + (3. * p1 - p0 - 3. * p2 + p3) * t * t * t);
}
@vertex fn vsPup(i: VP) -> VO {
  var o: VO;
  let sz = i.b.y; let cy = cos(i.a.w); let sy = sin(i.a.w); let cp = cos(i.b.x); let sp = sin(i.b.x);
  let T = vec3f(sy * cp, sp, cy * cp); var S = vec3f(cy, 0., -sy); var Up = vec3f(-sy * sp, cp, -cy * sp);
  let bank = -clamp(i.b.w, -1., 1.) * .15;
  let S2 = S * cos(bank) + Up * sin(bank); Up = Up * cos(bank) - S * sin(bank); S = S2;
  var l = i.p;
  let q = clamp(.62 - l.z * .5, 0., 1.5); let amp = .006 + .04 * q * q; // a slight tail beat, small even at the tip
  let ph = i.b.z - l.z * 2.;
  l.x += amp * sin(ph);
  let lat = latAt(-l.z, i.c) / sz;                     // the body bends along the path the head took
  l.x += lat;
  let dlat = (latAt(-(l.z + .03), i.c) - latAt(-(l.z - .03), i.c)) / (.06 * sz);
  let dx = -.04 * q * sin(ph) - 2. * amp * cos(ph) + dlat;
  let th = atan(dx);
  let nl = vec3f(i.n.x * cos(th) + i.n.z * sin(th), i.n.y, -i.n.x * sin(th) + i.n.z * cos(th));
  let w = i.a.xyz + (S * l.x + Up * l.y + T * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = S * nl.x + Up * nl.y + T * nl.z; o.op = i.p; o.sd = .37;
  o.lt = i.n.w;
  return o;
}
// nurse sharks asleep on the sea floor: an instance is x, y, z, yaw | pitch, size, seed, tail bend. Almost still: the body
// breathes (the head region swells a little, slowly), the paddle fins ripple at their edges, the tail drifts
struct VN { @location(0) p: vec3f, @location(1) n: vec4f, @location(2) a: vec4f, @location(3) b: vec4f, @location(4) c: vec4f, @location(5) d: vec4f };
const NZK = array<f32, 8>(1.12, .75, .3, -.15, -.6, -1.1, -1.6, -2.2);
// how far the ground is above / below the straight rest pose at body position z (the eight values stored with each shark)
fn nurseOff(z: f32, c: vec4f, d: vec4f) -> f32 {
  let v = array<f32, 8>(c.x, c.y, c.z, c.w, d.x, d.y, d.z, d.w);
  if (z >= NZK[0]) { return v[0]; }
  for (var k = 0; k < 7; k++) { if (z >= NZK[k + 1]) { let t = (NZK[k] - z) / (NZK[k] - NZK[k + 1]); return mix(v[k], v[k + 1], t * t * (3. - 2. * t)); } }
  return v[7];
}
@vertex fn vsNurse(i: VN) -> VO {
  var o: VO;
  let t = g.cam.w; let sz = i.b.y; let sd = i.b.z; let ph = sd * 40.; let A = i.b.w;
  let cy = cos(i.a.w); let sy = sin(i.a.w); let cp = cos(i.b.x); let sp = sin(i.b.x);
  let T = vec3f(sy * cp, sp, cy * cp); let S = vec3f(cy, 0., -sy); let Up = vec3f(-sy * sp, cp, -cy * sp);
  var l = i.p;
  l.y += nurseOff(l.z, i.c, i.d) / sz; // lie on the ground along the whole body
  // the sinuous rest pose: the whole body bends in an S (same curve the placement and the collision use)
  let z0 = l.z; let bend = A * sin((1. - z0) * 1.55) * (.15 + .85 * ss(.9, -.4, z0));
  let z1 = z0 + .02; let z2 = z0 - .02;
  let dbend = (A * sin((1. - z1) * 1.55) * (.15 + .85 * ss(.9, -.4, z1)) - A * sin((1. - z2) * 1.55) * (.15 + .85 * ss(.9, -.4, z2))) / .04;
  l.x += bend;
  // gentle life: the pectoral and pelvic fins flap slowly, the dorsals and the tail sway, the head swells as it breathes
  let pec = ss(.18, .32, abs(l.x - bend)) * step(-.15, l.z) * step(l.z, .62) * step(l.y, -.06);
  l.y += sin(t * .95 + ph + sign(l.x - bend) * .7) * .17 * max(abs(l.x - bend) - .17, 0.) * pec;
  let pel = ss(.1, .2, abs(l.x - bend)) * step(-.7, l.z) * step(l.z, -.3) * step(l.y, -.05);
  l.y += sin(t * 1.1 + ph + 2. + sign(l.x - bend) * .7) * .14 * max(abs(l.x - bend) - .1, 0.) * pel;
  l.x += sin(t * .8 + ph) * .022 * ss(.1, .4, l.y);
  let tl = ss(-1.1, -2.3, l.z);
  l.x += sin(t * .55 + ph) * .1 * tl * tl; l.y += sin(t * .7 + ph + 1.) * .015 * tl;
  let br = .5 + .5 * sin(t * 1.1 + ph);
  let hd = ss(.2, .75, l.z) * ss(1., .8, l.z) * (1. - pec);
  l.y *= 1. + .02 * br * hd;
  let th = atan(dbend);
  let nl = vec3f(i.n.x * cos(th) + i.n.z * sin(th), i.n.y, -i.n.x * sin(th) + i.n.z * cos(th));
  let w = i.a.xyz + (S * l.x + Up * l.y + T * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = S * nl.x + Up * nl.y + T * nl.z; o.op = i.p; o.sd = sd;
  o.lt = i.n.w;
  return o;
}
fn hn3(p: vec3f) -> vec3f { var q = fract(p * vec3f(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yxx) * q.zyx); }
// irregular dark blotches: jittered 3-D cells, each holding a soft round spot with its own size (dens = share of cells that have one)
fn spots3(p: vec3f, sc: f32, dens: f32, rmin: f32, rmax: f32) -> f32 {
  let q = p * sc; let id = floor(q); let f = fract(q) - .5; var m = 0.;
  for (var x = -1; x <= 1; x++) { for (var y = -1; y <= 1; y++) { for (var z = -1; z <= 1; z++) {
    let o = vec3f(f32(x), f32(y), f32(z)); let h = hn3(id + o);
    if (h.x < dens) { let r = mix(rmin, rmax, h.z); m = max(m, ss(r, r * .55, length(f - o - (h.yzx - .5) * .7))); }
  } } }
  return m;
}
@fragment fn fsNurse(i: VO) -> @location(0) vec4f {
  let dist = length(i.wp - g.cam.xyz);
  let ca = caus(i.wp, dist);
  let p = i.op;
  let side_ = abs(normalize(i.n).x) > .6; // fins and flanks face sideways: map the skin from the side there
  let tx = textureSample(tD, sR, select(p.xz, p.zy, side_) * 1.9 + i.sd);
  let ty = textureSample(tD, sR, p.zy * 4.3 + i.sd * 3.);
  let V = normalize(g.cam.xyz - i.wp);
  var nn = normalize(i.n); if (dot(nn, V) < 0.) { nn = -nn; }
  let n = normalize(nn + (vec3f(tx.r, ty.g, tx.g) - vec3f(.5)) * .16); let L = g.sun.xyz;
  let z = zone(i.wp); let vv = vol(i.wp);
  // tawny ochre skin, paler underneath, blotched with dark brown spots (big ones on the back and flanks, fine freckles all over)
  let top = ss(-.25, .35, normalize(i.n).y + (ty.a - .5) * .25);
  let sp = i.sd * 17.;
  let big = spots3(p + sp, 5., .62, .3, .46); let fine = spots3(p + sp + 3., 17., .6, .26, .42);
  var alb = mix(vec3f(.60, .47, .27), mix(vec3f(.33, .20, .06), vec3f(.43, .27, .09), tx.b), top);
  alb = mix(alb, vec3f(.15, .075, .03), big * .8 * mix(.3, 1., top));
  alb = mix(alb, vec3f(.18, .09, .035), fine * .7 * mix(.5, 1., top));
  alb *= .86 + .28 * ty.b;
  alb *= vec3f(1. + 2.2 * (1. - exp(-.028 * max(-i.wp.y, 0.))), 1., .85);                              // water has eaten the reds by this depth: keep the skin ochre
  let skin = vec3f(.4, .255, .09) * vec3f(1. + 2.2 * (1. - exp(-.028 * max(-i.wp.y, 0.))), 1., .85) * (.86 + .28 * ty.b); // the lid is the same tawny skin
  let eye = step(i.lt, -.5);                                                                       // the eyeballs (aux -1): dark, wet and glossy, with a paler ring
  // blinking: every 5-11 s (each shark on its own beat) the lid rises over the eye and drops again in about half a second,
  // now and then twice in a row
  let per = 5. + 6. * fract(i.sd * 13.7); let bu = fract(g.cam.w / per + fract(i.sd * 7.31));
  let blink = max(sin(3.14159 * clamp(bu / .05, 0., 1.)), sin(3.14159 * clamp((bu - .08) / .045, 0., 1.)) * step(.5, fract(i.sd * 3.9)));
  // pale eyeball with a golden iris and a dark pupil looking out and a little forward, shaded by the brow above it
  let ec = vec3f(select(-.1419, .1419, p.x > 0.), .0404, .965); let eu = normalize(p - ec + vec3f(0., 1e-5, 0.));
  let gz = dot(eu, normalize(vec3f(select(-.85, .85, p.x > 0.), .45, .3)));
  var ecol = vec3f(.9, .87, .78) * (.62 + .38 * ss(-.5, .6, eu.y));
  ecol = mix(ecol, vec3f(.32, .22, .06), ss(.84, .89, gz));
  ecol = mix(ecol, vec3f(.012, .009, .007), ss(.95, .965, gz));
  let lidY = mix(-1.15, 1.15, blink);
  let lid = (1. - ss(lidY - .1, lidY + .1, eu.y)) * step(.001, blink);                              // how much of the eye the lid covers (it rises from below)
  ecol = mix(ecol, skin, lid);
  alb = mix(alb, ecol, eye);
  alb = mix(alb, vec3f(.06, .03, .025), sat(i.lt) * .85);                                                // mouth, gill slits, spiracles
  // resting on the floor: the underside and the creases are in shadow
  let gr = mix(.3, 1., ss(-.085, .02, p.y));
  let nl = normalize(mix(n, normalize(vec3f(n.x * .25, 1., n.z * .25)), lid * eye));
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .3) * gr;
  var c = alb * (E * sat(dot(nl, L)) * (.3 + ca) * .9 + amb(i.wp, vec3f(nl.x, abs(nl.y) * .55 + .25, nl.z), vv.g, z) * .8 * gr + side(i.wp, nl, 1., z) * .5 * gr);
  c += E * pow(sat(dot(n, normalize(V + L))), 22.) * .22 * (.3 + ca) * (1. - top * .3);               // a faint wet sheen
  c += E * pow(sat(dot(n, normalize(V + L))), 120.) * 2.6 * eye * (1. - lid);                           // the glint in each eye (gone while the lid is over it)
  c += alb * amb(i.wp, vec3f(0., 1., 0.), vv.g, z) * ca * .25 * top * gr;
  return fin(fog(c, i.wp, z));
}
// seagulls: an instance is x, y, z, yaw | flying (0 perched .. 1 in the air), size, seed. In the air the wings beat (now and then they
// glide, held out and slightly raised) and the legs tuck in; perched the wings fold back along the body
@vertex fn vsGull(i: VI) -> VO {
  var o: VO;
  let t = g.cam.w; let fly = i.b.x; let sz = i.b.y; let sd = i.b.z;
  var l = i.p; let u = i.n.w; let au = abs(u);
  let wing = step(.02, au); let pf = 1. - fly; let leg = step(i.p.y, -.2);
  let beat = mix(.14, 1., ss(-.25, .45, sin(t * .45 + sd * 30.)));
  let ph = t * 8.5 + sd * 40.;
  l.y += wing * fly * (beat * (.5 * au * au * sin(ph) + .05 * sin(ph - 1.)) + .16 * sin(au * 2.6) - .13 * au * au * au * (1. - beat * .5));
  l.z -= wing * fly * beat * .04 * au * (1. + sin(ph));
  l.x = mix(l.x, sign(l.x) * (.16 + (abs(l.x) - .1) * .06), wing * pf);
  l.z -= wing * pf * au * .52; l.y += wing * pf * (.075 - .11 * au);
  l.y = mix(l.y, -.12 + (l.y + .12) * .18, leg * fly);
  l.z -= leg * fly * .12;
  let cy = cos(i.a.w); let sy = sin(i.a.w);
  let rl = vec3f(l.x * cy + l.z * sy, l.y, -l.x * sy + l.z * cy) * sz;
  let w = i.a.xyz + rl;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = vec3f(i.n.x * cy + i.n.z * sy, i.n.y, -i.n.x * sy + i.n.z * cy); o.op = i.p; o.sd = sd;
  o.lt = 1.;
  return o;
}
@fragment fn fsGull(i: VO) -> @location(0) vec4f {
  let V = normalize(g.cam.xyz - i.wp); var nn = normalize(i.n); if (dot(nn, V) < 0.) { nn = -nn; }
  let L = g.sun.xyz; let z = zone(i.wp); let vv = vol(i.wp);
  let p = i.op; let ax = abs(p.x);
  let tx = textureSample(tD, sR, p.xz * 2.3 + i.sd);
  let top = ss(-.15, .35, nn.y);
  var alb = vec3f(.93, .94, .94);
  let mant = max(ss(.12, .2, ax), ss(.4, .3, p.z) * ss(.0, .06, p.y)) * top;
  alb = mix(alb, vec3f(.55, .59, .64) * (.88 + .24 * tx.r), mant * .92);
  alb = mix(alb, vec3f(.03, .03, .035), ss(.78, .9, ax) * ss(.1, -.1, p.z + tx.g * .15 - .05) * .96);
  alb = mix(alb, vec3f(.95, .72, .1), ss(.76, .79, p.z) * (1. - .45 * ss(.86, .9, p.z)));
  alb = mix(alb, vec3f(.9, .62, .5), step(p.y, -.2));
  alb *= 1. - .95 * ss(.026, .013, length(vec3f(ax - .072, p.y - .088, p.z - .64)));
  let E = sunE(i.wp.y, z) * shadow4(i.wp + nn * .3);
  let thin = step(.13, ax);
  var c = alb * (E * (sat(dot(nn, L)) + thin * .4 * sat(-dot(nn, L))) + mix(amb(i.wp, vec3f(nn.x, abs(nn.y) * .55 + .25, nn.z), vv.g, z) * 1.1 + side(i.wp, nn, 1., z) * .5, vec3f(.62, .68, .78) * (.34 + .66 * (nn.y * .5 + .5)), ss(-.5, .6, i.wp.y)));
  c += E * pow(sat(dot(nn, normalize(V + L))), 30.) * .12;
  return fin(fog(c, i.wp, z));
}
// the diver: an instance is x, y, z, yaw | pitch (nose up), size, seed, suit (0 black and yellow, 1 pink; the pink diver kicks more slowly). A skeleton of bones (the vertex's aux, in twentieths: see meshDiver),
// each turned about its joint, the outer joints first: a flutter kick (hips, knees, ankles, the legs in turn), the arms sculling gently
// at the shoulders and elbows, the head nodding and looking about
struct PN { p: vec3f, n: vec3f };
fn rxp(q: PN, c: vec3f, a: f32) -> PN { let s = sin(a); let k = cos(a); let d = q.p - c; return PN(c + vec3f(d.x, d.y * k - d.z * s, d.y * s + d.z * k), vec3f(q.n.x, q.n.y * k - q.n.z * s, q.n.y * s + q.n.z * k)); }
fn ryp(q: PN, c: vec3f, a: f32) -> PN { let s = sin(a); let k = cos(a); let d = q.p - c; return PN(c + vec3f(d.x * k + d.z * s, d.y, -d.x * s + d.z * k), vec3f(q.n.x * k + q.n.z * s, q.n.y, -q.n.x * s + q.n.z * k)); }
@vertex fn vsDiver(i: VI) -> VO {
  var o: VO;
  let t = g.cam.w; let sz = i.b.y; let sd = i.b.z;
  var q = PN(i.p, i.n.xyz);
  let b = i32(round(i.n.w * 20.));
  let ph = t * (4.2 - 1.4 * i.b.w) + sd * 20.;
  if (b >= 12 && b <= 17) {
    let sg = select(-1., 1., b >= 15); let lb = b - select(12, 15, b >= 15); let off = select(0., 3.14159, sg > 0.);
    if (lb == 2) { q = rxp(q, vec3f(sg * .09, -.03, -.9), -.14 * sin(ph + off + .6)); }
    if (lb >= 1) { q = rxp(q, vec3f(sg * .09, -.015, -.47), .06 + .3 * max(0., sin(ph + off + 1.))); }
    q = rxp(q, vec3f(sg * .09, 0., -.02), .15 * sin(ph + off));
  } else if (b >= 6 && b <= 11) {
    let sg = select(-1., 1., b >= 9); let ab = b - select(6, 9, b >= 9); let off = select(0., 1.7, sg > 0.);
    if (ab >= 1) { q = rxp(q, vec3f(sg * .25, -.05, .26), .14 * sin(t * 1.1 + off + sd * 5.)); }
    q = rxp(q, vec3f(sg * .225, -.01, .52), .05 * sin(t * .9 + off + sd * 3.));
  } else if (b == 2 || b == 3 || b == 18) {
    q = rxp(q, vec3f(0., .04, .62), .08 * sin(t * .5 + sd * 4.));
    q = ryp(q, vec3f(0., .04, .62), .4 * sin(t * .35 + sd * 7.));
  }
  let sp = sin(i.b.x); let cp = cos(i.b.x);
  let l = vec3f(q.p.x, q.p.y * cp + q.p.z * sp, q.p.z * cp - q.p.y * sp);
  let nn = vec3f(q.n.x, q.n.y * cp + q.n.z * sp, q.n.z * cp - q.n.y * sp);
  let cy = cos(i.a.w); let sy = sin(i.a.w);
  let w = i.a.xyz + vec3f(l.x * cy + l.z * sy, l.y, -l.x * sy + l.z * cy) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = vec3f(nn.x * cy + nn.z * sy, nn.y, -nn.x * sy + nn.z * cy); o.op = i.p; o.sd = i.b.w; o.lt = i.n.w;
  return o;
}
@fragment fn fsDiver(i: VO) -> @location(0) vec4f {
  let V = normalize(g.cam.xyz - i.wp); var nn = normalize(i.n); if (dot(nn, V) < 0.) { nn = -nn; }
  let L = g.sun.xyz; let z = zone(i.wp); let vv = vol(i.wp);
  let p = i.op; let b = i32(round(i.lt * 20.));
  let pk = step(.5, i.sd); let yel = mix(vec3f(.95, .72, .06), vec3f(.93, .93, .95), pk);     // the accent colour: yellow, or white on the pink suit
  var alb = mix(vec3f(.025, .03, .05), vec3f(1., .2, .5), pk); var sh = .25; var spw = 40.;                                          // wetsuit
  if (b == 1) { alb = mix(yel, vec3f(.06, .08, .14), pk); sh = .3; }                                                                     // vest
  else if (b == 2) { alb = mix(alb, vec3f(.72, .5, .4), ss(.82, .85, p.z)); }                             // hood, the face showing
  else if (b == 3) { alb = vec3f(.01, .02, .03); sh = 2.2; spw = 220.; }                                  // mask glass
  else if (b == 4) { alb = mix(vec3f(.58, .62, .64), vec3f(.04, .04, .045), max(max(ss(.035, .02, abs(p.z - .1)), ss(.035, .02, abs(p.z - .32))), ss(.44, .48, p.z))); sh = .6; spw = 90.; }  // silver tanks, a band and the valve end
  else if (b == 5 || b == 18) { alb = vec3f(.05, .05, .055); sh = .5; spw = 60.; }                        // hoses, mask frame, mouthpiece
  else if (b == 8 || b == 11) { alb = vec3f(.7, .48, .38); sh = .15; }                                    // hands
  else if (b == 6 || b == 9) { alb = mix(alb, yel, ss(.012, .0, abs(p.z - .39) - .018)); }                // a stripe round each upper arm
  else if (b >= 12 && b <= 16 && b != 14) { alb = mix(alb, yel, ss(.058, .068, select(-1., 1., b >= 15) * (p.x - select(-.09, .09, b >= 15)))); } // a stripe down the outside of each leg
  else if (b == 14 || b == 17) { alb = mix(yel, vec3f(.9, .3, .55), pk); sh = .3; }                                                    // fins
  let E = sunE(i.wp.y, z) * shadow4(i.wp + nn * .3);
  var c = alb * (E * sat(dot(nn, L)) * .9 + amb(i.wp, vec3f(nn.x, abs(nn.y) * .55 + .25, nn.z), vv.g, z) * 1.1 + side(i.wp, nn, 1., z) * .5);
  c += E * pow(sat(dot(nn, normalize(V + L))), spw) * sh + pk * alb * .12;                            // (the pink suit glows a little, so it stays pink where the water has eaten the red)
  return fin(fog(c, i.wp, z));
}
@vertex fn vsManta(i: VI) -> VO {
  var o: VO;
  let t = g.cam.w; let R = i.a.w; let sz = i.b.z;
  let ta = t * i.b.y + i.b.x;
  let P = i.a.xyz + vec3f(R * cos(ta), 2.5 * sin(2. * ta + i.b.w), R * .75 * sin(ta));
  let T = normalize(vec3f(-R * sin(ta), 5. * cos(2. * ta + i.b.w) * 1., R * .75 * cos(ta))) * sign(i.b.y);
  var S = normalize(cross(vec3f(0., 1., 0.), T)); var Up = cross(T, S);
  let bank = -.28 * sign(i.b.y);
  let S2 = S * cos(bank) + Up * sin(bank); Up = Up * cos(bank) - S * sin(bank); S = S2;
  let u = i.n.w; let au = abs(u);
  let fp = t * 1.25 + i.b.w * 5. - au * 1.2;
  let amp = .36 * pow(au, 1.6);
  var l = i.p;
  l.y += amp * sin(fp) - .1 * sin(t * 1.25 + i.b.w * 5.);
  let tail = ss(-.5, -1.9, l.z) * step(au, .001);
  l.x += tail * sin(t * .8 + l.z * 2.) * .12;
  let sl = (.576 * pow(au, .6) * sin(fp) - .43 * pow(au, 1.6) * cos(fp)) * sign(u);
  let ln = normalize(vec3f(i.n.x - sl * i.n.y, i.n.y + sl * i.n.x, i.n.z));
  let w = P + (S * l.x + Up * l.y + T * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = S * ln.x + Up * ln.y + T * ln.z; o.op = i.p; o.sd = i.b.w;
  o.lt = 1.;
  return o;
}
@fragment fn fsManta(i: VO) -> @location(0) vec4f {
  let dist = length(i.wp - g.cam.xyz);
  let ca = caus(i.wp, dist);
  let tx = textureSample(tD, sR, i.op.xz * .9 + i.sd);
  let n = normalize(i.n + (vec3f(tx.r, 0., tx.g) - vec3f(.5, 0., .5)) * .5); let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  let z = zone(i.wp); let vv = vol(i.wp);
  let top = ss(-.2, .25, normalize(i.n).y);
  let au = abs(i.op.x);
  let gill = ss(.25, .0, abs(au - .13) * 8.) * ss(.04, .12, i.op.z) * ss(.34, .26, i.op.z) * ss(.2, .8, sin(i.op.z * 110.));
  var belly = vec3f(.13, .17, .21) * (.6 + .6 * tx.b) * (1. - .7 * gill);
  belly = mix(belly, vec3f(.05, .08, .11), sat(ss(.45, .9, au + tx.a * .35) + ss(-.1, -.4, i.op.z + tx.b * .2) * .7));
  var back = vec3f(.04, .065, .10) + vec3f(.10, .16, .2) * ss(.5, .75, tx.a);
  back = mix(back, vec3f(.36, .46, .52), ss(.25, .0, abs(au - .26) * 3.5 + abs(i.op.z - .12) * 5.) * .8);
  var alb = mix(belly, back, top);
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .3);
  let ndv = sat(dot(n, V));
  let ir = .5 + .5 * cos(TAU * (vec3f(0., .33, .67) + ndv * 1.1 + tx.a * 1.5 + .55));
  let fillN = vec3f(n.x, abs(n.y) * .55 + .25, n.z);
  var c = alb * (E * sat(dot(n, L)) * (.3 + ca) + amb(i.wp, fillN, vv.g, z) * 1.1 + side(i.wp, n, 1., z) * .8);
  c += ir * vec3f(.35, .16, .6) * (.07 + .22 * tx.b) * (.4 + E.g * .2 * ca.g) * (1. - top * .3);
  c += E * pow(sat(dot(n, normalize(V + L))), 30.) * .5 * (.3 + ca);
  let sky = amb(i.wp, vec3f(0., 1., 0.), vv.g, z);
  c += alb * sky * ca * .45 * (1. - top) + sky * pow(1. - ndv, 3.) * .35;
  return fin(fog(c, i.wp, z));
}
`;
