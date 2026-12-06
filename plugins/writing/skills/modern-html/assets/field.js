/* ---------- particle field: WebGL points with spring physics, a 2D fallback, and both themes ----------
   Field.setScene(el) reads el.dataset: shape, cam, tilt (deg), spin (rad/s), sway (rad), alpha, ox, oy, burst, stagger.
   If el contains [data-emblem], the formation is scaled into that box and follows it as the page scrolls. */
const Field = (() => {
  let canvas = $('#gl');
  const N = !MOTION ? 5200 : SMALL ? 7000 : 15000, FOV = 50 * Math.PI / 180;
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), tgt = new Float32Array(N * 3);
  const col = new Float32Array(N * 3), col0 = new Float32Array(N * 3), colT = new Float32Array(N * 3);
  const seed = new Float32Array(N), start = new Float32Array(N), sr = rng(1234);
  for (let i = 0; i < N; i++) {
    seed[i] = sr();
    const u = sr() * 2 - 1, ph = sr() * TAU, s = Math.sqrt(1 - u * u), R = 900 + sr() * 700;
    P3(pos, i, R * s * Math.cos(ph), R * u, R * s * Math.sin(ph)); K3(col, i, C.dim, 0.5);
  }
  const cache = {};
  function form(name) {
    if (!cache[name]) {
      const f = FORM[name] || FORM.stars, a = new Float32Array(N * 3), c = new Float32Array(N * 3);
      cache[name] = { name, a, c, meta: f.gen(N, rng(hashStr(name)), a, c) || null, anim: f.anim || null, aura: f.aura || ['c1', 'c2', 'white'], ext: f.ext || null };
    }
    return cache[name];
  }
  const F = { base: null, meta: null, tgt, pos, vel, col, colT, n: N, colDirty: false };
  const P = { camZ: 900, tilt: 0.1, spin: 0, sway: 0, alpha: 0, ox: 0, oy: 0, scale: 1 };
  const Q = { camZ: 640, tilt: 0.1, spin: 0, sway: 0, alpha: 1, ox: 0, oy: 0, scale: 1, yaw: 0 };
  let cur = null, lastD = null, anchorEl = null, colUntil = 0, colDone = true, uploadCol = true;
  let rotY = 0, last = 0, W = 1, H = 1, DPR = 1, narrow = false, pX = 0, pY = 0, pStr = 0, pLast = -10;
  let light = root.getAttribute('data-theme') !== 'dark';

  let emblemRect = null;
  let gl = null, ctx = null, posBuf = null, colBuf = null;
  const loc = {};
  try { gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, depth: false }); } catch (e) { gl = null; }
  if (gl) {
    /* uniforms used in both shaders would need matching precision: give each stage its own */
    const VS = `attribute vec3 a_pos; attribute float a_seed; attribute vec3 a_col;
      uniform mat4 u_proj; uniform mat4 u_view; uniform float u_size; uniform float u_time; uniform float u_haloV;
      varying float v_depth; varying vec3 v_col;
      void main() {
        vec4 mv = u_view * vec4(a_pos, 1.0); gl_Position = u_proj * mv;
        float tw = 0.8 + 0.2 * sin(u_time * 1.7 + a_seed * 40.0), sz = fract(a_seed * 7.31);
        gl_PointSize = clamp(u_size * (0.45 + sz * sz * 1.5) * tw * (600.0 / max(1.0, -mv.z)) * (1.0 + u_haloV * 2.6), 0.0, 96.0);
        v_depth = -mv.z; v_col = a_col;
      }`;
    const FS = `precision mediump float;
      uniform float u_alpha; uniform float u_haloF; uniform float u_haloK; uniform float u_light;
      varying float v_depth; varying vec3 v_col;
      void main() {
        float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
        float core = 1.0 - smoothstep(0.0, 0.5, d);
        float g = mix(core * core * (0.6 + 0.4 * core), core * core * 0.085 * u_haloK, u_haloF);
        float fog = clamp(1.55 - v_depth / 900.0, 0.18, 1.0);
        vec3 c = v_col;
        if (u_light > 0.5) {
          float v = max(max(c.r, c.g), c.b); vec3 h = c / max(v, 0.001);
          float wh = smoothstep(0.55, 1.0, min(min(h.r, h.g), h.b));
          vec3 lc = mix(pow(h, vec3(1.7)) * 0.78, vec3(0.24, 0.27, 0.46), wh);
          float a = g * fog * u_alpha * clamp(pow(v, 0.7) * 1.3, 0.0, 1.0);
          gl_FragColor = vec4(lc * a, a);
        } else { float a = g * fog * u_alpha; gl_FragColor = vec4(c * a, a); }
      }`;
    try {
      const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const prog = gl.createProgram();
      gl.attachShader(prog, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      ['u_proj', 'u_view', 'u_size', 'u_time', 'u_alpha', 'u_haloV', 'u_haloF', 'u_haloK', 'u_light'].forEach(k => { loc[k] = gl.getUniformLocation(prog, k); });
      const attr = (name, data, size, usage) => {
        const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, usage);
        const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); return buf;
      };
      posBuf = attr('a_pos', pos, 3, gl.DYNAMIC_DRAW); attr('a_seed', seed, 1, gl.STATIC_DRAW); colBuf = attr('a_col', col, 3, gl.DYNAMIC_DRAW);
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; use2D(); });
    } catch (err) { console.warn('WebGL failed, using 2D:', err); gl = null; }
  }
  function use2D() {
    const fresh = canvas.cloneNode(false);
    canvas.replaceWith(fresh);
    canvas = fresh;
    try { ctx = canvas.getContext('2d'); } catch (e) { ctx = null; }
  }
  if (!gl) use2D();

  function persp(fovy, aspect, near, far) { const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far); return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]); }
  function view(ox, oy, camZ, tilt, rot, s) {
    const cx = Math.cos(tilt), sx = Math.sin(tilt), cy = Math.cos(rot), sy = Math.sin(rot);
    return new Float32Array([cy * s, sy * sx * s, -sy * cx * s, 0, 0, cx * s, sx * s, 0, sy * s, -cy * sx * s, cy * cx * s, 0, ox, oy, -camZ, 1]);
  }
  function track() {
    const ext = cur && cur.ext;
    emblemRect = null;
    if (!anchorEl || !ext) return false;
    const r = anchorEl.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    emblemRect = r;
    const ppu = (H / 2) / (Q.camZ * Math.tan(FOV / 2));
    const s = clamp(Math.min(r.width / (2 * ext[0] * ppu), r.height / (2 * ext[1] * ppu)), 0.12, 1.08);
    Q.scale = s; Q.ox = (r.left + r.width / 2 - W / 2) / ppu; Q.oy = -(r.top + r.height / 2 - H / 2) / ppu - (ext[2] || 0) * s;
    return true;
  }
  function applyView(d) {
    if (!d) return;
    Q.camZ = +d.cam || 640; Q.tilt = (+d.tilt || 0) * Math.PI / 180; Q.spin = d.spin != null ? +d.spin : 0.04;
    Q.sway = +d.sway || 0; Q.yaw = (+d.yaw || 0) * Math.PI / 180; Q.scale = +d.scale || 1;
    Q.alpha = (d.alpha != null ? +d.alpha : 1) * (narrow && !anchorEl ? 0.62 : 1);
    Q.ox = narrow ? 0 : (+d.ox || 0) * clamp(W / H / 1.6, 0.6, 1.3); Q.oy = narrow ? 0 : (+d.oy || 0);
    track();
    if (!MOTION) Object.assign(P, { ox: Q.ox, oy: Q.oy, scale: Q.scale, alpha: Q.alpha, camZ: Q.camZ, tilt: Q.tilt });
  }
  function resize() {
    W = innerWidth; H = innerHeight; narrow = W < 900; DPR = Math.min(devicePixelRatio || 1, SMALL ? 1.5 : 1.75);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
    applyView(lastD);
  }
  resize();
  addEventListener('resize', resize);
  if (MOTION && !COARSE) addEventListener('pointermove', e => { pX = e.clientX / W * 2 - 1; pY = -(e.clientY / H * 2 - 1); pLast = performance.now() / 1000; }, { passive: true });

  function setAura() {
    if (!cur) return;
    const pal = light ? CL : C, a = cur.aura.map(k => pal[k] || pal.white), bs = document.body.style, k = light ? [0.12, 0.1, 0.06] : [0.15, 0.11, 0.07];
    bs.setProperty('--a1', rgba(a[0], k[0])); bs.setProperty('--a2', rgba(a[1], k[1])); bs.setProperty('--a3', rgba(a[2], k[2]));
  }
  function setScene(el) {
    const d = el.dataset, name = d.shape || 'stars', box = el.querySelector('[data-emblem]');
    anchorEl = box && box.getClientRects().length ? box : null;
    const firstScene = !cur;
    const next = form(name), changed = firstScene || cur.name !== name;
    cur = next; lastD = d; applyView(d);
    if (!changed) return;
    F.base = cur.a; F.meta = cur.meta; tgt.set(cur.a); col0.set(col); colT.set(cur.c);
    const now = performance.now() / 1000, mode = d.stagger || 'sweep';
    let maxDl = 0;
    for (let i = 0; i < N; i++) {
      const j = i * 3;
      let dl = mode === 'random' ? seed[i] : mode === 'radial' ? Math.hypot(cur.a[j], cur.a[j + 1], cur.a[j + 2]) / 420 * 0.8 + seed[i] * 0.25 : clamp((cur.a[j] + 420) / 840, 0, 1) * 0.85 + seed[i] * 0.3;
      dl = Math.max(0, dl); start[i] = now + dl; if (dl > maxDl) maxDl = dl;
    }
    colUntil = now + maxDl + 1.3; colDone = false;
    const B = MOTION ? (d.burst != null ? +d.burst : 2.2) : 0;
    if (B > 0) for (let i = 0; i < N; i++) {
      const j = i * 3, L = Math.hypot(pos[j], pos[j + 1], pos[j + 2]) || 1, k = B * (0.35 + seed[i]);
      for (let q = 0; q < 3; q++) vel[j + q] += pos[j + q] / L * k + (sr() - 0.5) * B * 0.4;
    }
    if (firstScene || !MOTION) {
      if (cur.anim) cur.anim(F, 0);
      pos.set(tgt);
      col.set(colT);
      colDone = true;
      uploadCol = true;
      Object.assign(P, Q);
    }
    setAura();
  }
  function setTheme(t) { light = t !== 'dark'; setAura(); }

  const K = 0.02, DAMP = 0.87, WOB = 1.4;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const t = now / 1000, dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    const f = dt * 60, e = 1 - Math.pow(0.08, dt), anch = track(), ea = anch ? 1 - Math.pow(0.0004, dt) : e * 0.6;
    P.camZ = lerp(P.camZ, Q.camZ, e * 0.7); P.tilt = lerp(P.tilt, Q.tilt, e * 0.7); P.spin = lerp(P.spin, Q.spin, e); P.sway = lerp(P.sway, Q.sway, e * 0.5); P.alpha = lerp(P.alpha, Q.alpha, e * 0.6);
    if (MOTION) { P.ox = lerp(P.ox, Q.ox, ea); P.oy = lerp(P.oy, Q.oy, ea); P.scale = lerp(P.scale, Q.scale, ea); }
    else { P.ox = Q.ox; P.oy = Q.oy; P.scale = Q.scale; }
    if (MOTION) { if (Q.spin > 0) rotY += P.spin * dt; else { const home = Q.yaw + Math.round((rotY - Q.yaw) / TAU) * TAU; rotY = lerp(rotY, home, e * 0.35); } }
    pStr = lerp(pStr, (t - pLast) < 1.5 ? 1 : 0, 0.08);
    const tilt = P.tilt + pY * 0.07 * pStr, rot = rotY + (MOTION ? P.sway * Math.sin(t * 0.21) : 0) + pX * 0.12 * pStr;
    if (!colDone) {
      if (t < colUntil) {
        for (let i = 0, j = 0; i < N; i++, j += 3) {
          const k = (t - start[i]) / 1.2; if (k <= 0) continue;
          const s = k >= 1 ? 1 : k * k * (3 - 2 * k);
          for (let q = 0; q < 3; q++) col[j + q] = col0[j + q] + (colT[j + q] - col0[j + q]) * s;
        }
      } else { col.set(colT); colDone = true; }
      uploadCol = true;
    }
    if (MOTION) {
      if (cur && cur.anim) cur.anim(F, t);
      if (F.colDirty) { uploadCol = true; F.colDirty = false; }
      const damp = Math.pow(DAMP, f), aspect = W / H, tanH = Math.tan(FOV / 2);
      const cy = Math.cos(rot), sy = Math.sin(rot), cx = Math.cos(tilt), sx = Math.sin(tilt), sc = P.scale, usePtr = pStr > 0.05;
      for (let i = 0, j = 0; i < N; i++, j += 3) {
        let k = 0; if (t >= start[i]) { const u = (t - start[i]) / 0.7; k = u >= 1 ? K : K * u * u; }
        const sd = seed[i];
        let vx = vel[j] * damp + (tgt[j] + Math.sin(t * 0.63 + sd * 41.3) * WOB - pos[j]) * k * f;
        let vy = vel[j + 1] * damp + (tgt[j + 1] + Math.cos(t * 0.51 + sd * 27.1) * WOB - pos[j + 1]) * k * f;
        let vz = vel[j + 2] * damp + (tgt[j + 2] + Math.sin(t * 0.77 + sd * 13.7) * WOB - pos[j + 2]) * k * f;
        if (usePtr) { /* the pointer pushes particles aside, measured in view space */
          const x = pos[j], y = pos[j + 1], z = pos[j + 2];
          const X = (x * cy + z * sy) * sc + P.ox, Y = (x * sy * sx + y * cx - z * cy * sx) * sc + P.oy, depth = P.camZ - (-x * sy * cx + y * sx + z * cy * cx) * sc;
          if (depth > 1) {
            const dx = X - pX * depth * tanH * aspect, dy = Y - pY * depth * tanH, R = 80 * depth / P.camZ, d2 = dx * dx + dy * dy;
            if (d2 < R * R) { const dd = Math.sqrt(d2) || 1, push = (1 - dd / R) * 2.2 * pStr / sc, fx = dx / dd * push, fy = dy / dd * push;
              vx += cy * fx + sy * sx * fy; vy += cx * fy; vz += sy * fx - cy * sx * fy; }
          }
        }
        vel[j] = vx; vel[j + 1] = vy; vel[j + 2] = vz; pos[j] += vx * f; pos[j + 1] += vy * f; pos[j + 2] += vz * f;
      }
    }
    if (gl) drawGL(t, tilt, rot); else if (ctx) draw2D(tilt, rot);
  }
  function drawGL(t, tilt, rot) {
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (emblemRect) {
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(Math.floor(emblemRect.left * DPR), Math.floor((H - emblemRect.bottom) * DPR),
                 Math.ceil(emblemRect.width * DPR), Math.ceil(emblemRect.height * DPR));
    }
    gl.blendFunc(gl.ONE, light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);   /* additive glow on dark; ink on paper in light */
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
    if (uploadCol) { gl.bindBuffer(gl.ARRAY_BUFFER, colBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, col); uploadCol = false; }
    gl.uniformMatrix4fv(loc.u_proj, false, persp(FOV, W / H, 1, 4000));
    gl.uniformMatrix4fv(loc.u_view, false, view(P.ox, P.oy, P.camZ, tilt, rot, P.scale));
    gl.uniform1f(loc.u_size, 3.4 * DPR * clamp(H / 900, 0.75, 1.4) * (light ? 1.12 : 1));
    gl.uniform1f(loc.u_time, MOTION ? t : 0); gl.uniform1f(loc.u_alpha, P.alpha); gl.uniform1f(loc.u_light, light ? 1 : 0);
    if (!SMALL) { gl.uniform1f(loc.u_haloV, 1); gl.uniform1f(loc.u_haloF, 1); gl.uniform1f(loc.u_haloK, light ? 0.45 : 1); gl.drawArrays(gl.POINTS, 0, N); }
    gl.uniform1f(loc.u_haloV, 0); gl.uniform1f(loc.u_haloF, 0); gl.drawArrays(gl.POINTS, 0, N);
    gl.disable(gl.SCISSOR_TEST);
  }
  const styles = [new Map(), new Map()];
  function styleFor(key) {
    const m = styles[light ? 1 : 0]; let s = m.get(key);
    if (!s) {
      const r = ((key >> 8) & 15) / 15, g = ((key >> 4) & 15) / 15, b = (key & 15) / 15;
      if (light) { const l = toLight(r, g, b); s = `rgba(${Math.round(l[0] * 255)},${Math.round(l[1] * 255)},${Math.round(l[2] * 255)},${l[3].toFixed(3)})`; }
      else s = `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
      m.set(key, s);
    }
    return s;
  }
  function draw2D(tilt, rot) {
    const cw = canvas.width, ch = canvas.height, sc = P.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cw, ch);
    ctx.save();
    if (emblemRect) {
      ctx.beginPath();
      ctx.rect(emblemRect.left * DPR, emblemRect.top * DPR, emblemRect.width * DPR, emblemRect.height * DPR);
      ctx.clip();
    }
    ctx.globalCompositeOperation = light ? 'source-over' : 'lighter'; ctx.globalAlpha = Math.min(1, (light ? 0.75 : 0.8) * P.alpha);
    const cy = Math.cos(rot), sy = Math.sin(rot), cx = Math.cos(tilt), sx = Math.sin(tilt), fpx = (ch / 2) / Math.tan(FOV / 2), step = Math.max(1, Math.round(N / 4200));
    let lastKey = -1;
    for (let i = 0; i < N; i += step) {
      const j = i * 3, x = pos[j], y = pos[j + 1], z = pos[j + 2];
      const X = (x * cy + z * sy) * sc + P.ox, Y = (x * sy * sx + y * cx - z * cy * sx) * sc + P.oy, Z = (-x * sy * cx + y * sx + z * cy * cx) * sc - P.camZ;
      if (Z > -2) continue;
      const key = (Math.min(15, (col[j] * 15 + 0.5) | 0) << 8) | (Math.min(15, (col[j + 1] * 15 + 0.5) | 0) << 4) | Math.min(15, (col[j + 2] * 15 + 0.5) | 0);
      if (key !== lastKey) { ctx.fillStyle = styleFor(key); lastKey = key; }
      const k = fpx / -Z, s = Math.max(1, 2.8 * DPR * 600 / -Z * (0.45 + seed[i]));
      ctx.fillRect(cw / 2 + X * k - s / 2, ch / 2 - Y * k - s / 2, s, s);
    }
    ctx.restore();
  }
  requestAnimationFrame(frame);
  return { setScene, setTheme, get mode() { return gl ? 'webgl' : ctx ? '2d' : 'none'; } };
})();
