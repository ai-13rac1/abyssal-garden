// Input (keyboard, mouse, touch) and the menu
// (part of one script: the files are joined in the order of FILES in build.mjs)

// ---------------------------------------------------------------- input
const key = (e, v) => {
  switch (e.code) {
    case 'KeyW': kf = v; break; case 'KeyS': kb = v; break; case 'KeyA': kl = v; break; case 'KeyD': kr = v; break;
    case 'KeyE': ku = v; break; case 'KeyQ': kd = v; break; case 'ShiftLeft': case 'ShiftRight': ks = v; break;
    // the arrow keys swim too; tapping one twice quickly and holding it on the second tap is a sprint, like Shift
    case 'ArrowUp': case 'ArrowDown': case 'ArrowLeft': case 'ArrowRight': {
      const a = e.code === 'ArrowUp' ? 0 : e.code === 'ArrowDown' ? 1 : e.code === 'ArrowLeft' ? 2 : 3;
      if (a === 0) kf = v; else if (a === 1) kb = v; else if (a === 2) kl = v; else kr = v;
      if (v && !e.repeat) { ka = e.timeStamp - lastTap < 350 && lastKey === e.code ? 1 : 0; lastTap = e.timeStamp; lastKey = e.code; }
      if (!v && lastKey === e.code) ka = 0;
      break;
    }
    default: if (v && !e.repeat) {
      if (e.code === 'KeyH') { hud = !hud; hTot = 0; hPer = 1e9; info.textContent = ''; }
      else if (e.code === 'KeyM') mute();
      else if (e.code === 'KeyN') mm.style.visibility = mm.style.visibility ? '' : 'hidden';
      else if (e.code === 'Escape') ui(true);
      else if (e.code >= 'Digit1' && e.code <= 'Digit6') lookAt(...POSES[e.code.charCodeAt(5) - 49]);
      else if (e.code === 'Digit7') nurseTour();
      else if (e.code === 'Digit8') pupTour();
      else if (e.code === 'KeyT' && TUN.length) { const t = TUN[0]; for (let k = 0; k < 24; k++) { const an = k * 0.2618, cx = t[0] + cos(an) * 8, cz = t[2] + sin(an) * 8, cy = t[1] + 3.5; if (sdAt(cx, cy, cz) < -0.9) { fly = 0; F[VX] = F[VY] = F[VZ] = 0; lookAt(cx, cy, cz, t[0], t[1] - 1, t[2]); break; } } } // the tunnel's first shaft: in front of its mouth
      else if (e.code === 'KeyU' && WHALE) { fly = 0; F[VX] = F[VY] = F[VZ] = 0; whCool = 0; lookAt(WHALE[0], WHALE[1] + 2.5, WHALE[2], WHALE[0] + 5, WHALE[1] + 14, WHALE[2]); } // the whale spot: hold still there
      else if (e.code === 'KeyI') { fly = 0; F[VX] = F[VY] = F[VZ] = 0; torchGrace = 3; torchHold = 8.2; lookAt(-139, -50.4, 20.4, -120, -50.4, 28.6); } // glow fish: the tunnel's start, torch gathering time already counted
      else if (e.code === 'KeyO' && TUN.length) { const t = TUN[0]; fly = 0; F[VX] = F[VY] = F[VZ] = 0; lookAt(t[0], t[1] + 7, t[2] + 0.01, t[0], t[1] - 6, t[2]); } // the downdraft, from above its shaft
      else if (e.code === 'KeyP' && WHALE) { fly = 0; F[VX] = F[VY] = F[VZ] = 0; stillT = 61; shT = 0; lookAt(WHALE[0] + 8, WHALE[1] + 2.5, WHALE[2], WHALE[0], WHALE[1] + 2, WHALE[2]); } // the visiting shark: held still near the floor for a minute already
      else if (e.code === 'KeyV' && GP.length) { // seagulls: on the water 18 m from a perched pair, looking at it (they fly off if you go closer)
        fly = 0; F[VX] = F[VY] = F[VZ] = 0;
        let done = false;
        for (let tries = 0; tries < GP.length && !done; tries++) { const P = GP[(gullTour++ * 2) % GP.length];
        for (const R of [15, 18, 22, 27, 33, 40]) for (let k = 0; k < 24 && !done; k++) {
          const an = k * 0.2618, px = P[0] + cos(an) * R, pz = P[2] + sin(an) * R; let ok = sdAt(px, 2.8, pz) < -0.9 && sdAt(px, 10, pz) < -0.9;
          for (let q = 1; q < 7 && ok; q++) { const f = q / 8; if (sdAt(px + (P[0] - px) * f, 3 + (P[1] + 0.3 - 3) * f, pz + (P[2] - pz) * f) > -0.5) ok = false; }
          if (ok) { F[CX] = px; F[CY] = 2.8; F[CZ] = pz; lookAt(px, 3, pz, P[0], P[1] + 0.3, P[2]); done = true; gHold = F[TIME] + 12; }
        } }
      }
      else if (e.code === 'KeyX' && DIVERS.length) { // the divers, one after the other: on the water to the side of one and a little ahead, looking at it (it swims on)
        const k = diverTour++ % DIVERS.length, o = k * 8, px = DVI[o], py = DVI[o + 1], pz = DVI[o + 2], yw = DVI[o + 3];
        fly = 0; F[VX] = F[VY] = F[VZ] = 0;
        let done = false;
        for (const R of [7, 9, 12, 16]) for (const sg of [1, -1]) if (!done) {
          const cx = px + sin(yw) * R * 0.7 + cos(yw) * R * sg, cy = py + 0.6, cz = pz + cos(yw) * R * 0.7 - sin(yw) * R * sg;
          if (sdAt(cx, cy, cz) < -0.9 && sdAt((cx + px) / 2, (cy + py) / 2, (cz + pz) / 2) < -0.9) { lookAt(cx, cy, cz, px, py, pz); done = true; }
        }
      }
      else if (e.code === 'KeyJ' && GEY) { fly = 0; F[VX] = F[VY] = F[VZ] = 0; stillT = 21; lookAt(GX + 9, -3.5, GZ, GX + 20, -2, GZ); } // jellyfish ring: held still near the surface for 20 s already
      else if (e.code === 'KeyK' && GEY) { F[CX] = GX; F[CY] = 0.5; F[CZ] = GZ; F[VX] = F[VY] = F[VZ] = 0; F[PIT] = -0.9; startTrip(); } // the 400 km throw, from the geyser
      else if (e.code === 'KeyG' && GEY) { for (let k = 0; k < 24; k++) { const an = k * 0.2618, cx = GX + cos(an) * 7, cz = GZ + sin(an) * 7; if (sdAt(cx, GY + 2.7, cz) < -0.9 && groundAt(cx, cz, GY) < GY + 1) { fly = 0; F[VX] = F[VY] = F[VZ] = 0; lookAt(cx, GY + 2.7, cz, GX, GY + 3.2, GZ); break; } } } // the geyser easter egg: stand in front of it
    }
  }
};
// behind the menu only the stats and mute keys work
// preventDefault stops the keypress, so Firefox's find-as-you-type does not open and take the keyboard
const GAME = /^(Key[ADEGHIJKMNOPQSTUVWX]|Digit[1-8]|Arrow(Up|Down|Left|Right))$/;
addEventListener('keydown', (e) => {
  if (menu && e.code !== 'KeyH' && e.code !== 'KeyM') return;
  if (GAME.test(e.code) && !e.ctrlKey && !e.altKey && !e.metaKey) e.preventDefault();
  sound(); key(e, 1);
});
addEventListener('keyup', (e) => key(e, 0));
const release = () => { kf = kb = kl = kr = ku = kd = ks = ka = 0; tId = -1; tN = 0; };
const capture = () => { sound(); const p = canvas.requestPointerLock({ unadjustedMovement: true }); if (p && p.catch) p.catch(() => canvas.requestPointerLock()).catch(() => 0); };
canvas.addEventListener('click', capture);
addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas) { mdx += e.movementX; mdy += e.movementY; } });
addEventListener('blur', release);
// behind the menu a touch does nothing, and a finger that was down while the menu was open stays ignored until all lift
let tSkip = false;
const touch = (e) => {
  e.preventDefault();
  if (menu || tSkip) { tSkip = e.touches.length > 0; tId = -1; tN = 0; ring.classList.remove('on'); return; }
  sound(); tN = e.touches.length;
  // iOS can hand out negative identifiers, but a negative tId means "no finger": compare them as unsigned
  let f = null, first = false; for (let i = 0; i < tN; i++) if (e.touches[i].identifier >>> 0 === tId) f = e.touches[i];
  if (!f) { tId = -1; if (tN) { f = e.touches[0]; tId = f.identifier >>> 0; first = true; } }
  if (f) {
    // the touch axes turn with the page when it lies on its side
    const x = rot.matches ? f.clientY : f.clientX, y = rot.matches ? -f.clientX : f.clientY, s = 1100 / min(innerWidth, innerHeight);
    if (first) { tx0 = x; ty0 = y; } else { mdx += (x - tx) * s; mdy += (y - ty) * s; } // the view follows the finger at once
    tx = x; ty = y;
    // ring stays where the finger went down (in the page's own, possibly turned, coordinates), the dot follows the finger
    if (first) ring.style.transform = `translate(${x}px,${rot.matches ? innerWidth - f.clientX : f.clientY}px)`;
    let dx = x - tx0, dy = y - ty0; const d = hypot(dx, dy), m = 40; if (d > m) { dx *= m / d; dy *= m / d; }
    ring.firstChild.style.transform = `translate(${dx}px,${dy}px)`;
  }
  ring.classList.toggle('on', tId >= 0);
};
for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) canvas.addEventListener(n, touch, { passive: false });

// ---------------------------------------------------------------- menu
// The scene keeps rendering (blurred by CSS) behind the menu. Esc, losing the mouse or the corner button open it.
let menu = true;
const bDive = $('d');
const ui = (m) => {
  if (dead) return;
  menu = m; body.className = m ? 'm' : document.pointerLockElement ? 'g p' : 'g';
  // focus the dive button so Enter works (delayed: it can't take focus while still hidden)
  if (m) { release(); setTimeout(() => menu && bDive.focus(), 100); } else document.activeElement.blur();
};
const go = () => {
  sound(); ui(false); bDive.textContent = 'Resume';
  // phones: go fullscreen and ask for landscape; where that is refused the CSS rotation still applies
  if (mob) document.documentElement.requestFullscreen?.()?.then(() => screen.orientation.lock('landscape')).catch(() => 0);
  if (!mob) capture();
};
bDive.onclick = go; $('o').onclick = () => ui(true);
// detail buttons: the current level is lit, the others reload the page with theirs
$('q').querySelectorAll('button').forEach((b, i) => { if (i === 2 - LV) b.className = 'on'; else b.onclick = () => { keep('abyssal', 2 - i); location.reload(); }; });
// frame limit buttons: Full, 60, 30 (FCAP in loop.js); the choice is kept for the next visit
const fpsB = $('r').querySelectorAll('button'), FPS = [0, 60, 30];
const fps = (i) => {
  FCAP = FPS[i] ? 1e3 / FPS[i] : 0; dynN = dynT = dynG = dynGN = 0; // measure the new rate from the start
  fpsB.forEach((b, j) => { b.className = j === i ? 'on' : ''; b.onclick = () => { keep('abyssalFps', FPS[j]); fps(j); }; });
};
fps(max(0, FPS.indexOf((() => { try { return +localStorage.abyssalFps || 0; } catch { return 0; } })())));
document.addEventListener('pointerlockchange', () => ui(!document.pointerLockElement));

// draw the first frame and wait for the GPU to finish it (pipelines get compiled on first use) before the reveal
lookAt(...POSES[0]);
await say('Sending in the divers…', 0.99, 300);
planDivers();
lookAt(...POSES[0]);
await say('Letting the light in…', 1, 400);
render(); await Q.onSubmittedWorkDone();
setTimeout(keep, 15e3, 'abyssalLoad', ''); // the load counts as survived after 15 s of frames
ui(true);
requestAnimationFrame((t) => { F[LAST] = t; requestAnimationFrame(frame); });
