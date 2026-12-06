/* ---------- particle colours and formation helpers ----------
   Colours are authored for the dark theme (brightness = how much a particle glows).
   The light theme maps the same values to ink: hue deepens, near-white becomes ink, brightness becomes opacity. */
const C = {
  c1: [0.18, 0.90, 0.77], c2: [0.62, 0.55, 1.00], c3: [1.00, 0.44, 0.68], c4: [1.00, 0.76, 0.39], c5: [0.49, 0.95, 0.66],
  dim: [0.30, 0.34, 0.50], white: [1, 1, 1],
};
const CL = { /* light-theme versions, used for the aura washes */
  c1: [0.04, 0.54, 0.45], c2: [0.42, 0.31, 0.88], c3: [0.81, 0.23, 0.50], c4: [0.77, 0.47, 0.03], c5: [0.11, 0.59, 0.33],
  dim: [0.45, 0.49, 0.64], white: [0.24, 0.27, 0.46],
};
const INK = [0.24, 0.27, 0.46];
function toLight(r, g, b) {
  const v = Math.max(r, g, b, 1e-3), hr = r / v, hg = g / v, hb = b / v;
  const t = clamp((Math.min(hr, hg, hb) - 0.55) / 0.45, 0, 1), wh = t * t * (3 - 2 * t), d = x => Math.pow(x, 1.7) * 0.78;
  return [lerp(d(hr), INK[0], wh), lerp(d(hg), INK[1], wh), lerp(d(hb), INK[2], wh), clamp(Math.pow(v, 0.7) * 1.3, 0, 1)];
}
function P3(a, i, x, y, z) { const j = i * 3; a[j] = x; a[j + 1] = y; a[j + 2] = z; }
function K3(c, i, col, k) { const j = i * 3; c[j] = col[0] * k; c[j + 1] = col[1] * k; c[j + 2] = col[2] * k; }
function mix(p, q, t) { return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)]; }
function dust(a, c, i, r, k) {
  P3(a, i, (r() - 0.5) * 1500, (r() - 0.5) * 920, (r() - 0.5) * 1000 - 180);
  const q = r(); K3(c, i, q < 0.45 ? C.dim : q < 0.7 ? C.white : q < 0.85 ? C.c1 : C.c2, (k == null ? 0.5 : k) * (0.3 + r() * 0.7));
}
function bez(e, u, o) {
  const v = 1 - u, b0 = v * v * v, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u;
  for (let k = 0; k < 3; k++) o[k] = b0 * e.P0[k] + b1 * e.P1[k] + b2 * e.P2[k] + b3 * e.P3[k];
  return o;
}
function bezLen(e) { const a = [0, 0, 0], b = [0, 0, 0]; let L = 0; bez(e, 0, a); for (let s = 1; s <= 20; s++) { bez(e, s / 20, b); L += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); a.splice(0, 3, ...b); } return L; }
/* when an animated flow wraps around, snap the particle so it doesn't streak back across the scene */
function jump(F, j) { const p = F.pos, t = F.tgt, v = F.vel; p[j] = t[j]; p[j + 1] = t[j + 1]; p[j + 2] = t[j + 2]; v[j] = v[j + 1] = v[j + 2] = 0; }
function wrap(x, lo, span) { return ((x - lo) % span + span) % span + lo; }

/* ---------- formations: { aura, ext: [halfW, halfH, centreY], gen(n, r, a, c) -> meta, anim(F, t) } ----------
   gen writes n target positions into a and colours into c; anim moves F.tgt every frame (optional).
   ext is only needed when the scene sits in an emblem box: the engine scales the formation to fit it. */
const FORM = {};

/* a glowing orb: hero default */
FORM.orb = {
  aura: ['c1', 'c2', 'c3'], ext: [200, 200, 0],
  gen(n, r, a, c) {
    for (let i = 0; i < n; i++) {
      const q = r();
      if (q < 0.12) { dust(a, c, i, r, 0.5); continue; }
      const shell = q < 0.74, R = shell ? 170 + gauss(r) * 2.5 : Math.pow(r(), 0.6) * 140, u = r() * 2 - 1, ph = r() * TAU, s = Math.sqrt(1 - u * u);
      P3(a, i, R * s * Math.cos(ph), R * u, R * s * Math.sin(ph));
      K3(c, i, shell ? mix(C.c1, C.c2, (u + 1) / 2) : C.c3, shell ? 0.8 : 0.4 + r() * 0.4);
    }
    return null;
  },
};

/* a surface of standing waves: data, signal, "the field" */
FORM.wave = {
  aura: ['c1', 'c2', 'c1'], ext: [330, 120, 0],
  gen(n, r, a, c) {
    const kind = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (r() < 0.1) { dust(a, c, i, r, 0.4); continue; }
      const x = (r() - 0.5) * 640, z = (r() - 0.5) * 440;
      kind[i] = 1; P3(a, i, x, 0, z); K3(c, i, mix(C.c1, C.c2, (x + 320) / 640), 0.45 + r() * 0.5);
    }
    return { kind };
  },
  anim(F, t) {
    const m = F.meta, tg = F.tgt, b = F.base;
    for (let i = 0, j = 0; i < F.n; i++, j += 3) if (m.kind[i]) {
      const x = b[j], z = b[j + 2];
      tg[j + 1] = 26 * Math.sin(x * 0.014 + t * 0.9) * Math.cos(z * 0.012 - t * 0.6) + 12 * Math.sin((x + z) * 0.02 + t * 1.3);
    }
  },
};

/* a quiet star field: backgrounds behind long text */
FORM.stars = {
  aura: ['white', 'c2', 'c1'],
  gen(n, r, a, c) {
    for (let i = 0; i < n; i++) {
      P3(a, i, (r() - 0.5) * 1700, (r() - 0.5) * 1000, (r() - 0.5) * 1100 - 150);
      const q = r(); K3(c, i, q < 0.5 ? C.white : q < 0.75 ? C.c2 : C.c1, 0.22 + Math.pow(r(), 3) * 0.85);
    }
    return null;
  },
};

/* a process as a constellation: nodes with orbiting rings, packets flowing along curved edges.
   nodes: [[id, x, y, z, colourKey]], edges: [[from, to, colourKey]] in model units (about ±250 wide) */
function flowForm(NODES, EDGES, aura) {
  const xs = NODES.map(d => d[1]), ys = NODES.map(d => d[2]);
  const ext = [Math.max(...xs.map(Math.abs)) + 30, (Math.max(...ys) - Math.min(...ys)) / 2 + 40, (Math.max(...ys) + Math.min(...ys)) / 2];
  return {
    aura: aura || ['c1', 'c2', 'white'], ext,
    gen(n, r, a, c) {
      const nodes = NODES.map(d => ({ p: [d[1], d[2], d[3]], col: C[d[4]] })), at = {};
      NODES.forEach((d, k) => { at[d[0]] = k; });
      const E = EDGES.map(([p, q, ck]) => {
        const A = nodes[at[p]].p, B = nodes[at[q]].p, h = (B[0] - A[0]) * 0.5;
        const e = Math.abs(h) > 5 ? { P0: A, P1: [A[0] + h, A[1], A[2]], P2: [B[0] - h, B[1], B[2]], P3: B }
                                  : { P0: A, P1: [A[0] + 16, (A[1] + B[1]) / 2, A[2] + 10], P2: [B[0] + 16, (A[1] + B[1]) / 2, B[2] + 10], P3: B };
        e.col = C[ck]; e.len = bezLen(e); e.packets = Math.max(1, Math.round(e.len / 62)); return e;
      });
      const basis = nodes.map((nd, k) => { const al = 0.25 + ((k * 0.37) % 0.7), be = -0.5 + ((k * 0.61) % 1);
        return [Math.cos(be), 0, Math.sin(be), -Math.sin(be) * Math.sin(al), Math.cos(al), Math.cos(be) * Math.sin(al)]; });
      const tot = E.reduce((s, e) => s + e.len, 0), tmp = [0, 0, 0];
      const kind = new Uint8Array(n), which = new Uint16Array(n), u0 = new Float32Array(n), spd = new Float32Array(n), uPrev = new Float32Array(n);
      const off = new Float32Array(n * 3), oR = new Float32Array(n), oPh = new Float32Array(n), oW = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const q = r();
        if (q < 0.15) { dust(a, c, i, r, 0.5); continue; }
        if (q < 0.41) {
          const k = (r() * nodes.length) | 0, nd = nodes[k]; which[i] = k;
          if (r() < 0.52) {
            kind[i] = 1; const R = Math.abs(gauss(r)) * 5.5 + (r() < 0.25 ? 8 : 0), u = r() * 2 - 1, ph = r() * TAU, s = Math.sqrt(1 - u * u);
            P3(a, i, nd.p[0] + R * s * Math.cos(ph), nd.p[1] + R * u, nd.p[2] + R * s * Math.sin(ph)); K3(c, i, mix(nd.col, C.white, 0.3), 1);
          } else {
            kind[i] = 2; oR[i] = 18 + gauss(r) * 0.9; oPh[i] = r() * TAU; oW[i] = (0.55 + r() * 0.4) * (k % 2 ? -1 : 1);
            P3(a, i, nd.p[0] + oR[i], nd.p[1], nd.p[2]); K3(c, i, nd.col, 0.72);
          }
          continue;
        }
        let u = r() * tot, k = 0;
        while (k < E.length - 1 && u > E[k].len) { u -= E[k].len; k++; }
        const e = E[k], packet = r() < 0.55; kind[i] = 3; which[i] = k;
        if (packet) { u0[i] = ((((r() * e.packets) | 0) / e.packets + gauss(r) * 4 / e.len) % 1 + 1) % 1; spd[i] = 40 / e.len; }
        else { u0[i] = r(); spd[i] = (30 + r() * 22) / e.len; }
        const sp = packet ? 1.5 : 2.6;
        for (let d = 0; d < 3; d++) off[i * 3 + d] = gauss(r) * sp;
        bez(e, u0[i], tmp); P3(a, i, tmp[0] + off[i * 3], tmp[1] + off[i * 3 + 1], tmp[2] + off[i * 3 + 2]); uPrev[i] = u0[i];
        K3(c, i, e.col, packet ? 1 : 0.32 + r() * 0.22);
      }
      return { kind, which, u0, spd, uPrev, off, oR, oPh, oW, E, nodes, basis, tmp };
    },
    anim(F, t) {
      const m = F.meta, tg = F.tgt, b = F.base, tmp = m.tmp;
      for (let i = 0, j = 0; i < F.n; i++, j += 3) {
        const kd = m.kind[i];
        if (kd === 3) {
          const u = (m.u0[i] + t * m.spd[i]) % 1;
          bez(m.E[m.which[i]], u, tmp);
          tg[j] = tmp[0] + m.off[j]; tg[j + 1] = tmp[1] + m.off[j + 1]; tg[j + 2] = tmp[2] + m.off[j + 2];
          if (u < m.uPrev[i] - 0.5) jump(F, j);
          m.uPrev[i] = u;
        } else if (kd === 2) {
          const k = m.which[i], p = m.nodes[k].p, B = m.basis[k], ang = m.oPh[i] + t * m.oW[i], ca = Math.cos(ang) * m.oR[i], sa = Math.sin(ang) * m.oR[i];
          tg[j] = p[0] + ca * B[0] + sa * B[3]; tg[j + 1] = p[1] + ca * B[1] + sa * B[4]; tg[j + 2] = p[2] + ca * B[2] + sa * B[5];
        } else if (kd === 1) {
          const k = m.which[i], p = m.nodes[k].p, s = 1 + 0.22 * Math.sin(t * 2.1 + k * 0.8);
          for (let d = 0; d < 3; d++) tg[j + d] = p[d] + (b[j + d] - p[d]) * s;
        }
      }
    },
  };
}
