// WGSL: light shafts and the final composite
// (part of one script: the files are joined in the order of FILES in build.mjs)

// ---------------------------------------------------------------- volumetric light shafts (half res)
const W_RAYS = S_G + W_FS + /*wgsl*/`
@group(0) @binding(0) var<uniform> g: G;
@group(0) @binding(1) var sR: sampler;
@group(0) @binding(2) var sS: sampler_comparison;
@group(0) @binding(3) var tSh: texture_depth_2d;
@group(0) @binding(4) var tW: texture_2d<f32>;
@group(0) @binding(5) var tDp: texture_depth${AA > 1 ? '_multisampled' : ''}_2d;
@group(0) @binding(6) var tV: texture_3d<f32>;
@group(0) @binding(7) var sC: sampler;
@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let dp = textureLoad(tDp, vec2i(fc.xy) * 2, 0);
  let uv = fc.xy * 2. * g.res.zw;
  let nd = vec2f(uv.x * 2. - 1., 1. - uv.y * 2.);
  let rv = g.fwd.xyz + g.right.xyz * (nd.x * g.right.w) + g.up.xyz * (nd.y * g.up.w);
  let rl = length(rv); let rd = rv / rl;
  let zl = g.fwd.w / max(dp, 1e-6);
  // the depth goes into the alpha of a half-float target, which holds at most 65504: where nothing near was drawn (the
  // surface writes no depth) zl is far larger, would be stored as infinity, and the blur and the upsample would get NaN
  let za = min(zl, ZA);
  if (g.cam.y > 0.) { return vec4f(0., 0., 0., za); } // no underwater shafts in the air
  var tm = min(zl * rl, 120.);
  if (rd.y > 1e-4) { tm = min(tm, -g.cam.y / rd.y); }
  let ro = g.cam.xyz; let sx = g.sun.xyz; let k = kd(g.sun.w); let sgz = sg(g.sun.w);
  let dt = tm / ${RAYN}.;
  let j = ign(fc.xy);
  var acc = vec3f(0.);
  for (var n = 0; n < ${RAYN}; n++) {
    let t = (f32(n) + j) * dt;
    let p = ro + rd * t;
    let s = g.sm * vec4f(p, 1.);
    let vis = textureSampleCompareLevel(tSh, sS, vec2f(s.x * .5 + .5, .5 - s.y * .5), s.z - .0006);
    let q = p.xz - sx.xz * (p.y / sx.y);
    let pat = ss(.3, .7, textureSampleLevel(tW, sR, q / 27., 2.5).r) * ss(.15, .6, textureSampleLevel(tW, sR, q.yx / 11. + .3, 2.).r);
    let o = textureSampleLevel(tV, sC, (p - vec3f(-192., -56., -192.)) / vec3f(384., 72., 384.), 0.).r;
    let mist = sat(1. - (o - .5) * 3.4);
    acc += exp(-sgz * t + k * (p.y / sx.y)) * (vis * (.012 + pat * 6.) * (1. + 1.2 * mist * mist));
  }
  let mu = max(dot(rd, sx), 0.);
  let ph = mix(.2 + 2.0 * mu * mu * mu, .8, g.sun.w);
  let wc = mix(WCOL + vec3f(.04, .07, .05), PCOL + vec3f(.28, .16, .12), g.sun.w);
  return vec4f(min(acc * dt * sgz * wc * SUNC * ph * g.mis.y * (1. - .55 * g.sun.w), vec3f(20.)), za);
}
`;
// depth-aware 3x3 blur of the half-res shafts (hides the sampling dither)
const W_RBLUR = W_FS + /*wgsl*/`
@group(0) @binding(0) var tR: texture_2d<f32>;
@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let p = vec2i(fc.xy); let mx = vec2i(textureDimensions(tR)) - 1;
  let c = textureLoad(tR, p, 0);
  var acc = vec3f(0.); var ws = 0.;
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) {
    let r = textureLoad(tR, clamp(p + vec2i(x, y) , vec2i(0), mx), 0);
    let w = 1. / (.03 + abs(r.a - c.a) / c.a);
    acc += r.rgb * w; ws += w;
  } }
  return vec4f(acc / ws, c.a);
}
`;

// ---------------------------------------------------------------- final composite
const W_POST = S_G + W_FS + /*wgsl*/`
@group(0) @binding(0) var<uniform> g: G;
@group(0) @binding(1) var sC: sampler;
@group(0) @binding(2) var tS: texture_2d<f32>;
@group(0) @binding(3) var tR: texture_2d<f32>;
@group(0) @binding(4) var tB: texture_2d<f32>;
@group(0) @binding(5) var tDp: texture_depth${AA > 1 ? '_multisampled' : ''}_2d;
fn h2(p: vec2f) -> vec4f { return fract(sin(vec4f(dot(p, vec2f(127.1, 311.7)), dot(p, vec2f(269.5, 183.3)), dot(p, vec2f(419.2, 371.9)), dot(p, vec2f(97.7, 593.1)))) * 43758.5453); }
fn tmap(x: vec3f) -> vec3f { return sat3((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14)); }
fn sat3(x: vec3f) -> vec3f { return clamp(x, vec3f(0.), vec3f(1.)); }
@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let px = vec2i(fc.xy);
  let uv = fc.xy * g.res.zw;
  let zf = g.fwd.w / max(textureLoad(tDp, px, 0), 1e-6);
  // depth-aware upsample of the half-res shafts
  let h = fc.xy * .5 - .5; let b = floor(h); let f = h - b; let bi = vec2i(b);
  let mx = vec2i(textureDimensions(tR)) - 1;
  var acc = vec3f(0.); var ws = 0.;
  for (var k = 0; k < 4; k++) {
    let o = vec2i(k & 1, k >> 1);
    let r = textureLoad(tR, clamp(bi + o, vec2i(0), mx), 0);
    let bw = mix(1. - f.x, f.x, f32(o.x)) * mix(1. - f.y, f.y, f32(o.y));
    let w = (bw + .02) / (.02 + abs(r.a - min(zf, ZA)) / min(zf, ZA)); // the shafts keep their depth only up to ZA
    acc += r.rgb * w; ws += w;
  }
  // seen from the air the sea bends the view of what lies under it; after a trip through the surface the lens is
  // wet (drops that dry up one by one) or full of bubbles
  var suv = uv; let wt = g.mis.w; let asp = g.right.w / g.up.w; var lens = 0.;
  if (g.cam.y > 0.) {
    let nd = vec2f(uv.x * 2. - 1., 1. - uv.y * 2.);
    let rv = g.fwd.xyz + g.right.xyz * (nd.x * g.right.w) + g.up.xyz * (nd.y * g.up.w);
    let rl = length(rv); let rd = rv / rl;
    if (rd.y < -.03) {
      let t0 = -g.cam.y / rd.y;
      let dw = min(zf * rl - t0, 25.);
      if (dw > .1) {
        let sw = swell(g.cam.xz + rd.xz * t0, g.cam.w, t0);
        // where the refracted ray ends up on screen, compared with a perfectly flat sea: only the wobble is kept
        let H = g.cam.xyz + rd * t0;
        let P1 = H + refract(rd, normalize(vec3f(-sw.y, 1., -sw.z)), .752) * dw;
        let P0 = H + refract(rd, vec3f(0., 1., 0.), .752) * dw;
        let v1 = P1 - g.cam.xyz; let v0 = P0 - g.cam.xyz; let z1 = max(dot(v1, g.fwd.xyz), .1); let z0 = max(dot(v0, g.fwd.xyz), .1);
        let q1 = vec2f(dot(v1, g.right.xyz) / (z1 * g.right.w), dot(v1, g.up.xyz) / (z1 * g.up.w));
        let q0 = vec2f(dot(v0, g.right.xyz) / (z0 * g.right.w), dot(v0, g.up.xyz) / (z0 * g.up.w));
        var dq = (q1 - q0) * vec2f(.5, -.5); let dl = length(dq); dq *= min(dl, .035) / max(dl, 1e-5);
        let fr = .02 + .98 * pow(1. + rd.y, 5.);
        suv = uv + dq * ss(.1, .6, dw) * (1. - fr) * ss(0., .08, min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y)));
      }
    }
  }
  if (wt > 0.) {
    // just out of the water: drops cling to the lens and run down it, thinning as they go, until it is dry
    let age = 1. - wt;
    for (var L = 0; L < 2; L++) {
      let sc = select(6., 11., L == 1);
      let q = vec2f(uv.x * asp, uv.y) * sc; let f = fract(q) - .5; let r = h2(floor(q) + f32(L) * 17.3);
      let rad = (.09 + .17 * r.w) * (1. - .5 * age);
      let y0 = -.38 + r.z * .25; let cy = min(y0 + age * (.25 + .6 * r.w), .45);
      let c0 = vec2f((r.y - .5) * .4, cy);
      let live = step(r.x, .8) * ss(0., .3, wt) * ss(.5, .3, cy);
      let e = vec2f(f.x - c0.x, (f.y - c0.y) * .75); let de = length(e);
      let m = ss(rad, rad * .55, de) * live;
      let tr = step(y0, f.y) * step(f.y, c0.y) * ss(.035, .0, abs(f.x - c0.x)) * live * .35; // the wet trail it leaves
      suv -= (f - c0) * m * .9 / sc * vec2f(1. / asp, 1.); lens += m + tr * .4 - .55 * ss(rad * .6, rad, de) * (1. - ss(rad, rad * 1.18, de)) * live;
    }
  }
  // depth of field (focus on what is in the middle of the view) and motion blur from the swimmer's own movement, in one gather
  var c = textureSampleLevel(tS, sC, suv, 0.).rgb;
  {
    let dm = vec2i(textureDimensions(tS)); let sc = f32(dm.y) / 720.; let ctr = dm / 2;
    var inv = 0.;
    inv += 1. / (g.fwd.w / max(textureLoad(tDp, ctr, 0), 1e-6));
    inv += 1. / (g.fwd.w / max(textureLoad(tDp, ctr + vec2i(16, 0), 0), 1e-6));
    inv += 1. / (g.fwd.w / max(textureLoad(tDp, ctr - vec2i(16, 0), 0), 1e-6));
    inv += 1. / (g.fwd.w / max(textureLoad(tDp, ctr + vec2i(0, 11), 0), 1e-6));
    inv += 1. / (g.fwd.w / max(textureLoad(tDp, ctr - vec2i(0, 11), 0), 1e-6));
    inv = inv * .2;
    let coc = min(sc * 6. * abs(1. / zf - inv), sc * 5.);
    let nd = vec2f(uv.x * 2. - 1., 1. - uv.y * 2.); let zz = max(zf, .7);
    var mv = vec2f((-g.mot.x / g.right.w + nd.x * g.mot.z) * .5, -(-g.mot.y / g.up.w + nd.y * g.mot.z) * .5) / zz + vec2f(g.rot.x * .5, -g.rot.y * .5);
    let ml = length(mv); mv = mv * min(ml, .03) / max(ml, 1e-6);
    if (coc > .7 || ml > .0015) {
      var sum = c; var wsum = 1.;
      for (var k = 0; k < 10; k++) {
        let fk = (f32(k) + .5) / 10.; let an = f32(k) * 2.39996; let rad = sqrt(fk) * coc;
        let tuv = suv + mv * (fk - .5) + vec2f(cos(an), sin(an)) * rad * g.res.zw;
        let tp = clamp(vec2i(tuv * vec2f(dm)), vec2i(0), dm - 1);
        let tz = g.fwd.w / max(textureLoad(tDp, tp, 0), 1e-6);
        let tc = min(sc * 6. * abs(1. / tz - inv), sc * 5.);
        let w = .1 + .9 * ss(rad * .5 - 1., rad * .5 + 1., tc);
        sum += textureSampleLevel(tS, sC, tuv, 0.).rgb * w; wsum += w;
      }
      c = sum / wsum;
    }
  }
  c += acc / ws;
  c *= 1. + lens * .12;
  if (g.cam.y < 0.) {
    // from below, the surface beyond the angle of the bright window is a mirror: it shows the seabed upside down. The
    // camera is close to the surface, so that is the view flipped about the horizon, distorted by the waves. The water
    // between the camera and the surface fades the mirror out with distance, as the fog does to the rest of the scene.
    let nd = vec2f(uv.x * 2. - 1., 1. - uv.y * 2.);
    let rv = g.fwd.xyz + g.right.xyz * (nd.x * g.right.w) + g.up.xyz * (nd.y * g.up.w);
    let rl = length(rv); let rd = rv / rl;
    if (rd.y > .01) {
      let t0 = -g.cam.y / rd.y;
      if (zf * rl >= t0 * .98) {
        let sw = swell(g.cam.xz + rd.xz * t0, g.cam.w, t0);
        let n = normalize(vec3f(-sw.y, 1., -sw.z));
        let ci = sat(dot(rd, n)); let win = ss(0., .22, 1. - 1.769 * (1. - ci * ci));
        let rr = reflect(rd, n); let zz = dot(rr, g.fwd.xyz);
        if (zz > .05) {
          let q = vec2f(dot(rr, g.right.xyz) / (zz * g.right.w), dot(rr, g.up.xyz) / (zz * g.up.w));
          let m = vec2f(q.x * .5 + .5, .5 - q.y * .5);
          let ed = ss(0., .06, m.x) * ss(1., .94, m.x) * ss(0., .06, m.y) * ss(1., .94, m.y);
          let tr = exp(-sg(g.sun.w) * t0); // transmittance over the distance to the surface, per color channel
          c = mix(c, textureSampleLevel(tS, sC, m, 0.).rgb, (1. - win) * ed * .92 * tr);
        }
      }
    }
  }
  if (wt < 0.) {
    // just in: only a cloud of microscopic air bubbles clinging to the lens and rising away
    let k = -wt; var mb = 0.;
    for (var L = 0; L < 3; L++) {
      let q = vec2f(uv.x * asp, uv.y) * (42. + f32(L) * 26.) + vec2f(0., g.cam.w * (1.1 + .5 * f32(L)));
      let f = fract(q) - .5; let r = h2(floor(q) + f32(L) * 9.1);
      mb += ss(.07 + .1 * r.w, .035, length(f - (r.yz - .5) * .6)) * step(r.x, k * .9) * (.5 + .5 * r.w);
    }
    c += vec3f(.7, .9, 1.) * mb * .3 * k;
  }
  let bl =textureSampleLevel(tB, sC, uv, 0.).rgb;
  c = mix(c, bl, .06) + bl * .03;
  c *= g.mis.x;
  let q = uv - .5;
  c *= 1. - dot(q, q) * .55;
  c = tmap(c);
  let l0 = dot(c, vec3f(.2126, .7152, .0722));
  let l = mix(l0, l0 * l0 * (3. - 2. * l0), .55);
  c *= l / max(l0, 1e-4);
  c = mix(c, vec3f(l), ss(.55, 1., l) * .1);
  c = mix(vec3f(l), c, .93) + vec3f(.008, .002, 0.);
  c = pow(max(c, vec3f(0.)), vec3f(1. / 2.2));
  let n = ign(fc.xy) + ign(fc.xy + 37.) - 1.;
  return vec4f(c + n / 255., 1.);
}
`;
