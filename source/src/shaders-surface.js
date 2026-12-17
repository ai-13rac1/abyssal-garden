// WGSL: the water surface seen from below, and the sprites (bubbles, drifting particles)
// (part of one script: the files are joined in the order of FILES in build.mjs)

// ---------------------------------------------------------------- water surface seen from below
const W_SURF = S_B + /*wgsl*/`
struct VO { @builtin(position) cp: vec4f, @location(0) wp: vec3f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> VO {
  var o: VO;
  let p = vec2f(f32(i & 1u), f32(i >> 1u)) * 2. - 1.;
  o.wp = vec3f(g.cam.x + p.x * 900., 0., g.cam.z + p.y * 900.);
  o.cp = g.vp * vec4f(o.wp, 1.);
  return o;
}
fn h21(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453); }
fn vn2(p: vec2f) -> f32 {
  let i = floor(p); let f = fract(p); let u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2f(1., 0.)), u.x), mix(h21(i + vec2f(0., 1.)), h21(i + vec2f(1., 1.)), u.x), u.y);
}
fn fbm2(p: vec2f) -> f32 { var a = .5; var s = 0.; var q = p; for (var i = 0; i < 5; i++) { s += a * vn2(q); q = q * 2.03 + vec2f(17.1, 5.3); a *= .5; } return s; }
const SKYH = vec3f(.85, 1.2, 1.7);
// the sky seen from above the water: a haze-to-blue gradient, drifting clouds, the sun
fn skyCol(rd: vec3f) -> vec3f {
  let y = max(rd.y, 0.);
  var c = mix(SKYH, vec3f(.10, .42, 1.25), pow(sat(y * 1.1), .55));
  let mu = max(dot(rd, g.sun.xyz), 0.);
  let uv = rd.xz / (y + .14) * .6 + vec2f(g.cam.w * .004, g.cam.w * .0015);
  let cl = ss(.5, .74, fbm2(uv * 1.1)) * ss(.0, .2, y);
  let cc = vec3f(1.65, 1.68, 1.75) * (.7 + .5 * pow(mu, 3.)) - vec3f(.0, .06, .18) * (1. - ss(.5, .74, fbm2(uv * 1.1 + .15)));
  c = mix(c, cc, cl * .88);
  c += SUNC * (pow(mu, 6.) * .16 + pow(mu, 90.) * .9 + ss(.99955, .99986, mu) * 30.) * (1. - cl * .85);
  let nk = g.rot.z;
  let sq = floor(rd * 420.); let hh = fract(sin(dot(sq, vec3f(12.9898, 78.233, 37.719))) * 43758.5453);
  let st = ss(.9972, .9996, hh) * (.55 + .45 * sin(g.cam.w * 2. + hh * 90.)) * ss(.0, .25, rd.y);
  c = mix(c, c * vec3f(.05, .06, .17) + vec3f(.012, .02, .06) + vec3f(1., .95, .85) * st * 2.2, nk);
  return c;
}
// from far above: black sky, stars, and the Earth as a sphere (radius 6371 km) with ocean, land, clouds, a terminator and a thin atmosphere
fn spaceCol(rd: vec3f) -> vec3f {
  let h = g.cam.y * .001; let R = 6371.; let L = g.sun.xyz;
  let sq = floor(rd * 520.); let hh = fract(sin(dot(sq, vec3f(12.9898, 78.233, 37.719))) * 43758.5453);
  var c = vec3f(1., .95, .88) * ss(.9955, .9995, hh) * 1.8 + vec3f(.004, .006, .014);
  let mu = max(dot(rd, L), 0.);
  c += SUNC * (pow(mu, 400.) * 6. + pow(mu, 30.) * .03);
  let ro = h + R; let b = ro * rd.y; let disc = b * b - (h * h + 2. * h * R);
  let cl = ro * ro - b * b;
  if (disc > 0. && b < 0.) {
    let t = -b - sqrt(disc);
    let n = normalize(vec3f(rd.x * t, h + rd.y * t + R, rd.z * t));
    let q = n.xz * 2.6 + vec2f(n.y * 1.7, n.y * .6);
    let lm = ss(.5, .6, fbm2(q * 1.5 + 3.));
    var col = mix(vec3f(.02, .11, .3), vec3f(.05, .3, .55), pow(1. - max(dot(n, -rd), 0.), 2.) * .5);
    col = mix(col, mix(vec3f(.1, .22, .08), vec3f(.5, .4, .24), fbm2(q * 5.)), lm);
    let cd = ss(.5, .76, fbm2(q * 3.6 + vec2f(g.cam.w * .003, 0.)));
    col = mix(col, vec3f(.95), cd * .85);
    let nl = dot(n, L); let day = ss(-.12, .3, nl);
    let sp = pow(max(dot(reflect(rd, n), L), 0.), 90.) * (1. - lm) * (1. - cd);
    var e = col * (.012 + 1.5 * day) + vec3f(1., .95, .85) * sp * 2.5;
    let fr = pow(1. - max(dot(n, -rd), 0.), 3.5);
    e += vec3f(.28, .55, 1.2) * fr * 1.6 * (day * .9 + .08);
    return e;
  }
  let ac = sqrt(max(cl, 0.)) - R;
  if (b < 0. && ac < 400.) { c += vec3f(.22, .5, 1.1) * exp(-max(ac, 0.) / 38.) * (.14 + .8 * ss(-.2, .5, dot(normalize(vec3f(rd.x, 0., rd.z)), vec3f(L.x, 0., L.z) / max(length(L.xz), .01)))); }
  return c;
}
@fragment fn fs(i: VO) -> @location(0) vec4f {
  if (g.cam.y > 3000.) { discard; }
  let up = g.cam.y > 0.; let t = g.cam.w;
  let v0 = i.wp - g.cam.xyz; let d = length(v0); let V = v0 / d;
  // where the ray really meets the waves (their height, flattened near the waterline so the camera never sits inside one)
  var p = i.wp; let hs = ss(0., 1.5, abs(g.cam.y));
  if (abs(V.y) > .02) { for (var k = 0; k < 3; k++) { let h = swell(p.xz, t, d).x * hs; p = g.cam.xyz + V * ((h - g.cam.y) / V.y); } }
  let sw = swell(p.xz, t, d);
  let fl = select(ss(260., 60., d), ss(700., 90., d), up);
  // the repeating ripple texture only adds detail seen from the air; from underneath the waves alone shape the surface
  let s = (textureSample(tW, sR, p.xz / 13.).ba + textureSample(tW, sR, p.zx / 4.7 + .2).ba * .7 + textureSample(tW, sR, p.xz / 37. + .6).ba * .8) * fl * select(0., 1., up);
  // from underneath the ripples are close and sharp, and the light through them breaks into bright, crisp patterns
  let fine = vec2f(0.);
  let su = vec2f(-sw.y + (s.x + fine.x) * .5, -sw.z + (s.y + fine.y) * .5); // sideways part of the upward normal
  // whitecaps: foam breaks up on the highest crests
  let foam = ss(.62, .86, sw.w + (fbm2(p.xz * 1.7 + vec2f(t * .15, 0.)) - .5) * .5) * ss(500., 80., d);
  if (up) {
    // seen from the air: a mirror for the sky and a window onto the sea (blended over it), foam, and light glowing
    // through the crests that are lit from behind
    let n = normalize(vec3f(su.x, 1., su.y));
    let ci = sat(dot(-V, n));
    let fr = .02 + .98 * pow(1. - ci, 5.);
    var R = reflect(V, n); R.y = max(R.y, .015);
    let mu = max(dot(R, g.sun.xyz), 0.);
    let glit = (pow(mu, 1400.) * 70. + pow(mu, 160.) * 1.4) * ss(700., 120., d);
    let lit = .25 + .75 * sat(dot(n, g.sun.xyz));
    let sss = vec3f(.04, .38, .34) * pow(sat(dot(V, g.sun.xyz)), 2.) * sat(sw.w * 1.6 - .3) * .5;
    let col = (skyCol(R) + SUNC * glit) * fr * (1. - foam) + vec3f(1.05, 1.1, 1.15) * lit * foam * .9 + sss * (1. - fr);
    return vec4f(col, fr * (1. - foam) + foam * .9) * (1. - ss(25., 120., g.cam.y)); // (from high up the far sea takes over)
  }
  let n = normalize(vec3f(-su.x, -1., -su.y));
  let ci = sat(dot(V, -n));
  let k = 1. - 1.769 * (1. - ci * ci);
  let win = ss(0., .22, k);
  let fr = pow(1. - sqrt(max(k, 0.)), 5.);
  // through the window you see the real sky, squeezed by refraction (the whole horizon fits inside it) and shaken by the waves
  let rr = normalize(refract(V, n, 1.33) + vec3f(0., 1e-4, 0.));
  let sky = skyCol(vec3f(rr.x, max(rr.y, .01), rr.z)) * (1. - fr) * .5;
  let z = zone(p);
  let R = reflect(V, n);
  let refl = fogIn(p, R, 300., z, g.sun.xyz) * 1.15;
  var c = mix(refl, sky, win);
  c = mix(c, vec3f(.55, .8, .9) * (.3 + .7 * win), foam * .5); // foam seen from underneath: bright, bubbly patches
  return vec4f(min(max(fog(c, p, z), vec3f(0.)), vec3f(40.)), 1.);
}
// behind everything: where no terrain is drawn (it stops at ~240 m) the water looks as it does at that distance;
// from the air, upward rays see the sky and downward ones the sea below the surface
fn ah(p: vec2f) -> vec3f { return fract(sin(vec3f(dot(p, vec2f(127.1, 311.7)), dot(p, vec2f(269.5, 183.3)), dot(p, vec2f(419.2, 371.9)))) * 43758.5453); }
// a made-up archipelago on the flat sea: atolls (green core, sand, white surf, turquoise shallows) on a 1.8 km grid, hazed with distance
fn archipelago(q: vec2f, tt: f32, base: vec3f) -> vec3f {
  let cs = 1800.; let ip = floor(q / cs); var res = base;
  for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
    let cell = ip + vec2f(f32(i), f32(j)); let h = ah(cell);
    if (h.z < .5) { continue; }
    let ctr = (cell + .25 + .5 * h.xy) * cs; let rad = 130. + 330. * fract(h.x * 7.13 + h.y * 3.1);
    let nz = fbm2(q * .018 + h.xy * 40.) - .5;
    let d = length(q - ctr) / rad * (1. + .22 * nz);
    var c = mix(res, vec3f(.1, .58, .64), ss(1.35, .85, d) * .85);
    c = mix(c, vec3f(.92, .97, 1.), ss(.12, 0., abs(d - .8)) * .85);
    c = mix(c, vec3f(.86, .78, .58), ss(.66, .54, d));
    c = mix(c, vec3f(.1, .3, .09) * (.8 + .6 * (fbm2(q * .05) - .3)), ss(.46, .32, d));
    res = c;
  } }
  return mix(res, SKYH * .9, 1. - exp(-tt / 26000.));
}
@vertex fn vsB(@builtin(vertex_index) i: u32) -> VO {
  var o: VO;
  let p = vec2f(f32(i & 1u), f32(i >> 1u)) * 2. - 1.;
  o.wp = g.fwd.xyz + g.right.xyz * (p.x * g.right.w) + g.up.xyz * (p.y * g.up.w); // (the ray itself, not a point: the camera is far too high for a position to keep its precision)
  o.cp = vec4f(p, 1e-7, 1.);
  return o;
}
@fragment fn fsB(i: VO) -> @location(0) vec4f {
  let rd = normalize(i.wp);
  if (g.cam.y > 0.) {
    if (g.cam.y > 3000.) {
      let ks = ss(3000., 60000., g.cam.y); var b0: vec3f;
      if (rd.y > -.0045) { b0 = skyCol(rd); } else { let p = g.cam.xyz + rd * (g.cam.y / -rd.y + 200.); b0 = fog(vec3f(0.), p, zone(p)); }
      return fin(mix(b0, spaceCol(rd), ks));
    }
    if (rd.y > -.0045) { return fin(skyCol(rd)); }
    let p = g.cam.xyz + rd * (g.cam.y / -rd.y + 200.);
    var col = fog(vec3f(0.), p, select(g.sun.w * .8, zone(p), max(abs(p.x), abs(p.z)) < 180.)); // (open sea: not the world map's edge texels stretched outwards)
    let hk = ss(25., 120., g.cam.y);
    if (hk > 0.) { // from high up the open sea goes on: far-off atolls, haze and the sun's glitter
      let tt = g.cam.y / -rd.y;
      col = mix(col, archipelago(g.cam.xz + rd.xz * tt, tt, col), hk * ss(700., 1300., tt));
      // our own atoll: an uneven ring of sand, bright shallows and surf around the outside of its rock wall, like the far-off ones
      let q0 = g.cam.xz + rd.xz * tt; let an = atan2(q0.y, q0.x);
      let ed = 7. + 3.2 * sin(3. * an + 1.) + 2.2 * sin(5. * an + 2.) + 1.4 * sin(9. * an) + 0.9 * sin(17. * an + 4.);
      let r0 = length(q0) + 1.6 * ed + 26. * (fbm2(q0 * .017 + 7.) - .5) + 9. * (fbm2(q0 * .09) - .5);
      var cc = mix(col, vec3f(.1, .58, .64), ss(272., 196., r0) * .85 * hk);
      cc = mix(cc, vec3f(.92, .97, 1.), ss(5., 0., abs(r0 - 226.)) * .8 * hk);
      cc = mix(cc, vec3f(.86, .78, .58), ss(226., 212., r0) * hk);
      col = cc;
      col += SUNC * .3 * pow(max(dot(reflect(rd, vec3f(0., 1., 0.)), g.sun.xyz), 0.), 160.) * hk * ss(300., 900., tt);
    }
    return fin(col);
  }
  let p = g.cam.xyz + rd * 240.;
  return fin(fog(vec3f(0.), p, zone(p)));
}
`;

// ---------------------------------------------------------------- sprites: bubbles (alpha) and drifting particles (additive)
const W_SPR = S_B + /*wgsl*/`
struct VO { @builtin(position) cp: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) pr: vec4f, @location(2) wp: vec3f };
fn quad(i: u32) -> vec2f { return vec2f(f32(i & 1u), f32(i >> 1u)) * 2. - 1.; }
@vertex fn vsBub(@builtin(vertex_index) vi: u32, @location(0) a: vec4f, @location(1) b: vec4f) -> VO {
  var o: VO; let q = quad(vi); let t = g.cam.w;
  let life = fract(t * b.y / b.z + b.x);
  let h = life * b.z;
  var p = a.xyz + vec3f(0., h, 0.);
  let wob = b.w * (.3 + h * .035);
  p.x += sin(t * 1.7 + b.x * 50. + h * .6) * wob + sin(h * .13 + b.x * 9.) * b.w * 2.;
  p.z += cos(t * 1.3 + b.x * 33. + h * .5) * wob + cos(h * .11 + b.x * 7.) * b.w * 2.;
  let sz = a.w * (.55 + .7 * life) * ss(0., .03, life) * ss(0., -1.2, p.y);
  let w = p + (g.right.xyz * q.x + g.up.xyz * q.y) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.uv = q; o.wp = p;
  o.pr = vec4f(b.x, sz, shadow1(p), 0.);
  return o;
}
@fragment fn fsBub(i: VO) -> @location(0) vec4f {
  let t = g.cam.w;
  let an = atan2(i.uv.y, i.uv.x + 1e-4);
  let big = ss(.04, .22, i.pr.y);
  let r = length(i.uv) / (.9 + big * .05 * sin(an * 3. + t * 5. + i.pr.x * 40.) + big * .02 * sin(an * 5. - t * 7.));
  let aa = fwidth(r) * 1.5;
  let disc = 1. - ss(1. - aa, 1., r);
  let rim = ss(.55, .98, r);
  let hl = ss(.34, .0, length(i.uv - vec2f(-.36, .42))) + .5 * ss(.2, .0, length(i.uv - vec2f(.4, -.42)));
  let z = zone(i.wp);
  let E = sunE(i.wp.y, z) * (.25 + .75 * i.pr.z);
  let hi = fogIn(i.wp, vec3f(0., 1., 0.), 80., z, g.sun.xyz) * 1.5;
  let lo = fogIn(i.wp, vec3f(0., -1., 0.), 80., z, g.sun.xyz);
  var c = mix(lo, hi, ss(-.5, .8, i.uv.y + rim * .4)) * (.5 + 1.2 * rim) + E * hl * 1.6;
  var al = disc * sat(.03 + rim * rim * rim * .9 + hl);
  let v = i.wp - g.cam.xyz; let d = length(v);
  let T = exp(-SIG.g * d) * ss(1.2, 3., d);
  c = c * T + fogIn(g.cam.xyz, v / d, d, z, g.sun.xyz) * (1. - T);
  al *= mix(.35, 1., T);
  return vec4f(min(max(c * al * dkLit(i.wp), vec3f(0.)), vec3f(20.)), al);
}
@vertex fn vsSnow(@builtin(vertex_index) vi: u32, @location(0) a: vec4f) -> VO {
  var o: VO; let q = quad(vi); let t = g.cam.w;
  let B = 44.;
  var p = a.xyz * B + vec3f(t * .16, t * .04, t * .12) + .5 * vec3f(sin(t * .3 + a.x * 60.), sin(t * .23 + a.y * 50.), cos(t * .27 + a.z * 70.));
  p = g.cam.xyz + (fract((p - g.cam.xyz) / B + .5) - .5) * B;
  let d = length(p - g.cam.xyz);
  let sz = (.012 + .045 * a.w * a.w * a.w);
  let w = p + (g.right.xyz * q.x + g.up.xyz * q.y) * max(sz, d * .0011);
  o.cp = g.vp * vec4f(w, 1.); o.uv = q; o.wp = p;
  let fade = ss(B * .5, B * .32, d) * ss(.6, 2.5, d) * min(1., sz / (d * .0011)) * ss(-.3, -1.5, p.y);
  let tw = .6 + .4 * sin(t * (1. + a.w * 2.) + a.x * 100.);
  o.pr = vec4f(fade * tw, shadow1(p), a.w, d);
  return o;
}
@fragment fn fsSnow(i: VO) -> @location(0) vec4f {
  let r = length(i.uv);
  let m = ss(1., .2, r);
  let z = zone(i.wp);
  let c = (sunE(i.wp.y, z) * i.pr.y * .8 + amb(i.wp, vec3f(0., 1., 0.), 1., z) * .3) * mix(vec3f(1.), vec3f(.7, 1., .9), i.pr.z);
  let bio = step(.78, i.pr.z) * ss(-24., -40., i.wp.y) * (.55 + .45 * sin(g.cam.w * (.8 + i.pr.z) + i.pr.z * 90.));
  let c2 = c * mix(vec3f(1.), vec3f(.15, 1., 1.3), bio) + vec3f(.02, .22, .32) * bio * 6.;
  return vec4f(min(max(c2 * m * m * i.pr.x * exp(-SIG.g * i.pr.w) * dkLit(i.wp), vec3f(0.)), vec3f(8.)), 0.);
}
@vertex fn vsPuff(@builtin(vertex_index) vi: u32, @location(0) a: vec4f, @location(1) b: vec4f) -> VO {
  var o: VO; let q = quad(vi);
  let rot = b.y * 6.283 + g.cam.w * (.12 + .2 * b.y); let cs = cos(rot); let sn = sin(rot);
  let qr = vec2f(q.x * cs - q.y * sn, q.x * sn + q.y * cs);
  let w = a.xyz + (g.right.xyz * qr.x + g.up.xyz * qr.y) * a.w * 1.5;
  o.cp = g.vp * vec4f(w, 1.); o.uv = q; o.wp = a.xyz;
  o.pr = vec4f(b.x, shadow1(a.xyz), b.y, a.w);
  return o;
}
@fragment fn fsPuff(i: VO) -> @location(0) vec4f {
  let r = length(i.uv);
  let an = atan2(i.uv.y, i.uv.x + 1e-4);
  let sd = i.pr.z * 40.;
  let rr = r / (.62 + .13 * sin(an * 3. + sd) + .08 * sin(an * 5. - sd * .43 + g.cam.w * .4) + .05 * sin(an * 9. + sd * .17));
  let z = zone(i.wp);
  let v = i.wp - g.cam.xyz; let d = length(v);
  let al = ss(1., .1, rr) * i.pr.x * ss(.2, 1.3, d);
  let wh = step(1.5, i.pr.z) * step(i.pr.z, 3.); let dk = step(3., i.pr.z) * step(i.pr.z, 4.); let gl = step(4., i.pr.z);
  if (gl > .5) { let tw = .75 + .25 * sin(g.cam.w * 2.3 + i.pr.z * 90.); let gg = ss(1., 0., rr); return vec4f(vec3f(.25, .9, 1.) * gg * gg * 1.6 * tw * ss(.15, .6, d), 0.); }
  var c = (sunE(i.wp.y, z) * i.pr.y * .95 + amb(i.wp, vec3f(0., 1., 0.), 1., z) * 1.2) * mix(vec3f(.66, .57, .42), vec3f(.95, .98, 1.), wh) * (1. - .2 * ss(.8, 0., rr));
  c = mix(c, vec3f(.01, .035, .06), dk);
  var T = exp(-SIG.g * d); T = mix(T, 1., dk * .65);
  c = c * T + fogIn(g.cam.xyz, v / d, d, z, g.sun.xyz) * (1. - T) * .6;
  return vec4f(min(max(c * dkLit(i.wp), vec3f(0.)), vec3f(12.)) * al, al);
}
`;
