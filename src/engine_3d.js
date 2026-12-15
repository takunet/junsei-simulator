/* =========================================================
   JUNCHAN AAA ZERO-DEP WEBGL 3D ENGINE v2
   1. Animal-Crossing-style Full-Screen 3D Town (Lush grass, cobblestone paths,
      round 3D trees, flowers, 10 stylized landmark buildings, 3D screen-projected
      floating signs, 360° Virtual Joystick + tap walking + proximity "Enter!" door!)
   2. Full Avatar-Synced 3D Junchan (Hair, Hat, Skin, Top, Pants, Socks, Shoes!)
   3. Arcade Game-Center WebGL 3D Horse Racing (STAR DOPA 3D DERBY)
   4. Arcade Game-Center WebGL 3D Boat Racing (HYDRO DOPA 3D BOAT)
========================================================= */
(() => {
  'use strict';

  const BUILDINGS = [
    {id:'locQuay',icon:'⛴',label:'尾道駅・海岸通り',x:0,z:-11.6,w:5.6,h:2.5,d:2.1,body:[.8,.74,.63],roof:[.21,.25,.26],neon:[.32,.85,.81]},
    { id: 'locCenter', icon: '🕹️', label: 'ドパミンゲームセンター', x: -8.1, z: 12.1, w: 4.1, h: 3.35, d: 2.6, body: [.13,.17,.22], roof: [.17,.19,.23], neon: [.98,.31,.12] },
    { id: 'navFinanceBtn', icon: '🏦', label: '金融・質屋', x: 8, z: 12.1, w: 3.2, h: 3.1, d: 2.6, body: [.56,.49,.39], roof: [.23,.21,.18], neon: [.92,.69,.32] },
    { id: 'locHome',     icon: '🏠', label: 'ボロアパート', x: -7.5, z:  4.5, w: 3.4, h: 2.8, d: 3.0, body: [0.92, 0.88, 0.78], roof: [0.58, 0.44, 0.92], neon: [0.72, 0.58, 1.00] },
    { id: 'locHalows',   icon: '🛒', label: 'ハローズ',     x:  7.5, z:  4.5, w: 4.2, h: 2.5, d: 3.2, body: [0.96, 0.94, 0.88], roof: [0.98, 0.48, 0.14], neon: [1.00, 0.62, 0.18] },
    { id: 'locPachinko', icon: '🎰', label: '尾道パーラー', x: -7.5, z: -2.2, w: 4.2, h: 5.0, d: 3.4, body: [0.28, 0.10, 0.28], roof: [0.98, 0.18, 0.52], neon: [1.00, 0.22, 0.58] },
    { id: 'locKoban',    icon: '🚔', label: 'ドパ交番',     x: -2.6, z: -7.0, w: 3.0, h: 3.0, d: 2.6, body: [0.94, 0.96, 0.98], roof: [0.18, 0.28, 0.46], neon: [0.98, 0.18, 0.22] },
    { id: 'locHorse',    icon: '🏇', label: 'WINS競馬',    x:  2.8, z: -7.0, w: 3.6, h: 3.5, d: 2.8, body: [0.88, 0.96, 0.90], roof: [0.14, 0.76, 0.46], neon: [0.22, 0.94, 0.58] },
    { id: 'locBoat',     icon: '🚤', label: 'ボートピア',   x:  7.8, z: -2.2, w: 3.6, h: 3.4, d: 3.0, body: [0.86, 0.94, 0.98], roof: [0.14, 0.68, 0.96], neon: [0.26, 0.84, 1.00] },
    { id: 'locCasino',   icon: '🃏', label: '裏カジノ',     x: -8.2, z: -8.2, w: 3.2, h: 5.4, d: 2.8, body: [0.20, 0.05, 0.10], roof: [0.82, 0.08, 0.24], neon: [1.00, 0.16, 0.32] },
    { id: 'locCareer',   icon: '👔', label: '面接センター', x:  8.2, z: -8.2, w: 3.4, h: 5.0, d: 2.8, body: [0.82, 0.88, 0.96], roof: [0.28, 0.56, 0.94], neon: [0.40, 0.74, 1.00] },
    { id: 'locUniv',     icon: '🏫', label: '大学',         x: -2.8, z:  9.2, w: 4.2, h: 3.6, d: 2.8, body: [0.94, 0.90, 0.82], roof: [0.42, 0.48, 0.90], neon: [0.58, 0.66, 1.00] },
    { id: 'locParents',  icon: '🏡', label: '実家',         x:  3.0, z:  9.2, w: 3.6, h: 2.5, d: 2.8, body: [0.95, 0.88, 0.76], roof: [0.76, 0.36, 0.22], neon: [0.98, 0.72, 0.42] }
  ];

  // The title keeps its original sunset key. In town the sun moves across
  // the street; at night the cooler key leaves room for warm entrance lights.
  const TITLE_KEY = [0.48, 0.84, 0.36];
  const SKY_THEMES = [
    { sky: [0.42, 0.76, 0.98], fog: [0.48, 0.78, 0.96], sun: [1.00, 0.95, 0.82], dir: [-0.74, 0.60, 0.31], amb: 0.58, neon: 0.30 }, // 朝 (あつ森ブルー!)
    { sky: [0.34, 0.72, 0.98], fog: [0.42, 0.76, 0.98], sun: [1.00, 0.99, 0.92], dir: [-0.12, 0.96, 0.26], amb: 0.56, neon: 0.23 }, // 昼
    { sky: [0.94, 0.46, 0.36], fog: [0.82, 0.42, 0.38], sun: [1.00, 0.62, 0.34], dir: [0.88, 0.40, 0.24], amb: 0.58, neon: 0.85 }, // 夕焼け
    { sky: [0.09, 0.08, 0.24], fog: [0.10, 0.09, 0.26], sun: [0.50, 0.60, 0.96], dir: [0.58, 0.73, 0.36], amb: 0.44, neon: 0.83 }, // ネオン夜
    { sky: [0.04, 0.03, 0.12], fog: [0.05, 0.04, 0.14], sun: [0.36, 0.44, 0.80], dir: [0.32, 0.88, 0.35], amb: 0.37, neon: 0.92 }  // 深夜
  ];

  // 4x4 Matrix Math
  function mat4Persp(fovRad, aspect, near, far) {
    const f = 1 / Math.tan(fovRad / 2), nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  }
  function mat4LookAt(eye, ctr, up) {
    let zx = eye[0] - ctr[0], zy = eye[1] - ctr[1], zz = eye[2] - ctr[2];
    let len = Math.hypot(zx, zy, zz) || 1; zx /= len; zy /= len; zz /= len;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz) || 1; xx /= len; xy /= len; xz /= len;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([
      xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]), 1
    ]);
  }
  function mat4Mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }
  function projectToScreen(mvp, x, y, z, w, h) {
    const px = mvp[0] * x + mvp[4] * y + mvp[8] * z + mvp[12];
    const py = mvp[1] * x + mvp[5] * y + mvp[9] * z + mvp[13];
    const pw = mvp[3] * x + mvp[7] * y + mvp[11] * z + mvp[15];
    if (pw <= 0.2) return null;
    return { x: (px / pw * 0.5 + 0.5) * w, y: (0.5 - py / pw * 0.5) * h, d: pw };
  }

  function pushBox(buf, cx, cy, cz, sx, sy, sz, col, emissive = 0) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const faces = [
      { n: [0, 1, 0], v: [[-hx, hy, -hz], [-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz]] },
      { n: [0, 0, 1], v: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
      { n: [0, 0, -1], v: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
      { n: [1, 0, 0], v: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
      { n: [-1, 0, 0], v: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] }
    ];
    for (const f of faces) {
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const p = f.v[k];
        buf.push(cx + p[0], cy + p[1], cz + p[2], f.n[0], f.n[1], f.n[2], col[0], col[1], col[2], emissive);
      }
    }
  }

  function pushRotBox(buf, cx, cy, cz, sx, sy, sz, yaw, roll, col, emissive = 0) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw);
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const xf = (x, y, z) => {
      // Roll around local X (forward axis), then Yaw around world Y!
      const ry = y * cr - z * sr;
      const rz = y * sr + z * cr;
      return [x * cyw + rz * syw, ry, -x * syw + rz * cyw];
    };
    const faces = [
      { n: [0, 1, 0], v: [[-hx, hy, -hz], [-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz]] },
      { n: [0, 0, 1], v: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
      { n: [0, 0, -1], v: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
      { n: [1, 0, 0], v: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
      { n: [-1, 0, 0], v: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] }
    ];
    for (const f of faces) {
      const n = xf(f.n[0], f.n[1], f.n[2]);
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const p = xf(f.v[k][0], f.v[k][1], f.v[k][2]);
        buf.push(cx + p[0], cy + p[1], cz + p[2], n[0], n[1], n[2], col[0], col[1], col[2], emissive);
      }
    }
  }

  // Full 3-axis rotated box (Pitch around Z, Roll around X, then Yaw around Y)
  // Ideal for articulated horse legs, arched necks, crouched jockeys, and oval corner banking!
  function pushRot3Box(buf, cx, cy, cz, sx, sy, sz, yaw, pitch, roll, col, emissive = 0) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const xf = (x, y, z) => {
      // 1) Pitch around local Z (+X forward tilts up/down)
      const px = x * cp - y * sp;
      const py = x * sp + y * cp;
      // 2) Roll around local X (inward corner banking)
      const ry = py * cr - z * sr;
      const rz = py * sr + z * cr;
      // 3) Yaw around world Y (+X faces heading)
      return [px * cyw + rz * syw, ry, -px * syw + rz * cyw];
    };
    const faces = [
      { n: [0, 1, 0], v: [[-hx, hy, -hz], [-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz]] },
      { n: [0, -1, 0], v: [[-hx, -hy, hz], [-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz]] },
      { n: [0, 0, 1], v: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
      { n: [0, 0, -1], v: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
      { n: [1, 0, 0], v: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
      { n: [-1, 0, 0], v: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] }
    ];
    for (const f of faces) {
      const n = xf(f.n[0], f.n[1], f.n[2]);
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const p = xf(f.v[k][0], f.v[k][1], f.v[k][2]);
        buf.push(cx + p[0], cy + p[1], cz + p[2], n[0], n[1], n[2], col[0], col[1], col[2], emissive);
      }
    }
  }

  // Shared WebGL shader factory (with hemisphere sky/ground shading + realistic glossy sheen)
  function createGLProgram(gl, street = false) {
    const vsSrc = `
      attribute vec3 aPos; attribute vec3 aNorm; attribute vec3 aCol; attribute float aEmissive;
      uniform mat4 uMVP;
      varying vec3 vWorld; varying vec3 vNorm; varying vec3 vCol; varying float vEmissive; varying float vDepth;
      void main() {
        vec4 p = uMVP * vec4(aPos, 1.0);
        vWorld = aPos; gl_Position = p; vNorm = aNorm; vCol = aCol; vEmissive = aEmissive; vDepth = p.w;
      }
    `;
    const fsSrc = `
      precision mediump float;
      varying vec3 vWorld; varying vec3 vNorm; varying vec3 vCol; varying float vEmissive; varying float vDepth;
      uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uFogCol;
      uniform float uAmbient; uniform float uNeonBoost; uniform float uFogStart; uniform float uFogSpan;
      void main() {
        vec3 n = normalize(vNorm);
        vec3 s = normalize(uSunDir);
        float diff = max(dot(n, s), 0.0);
        float hemi = 0.88 + 0.14 * n.y;
        vec3 halfV = normalize(s + vec3(0.0, 0.35, 0.92));
        float spec = pow(max(dot(n, halfV), 0.0), 18.0) * 0.18;
        vec3 lit = vCol * (uAmbient * hemi + diff * uSunCol * 0.72) + uSunCol * spec * (1.0 - min(vEmissive, 1.0));
        // Soft rim light lifts silhouettes off the background (esp. at night).
        float rim = pow(1.0 - abs(n.z), 2.4) * 0.16;
        vec3 col = lit + vCol * vEmissive * uNeonBoost + uSunCol * rim;
        // Gentle colour grade: slight saturation + contrast, no clipping of neon.
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(luma), col, 1.12);
        col = (col - 0.5) * 1.05 + 0.5;
        ${street ? `
        // World-locked grain and masonry courses stay fixed as the camera orbits.
        vec3 cell = floor(vWorld * 18.0);
        float grain = fract(dot(mod(cell, 31.0), vec3(.371,.629,.153)));
        float course = step(.948, fract(vWorld.y * 4.0)) * (1.0 - abs(n.y));
        float shade = smoothstep(.08, 1.1, vWorld.y);
        col *= (.92 + .08 * shade + .055 * grain - .065 * course);
        col = mix(vec3(dot(col, vec3(.21,.72,.07))), col, .72);
        col = col / (vec3(.88) + .28 * max(col, vec3(0.0)));
        ` : ''}
        float fogF = clamp((vDepth - uFogStart) / uFogSpan, 0.0, 0.75);
        gl_FragColor = vec4(mix(col, uFogCol, fogF), 1.0);
      }
    `;
    const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
    const prog = gl.createProgram();
    gl.attachShader(prog, mk(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    return {
      prog,
      aPos: gl.getAttribLocation(prog, 'aPos'),
      aNorm: gl.getAttribLocation(prog, 'aNorm'),
      aCol: gl.getAttribLocation(prog, 'aCol'),
      aEmissive: gl.getAttribLocation(prog, 'aEmissive'),
      uMVP: gl.getUniformLocation(prog, 'uMVP'),
      uSunDir: gl.getUniformLocation(prog, 'uSunDir'),
      uSunCol: gl.getUniformLocation(prog, 'uSunCol'),
      uFogCol: gl.getUniformLocation(prog, 'uFogCol'),
      uAmbient: gl.getUniformLocation(prog, 'uAmbient'),
      uNeonBoost: gl.getUniformLocation(prog, 'uNeonBoost'),
      uFogStart: gl.getUniformLocation(prog, 'uFogStart'),
      uFogSpan: gl.getUniformLocation(prog, 'uFogSpan')
    };
  }

  function bindVbo(gl, L, vbo) {
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    const s = 40;
    gl.enableVertexAttribArray(L.aPos); gl.vertexAttribPointer(L.aPos, 3, gl.FLOAT, false, s, 0);
    gl.enableVertexAttribArray(L.aNorm); gl.vertexAttribPointer(L.aNorm, 3, gl.FLOAT, false, s, 12);
    gl.enableVertexAttribArray(L.aCol); gl.vertexAttribPointer(L.aCol, 3, gl.FLOAT, false, s, 24);
    gl.enableVertexAttribArray(L.aEmissive); gl.vertexAttribPointer(L.aEmissive, 1, gl.FLOAT, false, s, 36);
  }

  function acquireWebGL(canvas) {
    if (!canvas) return null;
    const opts = { antialias: true, alpha: false, powerPreference: 'high-performance' };
    return canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts) || null;
  }

  function syncCanvasSize(canvas) {
    const rect = canvas.getBoundingClientRect();
    const cw = rect.width || canvas.clientWidth;
    const ch = rect.height || canvas.clientHeight;
    if (cw < 16 || ch < 16) return null;
    const maxDpr = cw >= 700 ? 2.5 : 2.0;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const w = Math.max(1, Math.round(cw * dpr));
    const h = Math.max(1, Math.round(ch * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { w, h, aspect: cw / ch };
  }

  function releaseWebGL(gl, vbos, L) {
    if (!gl) return;
    try {
      (vbos || []).forEach(v => { if (v) gl.deleteBuffer(v); });
      if (L && L.prog) gl.deleteProgram(L.prog);
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    } catch (_) {}
  }

  // Build Hyper-Detailed Realistic Japanese 3D Town static mesh!
  function buildTownMesh(mode) {
    const buf = [];
    // Vast lush ground base + warm neighborhood lawn plots
    pushBox(buf, 0, -0.26, 0, 42, 0.50, 42, [.33,.37,.31], 0);
    // Mowing stripes on the lawn for ground texture/depth
    for (let gx = -18; gx <= 18; gx += 3) {
      if (Math.abs(gx) < 4.2) continue;
      pushBox(buf, gx, 0.012, 0, 1.5, 0.025, 40, [.36,.40,.34], 0);
    }
    // Raised concrete sidewalks flanking the 2 main roads!
    pushBox(buf, 0, 0.03, 0, 6.6, 0.07, 34, [0.76, 0.75, 0.72], 0);
    pushBox(buf, 0, 0.03, 1.2, 34, 0.07, 6.2, [0.76, 0.75, 0.72], 0);
    // Dark realistic Japanese Asphalt 2-Lane Roads!
    pushBox(buf, 0, 0.055, 0, 4.2, 0.05, 34, [0.20, 0.22, 0.26], 0);
    pushBox(buf, 0, 0.055, 1.2, 34, 0.05, 3.8, [0.20, 0.22, 0.26], 0);
    // Dashed white center lane lines!
    for (let z = -15; z <= 15; z += 2.2) {
      if (Math.abs(z - 1.2) < 3.4) continue;
      pushBox(buf, 0, 0.085, z, 0.12, 0.02, 1.15, [0.95, 0.96, 0.98], 0.15);
    }
    for (let x = -15; x <= 15; x += 2.2) {
      if (Math.abs(x) < 3.6) continue;
      pushBox(buf, x, 0.085, 1.2, 1.15, 0.02, 0.12, [0.95, 0.96, 0.98], 0.15);
    }
    // Service lane and tiled approaches to the southern shopping block.
    for (const side of [-1, 1]) {
      pushBox(buf, side * 7.2, .04, 7.1, 10.1, .056, 1.75, [.27,.28,.29], 0);
      for (let i = 0; i < 9; i++) {
        pushBox(buf, side * (5.45 + i * .68), .046, 9.42, .66, .06, 2.84, [.52,.5,.46], 0);
      }
      pushBox(buf, side * 8.1, .09, 10.4, 5.9, .07, .11, [.78,.72,.61], 0);
    }
    // Crisp White Zebra Crosswalks (横断歩道) on all 4 sides of the central intersection!
    for (let k = -1.5; k <= 1.51; k += 0.6) {
      pushBox(buf, k, 0.088, -1.35, 0.30, 0.02, 1.15, [0.96, 0.97, 0.99], 0.2);
      pushBox(buf, k, 0.088,  3.75, 0.30, 0.02, 1.15, [0.96, 0.97, 0.99], 0.2);
      pushBox(buf, -2.75, 0.088, 1.2 + k * 0.9, 1.15, 0.02, 0.28, [0.96, 0.97, 0.99], 0.2);
      pushBox(buf,  2.75, 0.088, 1.2 + k * 0.9, 1.15, 0.02, 0.28, [0.96, 0.97, 0.99], 0.2);
    }
    // Yellow Tactile Paving (点字ブロック) along sidewalks + Steel Guardrails + Manholes!
    for (const sx of [-2.45, 2.45]) {
      pushBox(buf, sx, 0.075, -8.0, 0.24, 0.02, 11.0, [0.96, 0.80, 0.14], 0.2);
      pushBox(buf, sx, 0.075,  9.5, 0.24, 0.02, 9.0,  [0.96, 0.80, 0.14], 0.2);
      // White metal Japanese guardrails
      pushBox(buf, sx * 0.92, 0.42, -5.2, 0.08, 0.12, 3.6, [0.92, 0.94, 0.96], 0.15);
      pushBox(buf, sx * 0.92, 0.42,  6.2, 0.08, 0.12, 3.6, [0.92, 0.94, 0.96], 0.15);
    }
    // Iron manhole covers on asphalt
    for (const [mx, mz] of [[0.8, -5.0], [-0.9, 6.8], [6.2, 0.4], [-6.5, 2.0]]) {
      pushBox(buf, mx, 0.084, mz, 0.52, 0.02, 0.52, [0.34, 0.36, 0.40], 0);
    }

    // Japanese Utility Poles (電柱) with transformers + Overhead Power Lines + Warm Streetlamps!
    const polePts = [[-3.1, -6.2], [3.1, -6.2], [-3.1, 6.2], [3.1, 6.2], [-9.2, 4.1], [9.2, 4.1], [-9.2, -1.6], [9.2, -1.6]];
    for (const [px, pz] of polePts) {
      pushBox(buf, px, 2.4, pz, 0.20, 4.8, 0.20, [0.56, 0.58, 0.60], 0); // Concrete utility pole
      pushBox(buf, px, 4.35, pz, 1.25, 0.10, 0.10, [0.38, 0.40, 0.44], 0); // Crossbar
      pushBox(buf, px + 0.24, 3.65, pz, 0.34, 0.56, 0.34, [0.46, 0.48, 0.52], 0); // Pole transformer!
      // Glowing warm Japanese streetlamp arm!
      pushBox(buf, px * 0.92, 3.25, pz, 0.55, 0.10, 0.12, [0.76, 0.78, 0.82], 0.1);
      pushBox(buf, px * 0.86, 3.16, pz, 0.28, 0.16, 0.28, [1.0, 0.90, 0.56], 1.15);
    }
    // Overhead power cables spanning between poles!
    pushBox(buf, -3.1, 4.35, 0, 0.04, 0.04, 12.4, [0.14, 0.15, 0.18], 0);
    pushBox(buf,  3.1, 4.35, 0, 0.04, 0.04, 12.4, [0.14, 0.15, 0.18], 0);
    pushBox(buf, 0, 4.35, -6.2, 6.2, 0.04, 0.04, [0.14, 0.15, 0.18], 0);
    pushBox(buf, 0, 4.35,  6.2, 6.2, 0.04, 0.04, [0.14, 0.15, 0.18], 0);

    // Iconic Japanese Street Props: Vending Machines, Red Postbox, Garbage Net, Parked Bikes!
    const vendPts = [[-5.0, 3.4, [0.92, 0.14, 0.18]], [5.1, 3.4, [0.14, 0.58, 0.96]], [-5.0, -0.6, [0.96, 0.82, 0.14]]];
    for (const [vx, vz, vc] of vendPts) {
      pushBox(buf, vx, 0.72, vz, 0.72, 1.44, 0.48, vc, 0.18);
      pushBox(buf, vx, 0.92, vz + 0.25, 0.56, 0.62, 0.04, [0.96, 0.98, 1.0], 1.05); // Glowing drink display!
      pushBox(buf, vx, 0.34, vz + 0.25, 0.54, 0.22, 0.04, [0.14, 0.16, 0.20], 0); // Pickup slot
    }
    // Classic Red Japanese Postbox (郵便ポスト)
    pushBox(buf, 3.3, 0.25, 4.4, 0.18, 0.5, 0.18, [0.35, 0.36, 0.40], 0);
    pushBox(buf, 3.3, 0.78, 4.4, 0.44, 0.68, 0.38, [0.94, 0.16, 0.16], 0.22);
    // Blue-Net Garbage Collection Spot (ゴミ集積所) near Junchan's Apartment!
    pushBox(buf, -5.2, 0.26, 6.1, 1.15, 0.52, 0.85, [0.18, 0.46, 0.92], 0.18);
    pushBox(buf, -5.2, 0.38, 6.1, 0.85, 0.36, 0.62, [0.92, 0.94, 0.96], 0.08);
    // Parked Bicycles (駐輪場) outside Halows & Apartment!
    for (const [bx, bz] of [[-5.6, 5.2], [5.8, 5.5], [6.4, 5.5]]) {
      pushBox(buf, bx, 0.26, bz, 0.12, 0.42, 0.85, [0.22, 0.26, 0.32], 0);
      pushBox(buf, bx, 0.56, bz, 0.16, 0.14, 0.55, [0.88, 0.24, 0.30], 0.15);
    }

    // Lush Layered Japanese Street Trees & Flowerbeds!
    const treePts = [[-4.2, 7.6], [4.2, 7.6], [-4.2, -4.5], [4.2, -4.5], [-11.4, 1.2], [11.4, 1.2], [-10.8, 9.6], [10.8, 9.6], [-5.2, -9.8], [5.4, -9.8]];
    for (const [tx, tz] of treePts) {
      pushBox(buf, tx + 0.35, 0.03, tz + 0.35, 1.7, 0.03, 1.7, [0.10, 0.22, 0.12], 0); // tree shadow
      pushBox(buf, tx, 0.10, tz, 1.05, 0.18, 1.05, [0.58, 0.56, 0.52], 0); // Tree planter curb
      pushBox(buf, tx, 0.82, tz, 0.36, 1.45, 0.36, [0.46, 0.28, 0.16], 0);
      pushBox(buf, tx, 1.88, tz, 1.55, 1.05, 1.55, [0.16, 0.58, 0.24], 0);
      pushBox(buf, tx, 2.52, tz, 1.08, 0.72, 1.08, [0.24, 0.72, 0.30], 0.06);
    }
    const flowers = [[-3.5, 6.2, [1, 0.4, 0.6]], [3.5, 6.2, [1, 0.85, 0.2]], [-3.5, -4.4, [0.5, 0.8, 1]], [3.5, -4.4, [1, 0.5, 0.3]]];
    for (const [fx, fz, fc] of flowers) {
      pushBox(buf, fx, 0.14, fz, 0.34, 0.18, 0.34, fc, 0.28);
      pushBox(buf, fx + 0.42, 0.14, fz + 0.32, 0.28, 0.16, 0.28, [1, 0.95, 0.5], 0.28);
    }

    // Water beyond the promenade, with sun glints and the hills of Mukaishima.
    pushBox(buf,0,.11,-22,49,.06,15,[.045,.39,.48],.15);
    pushBox(buf,0,.095,-12.3,35,.1,4.5,[.67,.63,.55]);
    for(let j=0;j<2;j++)pushBox(buf,0,.19,-13.3-j*.65,39,.06,.09,[.22,.25,.26]);
    for(let i=-24;i<=24;i++) {
      pushBox(buf,i*.8,.15,-13.6,.16,.05,1.2,[.34,.29,.24]);
      pushBox(buf,i*.8,.18,-17-(i*i%11)*.57,.45+(i*i%5)*.32,.02,.075,[.52,.78,.77],.28);
    }
    for(let i=-8;i<=8;i++){
      const h=3.8+Math.cos(i*.7)*1.7;
      pushBox(buf,i*3,h/2,-30,3.1,h,5,[.16,.37,.29]);
      pushBox(buf,i*3,.75,-26,2,1.5,2,[.79,.74,.61]);
      pushBox(buf,i*3,1.56,-26,2.2,.18,2.2,[.22,.29,.32]);
    }
    // Terraced housing and fruit trees beyond the western and eastern lanes.
    for(const side of [-1,1]) for(let row=0;row<3;row++){
      const x=side*(13.8+row*3.2),y=.48+row*1.55;
      pushBox(buf,x,y/2,0,3.18,y,26,[.31,.37,.3]);
      for(let i=-2;i<=2;i++){
        const z=i*4.8+row%2;
        pushBox(buf,x,y+1,z,2.5,2,2.9,[.8,.72,.59]);
        for(const d of [-1,1])pushRotBox(buf,x+d*.7,y+2.27,z,1.68,.16,3.3,0,-d*.38,[.18,.22,.24]);
        pushBox(buf,x-side*1.27,y+1,z,.06,.8,1.8,[.92,.69,.38],.27);
        pushBox(buf,x,y+.9,z+2.3,.2,1.8,.2,[.27,.18,.09]);
        pushBox(buf,x,y+1.8,z+2.3,1.4,1.4,1.32,[.2,.44,.19]);
        pushBox(buf,x-side*.7,y+2,z+2.1,.2,.2,.2,[1,.53,.1],.36);
      }
    }
    // Individually Sculpted Realistic Japanese Landmark Buildings!
    for (const b of BUILDINGS) {
      const doorZ = b.z > 1.2 ? b.z - b.d * 0.5 - 0.05 : b.z + b.d * 0.5 + 0.05;

      const faceDir = b.z > 1.2 ? -1 : 1;

      // Soft contact shadow (offset flat dark slab) grounds the building
      pushBox(buf, b.x + 0.55, 0.035, b.z + 0.55, b.w + 0.9, 0.03, b.d + 0.9, [0.10, 0.20, 0.12], 0);
      // Foundation concrete plinth + main structure
      pushBox(buf, b.x, 0.10, b.z, b.w + 0.22, 0.20, b.d + 0.22, [0.54, 0.54, 0.56], 0);
      pushBox(buf, b.x, b.h * 0.5, b.z, b.w, b.h, b.d, b.body.map(v => v * .78), 0.02);

      // Unique architectural details per building!
      if (b.id === 'locQuay') {
        for(const side of [-1,1])pushRotBox(buf,side*1.55,2.93,b.z,3.4,.17,3.05,0,-side*.27,b.roof);
        for(let i=-6;i<=6;i++)pushBox(buf,i*.42,2.24,doorZ,.12,.62,.15,[.52,.32,.17]);
        pushBox(buf,0,1.85,doorZ+.1,4.9,.19,.15,[.2,.6,.63],.6);
      } else if (b.id === 'locHome') {
        // ボロアパート: 2F balcony + laundry + AC outdoor units + exterior metal staircase!
        pushBox(buf, b.x, b.h + 0.15, b.z, b.w + 0.32, 0.28, b.d + 0.32, [0.46, 0.44, 0.52], 0.05);
        pushBox(buf, b.x, 1.55, b.z - b.d * 0.5 - 0.22, b.w * 0.88, 0.14, 0.44, [0.68, 0.68, 0.72], 0); // 2F balcony
        pushBox(buf, b.x, 1.92, b.z - b.d * 0.5 - 0.40, b.w * 0.88, 0.46, 0.06, [0.40, 0.44, 0.52], 0); // Handrail
        pushBox(buf, b.x - 0.7, 2.1, b.z - b.d * 0.5 - 0.24, 0.38, 0.42, 0.08, [0.95, 0.96, 1.0], 0.2); // Hanging laundry!
        pushBox(buf, b.x + 0.5, 2.1, b.z - b.d * 0.5 - 0.24, 0.34, 0.38, 0.08, [0.36, 0.76, 0.98], 0.2);
        // AC Outdoor Compressor Units (室外機)!
        pushBox(buf, b.x + b.w * 0.5 + 0.20, 0.45, b.z, 0.34, 0.46, 0.55, [0.84, 0.85, 0.86], 0);
        pushBox(buf, b.x - b.w * 0.5 - 0.30, 1.25, b.z, 0.55, 2.1, 0.75, [0.48, 0.50, 0.54], 0); // Exterior stairs
      } else if (b.id === 'locHalows') {
        // スーパー『ハローズ』: Giant orange rooftop billboard + striped awning + parking lot & parked kei-car!
        pushBox(buf, b.x, b.h + 0.15, b.z, b.w + 0.26, 0.28, b.d + 0.26, [0.96, 0.46, 0.12], 0.25);
        pushBox(buf, b.x, b.h + 0.88, b.z - 0.3, b.w * 0.82, 1.15, 0.35, [1.0, 0.52, 0.10], 0.92); // Giant Halows Sign!
        pushBox(buf, b.x, 1.48, doorZ - 0.28, b.w * 0.76, 0.16, 0.65, [0.98, 0.68, 0.18], 0.35); // Entrance awning
        // Glass automatic sliding doors
        pushBox(buf, b.x, 0.75, doorZ, 1.65, 1.38, 0.10, [0.68, 0.92, 1.0], 0.75);
        // Supermarket Parking Lot & White Kei-Car!
        pushBox(buf, b.x + 1.8, 0.05, b.z + 2.6, 3.6, 0.04, 2.4, [0.24, 0.26, 0.30], 0);
        pushBox(buf, b.x + 1.8, 0.34, b.z + 2.6, 1.35, 0.44, 0.78, [0.94, 0.95, 0.97], 0.12);
        pushBox(buf, b.x + 1.8, 0.64, b.z + 2.6, 0.88, 0.30, 0.70, [0.64, 0.82, 0.96], 0.25);
      } else if (b.id === 'locPachinko') {
        // 尾道パーラー: Glitzy vertical LED marquee pillars + rooftop golden Crown & P&S neon!
        pushBox(buf, b.x, b.h + 0.35, b.z, b.w + 0.35, 0.65, b.d + 0.35, [0.98, 0.16, 0.52], 0.75);
        pushBox(buf, b.x, b.h + 1.05, b.z, 1.8, 0.85, 1.8, [1.0, 0.84, 0.16], 1.15); // Rooftop Crown!
        for (const px of [-b.w * 0.46, b.w * 0.46]) {
          pushBox(buf, b.x + px, b.h * 0.5, b.z + b.d * 0.5 + 0.14, 0.34, b.h * 0.92, 0.24, [0.22, 0.92, 1.0], 1.15);
        }
        pushBox(buf, b.x, b.h * 0.65, b.z + b.d * 0.5 + 0.12, b.w * 0.76, 0.75, 0.18, [1.0, 0.86, 0.18], 1.2);
      } else if (b.id === 'locKoban') {
        // 🚔 ドパ交番: Classic Japanese Police Box with Gold Crest & Glowing Red Globe Lantern!
        pushBox(buf, b.x, b.h + 0.16, b.z, b.w + 0.26, 0.30, b.d + 0.26, [0.16, 0.24, 0.42], 0.15);
        pushBox(buf, b.x, b.h + 0.62, b.z + b.d * 0.46, 0.72, 0.72, 0.16, [1.0, 0.84, 0.16], 0.95); // Gold Police Crest!
        pushBox(buf, b.x + 1.15, 2.05, b.z + b.d * 0.5 + 0.24, 0.42, 0.42, 0.42, [1.0, 0.12, 0.16], 1.55); // Red Koban Lantern!
      } else if (b.id === 'locUniv') {
        // 大学: Classic Brick Campus + Iconic Clock Tower (時計台)!
        pushBox(buf, b.x, b.h + 0.18, b.z, b.w + 0.26, 0.32, b.d + 0.26, [0.36, 0.42, 0.78], 0.15);
        pushBox(buf, b.x, b.h + 1.1, b.z, 1.45, 1.75, 1.45, [0.88, 0.82, 0.72], 0.05);
        pushBox(buf, b.x, b.h + 1.2, b.z - 0.76, 0.90, 0.90, 0.10, [0.98, 0.98, 1.0], 0.85); // Clock face!
        pushBox(buf, b.x, b.h + 2.15, b.z, 1.65, 0.45, 1.65, [0.28, 0.34, 0.68], 0.2);
      } else if (b.id === 'locParents') {
        // 実家: Traditional Japanese tiled pitched roof (瓦屋根) + concrete block wall (ブロック塀)!
        pushBox(buf, b.x, b.h + 0.18, b.z, b.w + 0.46, 0.34, b.d + 0.46, [0.30, 0.32, 0.38], 0.04);
        pushBox(buf, b.x, b.h + 0.55, b.z, b.w * 0.76, 0.42, b.d * 0.72, [0.24, 0.26, 0.32], 0.04);
        pushBox(buf, b.x, b.h + 0.88, b.z, b.w * 0.46, 0.26, b.d * 0.40, [0.20, 0.22, 0.28], 0.04);
        // Garden concrete block wall
        pushBox(buf, b.x - 1.4, 0.45, b.z - b.d * 0.5 - 0.55, 1.2, 0.9, 0.16, [0.70, 0.70, 0.68], 0);
        pushBox(buf, b.x + 1.4, 0.45, b.z - b.d * 0.5 - 0.55, 1.2, 0.9, 0.16, [0.70, 0.70, 0.68], 0);
      } else if (b.id === 'locCareer') {
        // 面接センター: Glass Curtain-Wall Office Tower + Rooftop AC Penthouse!
        pushBox(buf, b.x, b.h + 0.25, b.z, b.w * 0.55, 0.55, b.d * 0.55, [0.64, 0.68, 0.74], 0.05);
        for (let fy = 1.0; fy < b.h - 0.4; fy += 1.05) {
          pushBox(buf, b.x, fy, b.z + b.d * 0.5 + 0.04, b.w * 0.84, 0.62, 0.06, [0.56, 0.84, 1.0], 0.52);
        }
      } else {
        // WINS / Boat / Casino stylized roofs + rooftop signs!
        pushBox(buf, b.x, b.h + 0.18, b.z, b.w + 0.34, 0.36, b.d + 0.34, b.roof, 0.22);
        pushBox(buf, b.x, b.h + 0.52, b.z, b.w * 0.72, 0.32, b.d * 0.72, b.roof, 0.30);
      }

      // Build in local frontage coordinates so both sides of town face the road.
      const front = (x, y, offset, width, height, depth, color, glow = 0) =>
        pushBox(buf, b.x + x, y, doorZ + faceDir * offset, width, height, depth, color, glow);
      const frame = [.13,.145,.16];
      const glass = [.18,.29,.34];
      const warm = [1,.77,.47];
      const arcade = b.id === 'locCenter';
      const residential = b.id === 'locHome' || b.id === 'locParents';
      const canopy = residential ? 1.35 : b.w * .96;
      front(0, 1.64, .18, canopy, .16, .62, frame);
      front(0, 1.6, .5, canopy, .042, .04, residential ? warm : b.neon, .65);
      front(0, .8, .11, 1.22, 1.55, .14, frame);
      for (const side of [-1, 1]) {
        front(side * .29, .84, .19, .53, 1.32, .035, residential ? [.34,.22,.15] : glass);
        front(side * .08, .79, .23, .03, .34, .04, warm, .25);
        const x = side * b.w * .31;
        front(x, .91, .09, b.w * .23, 1.03, .12, frame);
        front(x, .91, .16, b.w * .21, .93, .035, residential ? warm : glass, .24);
        front(x, .91, .19, .045, .96, .05, frame);
        front(x, 1.25, .19, b.w * .22, .035, .05, warm, .3);
        if (arcade) {
          front(side * 1.9, 1.55, .14, .15, 3, .25, frame);
          front(side * 1.9, 1.55, .28, .055, 2.9, .04, b.neon, .95);
        }
      }
      if (arcade) {
        front(0, 2.51, .08, 3.54, 1.28, .16, frame);
        const pixels = ['001110000','001110000','000100000','000100110','011111110','111111111','100000001'];
        pixels.forEach((row, y) => [...row].forEach((cell, x) => {
          if (cell === '1') front((x - 4) * .17, 2.97 - y * .15, .19, .155, .135, .05, warm, .85);
        }));
      } else {
        front(0, 1.94, .09, canopy * .82, .29, .13, residential ? frame : b.neon, .3);
      }
      front(0, .09, .53, 1.6, .05, .85, [.44,.42,.39]);
      for (let y = 2.65; y < b.h - .24 && !arcade; y += 1.12) {
        for (const side of [-1, 1]) {
          front(side * b.w * .26, y, .1, .85, .76, .12, frame);
          front(side * b.w * .26, y, .18, .76, .65, .05, side === 1 ? warm : glass, .26);
        }
      }
    }
    return new Float32Array(buf);
  }

  // ===== TOWN 3D RENDERER (Title Cinematic + Living Japanese 3D Street!) =====
  function createTownRenderer(canvas, mode = 'town') {
    const gl = acquireWebGL(canvas);
    const L = gl ? createGLProgram(gl, true) : null;
    const staticMesh = buildTownMesh(mode);
    const staticVbo = gl ? gl.createBuffer() : null;
    const dynVbo = gl ? gl.createBuffer() : null;
    if (gl) {
      gl.bindBuffer(gl.ARRAY_BUFFER, staticVbo);
      gl.bufferData(gl.ARRAY_BUFFER, staticMesh, gl.STATIC_DRAW);
    }

    const dynBuf = [];
    const state = {
      time: 0,
      timeSlot: 0,
      junX: -4.6,
      junZ: 4.0,
      targetX: -4.6,
      targetZ: 4.0,
      joyX: 0,
      joyY: 0,
      keyX: 0,
      keyY: 0,
      sprinting: false,
      camZoom: 1.0,
      camYaw: 0,
      heading: 0,
      smoothX: -4.6,
      smoothZ: 4.0,
      walkPhase: 0,
      walking: false,
      onArrive: null,
      nearestBldg: null,
      lastMVP: null,
      cars: [
        { axis: 'z', pos: -12, lane:  1.0, speed:  4.8, col: [0.95, 0.24, 0.32] },
        { axis: 'z', pos:  10, lane: -1.0, speed: -4.4, col: [0.94, 0.96, 0.98] },
        { axis: 'x', pos: -11, lane:  2.1, speed:  4.2, col: [0.98, 0.80, 0.16] }
      ],
      npcs: [
        { axis: 'z', pos: -8, lane: -2.85, speed:  1.35, top: [0.22, 0.42, 0.86], hair: [0.15, 0.12, 0.10] },
        { axis: 'z', pos:  7, lane:  2.85, speed: -1.20, top: [0.92, 0.36, 0.56], hair: [0.58, 0.56, 0.60] },
        { axis: 'x', pos: -7, lane:  3.65, speed:  1.25, top: [0.24, 0.74, 0.42], hair: [0.28, 0.18, 0.10] },
        { axis: 'x', pos:  8, lane: -1.35, speed: -1.40, top: [0.96, 0.62, 0.18], hair: [0.12, 0.12, 0.14] }
      ]
    };

    function getAvatarColors() {
      const avApi = window.__JUN_AVATAR;
      const core = window.__JUN_CORE;
      const av = (avApi && core) ? avApi.getAvatar(core.getSave()) : null;
      const rgb = (h, fb) => avApi && h ? avApi.hexToRgb01(h) : fb;
      return {
        hair: rgb(av && av.hairColor, [0.12, 0.10, 0.18]),
        skin: rgb(av && av.skinColor, [0.98, 0.86, 0.74]),
        top:  rgb(av && av.topColor,  [0.24, 0.32, 0.48]),
        bot:  rgb(av && av.bottomColor, [0.14, 0.18, 0.28]),
        sock: rgb(av && av.sockColor, [0.96, 0.96, 0.96]),
        shoe: rgb(av && av.shoeColor, [0.88, 0.14, 0.28]),
        hat:  av ? av.hat : 'none'
      };
    }

    const sphereNormals = [];
    const normal = (column, row) => {
      const angle = column * Math.PI / 6;
      const latitude = row * Math.PI / 8;
      return [Math.cos(angle) * Math.sin(latitude), Math.cos(latitude), Math.sin(angle) * Math.sin(latitude)];
    };
    for (let row = 0; row < 8; row++) {
      for (let column = 0; column < 12; column++) {
        const a = normal(column, row), b = normal(column + 1, row);
        const c = normal(column + 1, row + 1), d = normal(column, row + 1);
        sphereNormals.push(a, b, c, a, c, d);
      }
    }

    function buildDynamicMesh() {
      dynBuf.length = 0;
      const t = state.time;

      // Local train and the cross-channel ferry travel independently.
      const train=(t*4.5)%55-28, ferry=Math.sin(t*.12)*12;
      for(let car=0;car<2;car++){
        const x=train-car*4.3;
        pushBox(dynBuf,x,1,-13.65,4.15,1.4,1.14,[.98,.67,.12],.12);
        pushBox(dynBuf,x,1.75,-13.65,4.18,.13,1.19,[.49,.52,.53]);
        for(let i=-2;i<=2;i++)pushBox(dynBuf,x+i*.77,1.18,-13.06,.57,.52,.035,[.21,.35,.39],.29);
      }
      const tide=.52+Math.sin(t*1.5)*.045;
      pushBox(dynBuf,ferry,tide,-18,4,.61,1.63,[.89,.9,.83]);
      pushBox(dynBuf,ferry,tide-.21,-18,4.05,.14,1.67,[.83,.23,.1]);
      pushBox(dynBuf,ferry,tide+.53,-18,2.2,.53,1.3,[.34,.52,.53]);
      pushBox(dynBuf,ferry,tide+.87,-18,2.6,.15,1.47,[.99,.97,.89]);

      // Working 3D Japanese Traffic Lights (信号機: cycles Green -> Yellow -> Red!)
      const sigCycle = t % 9;
      const sigCol = sigCycle < 4.5 ? [0.12, 0.96, 0.45] : sigCycle < 5.8 ? [1.0, 0.84, 0.14] : [1.0, 0.18, 0.22];
      for (const [sx, sz] of [[-2.6, -1.6], [2.6, 4.0]]) {
        pushBox(dynBuf, sx, 1.85, sz, 0.16, 3.7, 0.16, [0.68, 0.70, 0.74], 0);
        pushBox(dynBuf, sx, 3.55, sz, 0.95, 0.34, 0.28, [0.20, 0.22, 0.26], 0);
        pushBox(dynBuf, sx, 3.55, sz + (sz < 0 ? 0.16 : -0.16), 0.26, 0.22, 0.06, sigCol, 1.45);
      }

      // Fluttering Japanese Nobori Flags (特売＆大当りのぼり旗!) outside Halows & Pachinko!
      const wave = Math.sin(t * 7.5) * 0.16;
      for (const [fx, fz, fc] of [[5.6, 2.7, [1.0, 0.46, 0.10]], [6.4, 2.7, [1.0, 0.86, 0.14]], [-5.8, -0.3, [1.0, 0.18, 0.56]], [-6.6, -0.3, [0.20, 0.88, 1.0]]]) {
        pushBox(dynBuf, fx, 1.05, fz, 0.06, 2.1, 0.06, [0.92, 0.94, 0.96], 0);
        pushRotBox(dynBuf, fx + 0.26, 1.38, fz, 0.48, 1.15, 0.05, wave, 0, fc, 0.65);
      }

      // Sun / moon / stars by time slot (title uses the sunset theme)
      const slot = mode === 'title' ? 2 : (state.timeSlot % 5);
      if (slot <= 2) {
        const sunY = slot === 0 ? 9.5 : slot === 1 ? 13.5 : 7.5;
        const sunCol = slot === 2 ? [1.0, 0.55, 0.28] : [1.0, 0.92, 0.62];
        pushBox(dynBuf, -13, sunY, -16, 2.6, 2.6, 0.4, sunCol, 1.5);
        pushBox(dynBuf, -13, sunY, -16.2, 3.8, 3.8, 0.3, sunCol, 0.45);
      } else {
        pushBox(dynBuf, 11, 12.5, -16, 1.7, 1.7, 0.4, [0.96, 0.97, 1.0], 1.25);
        pushBox(dynBuf, 11.55, 12.85, -15.8, 1.35, 1.35, 0.4, [0.10, 0.10, 0.26], 0.1);
        for (let si = 0; si < 42; si++) {
          const sx2 = -17 + ((si * 37) % 35);
          const sy2 = 8.5 + ((si * 23) % 7);
          const tw = 0.55 + 0.45 * Math.sin(t * 2.4 + si * 1.7);
          pushBox(dynBuf, sx2, sy2, -17, 0.14, 0.14, 0.1, [1, 1, 1], 0.9 * tw);
        }
      }

      // Ambient particles: petals by day, fireflies at night
      for (let pi = 0; pi < 26; pi++) {
        const px2 = -11 + ((pi * 29 + t * (0.55 + (pi % 5) * 0.13)) % 22);
        const pz2 = -9 + ((pi * 17) % 19);
        const py2 = 0.7 + ((pi * 13) % 10) * 0.28 + Math.sin(t * 1.8 + pi * 2.1) * 0.22;
        if (slot >= 3) {
          const glow = 0.5 + 0.5 * Math.sin(t * 3.1 + pi * 1.9);
          pushBox(dynBuf, px2, py2, pz2, 0.09, 0.09, 0.09, [0.85, 1.0, 0.45], 0.4 + glow * 1.1);
        } else {
          pushRotBox(dynBuf, px2, py2, pz2, 0.16, 0.05, 0.11, t * 0.9 + pi, Math.sin(t * 2.2 + pi) * 0.7,
            pi % 3 ? [1.0, 0.72, 0.82] : [1.0, 0.95, 0.98], 0.35);
        }
      }
      // Pulsing neon glow slabs on the two night-life buildings
      const neonPulse = 0.85 + Math.sin(t * 3.4) * 0.35;
      pushBox(dynBuf, -7.5, 3.8, -0.38, 3.3, 0.55, 0.10, [1.0, 0.22, 0.58], neonPulse);
      pushBox(dynBuf, -8.2, 4.1, -6.72, 2.5, 0.5, 0.10, [1.0, 0.16, 0.32], 1.15 - neonPulse * 0.35);

      // Drifting Fluffy 3D Clouds in the Sky!
      for (let c = 0; c < 4; c++) {
        const cx = ((t * 0.85 + c * 9.5) % 36) - 18;
        const cz = -9 + c * 5.2;
        pushBox(dynBuf, cx, 11.2, cz, 3.8, 0.75, 2.2, [0.98, 0.99, 1.0], 0.35);
        pushBox(dynBuf, cx + 0.6, 11.7, cz, 2.2, 0.65, 1.6, [1.0, 1.0, 1.0], 0.40);
      }

      // Detailed Moving 3D Cars with Wheels, Windshield, Headlights & Red Taillights!
      for (const car of state.cars) {
        const cx = car.axis === 'x' ? car.pos : car.lane;
        if (car.axis === 'z' && car.pos < -9.8) continue;
        const cz = car.axis === 'z' ? car.pos : car.lane;
        const dir = Math.sign(car.speed) || 1;
        const sx = car.axis === 'x' ? 1.65 : 0.90, sz = car.axis === 'z' ? 1.65 : 0.90;
        pushBox(dynBuf, cx + 0.22, 0.10, cz + 0.22, sx + 0.35, 0.03, sz + 0.35, [0.08, 0.09, 0.11], 0);
        pushBox(dynBuf, cx, 0.34, cz, sx, 0.44, sz, car.col, 0.10);
        pushBox(dynBuf, cx, 0.66, cz, sx * 0.64, 0.30, sz * 0.72, [0.76, 0.88, 0.98], 0.35);
        // Dark wheels
        pushBox(dynBuf, cx - sx * 0.32, 0.16, cz - sz * 0.32, 0.24, 0.24, 0.24, [0.12, 0.12, 0.15], 0);
        pushBox(dynBuf, cx + sx * 0.32, 0.16, cz + sz * 0.32, 0.24, 0.24, 0.24, [0.12, 0.12, 0.15], 0);
        // Glowing Headlights (front) & Red Taillights (back)!
        const hx = car.axis === 'x' ? cx + dir * sx * 0.52 : cx;
        const hz = car.axis === 'z' ? cz + dir * sz * 0.52 : cz;
        const tx = car.axis === 'x' ? cx - dir * sx * 0.52 : cx;
        const tz = car.axis === 'z' ? cz - dir * sz * 0.52 : cz;
        pushBox(dynBuf, hx, 0.34, hz, car.axis === 'x' ? 0.08 : 0.62, 0.16, car.axis === 'z' ? 0.08 : 0.62, [1.0, 0.96, 0.72], 1.35);
        pushBox(dynBuf, tx, 0.34, tz, car.axis === 'x' ? 0.08 : 0.62, 0.14, car.axis === 'z' ? 0.08 : 0.62, [1.0, 0.16, 0.20], 1.25);
      }

      // Strolling 3D Townspeople NPCs along sidewalks!
      for (const n of state.npcs) {
        const nx = n.axis === 'x' ? n.pos : n.lane;
        const nz = n.axis === 'z' ? n.pos : n.lane;
        const nb = Math.abs(Math.sin(t * 7 + n.pos)) * 0.12;
        pushBox(dynBuf, nx + 0.14, 0.09, nz + 0.14, 0.62, 0.03, 0.52, [0.10, 0.16, 0.10], 0);
        pushBox(dynBuf, nx, 0.42 + nb * 0.4, nz, 0.36, 0.48, 0.30, [0.18, 0.22, 0.30], 0);
        pushBox(dynBuf, nx, 0.90 + nb, nz, 0.48, 0.52, 0.34, n.top, 0.12);
        pushBox(dynBuf, nx, 1.36 + nb, nz, 0.42, 0.40, 0.42, [0.98, 0.85, 0.72], 0.08);
        pushBox(dynBuf, nx, 1.58 + nb, nz, 0.44, 0.16, 0.44, n.hair, 0.05);
      }

      // Avatar-Synced 3D Junchan (Hair + Hat + Skin + Top + Pants + SOCKS + Shoes!)
      const ac = getAvatarColors();
      const bob = state.walking ? Math.abs(Math.sin(state.walkPhase * 13)) * 0.065 : Math.sin(state.time * 3.2) * 0.012;
      const sw = state.walking ? Math.sin(state.walkPhase * 13) * 0.25 : 0;
      const jx = state.junX, jz = state.junZ;
      const avatarStart = dynBuf.length;
      const part = (x, y, z, w, h, d, color) =>
        pushBox(dynBuf, jx + x, y, jz + z, w, h, d, color, .025);
      // Rounded silhouette with smooth normals for skin, hair and shoulders.
      const rounded = (x, y, z, rx, ry, rz, color) => {
        for (const [nx, ny, nz] of sphereNormals) {
          dynBuf.push(jx + x + rx * nx, y + ry * ny, jz + z + rz * nz,
            nx / rx, ny / ry, nz / rz, ...color, .03);
        }
      };
      const trim = ac.top.map(c => c * .64);
      part(.08, .098, .08, .66, .02, .54, [.09,.10,.11]);
      for (const side of [-1, 1]) {
        const stride = -side * sw;
        const lift = Math.max(0, stride) * .32;
        part(side * .13, .16 + lift, stride * .76 + .05, .19, .14, .32, ac.shoe);
        part(side * .13, .28 + lift, stride * .66, .15, .13, .17, ac.sock);
        part(side * .13, .55 + lift, stride * .39, .2, .53, .23, ac.bot);
        rounded(side * .3, 1.16 + bob, -stride * .4, .11, .24, .145, ac.top);
        part(side * .32, .92 + bob, -stride * .72, .14, .22, .2, trim);
        part(side * .32, .75 + bob, -stride * .8, .12, .15, .15, ac.skin);
      }
      part(0, 1.08 + bob, 0, .51, .62, .33, ac.top);
      part(0, .81 + bob, 0, .52, .07, .35, trim);
      part(0, 1.1 + bob, .17, .022, .52, .02, trim);
      part(0, 1.41 + bob, 0, .19, .16, .19, ac.skin);
      rounded(0, 1.65 + bob, 0, .22, .26, .21, ac.skin);
      rounded(0, 1.81 + bob, -.025, .246, .17, .245, ac.hair);
      rounded(0, 1.72 + bob, -.115, .23, .2, .14, ac.hair);
      for (const side of [-1, 1]) {
        part(side * .09, 1.65 + bob, .19, .05, .03, .02, [.09,.07,.06]);
        part(side * .195, 1.73 + bob, .01, .04, .18, .36, ac.hair);
      }
      if (ac.hat === 'crown') pushBox(dynBuf, jx, 2.12 + bob, jz, 0.42, 0.24, 0.42, [1.0, 0.84, 0.15], 0.95);
      else if (ac.hat === 'halows') pushBox(dynBuf, jx, 2.08 + bob, jz, 0.70, 0.20, 0.72, [0.98, 0.48, 0.12], 0.45);
      else if (ac.hat !== 'none') pushBox(dynBuf, jx, 2.08 + bob, jz, 0.66, 0.20, 0.66, [0.35, 0.42, 0.92], 0.35);
      pushBox(dynBuf, jx, 2.58 + Math.sin(state.time * 5.5) * 0.15, jz, 0.26, 0.26, 0.26, [1.0, 0.86, 0.25], 1.15);

      // Rotate both vertex positions and lighting normals about the feet.
      const cos = Math.cos(state.heading), sin = Math.sin(state.heading);
      for (let i = avatarStart; i < dynBuf.length; i += 10) {
        const x = dynBuf[i] - jx, z = dynBuf[i + 2] - jz;
        const nx = dynBuf[i + 3], nz = dynBuf[i + 5];
        dynBuf[i] = jx + x * cos + z * sin;
        dynBuf[i + 2] = jz + z * cos - x * sin;
        dynBuf[i + 3] = nx * cos + nz * sin;
        dynBuf[i + 5] = nz * cos - nx * sin;
      }
      return new Float32Array(dynBuf);
    }

    function step(dt) {
      state.time += dt;
      for (const car of state.cars) {
        car.pos += car.speed * dt;
        if (car.pos > 16) car.pos = -16;
        if (car.pos < -16) car.pos = 16;
      }
      for (const n of state.npcs) {
        n.pos += n.speed * dt;
        if (n.pos > 13.5) n.pos = -13.5;
        if (n.pos < -13.5) n.pos = 13.5;
      }

      // Priority 1: WASD / Arrow Keys + Virtual Joystick 360° Free Movement (camera-yaw relative!)
      const inX = Math.abs(state.keyX) > 0.05 ? state.keyX : state.joyX;
      const inY = Math.abs(state.keyY) > 0.05 ? state.keyY : state.joyY;
      const jMag = Math.hypot(inX, inY);
      if (jMag > 0.1) {
        const nx = inX / Math.max(1, jMag), ny = inY / Math.max(1, jMag);
        const cy = Math.cos(state.camYaw), sy = Math.sin(state.camYaw);
        const wx = nx * cy - ny * sy;
        const wz = nx * sy + ny * cy;
        state.heading = Math.atan2(wx, wz);
        state.onArrive = null;
        state.walking = true;
        const sprintMult = state.sprinting ? 1.52 : 1.0;
        state.walkPhase += dt * sprintMult;
        const spd = 7.6 * sprintMult * dt;
        state.junX = Math.max(-11.5, Math.min(11.5, state.junX + wx * spd));
        state.junZ = Math.max(-10.5, Math.min(11.5, state.junZ + wz * spd));
        state.targetX = state.junX; state.targetZ = state.junZ;
      } else {
        // Priority 2: Click/Tap-to-walk / Auto-dash to target building
        const dx = state.targetX - state.junX, dz = state.targetZ - state.junZ;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.2) {
          state.heading = Math.atan2(dx, dz);
          state.walking = true;
          state.walkPhase += dt;
          const r = Math.min(1, (9.8 * dt) / dist);
          state.junX += dx * r; state.junZ += dz * r;
        } else {
          state.walking = false;
          state.onArrive?.();
        }
      }

      // Detect nearest building entrance for Animal-Crossing "🚪 Enter!" prompt!
      let near = null, nearD = 3.2;
      for (const b of BUILDINGS) {
        const doorZ = b.z > 1.2 ? b.z - b.d * 0.5 - 0.8 : b.z + b.d * 0.5 + 0.8;
        const d = Math.hypot(state.junX - b.x, state.junZ - doorZ);
        if (d < nearD) { nearD = d; near = b; }
      }
      state.nearestBldg = near;
    }

    function updateFloatingLabels(mvp, cssW, cssH) {
      if (mode !== 'town') return;
      const layer = document.getElementById('town3dLabels');
      if (!layer) return;
      if (!layer.childElementCount) {
        for (const b of BUILDINGS) {
          const btn = document.createElement('button');
          btn.className = 'map3d-pin';
          btn.dataset.id = b.id;
          btn.textContent = b.label;
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const targetBtn = document.getElementById(b.id);
            if (targetBtn) targetBtn.click();
          });
          layer.appendChild(btn);
        }
      }
      const kids = layer.children;
      const placed = [];
      for (let i = 0; i < BUILDINGS.length; i++) {
        const b = BUILDINGS[i];
        const isNear = state.nearestBldg === b;
        const pt = projectToScreen(mvp, b.x, b.h + .3, b.z, cssW, cssH);
        const el = kids[i];
        const half = Math.min(82, b.label.length * 6 + 13);
        const lx = pt && Math.max(half, Math.min(cssW - half, pt.x));
        const ly = pt && Math.max(90, Math.min(cssH - 56, pt.y));
        // The complete directory remains available through one-touch travel.
        const outside = !pt || pt.x < -12 || pt.x > cssW + 12 || pt.y < 20 || pt.y > cssH;
        const overlaps = placed.some(p => Math.abs(p.x - lx) < p.half + half && Math.abs(p.y - ly) < 38);
        el.hidden = outside || overlaps;
        if (!el.hidden) {
          placed.push({ x: lx, y: ly, half });
          const fade = isNear ? 1 : Math.max(0.45, Math.min(1, 16 / Math.max(8, pt.d)));
          const scale = isNear ? 1.08 : Math.max(0.78, Math.min(1, 14 / Math.max(9, pt.d)));
          el.style.opacity = String(fade); el.style.pointerEvents = 'auto';
          el.style.zIndex = isNear ? '6' : '2';
          el.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(2)})`;
          el.classList.toggle('near', !!isNear);
        }
      }
      // Update bottom-right "🚪 Enter [Building]!" Action Button!
      const enterBtn = document.getElementById('townEnterDoorBtn');
      if (enterBtn) {
        if (state.nearestBldg) {
          enterBtn.classList.add('show');
          const pcTag = window.innerWidth >= 900 ? '[E] ' : '';
          const label = state.nearestBldg.id === 'locCenter' ? 'ゲームセンター' : state.nearestBldg.label;
          enterBtn.textContent = `${pcTag}${label}に入る`;
          enterBtn.dataset.locId = state.nearestBldg.id;
        } else {
          enterBtn.classList.remove('show');
        }
      }
    }

    const ctx2d = !gl ? canvas.getContext('2d') : null;
    function render(dt) {
      step(dt);
      const sz = syncCanvasSize(canvas);
      if (!sz) return;
      const { w, h, aspect } = sz;
      const rect = canvas.getBoundingClientRect();
      const isWide = aspect > 1.25;

      const theme = SKY_THEMES[mode === 'title' ? 2 : (state.timeSlot % SKY_THEMES.length)];
      const fov = isWide ? 0.66 : 0.76;
      const proj = mat4Persp(fov, aspect, 0.5, 130);
      let view;
      if (mode === 'title') {
        const ang = state.time * 0.20;
        const rad = isWide ? 16.5 : 14.5;
        view = mat4LookAt([Math.cos(ang) * rad, (isWide ? 9.4 : 8.8) + Math.sin(state.time * 0.6) * 1.0, Math.sin(ang) * rad], [0, 1.5, 0], [0, 1, 0]);
      } else {
        // Orbitable & Zoomable Cozy Follow Camera (Mouse Wheel + Right-Drag on PC!)
        const zMult = state.camZoom * (isWide ? 1.08 : 1.0);
        const dist = 10.2 * zMult;
        const camH = 12.8 * zMult;
        // Smooth follow (frame-rate independent-ish) keeps Junchan readable
        const followK = Math.min(1, dt * 5.5);
        state.smoothX += (state.junX - state.smoothX) * followK;
        state.smoothZ += (state.junZ - state.smoothZ) * followK;
        const cx = state.smoothX, cz = state.smoothZ;
        const eye = [
          cx - Math.sin(state.camYaw) * dist,
          camH,
          cz + Math.cos(state.camYaw) * dist
        ];
        const ctr = [cx, 0.9, cz - Math.cos(state.camYaw) * 0.5];
        view = mat4LookAt(eye, ctr, [0, 1, 0]);
      }
      const mvp = mat4Mul(proj, view);
      state.lastMVP = mvp;

      if (gl && L) {
        gl.viewport(0, 0, w, h);
        gl.clearColor(theme.sky[0], theme.sky[1], theme.sky[2], 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(L.prog);
        gl.uniformMatrix4fv(L.uMVP, false, mvp);
        gl.uniform3fv(L.uSunDir, mode === 'title' ? TITLE_KEY : theme.dir);
        gl.uniform3fv(L.uSunCol, theme.sun);
        gl.uniform3fv(L.uFogCol, theme.fog);
        gl.uniform1f(L.uAmbient, theme.amb);
        gl.uniform1f(L.uNeonBoost, theme.neon);
        gl.uniform1f(L.uFogStart, isWide ? 28.0 : 18.0);
        gl.uniform1f(L.uFogSpan, isWide ? 54.0 : 30.0);

        bindVbo(gl, L, staticVbo);
        gl.drawArrays(gl.TRIANGLES, 0, staticMesh.length / 10);

        const dyn = buildDynamicMesh();
        gl.bindBuffer(gl.ARRAY_BUFFER, dynVbo);
        gl.bufferData(gl.ARRAY_BUFFER, dyn, gl.DYNAMIC_DRAW);
        bindVbo(gl, L, dynVbo);
        gl.drawArrays(gl.TRIANGLES, 0, dyn.length / 10);
      } else if (ctx2d) {
        ctx2d.fillStyle = `rgb(${Math.round(theme.sky[0] * 255)},${Math.round(theme.sky[1] * 255)},${Math.round(theme.sky[2] * 255)})`;
        ctx2d.fillRect(0, 0, w, h);
      }

      updateFloatingLabels(mvp, rect.width, rect.height);
    }

    return {
      render, state,
      walkToBuilding(locId, cb) {
        const b = BUILDINGS.find(x => x.id === locId);
        if (!b) { if (cb) cb(); return; }
        const doorZ = b.z > 1.2 ? b.z - b.d * 0.5 - 0.85 : b.z + b.d * 0.5 + 0.85;
        state.targetX = b.x;
        state.targetZ = doorZ;
        // Finish long warps under the travel overlay even on a slow device.
        const arrive = () => {
          if (state.onArrive !== arrive) return;
          state.onArrive = null;
          state.junX = state.smoothX = b.x;
          state.junZ = state.smoothZ = doorZ;
          state.camYaw = b.z > 1.2 ? Math.PI : 0;
          state.heading = b.z > 1.2 ? 0 : Math.PI;
          cb?.();
        };
        state.onArrive = arrive;
        setTimeout(arrive, 600);
      },
      walkToNormalized(nx, nz) {
        const sx = (nx - 0.5) * 16 * state.camZoom;
        const sz = (nz - 0.5) * 16 * state.camZoom;
        const cy = Math.cos(state.camYaw), sy = Math.sin(state.camYaw);
        state.targetX = Math.max(-11.2, Math.min(11.2, state.junX + sx * cy - sz * sy));
        state.targetZ = Math.max(-10.2, Math.min(11.2, state.junZ + sx * sy + sz * cy));
        state.onArrive = null;
      },
      setJoystick(dx, dy) { state.joyX = dx; state.joyY = dy; },
      setKeys(kx, ky, sprint) { state.keyX = kx; state.keyY = ky; state.sprinting = !!sprint; },
      adjustZoom(delta) { state.camZoom = Math.max(0.72, Math.min(1.55, state.camZoom + delta)); },
      adjustYaw(delta) { state.camYaw += delta; }
    };
  }

  // =========================================================
  // 🏇 AAA WEBGL 3D 2-LAP OVAL HORSE RACING (STAR DOPA 3D DERBY!)
  //    Full 360° oval stadium turf track (2 full laps = progress 0..200!),
  //    infield meadow + pond + Turf Vision Jumbotron, tiered Grandstand,
  //    furlong poles, Goal Mirror Arch, glossy sculpted thoroughbred horses
  //    with 4-beat two-joint galloping legs, flowing mane/tail, and crouched
  //    jockeys in racing silks with helmets, goggles, reins & whip action!
  // =========================================================
  function createHorse3DRenderer(canvas) {
    const gl = acquireWebGL(canvas);
    const L = gl ? createGLProgram(gl) : null;

    // Parametric stadium oval geometry (counter-clockwise, Home Straight along +Z moving +X!)
    const HALF_STR = 26.0;
    const L_STR = HALF_STR * 2; // 52.0
    const R_INNER = 20.5;
    const R_OUTER = 30.2;
    const R_REF = 24.5;
    const L_ARC = Math.PI * R_REF;
    const PERIM = 2 * L_STR + 2 * L_ARC; // ~257.94 units per lap
    const START_X = 12.0; // Start/Finish line at x=+12 on Home Straight (long 38u final stretch!)
    const SEG_A = HALF_STR - START_X; // 14.0
    const SEG_B = SEG_A + L_ARC;
    const SEG_C = SEG_B + L_STR;
    const SEG_D = SEG_C + L_ARC;

    function sampleHorseOval(progress, laneIdx = 2, laneOffset = 0) {
      const lapNum = progress >= 100 ? 2 : 1;
      const mod = ((progress % 100) + 100) % 100;
      const d = (mod / 100) * PERIM;
      const laneR = Math.max(R_INNER + 0.9, Math.min(R_OUTER - 0.9, R_INNER + 1.35 + laneIdx * 1.28 + laneOffset));
      let x, z, yaw, bank = 0, section = 'ホーム直線', turnStrength = 0;

      if (d < SEG_A) {
        x = START_X + d;
        z = laneR;
        yaw = 0;
        section = lapNum === 1 ? 'スタート直線' : 'ホーム直線';
      } else if (d < SEG_B) {
        const u = (d - SEG_A) / L_ARC;
        const th = u * Math.PI;
        x = HALF_STR + laneR * Math.sin(th);
        z = laneR * Math.cos(th);
        yaw = th;
        turnStrength = Math.sin(th);
        bank = -turnStrength * 0.24; // Inward lean into corner!
        section = u < 0.5 ? '第1コーナー' : '第2コーナー';
      } else if (d < SEG_C) {
        const s = d - SEG_B;
        x = HALF_STR - s;
        z = -laneR;
        yaw = Math.PI;
        section = '向正面';
      } else if (d < SEG_D) {
        const u = (d - SEG_C) / L_ARC;
        const th = Math.PI + u * Math.PI;
        x = -HALF_STR + laneR * Math.sin(th);
        z = laneR * Math.cos(th);
        yaw = th;
        turnStrength = Math.sin(u * Math.PI);
        bank = -turnStrength * 0.24;
        section = u < 0.5 ? '第3コーナー' : '第4コーナー';
      } else {
        const s = d - SEG_D;
        x = -HALF_STR + s;
        z = laneR;
        yaw = 0;
        section = lapNum === 2 ? '最後の直線' : 'ホーム直線';
      }
      return { x, z, yaw, bank, turnStrength, section, lapNum, mod };
    }

    const staticBuf = [];
    // Wide outer stadium park ground & infield emerald turf base
    pushBox(staticBuf, 0, -0.58, 0, 148, 0.5, 96, [0.10, 0.34, 0.14], 0);
    // Infield center meadow & inner dirt training track oval
    pushBox(staticBuf, 0, -0.30, 0, 54, 0.42, 36, [0.15, 0.48, 0.20], 0);
    // Sparkling infield decorative pond + central flowerbed island
    pushBox(staticBuf, -4, -0.06, 0, 22, 0.08, 12, [0.12, 0.52, 0.78], 0.12);
    pushBox(staticBuf, -4,  0.04, 0,  8, 0.16,  5, [0.22, 0.62, 0.26], 0);
    pushBox(staticBuf, -4,  0.22, 0,  3.2, 0.22, 2.2, [0.98, 0.42, 0.58], 0.25);

    // Build full 360° Oval Turf Course (88 smooth segments with mown grass stripes & white rails!)
    const SEG_N = 88;
    const segLen = (PERIM / SEG_N) * 1.16;
    for (let k = 0; k < SEG_N; k++) {
      const pMid = ((k + 0.5) / SEG_N) * 100;
      const mid = sampleHorseOval(pMid, 2.6, 0);
      const turfCol = (k % 2 === 0) ? [0.14, 0.54, 0.22] : [0.18, 0.63, 0.27];
      pushRotBox(staticBuf, mid.x, -0.14, mid.z, segLen, 0.32, 10.6, mid.yaw, 0, turfCol, 0);
      // Inner dirt track strip just inside inner rail
      const dirtPt = sampleHorseOval(pMid, -2.5, -0.8);
      pushRotBox(staticBuf, dirtPt.x, -0.18, dirtPt.z, segLen * 0.92, 0.26, 3.6, dirtPt.yaw, 0, [0.64, 0.50, 0.34], 0);

      // Continuous Inner & Outer White Running Rails + spaced posts
      const inPt = sampleHorseOval(pMid, 0, -1.75);
      const outPt = sampleHorseOval(pMid, 5, 2.05);
      pushRotBox(staticBuf, inPt.x, 0.92, inPt.z, segLen * 1.04, 0.14, 0.14, inPt.yaw, 0, [0.98, 0.99, 1.0], 0.18);
      pushRotBox(staticBuf, outPt.x, 0.98, outPt.z, segLen * 1.04, 0.15, 0.15, outPt.yaw, 0, [0.96, 0.97, 0.99], 0.15);
      if (k % 2 === 0) {
        pushBox(staticBuf, inPt.x, 0.48, inPt.z, 0.16, 0.96, 0.16, [0.95, 0.96, 0.98], 0.12);
        pushBox(staticBuf, outPt.x, 0.52, outPt.z, 0.18, 1.04, 0.18, [0.95, 0.96, 0.98], 0.10);
      }
    }

    // Infield decorative cypress/park trees around the pond
    const treeCoords = [[-19, -8], [-19, 8], [14, -9], [14, 9], [-12, -11], [6, -11], [-12, 11]];
    for (const [tx, tz] of treeCoords) {
      pushBox(staticBuf, tx, 1.0, tz, 0.55, 2.0, 0.55, [0.42, 0.26, 0.14], 0);
      pushBox(staticBuf, tx, 2.8, tz, 2.6, 2.5, 2.6, [0.14, 0.52, 0.22], 0.02);
      pushBox(staticBuf, tx, 4.1, tz, 1.7, 1.4, 1.7, [0.20, 0.64, 0.28], 0.04);
    }

    // Giant Infield Turf Vision Jumbotron facing the Home Straight & Grandstand!
    pushBox(staticBuf, 6, 4.2, 6.5, 1.1, 8.4, 1.1, [0.34, 0.38, 0.44], 0.05);
    pushBox(staticBuf, 6, 7.8, 6.5, 13.6, 5.2, 0.9, [0.10, 0.14, 0.22], 0.12);
    pushBox(staticBuf, 6, 7.8, 7.0, 12.4, 4.3, 0.22, [0.16, 0.74, 0.98], 0.85);

    // Furlong Distance Marker Poles along Corner 4 & Home Stretch (600m, 400m, 200m to go!)
    const fProgs = [
      { p: 76, col: [0.22, 0.72, 0.98] },
      { p: 85, col: [0.98, 0.82, 0.16] },
      { p: 93, col: [0.96, 0.24, 0.24] }
    ];
    for (const fp of fProgs) {
      const pt = sampleHorseOval(fp.p, 0, -2.4);
      pushBox(staticBuf, pt.x, 1.7, pt.z, 0.24, 3.4, 0.24, [0.96, 0.97, 0.99], 0.22);
      pushBox(staticBuf, pt.x, 3.3, pt.z, 0.92, 0.92, 0.45, fp.col, 0.72);
    }

    // Tiered 3D Spectator Grandstand + Colorful Crowd + Sweeping Stadium Canopy along Home Straight (z = +36..+43)
    for (let sx = -26; sx <= 24; sx += 10) {
      pushBox(staticBuf, sx, 2.8, 39.5, 9.4, 5.6, 5.6, [0.86, 0.89, 0.94], 0.04);
      pushBox(staticBuf, sx, 1.4, 36.2, 9.1, 1.0, 1.6, [0.36, 0.46, 0.62], 0.08);
      pushBox(staticBuf, sx, 2.7, 37.0, 9.1, 1.0, 1.6, [0.76, 0.34, 0.40], 0.08);
      pushBox(staticBuf, sx, 4.0, 37.8, 9.1, 1.0, 1.6, [0.92, 0.74, 0.24], 0.10);
      pushBox(staticBuf, sx, 6.2, 37.2, 9.8, 0.55, 7.8, [0.12, 0.38, 0.78], 0.18);
    }
    // Backstretch scenic hill / bleachers wall
    for (let bx = -24; bx <= 24; bx += 16) {
      pushBox(staticBuf, bx, 1.8, -36.5, 14.5, 3.6, 3.2, [0.22, 0.52, 0.26], 0);
      pushBox(staticBuf, bx, 3.8, -37.2, 13.8, 0.8, 1.2, [0.88, 0.92, 0.96], 0.12);
    }

    // Authentic Red & Gold Finish Line Arch + Goal Mirror Post at x = START_X (+12) on Home Straight!
    pushBox(staticBuf, START_X, 0.04, 25.1, 0.72, 0.06, 10.2, [1.0, 1.0, 1.0], 0.88);
    pushBox(staticBuf, START_X, 3.2, 20.0, 0.52, 6.4, 0.52, [0.95, 0.18, 0.24], 0.65);
    pushBox(staticBuf, START_X, 3.2, 30.4, 0.52, 6.4, 0.52, [0.95, 0.18, 0.24], 0.65);
    pushBox(staticBuf, START_X, 3.8, 20.0, 1.15, 1.15, 0.65, [1.0, 0.88, 0.22], 0.95); // Goal mirror!
    pushBox(staticBuf, START_X, 6.2, 25.2, 0.62, 0.82, 11.4, [1.0, 0.82, 0.20], 0.85);

    const staticMesh = new Float32Array(staticBuf);
    const staticVbo = gl ? gl.createBuffer() : null;
    const dynVbo = gl ? gl.createBuffer() : null;
    if (gl) { gl.bindBuffer(gl.ARRAY_BUFFER, staticVbo); gl.bufferData(gl.ARRAY_BUFFER, staticMesh, gl.STATIC_DRAW); }

    // Gate helmet / racing silk colors (JRA authentic 1-6 gate hues + contrasting jockey sash!)
    const SILK_MAIN = [[0.96,0.97,0.99],[0.14,0.16,0.22],[0.94,0.20,0.24],[0.18,0.48,0.98],[0.96,0.80,0.14],[0.16,0.78,0.34]];
    const SILK_TRIM = [[0.92,0.18,0.24],[0.98,0.82,0.18],[0.98,0.98,1.0],[0.98,0.98,1.0],[0.16,0.24,0.68],[0.98,0.88,0.20]];
    // Realistic glossy thoroughbred coats: Bay, Dark Bay, Chestnut, Dapple Grey, Seal Brown, Liver Chestnut
    const COAT_MAIN = [[0.46,0.24,0.11],[0.18,0.13,0.11],[0.68,0.36,0.14],[0.86,0.87,0.90],[0.30,0.18,0.11],[0.54,0.23,0.12]];
    const COAT_DARK = [[0.24,0.12,0.06],[0.10,0.08,0.08],[0.46,0.22,0.09],[0.68,0.70,0.75],[0.17,0.10,0.07],[0.32,0.13,0.07]];
    const COAT_SHEEN = [[0.62,0.36,0.18],[0.30,0.23,0.20],[0.82,0.49,0.22],[0.96,0.97,0.99],[0.44,0.28,0.18],[0.68,0.34,0.19]];
    const MANE_COL  = [[0.10,0.07,0.05],[0.07,0.06,0.06],[0.48,0.24,0.09],[0.74,0.76,0.80],[0.09,0.07,0.06],[0.16,0.08,0.05]];

    const cam = { x: START_X + 7.5, y: 4.0, z: 16.2, lx: START_X + 0.5, ly: 1.4, lz: 25.0, fov: 0.62 };

    // Helper: transform a local offset (lx, ly, lz) on the horse into world space and emit a 3-axis rotated box
    function pushHorseLocal(dyn, hx, hy, hz, yaw, bPitch, bRoll, lx, ly, lz, sx, sy, sz, addP, addR, col, em = 0) {
      const cp = Math.cos(bPitch), sp = Math.sin(bPitch);
      const cr = Math.cos(bRoll), sr = Math.sin(bRoll);
      const cyw = Math.cos(yaw), syw = Math.sin(yaw);
      const px = lx * cp - ly * sp;
      const py = lx * sp + ly * cp;
      const ry = py * cr - lz * sr;
      const rz = py * sr + lz * cr;
      const wx = hx + (px * cyw + rz * syw);
      const wy = hy + ry;
      const wz = hz + (-px * syw + rz * cyw);
      pushRot3Box(dyn, wx, wy, wz, sx, sy, sz, yaw, bPitch + addP, bRoll + addR, col, em);
    }

    // Draw an articulated two-segment horse leg (upper + lower cannon + white sock + dark hoof)
    function pushHorseLeg(dyn, hx, hy, hz, yaw, bPitch, bRoll, hipX, hipY, hipZ, upperAng, kneeFlex, isFront, coat, sockCol) {
      const uLen = 0.56, lLen = 0.52;
      const cp = Math.cos(bPitch), sp = Math.sin(bPitch);
      const cr = Math.cos(bRoll), sr = Math.sin(bRoll);
      const cyw = Math.cos(yaw), syw = Math.sin(yaw);
      const toW = (lx, ly, lz) => {
        const px = lx * cp - ly * sp, py = lx * sp + ly * cp;
        const ry = py * cr - lz * sr, rz = py * sr + lz * cr;
        return [hx + (px * cyw + rz * syw), hy + ry, hz + (-px * syw + rz * cyw)];
      };
      // Upper segment center & knee joint in horse-local coordinates
      const uSin = Math.sin(upperAng), uCos = Math.cos(upperAng);
      const uMidX = hipX + uSin * (uLen * 0.5);
      const uMidY = hipY - uCos * (uLen * 0.5);
      const kneeX = hipX + uSin * uLen;
      const kneeY = hipY - uCos * uLen;
      const [ux, uy, uz] = toW(uMidX, uMidY, hipZ);
      pushRot3Box(dyn, ux, uy, uz, isFront ? 0.17 : 0.22, uLen, isFront ? 0.17 : 0.20, yaw, bPitch + upperAng, bRoll, coat, 0.02);

      // Lower cannon + fetlock sock + hoof
      const lowerAng = upperAng - kneeFlex;
      const lSin = Math.sin(lowerAng), lCos = Math.cos(lowerAng);
      const lMidX = kneeX + lSin * (lLen * 0.5);
      const lMidY = kneeY - lCos * (lLen * 0.5);
      const [lx, ly, lz] = toW(lMidX, lMidY, hipZ);
      pushRot3Box(dyn, lx, ly, lz, 0.12, lLen, 0.12, yaw, bPitch + lowerAng, bRoll, sockCol, 0.04);

      const hoofX = kneeX + lSin * (lLen + 0.04);
      const hoofY = kneeY - lCos * (lLen + 0.04);
      const [fx, fy, fz] = toW(hoofX, hoofY, hipZ);
      pushRot3Box(dyn, fx, fy, fz, 0.15, 0.11, 0.14, yaw, bPitch + lowerAng * 0.5, bRoll, [0.10, 0.09, 0.09], 0);
    }

    return {
      sampleHorseOval,
      destroy() { releaseWebGL(gl, [staticVbo, dynVbo], L); },
      render(horses, picked, racing, opts = {}) {
        if (!gl || !L) return;
        const sz = syncCanvasSize(canvas);
        if (!sz) return;
        const { w, h, aspect } = sz;

        const gateOpen = opts.gateOpen || 0;
        const flash = opts.goalFlash || 0;
        const clods = opts.clods || [];
        const camMode = opts.camMode || 'auto';
        const sorted = [...horses].sort((a, b) => b.pos - a.pos);
        const top1 = sorted[0] || horses[0];
        const top2 = sorted[1] || top1;
        const leadP = top1 ? top1.pos : 0;
        const tNow = performance.now() * 0.001;

        const p1 = sampleHorseOval(Math.max(0, top1.pos), top1.gate - 1, top1.laneOffset || 0);
        const p2 = sampleHorseOval(Math.max(0, top2.pos), top2.gate - 1, top2.laneOffset || 0);
        const fx = Math.cos(p1.yaw), fz = -Math.sin(p1.yaw);
        const outX = Math.sin(p1.yaw), outZ = Math.cos(p1.yaw); // Outward radial normal around ENTIRE oval!
        const neckClose = Math.abs(top1.pos - top2.pos) < 1.8;

        // Multi-Phase 2-Lap TV Broadcast & Uma-Style Close-Up Cinema Camera!
        let tx, ty, tz, tlx, tly = 1.45, tlz, tfov = 0.60, shakeAmt = 0;
        if (!racing && leadP < 0.5) {
          const sway = Math.sin(tNow * 0.9) * 2.2;
          tx = START_X + 6.8 + sway; ty = 3.8; tz = 15.8;
          tlx = START_X + 0.4; tly = 1.45; tlz = 25.0; tfov = 0.60;
        } else if (camMode === 'aerial') {
          tx = p1.x - fx * 7.5 - outX * 14.5;
          ty = 11.5;
          tz = p1.z - fz * 7.5 - outZ * 14.5;
          tlx = p1.x + fx * 1.2; tly = 1.2; tlz = p1.z + fz * 1.2; tfov = 0.66;
        } else if (leadP < 8) {
          // Explosive Gate Break low front-infield zoom!
          tx = p1.x + fx * 6.8 - outX * 7.8;
          ty = 2.8;
          tz = p1.z + fz * 6.8 - outZ * 7.8;
          tlx = p1.x + fx * 0.8; tlz = p1.z + fz * 0.8; tfov = 0.56; shakeAmt = 0.08;
        } else if (leadP >= 198.5 && leadP < 204.5) {
          // Dramatic Photo-Finish Camera right beside Goal Mirror Arch!
          tx = START_X + 4.4; ty = 2.55; tz = 16.4;
          tlx = START_X + 0.3; tly = 1.48; tlz = 25.0; tfov = 0.50; shakeAmt = 0.06;
        } else if (leadP >= 204.5) {
          // Sweeping Victory Run-Through past the Finish Arch!
          tx = p1.x + fx * 5.2 - outX * 9.5;
          ty = 4.0;
          tz = p1.z + fz * 5.2 - outZ * 9.5;
          tlx = p1.x; tlz = p1.z; tfov = 0.60;
        } else if (camMode === 'closeup' || leadP >= 176 || (leadP >= 84 && leadP <= 104)) {
          // Low Close-Up Duel Camera on Final Stretch (and Lap 1 Grandstand Pass)!
          const duelX = p1.x * 0.62 + p2.x * 0.38;
          const duelZ = p1.z * 0.62 + p2.z * 0.38;
          const ahead = neckClose ? 4.8 : 5.8;
          const inside = neckClose ? 6.2 : 7.6;
          tx = duelX + fx * ahead - outX * inside;
          ty = neckClose ? 2.25 : 2.75;
          tz = duelZ + fz * ahead - outZ * inside;
          tlx = duelX + fx * 0.4; tly = 1.48; tlz = duelZ + fz * 0.4;
          tfov = neckClose ? 0.46 : 0.52;
          shakeAmt = neckClose ? 0.12 : 0.07;
        } else {
          // Dynamic TV Broadcast Infield-Quarter Tracking all around the 2-Lap Oval!
          const inCorner = p1.turnStrength > 0.35;
          const ahead = inCorner ? 6.8 : 7.4;
          const inside = inCorner ? 10.2 : 11.4;
          tx = p1.x + fx * ahead - outX * inside;
          ty = inCorner ? 4.3 : 4.8 + Math.sin(tNow * 0.8) * 0.35;
          tz = p1.z + fz * ahead - outZ * inside;
          tlx = p1.x * 0.72 + p2.x * 0.28 + fx * 0.8;
          tlz = p1.z * 0.72 + p2.z * 0.28 + fz * 0.8;
          tfov = inCorner ? 0.56 : 0.60;
          shakeAmt = 0.04;
        }

        const lerpK = racing ? 0.11 : 0.12;
        cam.x += (tx - cam.x) * lerpK; cam.y += (ty - cam.y) * lerpK; cam.z += (tz - cam.z) * lerpK;
        cam.lx += (tlx - cam.lx) * lerpK; cam.ly += (tly - cam.ly) * lerpK; cam.lz += (tlz - cam.lz) * lerpK;
        cam.fov += (tfov - cam.fov) * 0.09;
        const sx = shakeAmt > 0 ? Math.sin(tNow * 46) * shakeAmt : 0;
        const sy = shakeAmt > 0 ? Math.cos(tNow * 60) * shakeAmt * 0.65 : 0;

        const proj = mat4Persp(cam.fov, w / Math.max(1, h), 0.5, 220);
        const view = mat4LookAt([cam.x + sx, cam.y + sy, cam.z], [cam.lx, cam.ly, cam.lz], [0, 1, 0]);
        const mvp = mat4Mul(proj, view);

        gl.viewport(0, 0, w, h);
        gl.clearColor(0.36 + flash * 0.55, 0.72 + flash * 0.25, 0.98, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(L.prog);
        gl.uniformMatrix4fv(L.uMVP, false, mvp);
        gl.uniform3f(L.uSunDir, 0.38, 0.86, 0.34);
        gl.uniform3f(L.uSunCol, 1.0, 0.98, 0.90);
        gl.uniform3f(L.uFogCol, 0.44, 0.76, 0.96);
        gl.uniform1f(L.uAmbient, 0.66 + flash * 0.32);
        gl.uniform1f(L.uNeonBoost, 0.68);
        gl.uniform1f(L.uFogStart, 65.0);
        gl.uniform1f(L.uFogSpan, 115.0);

        bindVbo(gl, L, staticVbo);
        gl.drawArrays(gl.TRIANGLES, 0, staticMesh.length / 10);

        const dyn = [];
        // Starting Gate at START_X (+12) — present at start & Lap 1 break, wheeled away before Lap 2 pass!
        if (leadP < 36) {
          const gateOffZ = leadP > 14 ? (leadP - 14) * 0.6 : 0;
          pushBox(dyn, START_X, 2.75, 25.1 + gateOffZ, 1.5, 0.34, 9.2, [0.88, 0.91, 0.95], 0.22);
          const doorAng = gateOpen * 1.45;
          for (let g = 0; g <= 6; g++) {
            const gz = R_INNER + 0.7 + g * 1.28 + gateOffZ;
            pushBox(dyn, START_X, 1.32, gz, 1.75, 2.64, 0.12, [0.76, 0.80, 0.86], 0.10);
            if (g < 6) {
              const gMidZ = R_INNER + 1.35 + g * 1.28 + gateOffZ;
              const dx = START_X + 0.92 + Math.sin(doorAng) * 0.36;
              pushRotBox(dyn, dx, 1.02, gMidZ - 0.32 - gateOpen * 0.18, 0.08, 1.6, 0.58, -doorAng, 0, [0.96, 0.97, 0.99], 0.18);
              pushRotBox(dyn, dx, 1.02, gMidZ + 0.32 + gateOpen * 0.18, 0.08, 1.6, 0.58,  doorAng, 0, [0.96, 0.97, 0.99], 0.18);
            }
          }
        }

        // 6 Glossy Sculpted Thoroughbred Horses + Articulated 4-Beat Gallop + Crouched Jockeys!
        horses.forEach((ho, i) => {
          const pt = sampleHorseOval(Math.max(0, ho.pos), i, ho.laneOffset || 0);
          const spd = ho.curSpeed || 0;
          const moveAmp = racing ? Math.min(1.0, spd / 0.22) : 0.06;
          const ph = ho.phase || 0;
          // 4-Beat Rotary Gallop: Suspension heave + forward/back stride pitch + corner banking!
          const hop = racing ? Math.max(0, Math.sin(ph)) * 0.22 * moveAmp : Math.sin(tNow * 2.4 + i) * 0.025;
          const bPitch = racing ? Math.cos(ph) * 0.085 * moveAmp : 0;
          const bRoll = racing ? pt.bank : 0;
          const hx = pt.x, hy = 1.12 + hop, hz = pt.z;

          const coat = COAT_MAIN[i % 6];
          const cDark = COAT_DARK[i % 6];
          const cSheen = COAT_SHEEN[i % 6];
          const mane = MANE_COL[i % 6];
          const silkM = SILK_MAIN[i % 6];
          const silkT = SILK_TRIM[i % 6];
          const sock = (i === 0 || i === 2 || i === 5) ? [0.95, 0.95, 0.97] : cDark;

          // Blazing Skill / Yaji Boost Aura Trail!
          if ((ho.skillActive || ho.yajiBoost > 0) && racing) {
            const aCol = ho.yajiBoost > 0 ? [1.0, 0.45, 0.14] : picked.includes(i) ? [1.0, 0.88, 0.16] : [0.20, 0.90, 1.0];
            pushRot3Box(dyn, hx, 0.10, hz, 2.7, 0.08, 0.95, pt.yaw, 0, 0, aCol, 1.30);
            for (let tr = 1; tr <= 3; tr++) {
              const tp = sampleHorseOval(Math.max(0, ho.pos - tr * 0.55), i, ho.laneOffset || 0);
              pushRot3Box(dyn, tp.x, 0.72 + Math.sin(tNow * 18 + tr) * 0.14, tp.z, 0.78, 0.14, 0.18, tp.yaw, 0, 0, aCol, 1.2);
            }
          }

          // --- SCULPTED EQUINE BODY (Barrel, Muscular Chest, Croup, Glossy Dorsal Sheen, Saddle) ---
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.00, 0.00, 0, 1.48, 0.62, 0.54, 0, 0, coat, 0.03);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.62, 0.05, 0, 0.56, 0.66, 0.56, 0.08, 0, cSheen, 0.04); // Muscular chest
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, -0.66, 0.06, 0, 0.64, 0.66, 0.58, -0.06, 0, coat, 0.03);  // Rounded hindquarters
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.02, 0.30, 0, 1.32, 0.09, 0.36, 0, 0, cSheen, 0.06);     // Glossy coat highlight
          // White Saddlecloth (ゼッケン) + Gate Color Trim + Dark Leather Racing Saddle + Girth!
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.04, 0.18, 0, 0.78, 0.42, 0.60, 0, 0, [0.97, 0.98, 0.99], 0.16);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.04, 0.14, 0, 0.80, 0.12, 0.62, 0, 0, silkM, 0.25);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.06, 0.34, 0, 0.56, 0.14, 0.48, -0.05, 0, [0.16, 0.10, 0.07], 0.02);

          // --- ARCHED NECK, FLOWING MANE, SCULPTED HEAD, EARS, BLAZE & BRIDLE ---
          const neckNod = Math.sin(ph - 0.5) * 0.18 * moveAmp;
          const neckPitch = -0.58 + neckNod; // Forward-arched athletic racehorse neck!
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, 0.92, 0.46 + neckNod * 0.25, 0, 0.42, 0.82, 0.34, neckPitch, 0, coat, 0.04);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, 0.76, 0.58 + neckNod * 0.25, 0, 0.16, 0.76, 0.12, neckPitch - 0.06, 0, mane, 0.02);
          // Sculpted Head + Tapered Muzzle + White Blaze + Pointed Ears + Leather Bridle
          const headX = 1.30 + neckNod * 0.18, headY = 0.78 + neckNod * 0.35;
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, headX, headY, 0, 0.52, 0.28, 0.28, -0.34 + neckNod * 0.6, 0, coat, 0.05);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, headX + 0.28, headY - 0.10, 0, 0.24, 0.19, 0.20, -0.34 + neckNod * 0.6, 0, cDark, 0.03);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, headX + 0.18, headY + 0.03, 0, 0.34, 0.06, 0.09, -0.34 + neckNod * 0.6, 0, [0.98, 0.98, 0.99], 0.20); // Blaze
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, headX - 0.10, headY + 0.20, -0.10, 0.08, 0.18, 0.07, 0.15, 0, coat, 0.04); // Left ear
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, headX - 0.10, headY + 0.20,  0.10, 0.08, 0.18, 0.07, 0.15, 0, coat, 0.04); // Right ear
          // Leather Bridle & Reins back to Jockey's Hands
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, headX + 0.14, headY - 0.05, 0, 0.06, 0.24, 0.30, -0.34, 0, [0.14, 0.09, 0.06], 0);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, 0.90, 0.78 + neckNod * 0.18, -0.17, 0.72, 0.03, 0.03, 0.18, 0, [0.16, 0.10, 0.07], 0);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, 0.90, 0.78 + neckNod * 0.18,  0.17, 0.72, 0.03, 0.03, 0.18, 0, [0.16, 0.10, 0.07], 0);

          // --- FLOWING MULTI-SEGMENT TAIL ---
          const tailWag = Math.sin(ph * 1.2 + i) * 0.12 * moveAmp;
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, -1.06, 0.14, tailWag * 0.5, 0.48, 0.18, 0.17, 0.36, 0, mane, 0.02);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, -1.42, 0.02, tailWag,       0.46, 0.14, 0.14, 0.18, 0, mane, 0.02);

          // --- 4 ARTICULATED TWO-SEGMENT GALLOPING LEGS (True 4-Beat Phase!) ---
          const lfAng = Math.sin(ph) * 0.78 * moveAmp;
          const rfAng = Math.sin(ph + 0.72) * 0.78 * moveAmp;
          const lbAng = Math.sin(ph + Math.PI) * 0.82 * moveAmp;
          const rbAng = Math.sin(ph + Math.PI + 0.78) * 0.82 * moveAmp;
          const lfKnee = Math.max(0, Math.cos(ph - 0.3)) * 0.92 * moveAmp;
          const rfKnee = Math.max(0, Math.cos(ph + 0.42)) * 0.92 * moveAmp;
          const lbHock = Math.max(0, -Math.cos(ph + Math.PI)) * 0.58 * moveAmp;
          const rbHock = Math.max(0, -Math.cos(ph + Math.PI + 0.78)) * 0.58 * moveAmp;

          pushHorseLeg(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.64, -0.14, -0.20, lfAng, lfKnee, true,  coat, sock);
          pushHorseLeg(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.64, -0.14,  0.20, rfAng, rfKnee, true,  coat, sock);
          pushHorseLeg(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, -0.68, -0.12, -0.21, lbAng, -lbHock, false, cDark, sock);
          pushHorseLeg(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, -0.68, -0.12,  0.21, rbAng, -rbHock, false, cDark, sock);

          // --- AUTHENTIC CROUCHED JOCKEY (騎手・モンキー乗り + 勝負服 + ゴーグル + ムチ入れ!) ---
          const jPump = Math.sin(ph - 0.3) * 0.08 * moveAmp;
          const jCrouchY = 0.56 + jPump * 0.45;
          // White Riding Breeches & Black Tall Boots tucked into Stirrups
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.00, 0.48, -0.26, 0.38, 0.18, 0.16, 0.45, 0, [0.97, 0.97, 0.99], 0.12);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.00, 0.48,  0.26, 0.38, 0.18, 0.16, 0.45, 0, [0.97, 0.97, 0.99], 0.12);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.14, 0.24, -0.29, 0.14, 0.36, 0.13, -0.35, 0, [0.10, 0.10, 0.13], 0.02);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.14, 0.24,  0.29, 0.14, 0.36, 0.13, -0.35, 0, [0.10, 0.10, 0.13], 0.02);
          // Forward-Leaning Racing Silk Torso + Contrasting Sash Stripe!
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.22, jCrouchY + 0.16, 0, 0.64, 0.34, 0.42, -0.42, 0, silkM, 0.26);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.24, jCrouchY + 0.18, 0, 0.24, 0.36, 0.45, -0.42, 0, silkT, 0.32);
          // Pumping Gloved Arms & Final-Stretch Riding Crop (ムチ入れ!)
          const whipSwing = (ho.skillActive || (racing && ho.pos > 175)) ? Math.sin(tNow * 24 + i) * 0.75 : 0;
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.52 + jPump, jCrouchY + 0.12, -0.22, 0.44, 0.13, 0.13, -0.20, 0, silkT, 0.22);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.52 + jPump, jCrouchY + 0.12 + Math.max(0, whipSwing) * 0.18,  0.22, 0.44, 0.13, 0.13, -0.20 + whipSwing, 0, silkT, 0.22);
          if (ho.skillActive || (racing && ho.pos > 175)) {
            pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll, 0.28, jCrouchY + 0.34 + whipSwing * 0.22, 0.30, 0.56, 0.035, 0.035, 0.45 + whipSwing, 0, [0.12, 0.12, 0.15], 0.15);
          }
          // Jockey Face, Gate-Colored Racing Helmet, Visor & White Goggles!
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.58, jCrouchY + 0.34, 0, 0.24, 0.22, 0.24, -0.12, 0, [0.96, 0.78, 0.64], 0.08);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.56, jCrouchY + 0.46, 0, 0.32, 0.22, 0.30, -0.10, 0, silkM, 0.45);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.71, jCrouchY + 0.41, 0, 0.14, 0.05, 0.26, -0.10, 0, [0.12, 0.12, 0.16], 0.1);
          pushHorseLocal(dyn, hx, hy, hz, pt.yaw, bPitch, bRoll,  0.70, jCrouchY + 0.36, 0, 0.06, 0.09, 0.24, -0.10, 0, [0.96, 0.98, 1.0], 0.55); // Goggles!

          // Picked Horse Golden Broadcast Arrow Beacon!
          if (picked.includes(i)) {
            const by = hy + 1.56 + Math.sin(tNow * 6 + i) * 0.14;
            pushBox(dyn, hx, by, hz, 0.34, 0.34, 0.34, [1.0, 0.88, 0.16], 1.25);
          }
        });

        // 3D Kicked-Up Turf & Dirt Clods!
        for (const cl of clods) {
          const sz = Math.max(0.08, cl.life * 0.30);
          pushBox(dyn, cl.x, cl.y, cl.z, sz, sz, sz, cl.col, 0.08);
        }

        const dynArr = new Float32Array(dyn);
        gl.bindBuffer(gl.ARRAY_BUFFER, dynVbo);
        gl.bufferData(gl.ARRAY_BUFFER, dynArr, gl.DYNAMIC_DRAW);
        bindVbo(gl, L, dynVbo);
        gl.drawArrays(gl.TRIANGLES, 0, dynArr.length / 10);
      }
    };
  }

  // =========================================================
  // 🚤 AAA WEBGL 3D 2-LAP BOAT RACING (HYDRO DOPA 3D BOAT!)
  //    Full 2-Lap oval stadium (progress 0 -> 200, plus post-goal run-through!),
  //    Giant Start Clock, Staggered Slow vs Dash Slit Buoys, 2 Turn Mark Buoys,
  //    sleek banking 3D hydroplanes + leaning colored pilots + V-wakes & spray!
  // =========================================================
  function createBoat3DRenderer(canvas) {
    const gl = acquireWebGL(canvas);
    const L = gl ? createGLProgram(gl) : null;
    const staticBuf = [];
    // Sparkling 3D Boat Stadium Water Arena
    pushBox(staticBuf, 0, -0.35, 0, 68, 0.7, 44, [0.04, 0.34, 0.60], 0.06);
    // Concrete seawalls & tiered stadium spectator grandstand!
    pushBox(staticBuf, 0, 1.3, -18.2, 60, 2.8, 2.4, [0.80, 0.86, 0.92], 0.05);
    pushBox(staticBuf, 0, 3.3, -19.5, 54, 2.4, 3.2, [0.28, 0.36, 0.50], 0.08);
    pushBox(staticBuf, 0, 5.0, -18.7, 56, 0.55, 5.4, [0.14, 0.62, 0.96], 0.45);
    // Giant Stadium Start Clock (大時計) on far wall!
    pushBox(staticBuf, -2.5, 4.2, -16.7, 3.6, 3.6, 0.5, [0.96, 0.98, 1.0], 0.65);
    pushBox(staticBuf, -2.5, 4.2, -16.9, 4.1, 4.1, 0.4, [0.10, 0.16, 0.26], 0.2);
    // Floating Red & White Start / Finish Line Marker Buoys (bottom straight z=+4..+13, x=0)
    pushBox(staticBuf, 0, 0.06, 8.5, 0.40, 0.10, 10.8, [1.0, 1.0, 1.0], 0.88);
    pushBox(staticBuf, 0, 0.65, 3.3, 0.75, 1.3, 0.75, [0.98, 0.20, 0.24], 0.88);
    pushBox(staticBuf, 0, 0.65, 13.8, 0.75, 1.3, 0.75, [0.98, 0.20, 0.24], 0.88);
    // Staggered Approach Distance Markers behind Start Line (Slow vs Dash zones!)
    pushBox(staticBuf, -7.8, 0.45, 3.6, 0.55, 0.9, 0.55, [0.98, 0.84, 0.16], 0.85);
    pushBox(staticBuf, -7.8, 0.45, 13.0, 0.55, 0.9, 0.55, [0.98, 0.84, 0.16], 0.85);
    pushBox(staticBuf, -7.8, 0.05, 8.3, 0.18, 0.06, 9.2, [0.98, 0.84, 0.16], 0.55);
    pushBox(staticBuf, -14.8, 0.45, 1.8, 0.55, 0.9, 0.55, [0.22, 0.78, 0.98], 0.85);
    pushBox(staticBuf, -14.8, 0.45, 11.0, 0.55, 0.9, 0.55, [0.22, 0.78, 0.98], 0.85);
    // 2 Giant 3D Turn Mark Buoys (第1ターンマーク x=+12.5 / 第2ターンマーク x=-12.5)
    for (const bx of [-12.5, 12.5]) {
      pushBox(staticBuf, bx, 0.55, 0, 1.65, 1.15, 1.65, [1.0, 0.40, 0.08], 0.88);
      pushBox(staticBuf, bx, 1.38, 0, 0.98, 0.75, 0.98, [1.0, 0.96, 0.92], 0.65);
      pushBox(staticBuf, bx, 1.95, 0, 0.36, 0.55, 0.36, [1.0, 0.84, 0.14], 0.95);
    }

    const staticMesh = new Float32Array(staticBuf);
    const staticVbo = gl ? gl.createBuffer() : null;
    const dynVbo = gl ? gl.createBuffer() : null;
    if (gl) { gl.bindBuffer(gl.ARRAY_BUFFER, staticVbo); gl.bufferData(gl.ARRAY_BUFFER, staticMesh, gl.STATIC_DRAW); }
    const BOAT_RGB = [[0.98,0.98,1.0],[0.12,0.14,0.20],[0.96,0.22,0.26],[0.18,0.48,0.98],[0.98,0.82,0.16],[0.16,0.78,0.34]];

    // Continuous 2-Lap Parametric Stadium Oval (counter-clockwise, progress 0..100 = Lap 1, 100..200 = Lap 2, >200 = run-out!)
    function sampleOval(progress, laneIdx, wideDrift = 0) {
      const lapAng = (progress / 100) * Math.PI * 2;
      const rx = 13.6 + laneIdx * 0.85 + wideDrift;
      const rz = 5.6 + laneIdx * 0.85 + wideDrift * 0.65;
      const x = Math.sin(lapAng) * rx;
      const z = Math.cos(lapAng) * rz;
      const dx = Math.cos(lapAng) * rx;
      const dz = -Math.sin(lapAng) * rz;
      const yaw = Math.atan2(-dz, dx);
      const turnStrength = Math.abs(Math.sin(lapAng));
      return { x, z, yaw, turnStrength };
    }

    const cam = { x: -6.2, y: 14.2, z: 22.8, lx: -5.5, ly: 0.5, lz: 4.2, fov: 0.66 };

    return {
      sampleOval,
      destroy() { releaseWebGL(gl, [staticVbo, dynVbo], L); },
      render(boats, picked, opts = {}) {
        if (!gl || !L) return;
        const sz = syncCanvasSize(canvas);
        if (!sz) return;
        const { w, h } = sz;

        const tNow = performance.now() * 0.001;
        const racing = !!opts.racing;
        const flash = opts.goalFlash || 0;
        const sprays = opts.sprays || [];
        const camMode = opts.camMode || 'auto';

        // Dynamic Multi-Phase 2-Lap Broadcast & Low Water-Level Monkey-Turn Camera!
        const sorted = [...boats].sort((a, b) => b.progress - a.progress);
        const lead = sorted[0] || boats[0];
        const second = sorted[1] || lead;
        const lp = sampleOval(lead.progress, Math.max(0, (lead.lane || 1) - 1), lead.turnDrift || 0);
        const sp2 = sampleOval(second.progress, Math.max(0, (second.lane || 1) - 1), second.turnDrift || 0);
        const maxProg = lead.progress;
        const lapMod = ((maxProg % 100) + 100) % 100;
        const closeBattle = Math.abs(lead.progress - second.progress) < 4.5;

        let tx, ty, tz, tlx, tly = 0.55, tlz, tfov = 0.64, shake = 0;
        if (!racing) {
          tx = -6.2 + Math.sin(tNow * 0.65) * 2.4; ty = 14.2; tz = 22.6;
          tlx = -5.4; tlz = 4.5; tfov = 0.66;
        } else if (camMode === 'aerial') {
          tx = 0; ty = 19.5; tz = 24.5; tlx = 0; tlz = 1.0; tfov = 0.68;
        } else if (maxProg < 5) {
          // Slit Approach low waterside charge!
          tx = -3.6 + maxProg * 0.16; ty = 5.2; tz = 18.2;
          tlx = -1.6; tlz = 8.0; tfov = 0.56; shake = 0.07;
        } else if (maxProg >= 205) {
          // Victory Run-Through past the Finish Buoys!
          tx = lp.x * 0.45 + 4.8; ty = 9.8; tz = 19.2;
          tlx = lp.x * 0.72; tlz = lp.z * 0.55; tfov = 0.62;
        } else if (camMode === 'closeup' || maxProg >= 166) {
          // Final Lap Turn 2 -> Home Stretch Neck-and-Neck Low Waterline Duel!
          const midX = lp.x * 0.62 + sp2.x * 0.38;
          const midZ = lp.z * 0.62 + sp2.z * 0.38;
          tx = midX * 0.58 + (closeBattle ? 4.2 : 6.0);
          ty = closeBattle ? 3.5 : 4.8;
          tz = Math.max(12.6, midZ + (closeBattle ? 8.2 : 10.6));
          tlx = midX * 0.85; tly = 0.65; tlz = midZ * 0.82;
          tfov = closeBattle ? 0.48 : 0.55;
          shake = closeBattle ? 0.13 : 0.08;
        } else if (lapMod >= 14 && lapMod < 38) {
          // Turn 1 Monkey-Turn Low Action Close-Up (Both Lap 1 & Lap 2)!
          tx = 18.8; ty = 5.0; tz = 11.8;
          tlx = 12.0; tlz = 0.6; tfov = 0.53; shake = 0.11;
        } else if (lapMod >= 38 && lapMod < 64) {
          // Backstretch High-Speed Hydroplane Chase!
          tx = lp.x * 0.62; ty = 6.2; tz = 14.8;
          tlx = lp.x * 0.85; tlz = lp.z * 0.74; tfov = 0.58; shake = 0.07;
        } else if (lapMod >= 64 && lapMod < 88) {
          // Turn 2 Monkey-Turn Action Close-Up!
          tx = -18.8; ty = 5.2; tz = 11.8;
          tlx = -12.0; tlz = 0.6; tfov = 0.54; shake = 0.11;
        } else {
          // Home Straight Lap-1-to-Lap-2 Bell Pass!
          tx = lp.x * 0.65 + 4.8; ty = 5.4; tz = 18.4;
          tlx = lp.x * 0.85; tlz = lp.z * 0.85; tfov = 0.56; shake = 0.08;
        }

        const lk = racing ? 0.10 : 0.10;
        cam.x += (tx - cam.x) * lk; cam.y += (ty - cam.y) * lk; cam.z += (tz - cam.z) * lk;
        cam.lx += (tlx - cam.lx) * lk; cam.ly += (tly - cam.ly) * lk; cam.lz += (tlz - cam.lz) * lk;
        cam.fov += (tfov - cam.fov) * 0.09;
        const sx = shake > 0 ? Math.sin(tNow * 44) * shake : 0;
        const sy = shake > 0 ? Math.cos(tNow * 56) * shake * 0.7 : 0;

        const proj = mat4Persp(cam.fov, w / Math.max(1, h), 0.5, 170);
        const view = mat4LookAt([cam.x + sx, cam.y + sy, cam.z], [cam.lx, cam.ly, cam.lz], [0, 1, 0]);
        const mvp = mat4Mul(proj, view);

        gl.viewport(0, 0, w, h);
        gl.clearColor(0.07 + flash * 0.45, 0.24 + flash * 0.35, 0.46 + flash * 0.2, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(L.prog);
        gl.uniformMatrix4fv(L.uMVP, false, mvp);
        gl.uniform3f(L.uSunDir, 0.35, 0.88, 0.4);
        gl.uniform3f(L.uSunCol, 0.96, 0.99, 1.0);
        gl.uniform3f(L.uFogCol, 0.08, 0.26, 0.48);
        gl.uniform1f(L.uAmbient, 0.64 + flash * 0.3);
        gl.uniform1f(L.uNeonBoost, 0.78);
        gl.uniform1f(L.uFogStart, 36.0);
        gl.uniform1f(L.uFogSpan, 66.0);

        bindVbo(gl, L, staticVbo);
        gl.drawArrays(gl.TRIANGLES, 0, staticMesh.length / 10);

        const dyn = [];
        // Rotating Giant Start Clock Hand!
        const clockAng = tNow * 1.8;
        pushRotBox(dyn, -2.5 + Math.sin(clockAng) * 0.6, 4.2 + Math.cos(clockAng) * 0.6, -16.35, 1.35, 0.18, 0.12, 0, 0, [0.96, 0.18, 0.22], 0.9);

        // Shimmering animated water ripple glints across the pool
        for (let r = 0; r < 14; r++) {
          const rx = Math.sin(r * 2.1 + tNow * 0.7) * 20;
          const rz = Math.cos(r * 1.7 + tNow * 0.9) * 12;
          pushBox(dyn, rx, 0.02, rz, 1.4, 0.04, 0.22, [0.46, 0.82, 1.0], 0.55);
        }

        // 6 Banking 3D Racing Hydroplanes + Leaning Monkey-Turn Pilots + V-Wakes!
        boats.forEach((bt, i) => {
          const drift = bt.turnDrift || 0;
          const p = sampleOval(bt.progress, i, drift);
          const col = BOAT_RGB[i % 6];
          const bankRoll = racing ? -p.turnStrength * 0.54 : Math.sin(tNow * 2.2 + i) * 0.05;
          const bounceY = racing ? Math.sin(tNow * 18 + i * 2) * 0.055 : Math.sin(tNow * 2.5 + i) * 0.04;
          const cosY = Math.cos(p.yaw), sinY = Math.sin(p.yaw);

          if ((bt.skillActive || bt.yajiBoost > 0) && racing) {
            const aCol = bt.yajiBoost > 0 ? [1.0, 0.45, 0.14] : picked.includes(i) ? [1.0, 0.88, 0.16] : [0.22, 0.92, 1.0];
            pushRotBox(dyn, p.x, 0.12, p.z, 2.8, 0.10, 1.4, p.yaw, 0, aCol, 1.35);
          }

          // Hull + pointed white bow + cockpit fairing + rear outboard engine
          pushRotBox(dyn, p.x, 0.24 + bounceY, p.z, 1.92, 0.34, 0.86, p.yaw, bankRoll, col, 0.26);
          pushRotBox(dyn, p.x + cosY * 0.96, 0.28 + bounceY, p.z - sinY * 0.96, 0.78, 0.24, 0.50, p.yaw, bankRoll, [0.98, 0.99, 1.0], 0.25);
          pushRotBox(dyn, p.x + cosY * 0.36, 0.44 + bounceY, p.z - sinY * 0.36, 0.52, 0.18, 0.56, p.yaw, bankRoll, [0.14, 0.24, 0.36], 0.35);
          pushRotBox(dyn, p.x - cosY * 1.02, 0.44 + bounceY, p.z + sinY * 1.02, 0.36, 0.50, 0.38, p.yaw, bankRoll, [0.16, 0.18, 0.24], 0.15);
          // Leaning Boat Racer Pilot (Kapok racing vest + helmet leaning inward on monkey turn!)
          const leanIn = racing ? p.turnStrength * 0.30 : 0;
          const pilotX = p.x - cosY * 0.14 - sinY * leanIn;
          const pilotZ = p.z + sinY * 0.14 - cosY * leanIn;
          pushRotBox(dyn, pilotX, 0.62 + bounceY, pilotZ, 0.46, 0.38, 0.44, p.yaw, bankRoll * 1.35, col, 0.34);
          pushRotBox(dyn, pilotX + cosY * 0.08, 0.94 + bounceY, pilotZ - sinY * 0.08, 0.32, 0.30, 0.32, p.yaw, bankRoll * 1.35, [0.98, 0.99, 1.0], 0.48);

          // Rich 3D Foaming V-Wake Trail behind transom!
          for (let k = 1; k <= 6; k++) {
            const wp = sampleOval(bt.progress - k * 1.35, i, drift * 0.8);
            const spread = 0.22 + k * 0.12;
            const perpX = Math.sin(wp.yaw) * spread;
            const perpZ = Math.cos(wp.yaw) * spread;
            const wSz = Math.max(0.18, 0.72 - k * 0.08);
            pushBox(dyn, wp.x + perpX, 0.06, wp.z + perpZ, wSz, 0.09, wSz, [0.88, 0.97, 1.0], 0.78);
            pushBox(dyn, wp.x - perpX, 0.06, wp.z - perpZ, wSz, 0.09, wSz, [0.88, 0.97, 1.0], 0.78);
          }

          if (picked.includes(i)) {
            pushBox(dyn, p.x, 1.62 + Math.sin(tNow * 6 + i) * 0.12, p.z, 0.42, 0.42, 0.42, [1.0, 0.88, 0.16], 1.25);
          }
        });

        // 3D Monkey-Turn Water Spray Particles!
        for (const sp of sprays) {
          const sz = Math.max(0.08, sp.life * 0.42);
          pushBox(dyn, sp.x, sp.y, sp.z, sz, sz, sz, [0.92, 0.98, 1.0], 0.9);
        }

        const dynArr = new Float32Array(dyn);
        gl.bindBuffer(gl.ARRAY_BUFFER, dynVbo);
        gl.bufferData(gl.ARRAY_BUFFER, dynArr, gl.DYNAMIC_DRAW);
        bindVbo(gl, L, dynVbo);
        gl.drawArrays(gl.TRIANGLES, 0, dynArr.length / 10);
      }
    };
  }

  // =========================================================
  // ⚔️ CLASH-ROYALE-GRADE WEBGL 3D ARENA (DOPA ROYALE 3D!)
  //    Checkered turf, sparkling river, 2 wooden bridges, colosseum walls,
  //    flickering torches, 6 destructible 3D castles, 14 custom 3D unit &
  //    spell models, drag-swipe 3D ghost reticle, and exact ray unproject!
  // =========================================================
  function createDopaRoyale3DRenderer(canvas) {
    const gl = acquireWebGL(canvas);
    const L = gl ? createGLProgram(gl) : null;
    const staticBuf = [];

    // Outer dark stone pit & Colosseum Arena Base
    pushBox(staticBuf, 0, -0.65, 0, 28, 0.8, 38, [0.16, 0.18, 0.24], 0);
    // Checkered Emerald & Lime Turf Tiles (18x28 classic Clash grid!)
    for (let gx = -8.5; gx <= 8.5; gx += 1.0) {
      for (let gz = -13.5; gz <= 13.5; gz += 1.0) {
        if (Math.abs(gz) < 1.25) continue; // River channel!
        const alt = (Math.floor(gx + 9) + Math.floor(gz + 14)) % 2 === 0;
        const col = alt ? [0.22, 0.64, 0.26] : [0.26, 0.70, 0.30];
        pushBox(staticBuf, gx, -0.05, gz, 1.0, 0.10, 1.0, col, 0);
      }
    }
    // Stone Cobblestone Royal Lane Roads (Left x=-5.2, Right x=+5.2, King connectors)
    for (const lx of [-5.2, 5.2]) {
      pushBox(staticBuf, lx, 0.02, -6.5, 2.0, 0.05, 10.6, [0.80, 0.74, 0.62], 0);
      pushBox(staticBuf, lx, 0.02,  6.5, 2.0, 0.05, 10.6, [0.80, 0.74, 0.62], 0);
    }
    pushBox(staticBuf, 0, 0.02, -11.5, 11.4, 0.05, 1.8, [0.80, 0.74, 0.62], 0);
    pushBox(staticBuf, 0, 0.02,  11.5, 11.4, 0.05, 1.8, [0.80, 0.74, 0.62], 0);

    // Sparkling 3D River Bed & Stone Embankments!
    pushBox(staticBuf, 0, -0.22, 0, 20.0, 0.24, 2.6, [0.08, 0.50, 0.84], 0.25);
    pushBox(staticBuf, 0, -0.04, -1.32, 19.2, 0.22, 0.24, [0.58, 0.56, 0.54], 0);
    pushBox(staticBuf, 0, -0.04,  1.32, 19.2, 0.22, 0.24, [0.58, 0.56, 0.54], 0);

    // 2 Detailed Wooden Arched Bridges (Left x=-5.2, Right x=+5.2)
    for (const bx of [-5.2, 5.2]) {
      for (let pz = -1.2; pz <= 1.25; pz += 0.42) {
        const archY = 0.09 + Math.cos((pz / 1.35) * Math.PI * 0.5) * 0.14;
        pushBox(staticBuf, bx, archY, pz, 2.45, 0.12, 0.34, [0.58, 0.36, 0.18], 0.02);
      }
      // Bridge side timber rails
      pushBox(staticBuf, bx - 1.18, 0.36, 0, 0.16, 0.42, 2.9, [0.42, 0.25, 0.12], 0);
      pushBox(staticBuf, bx + 1.18, 0.36, 0, 0.16, 0.42, 2.9, [0.42, 0.25, 0.12], 0);
    }

    // Colosseum Stone Perimeter Walls & Corner Pillars!
    pushBox(staticBuf, -9.8, 0.9, 0, 1.4, 2.0, 30.6, [0.64, 0.62, 0.58], 0);
    pushBox(staticBuf,  9.8, 0.9, 0, 1.4, 2.0, 30.6, [0.64, 0.62, 0.58], 0);
    pushBox(staticBuf, 0, 0.9, -15.2, 21.0, 2.0, 1.4, [0.64, 0.62, 0.58], 0);
    pushBox(staticBuf, 0, 0.9,  15.2, 21.0, 2.0, 1.4, [0.64, 0.62, 0.58], 0);
    // Red (Enemy) & Blue (Player) Colosseum Royal Banners along walls!
    for (let bz = -12; bz <= -3; bz += 4.5) {
      pushBox(staticBuf, -9.05, 1.15, bz, 0.14, 1.2, 1.6, [0.92, 0.18, 0.26], 0.35);
      pushBox(staticBuf,  9.05, 1.15, bz, 0.14, 1.2, 1.6, [0.92, 0.18, 0.26], 0.35);
    }
    for (let bz = 3; bz <= 12; bz += 4.5) {
      pushBox(staticBuf, -9.05, 1.15, bz, 0.14, 1.2, 1.6, [0.16, 0.54, 0.98], 0.35);
      pushBox(staticBuf,  9.05, 1.15, bz, 0.14, 1.2, 1.6, [0.16, 0.54, 0.98], 0.35);
    }
    // 4 Corner Torch Pedestals
    for (const [tx, tz] of [[-9.6, -14.8], [9.6, -14.8], [-9.6, 14.8], [9.6, 14.8]]) {
      pushBox(staticBuf, tx, 2.1, tz, 1.4, 2.2, 1.4, [0.50, 0.48, 0.46], 0);
    }

    const staticMesh = new Float32Array(staticBuf);
    const staticVbo = gl ? gl.createBuffer() : null;
    const dynVbo = gl ? gl.createBuffer() : null;
    if (gl) { gl.bindBuffer(gl.ARRAY_BUFFER, staticVbo); gl.bufferData(gl.ARRAY_BUFFER, staticMesh, gl.STATIC_DRAW); }

    const FOV = 0.72;
    const BASE_EYE = [0, 26.4, 23.8];
    const BASE_CTR = [0, 0.0, -0.4];
    let lastMVP = mat4Mul(mat4Persp(FOV, 350 / 320, 0.5, 120), mat4LookAt(BASE_EYE, BASE_CTR, [0, 1, 0]));
    let lastW = 350, lastH = 320;

    // Exact analytic ray-to-ground (y=0) intersection for silky Clash-Royale swipe placement!
    function screenToArena(nx, ny) {
      const aspect = lastW / Math.max(1, lastH);
      let fx = BASE_CTR[0] - BASE_EYE[0], fy = BASE_CTR[1] - BASE_EYE[1], fz = BASE_CTR[2] - BASE_EYE[2];
      const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
      // right = normalize(cross(fwd, [0,1,0])) = [-fz, 0, fx]
      let rx = -fz, ry = 0, rz = fx;
      const rl = Math.hypot(rx, ry, rz) || 1; rx /= rl; rz /= rl;
      // up = cross(right, fwd)
      const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
      const tanH = Math.tan(FOV * 0.5), tanW = tanH * aspect;
      const ndcX = nx * 2 - 1, ndcY = 1 - ny * 2;
      const dx = fx + rx * (ndcX * tanW) + ux * (ndcY * tanH);
      const dy = fy + ry * (ndcX * tanW) + uy * (ndcY * tanH);
      const dz = fz + rz * (ndcX * tanW) + uz * (ndcY * tanH);
      if (dy >= -0.01) return { x: 0, z: 0 };
      const t = -BASE_EYE[1] / dy;
      return {
        x: Math.max(-8.5, Math.min(8.5, BASE_EYE[0] + dx * t)),
        z: Math.max(-13.8, Math.min(13.8, BASE_EYE[2] + dz * t))
      };
    }

    function project(x, y, z, cssW, cssH) {
      return projectToScreen(lastMVP, x, y, z, cssW, cssH);
    }

    function drawTower3D(dyn, t, tNow) {
      const isP = t.side === 'player';
      const teamCol = isP ? [0.16, 0.56, 0.98] : [0.94, 0.20, 0.28];
      const flash = t.flash > 0 ? 0.9 : 0;
      const sCol = t.flash > 0 ? [1.0, 0.92, 0.72] : [0.78, 0.76, 0.72];
      const w = t.king ? 3.2 : 2.3;
      const h = t.king ? 3.4 : 2.6;
      if (t.hp <= 0) {
        // Destroyed smoldering stone rubble ruins!
        pushBox(dyn, t.x, 0.25, t.z, w * 1.05, 0.5, w * 1.05, [0.34, 0.33, 0.32], 0);
        pushBox(dyn, t.x - 0.6, 0.55, t.z + 0.4, 0.85, 0.6, 0.75, [0.46, 0.44, 0.42], 0);
        pushBox(dyn, t.x + 0.55, 0.48, t.z - 0.45, 0.75, 0.5, 0.80, [0.40, 0.39, 0.38], 0);
        pushBox(dyn, t.x, 0.62, t.z, 0.55, 0.45 + Math.sin(tNow * 10) * 0.15, 0.55, [0.98, 0.46, 0.12], 0.9);
        return;
      }
      // Stone plinth & main tower body
      pushBox(dyn, t.x, 0.24, t.z, w + 0.45, 0.48, w + 0.45, [0.54, 0.52, 0.50], 0);
      pushBox(dyn, t.x, 0.48 + h * 0.5, t.z, w, h, w, sCol, flash * 0.6);
      // Team colored royal trim band
      pushBox(dyn, t.x, 0.48 + h * 0.72, t.z, w + 0.18, 0.52, w + 0.18, teamCol, 0.32 + flash * 0.5);
      // Battlement crenellations on 4 corners!
      const cOff = w * 0.42;
      for (const [ox, oz] of [[-cOff, -cOff], [cOff, -cOff], [-cOff, cOff], [cOff, cOff]]) {
        pushBox(dyn, t.x + ox, 0.48 + h + 0.26, t.z + oz, 0.56, 0.52, 0.56, sCol, 0.05);
      }
      // King Tower Crown Monument OR Princess Archer/Cannon on top!
      if (t.king) {
        pushBox(dyn, t.x, 0.48 + h + 0.35, t.z, 1.5, 0.6, 1.5, teamCol, 0.4);
        pushRotBox(dyn, t.x, 0.48 + h + 0.95, t.z, 0.95, 0.75, 0.95, tNow * 0.9, 0, [1.0, 0.84, 0.18], 0.95);
      } else {
        pushBox(dyn, t.x, 0.48 + h + 0.42, t.z, 0.75, 0.78, 0.75, teamCol, 0.35);
        pushBox(dyn, t.x, 0.48 + h + 0.96, t.z, 0.52, 0.48, 0.52, [1.0, 0.84, 0.72], 0.1);
      }
    }

    function drawUnit3D(dyn, u, tNow) {
      const isP = u.side === 'player';
      const team = isP ? [0.18, 0.60, 1.0] : [0.98, 0.22, 0.28];
      const dark = isP ? [0.10, 0.28, 0.64] : [0.56, 0.10, 0.14];
      const walk = Math.sin(u.anim * 11);
      const bob = Math.abs(walk) * 0.14;
      const yaw = u.yaw || (isP ? Math.PI * 0.5 : -Math.PI * 0.5);
      const hitGlow = u.hitFlash > 0 ? 0.95 : 0;
      const stunCol = u.stun > 0 ? [0.55, 0.92, 1.0] : null;
      const cTeam = stunCol || team;
      const jumpY = u.jumpY || 0;
      const baseY = (u.flying ? 2.6 + Math.sin(tNow * 6 + u.anim) * 0.22 : 0) + jumpY;

      // Ground shadow (crucial for 3D depth & flying units!)
      pushBox(dyn, u.x, 0.04, u.z, u.r * 1.15, 0.03, u.r * 1.15, [0.06, 0.16, 0.08], 0);

      // Base ring team indicator
      pushBox(dyn, u.x, 0.07, u.z, u.r * 0.95, 0.05, u.r * 0.95, cTeam, 0.55);

      if (u.kind === 'pekka') {
        // Giant Horned P.E.K.K.A Mech Samurai!
        pushRotBox(dyn, u.x, baseY + 0.5 + bob, u.z, 0.5, 1.0, 0.9, yaw, 0, [0.22, 0.20, 0.30], hitGlow);
        pushRotBox(dyn, u.x, baseY + 1.35 + bob, u.z, 1.15, 1.25, 1.25, yaw, 0, [0.26, 0.24, 0.36], 0.1 + hitGlow);
        pushRotBox(dyn, u.x, baseY + 2.25 + bob, u.z, 0.82, 0.72, 0.85, yaw, 0, [0.18, 0.16, 0.26], 0.2);
        // Glowing horns & visor!
        pushRotBox(dyn, u.x, baseY + 2.72 + bob, u.z, 0.22, 0.55, 1.35, yaw, 0, cTeam, 0.95);
        // Huge glowing sword swinging on attack!
        const sw = u.atkAnim > 0 ? Math.sin(u.atkAnim * 18) * 0.6 : 0;
        pushRotBox(dyn, u.x + Math.cos(yaw) * 0.7, baseY + 1.4 + sw, u.z - Math.sin(yaw) * 0.7, 1.35, 0.22, 0.18, yaw, 0, [0.85, 0.92, 1.0], 0.65);
      } else if (u.kind === 'golem' || u.kind === 'golemite') {
        const sc = u.kind === 'golem' ? 1.0 : 0.58;
        // Craggy Stone Golem + Glowing Elixir Core!
        pushRotBox(dyn, u.x, baseY + 1.15 * sc + bob, u.z, 1.65 * sc, 1.75 * sc, 1.55 * sc, yaw, 0, [0.46, 0.44, 0.50], hitGlow);
        pushRotBox(dyn, u.x, baseY + 1.35 * sc + bob, u.z, 1.78 * sc, 0.55 * sc, 0.65 * sc, yaw, 0, [0.82, 0.28, 0.98], 0.95);
        pushRotBox(dyn, u.x, baseY + 2.20 * sc + bob, u.z, 0.90 * sc, 0.70 * sc, 0.92 * sc, yaw, 0, [0.38, 0.36, 0.42], 0.1);
      } else if (u.kind === 'dragon') {
        // Flying Dopa Dragon with flapping 3D wings!
        const flap = Math.sin(tNow * 14 + u.anim) * 0.55;
        pushRotBox(dyn, u.x, baseY + 0.2, u.z, 1.35, 0.78, 0.85, yaw, 0, [0.16, 0.76, 0.42], 0.2 + hitGlow);
        pushRotBox(dyn, u.x + Math.cos(yaw) * 0.6, baseY + 0.42, u.z - Math.sin(yaw) * 0.6, 0.65, 0.55, 0.58, yaw, 0, cTeam, 0.45);
        // Left & right flapping wings!
        pushRotBox(dyn, u.x - Math.sin(yaw) * 0.95, baseY + 0.45 + flap * 0.4, u.z - Math.cos(yaw) * 0.95, 0.85, 0.12, 1.15, yaw, flap, [0.12, 0.58, 0.34], 0.25);
        pushRotBox(dyn, u.x + Math.sin(yaw) * 0.95, baseY + 0.45 + flap * 0.4, u.z + Math.cos(yaw) * 0.95, 0.85, 0.12, 1.15, yaw, -flap, [0.12, 0.58, 0.34], 0.25);
      } else if (u.kind === 'hog' || u.kind === 'prince') {
        const isHog = u.kind === 'hog';
        // Mount (Boar or Armored Horse) + Rider!
        pushRotBox(dyn, u.x, baseY + 0.58 + bob * 1.4, u.z, 1.35, 0.68, 0.68, yaw, 0, isHog ? [0.46, 0.28, 0.16] : [0.88, 0.86, 0.82], hitGlow);
        pushRotBox(dyn, u.x, baseY + 1.25 + bob * 1.4, u.z, 0.62, 0.72, 0.58, yaw, 0, isHog ? [0.48, 0.28, 0.18] : [0.96, 0.80, 0.18], 0.25);
        pushRotBox(dyn, u.x, baseY + 1.72 + bob * 1.4, u.z, 0.46, 0.42, 0.46, yaw, 0, cTeam, 0.45);
        // Hammer or Gold Charge Lance!
        pushRotBox(dyn, u.x + Math.cos(yaw) * 0.85, baseY + 1.25 + bob, u.z - Math.sin(yaw) * 0.85, isHog ? 0.45 : 1.55, isHog ? 0.45 : 0.16, 0.24, yaw, 0, [0.98, 0.84, 0.22], u.charged ? 1.2 : 0.4);
      } else if (u.kind === 'cannon') {
        // Stationary Defense Cannon Building!
        pushBox(dyn, u.x, 0.38, u.z, 1.5, 0.76, 1.5, [0.54, 0.34, 0.18], 0);
        pushRotBox(dyn, u.x, 0.95, u.z, 1.55, 0.52, 0.52, yaw, 0, [0.18, 0.20, 0.26], 0.2 + hitGlow);
        pushBox(dyn, u.x, 0.62, u.z, 1.62, 0.20, 1.62, cTeam, 0.4);
      } else if (u.kind === 'skarmy' || u.kind === 'goblin') {
        const isGob = u.kind === 'goblin';
        const bc = isGob ? [0.22, 0.82, 0.30] : [0.94, 0.94, 0.90];
        pushBox(dyn, u.x, baseY + 0.42 + bob, u.z, 0.42, 0.58, 0.38, bc, hitGlow);
        pushBox(dyn, u.x, baseY + 0.86 + bob, u.z, 0.38, 0.36, 0.38, bc, 0.15);
        pushBox(dyn, u.x, baseY + 0.55 + bob, u.z, 0.46, 0.18, 0.42, cTeam, 0.4);
      } else if (u.kind === 'wizard') {
        // Mage Robe + Fiery Hands!
        pushRotBox(dyn, u.x, baseY + 0.72 + bob, u.z, 0.72, 1.15, 0.72, yaw, 0, dark, hitGlow);
        pushRotBox(dyn, u.x, baseY + 1.48 + bob, u.z, 0.54, 0.50, 0.54, yaw, 0, [1.0, 0.84, 0.72], 0.1);
        pushRotBox(dyn, u.x, baseY + 1.76 + bob, u.z, 0.64, 0.34, 0.64, yaw, 0, cTeam, 0.4);
        pushBox(dyn, u.x + Math.cos(yaw) * 0.55, baseY + 1.05 + bob, u.z - Math.sin(yaw) * 0.55, 0.32, 0.32, 0.32, [1.0, 0.52, 0.12], 1.1);
      } else {
        // Knight / Archer stylized 3D fighter!
        const sc = u.kind === 'archer' ? 0.82 : 1.02;
        pushRotBox(dyn, u.x, baseY + 0.68 * sc + bob, u.z, 0.76 * sc, 0.96 * sc, 0.66 * sc, yaw, 0, cTeam, 0.25 + hitGlow);
        pushRotBox(dyn, u.x, baseY + 1.38 * sc + bob, u.z, 0.56 * sc, 0.52 * sc, 0.56 * sc, yaw, 0, [1.0, 0.85, 0.72], 0.1);
        pushRotBox(dyn, u.x, baseY + 1.66 * sc + bob, u.z, 0.62 * sc, 0.28 * sc, 0.62 * sc, yaw, 0, u.kind === 'archer' ? [0.96, 0.36, 0.68] : [0.76, 0.80, 0.88], 0.2);
      }
    }

    return {
      screenToArena,
      project,
      destroy() { releaseWebGL(gl, [staticVbo, dynVbo], L); },
      render(state) {
        if (!gl || !L) return;
        const sz = syncCanvasSize(canvas);
        if (!sz) return;
        const { w, h } = sz;
        lastW = w; lastH = h;

        const tNow = performance.now() * 0.001;
        const sk = state.shake || 0;
        const sx = sk > 0.1 ? (Math.random() - 0.5) * sk * 0.16 : 0;
        const sy = sk > 0.1 ? (Math.random() - 0.5) * sk * 0.14 : 0;
        const eye = [BASE_EYE[0] + sx, BASE_EYE[1] + sy, BASE_EYE[2]];
        const ctr = [BASE_CTR[0] + sx * 0.3, BASE_CTR[1], BASE_CTR[2]];
        const proj = mat4Persp(FOV, w / Math.max(1, h), 0.5, 120);
        const view = mat4LookAt(eye, ctr, [0, 1, 0]);
        lastMVP = mat4Mul(proj, view);

        const is2x = !!state.doubleElixir;
        gl.viewport(0, 0, w, h);
        gl.clearColor(is2x ? 0.16 : 0.08, is2x ? 0.10 : 0.14, is2x ? 0.28 : 0.24, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(L.prog);
        gl.uniformMatrix4fv(L.uMVP, false, lastMVP);
        gl.uniform3f(L.uSunDir, 0.35, 0.88, 0.42);
        gl.uniform3f(L.uSunCol, is2x ? 1.0 : 0.98, is2x ? 0.90 : 0.98, is2x ? 0.78 : 0.94);
        gl.uniform3f(L.uFogCol, is2x ? 0.18 : 0.09, is2x ? 0.10 : 0.16, is2x ? 0.30 : 0.26);
        gl.uniform1f(L.uAmbient, is2x ? 0.66 : 0.62);
        gl.uniform1f(L.uNeonBoost, is2x ? 0.92 : 0.74);
        gl.uniform1f(L.uFogStart, 36.0);
        gl.uniform1f(L.uFogSpan, 58.0);

        bindVbo(gl, L, staticVbo);
        gl.drawArrays(gl.TRIANGLES, 0, staticMesh.length / 10);

        const dyn = [];
        // Flickering 4 Colosseum Corner Torch Flames + Sparkling River Glints!
        for (const [tx, tz] of [[-9.6, -14.8], [9.6, -14.8], [-9.6, 14.8], [9.6, 14.8]]) {
          const fl = 0.7 + Math.sin(tNow * 14 + tx) * 0.22;
          pushBox(dyn, tx, 3.45, tz, 0.55, fl, 0.55, [1.0, 0.56, 0.12], 1.35);
          pushBox(dyn, tx, 3.85, tz, 0.30, fl * 0.6, 0.30, [1.0, 0.94, 0.38], 1.45);
        }
        for (let r = 0; r < 10; r++) {
          const rx = ((r * 2.1 + tNow * 1.4) % 18) - 9;
          const rz = Math.sin(r * 2.4 + tNow) * 0.75;
          pushBox(dyn, rx, -0.06, rz, 0.95, 0.05, 0.16, [0.65, 0.92, 1.0], 0.85);
        }

        // Drag-Swipe Placement Zone & 3D Target Ghost Reticle!
        if (state.dragPreview) {
          const dp = state.dragPreview;
          // Show valid/invalid border line across river when placing a non-spell unit
          if (!dp.spell) {
            pushBox(dyn, 0, 0.07, 1.45, 17.6, 0.06, 0.22, dp.valid ? [0.22, 0.84, 1.0] : [1.0, 0.22, 0.28], 1.15);
          }
          const ringR = dp.radius || 1.2;
          const rCol = !dp.valid ? [1.0, 0.18, 0.24] : dp.spell ? [1.0, 0.44, 0.14] : [0.24, 0.92, 1.0];
          const segs = 14;
          for (let s = 0; s < segs; s++) {
            const a = (s / segs) * Math.PI * 2 + tNow * 1.6;
            pushBox(dyn, dp.x + Math.cos(a) * ringR, 0.14, dp.z + Math.sin(a) * ringR, 0.32, 0.14, 0.32, rCol, 1.25);
          }
          // Glowing summon beam preview under finger!
          pushBox(dyn, dp.x, 1.1, dp.z, 0.55, 2.2, 0.55, rCol, 1.05);
        }

        // 6 Destructible 3D Castles & Towers
        for (const t of state.towers) drawTower3D(dyn, t, tNow);
        // All Active 3D Units
        for (const u of state.units) if (u.hp > 0) drawUnit3D(dyn, u, tNow);

        // 3D Projectiles (Arrows, Fireballs, Goblin Barrels, Wizard Orbs!)
        for (const pr of state.projectiles || []) {
          if (pr.kind === 'fireball') {
            pushBox(dyn, pr.x, pr.y, pr.z, 1.15, 1.15, 1.15, [1.0, 0.42, 0.08], 1.45);
            pushBox(dyn, pr.x, pr.y, pr.z, 0.65, 0.65, 0.65, [1.0, 0.94, 0.42], 1.6);
          } else if (pr.kind === 'barrel') {
            pushRotBox(dyn, pr.x, pr.y, pr.z, 0.85, 0.85, 0.65, tNow * 10, tNow * 8, [0.58, 0.34, 0.16], 0.3);
          } else if (pr.kind === 'orb') {
            pushBox(dyn, pr.x, pr.y, pr.z, 0.52, 0.52, 0.52, [1.0, 0.55, 0.14], 1.35);
          } else {
            pushRotBox(dyn, pr.x, pr.y, pr.z, 0.72, 0.10, 0.10, pr.yaw || 0, 0, [1.0, 0.94, 0.62], 1.1);
          }
        }

        // 3D Spell Explosions, Zap Lightning Columns, Summon Pillars & Debris Particles!
        for (const fx of state.fx3d || []) {
          const p = Math.max(0, fx.life / fx.maxLife);
          if (fx.type === 'zap') {
            pushBox(dyn, fx.x, 4.5, fx.z, 0.55 * p, 9.0, 0.55 * p, [0.45, 0.92, 1.0], 1.6);
            for (let s = 0; s < 10; s++) {
              const a = (s / 10) * Math.PI * 2;
              pushBox(dyn, fx.x + Math.cos(a) * fx.r * (1.1 - p * 0.3), 0.18, fx.z + Math.sin(a) * fx.r * (1.1 - p * 0.3), 0.38, 0.22, 0.38, [0.55, 0.96, 1.0], 1.4);
            }
          } else if (fx.type === 'boom') {
            const rad = fx.r * (1.15 - p * 0.75);
            for (let s = 0; s < 12; s++) {
              const a = (s / 12) * Math.PI * 2;
              pushBox(dyn, fx.x + Math.cos(a) * rad, 0.35 + (1 - p) * 1.4, fx.z + Math.sin(a) * rad, 0.65 * p, 0.65 * p, 0.65 * p, fx.col, 1.35);
            }
            pushBox(dyn, fx.x, 0.8 + (1 - p) * 1.8, fx.z, 1.6 * p, 1.6 * p, 1.6 * p, [1.0, 0.92, 0.40], 1.5);
          } else if (fx.type === 'summon') {
            pushBox(dyn, fx.x, 1.6, fx.z, 0.9 * p, 3.2, 0.9 * p, fx.col, 1.25);
          } else if (fx.type === 'particle') {
            const sz = Math.max(0.10, p * 0.42);
            pushBox(dyn, fx.x, fx.y, fx.z, sz, sz, sz, fx.col, 0.95);
          }
        }

        const dynArr = new Float32Array(dyn);
        gl.bindBuffer(gl.ARRAY_BUFFER, dynVbo);
        gl.bufferData(gl.ARRAY_BUFFER, dynArr, gl.DYNAMIC_DRAW);
        bindVbo(gl, L, dynVbo);
        gl.drawArrays(gl.TRIANGLES, 0, dynArr.length / 10);
      }
    };
  }

  let titleRenderer = null;
  let townRenderer = null;
  let rafId = null;
  let lastNow = performance.now();

  function bindJoystick() {
    const base = document.getElementById('joyBase');
    const knob = document.getElementById('joyKnob');
    if (!base || !knob || base.dataset.bound) return;
    base.dataset.bound = '1';
    let activeId = null;
    const maxR = 30;
    const updateJoy = (clientX, clientY) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5, cy = rect.top + rect.height * 0.5;
      let dx = clientX - cx, dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
      knob.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      if (townRenderer) townRenderer.setJoystick(dx / maxR, dy / maxR);
    };
    const resetJoy = () => {
      activeId = null;
      knob.style.transform = 'translate3d(0, 0, 0)';
      if (townRenderer) townRenderer.setJoystick(0, 0);
    };
    base.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); activeId = e.pointerId;
      base.setPointerCapture(e.pointerId);
      updateJoy(e.clientX, e.clientY);
    });
    base.addEventListener('pointermove', (e) => { if (activeId === e.pointerId) updateJoy(e.clientX, e.clientY); });
    base.addEventListener('pointerup', resetJoy);
    base.addEventListener('pointercancel', resetJoy);
  }

  let pcTownInputBound = false;
  function bindPcTownControls(wCvs) {
    if (pcTownInputBound) return;
    pcTownInputBound = true;
    const held = new Set();
    const isTyping = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
    const inTownNow = () => {
      const ts = document.getElementById('titleScreen');
      const shell = document.getElementById('rpgShell');
      const sub = document.getElementById('rpgSubView');
      const ham = document.getElementById('hamburgerBackdrop');
      const wake = document.getElementById('wakeupOverlay');
      if (ts && !ts.classList.contains('hidden')) return false;
      if (!shell || shell.classList.contains('hidden')) return false;
      if (sub && sub.classList.contains('open')) return false;
      if (ham && ham.classList.contains('open')) return false;
      if (wake && wake.classList.contains('open')) return false;
      return true;
    };
    const syncKeys = () => {
      if (!townRenderer) return;
      if (!inTownNow()) { townRenderer.setKeys(0, 0, false); return; }
      const kx = (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0);
      const ky = (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0) - (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0);
      const sprint = held.has('ShiftLeft') || held.has('ShiftRight');
      townRenderer.setKeys(kx, ky, sprint);
    };
    window.addEventListener('keydown', (e) => {
      if (isTyping(document.activeElement)) return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
        held.add(e.code);
        if (inTownNow() && e.code.startsWith('Arrow')) e.preventDefault();
        syncKeys();
      } else if ((e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && inTownNow()) {
        const enterBtn = document.getElementById('townEnterDoorBtn');
        if (enterBtn && enterBtn.classList.contains('show')) {
          e.preventDefault();
          enterBtn.click();
        }
      }
    });
    window.addEventListener('keyup', (e) => { held.delete(e.code); syncKeys(); });
    window.addEventListener('blur', () => { held.clear(); syncKeys(); });

    if (wCvs) {
      let orbiting = false, lastX = 0;
      wCvs.addEventListener('contextmenu', (e) => e.preventDefault());
      wCvs.addEventListener('wheel', (e) => {
        if (!townRenderer || !inTownNow()) return;
        e.preventDefault();
        townRenderer.adjustZoom(e.deltaY > 0 ? 0.08 : -0.08);
      }, { passive: false });
      wCvs.addEventListener('pointerdown', (e) => {
        if (e.button === 2 || e.button === 1) {
          orbiting = true; lastX = e.clientX;
          try { wCvs.setPointerCapture(e.pointerId); } catch (_) {}
          return;
        }
        const rect = wCvs.getBoundingClientRect();
        townRenderer.walkToNormalized((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
      });
      wCvs.addEventListener('pointermove', (e) => {
        if (!orbiting || !townRenderer) return;
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        townRenderer.adjustYaw(dx * 0.009);
      });
      const stopOrbit = () => { orbiting = false; };
      wCvs.addEventListener('pointerup', stopOrbit);
      wCvs.addEventListener('pointercancel', stopOrbit);
    }
  }

  function boot3D() {
    const tCvs = document.getElementById('title3dCanvas');
    const wCvs = document.getElementById('town3dCanvas');
    const cover = document.querySelector('.title-street');
    const fallback = () => {
      if (tCvs && !titleRenderer) titleRenderer = createTownRenderer(tCvs, 'title');
    };
    if (!cover || (cover.complete && !cover.naturalWidth)) fallback();
    else cover.addEventListener('error', fallback, { once: true });
    if (wCvs && !townRenderer) {
      townRenderer = createTownRenderer(wCvs, 'town');
    }
    bindPcTownControls(wCvs);
    bindJoystick();

    if (!rafId) {
      const loop = (now) => {
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;
        const ts = document.getElementById('titleScreen');
        const shell = document.getElementById('rpgShell');
        const sub = document.getElementById('rpgSubView');
        if (ts && !ts.classList.contains('hidden')) {
          if (titleRenderer) titleRenderer.render(dt);
        } else if (shell && !shell.classList.contains('hidden') && (!sub || !sub.classList.contains('open'))) {
          if (townRenderer) {
            if (window.__JUN_CORE) {
              const s = window.__JUN_CORE.getSave();
              if (s && s.rpg) townRenderer.state.timeSlot = s.rpg.timeSlot || 0;
            }
            townRenderer.render(dt);
          }
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }
  }

  function walkAndEnter(locId, cb) {
    if (!townRenderer) { cb(); return; }
    townRenderer.walkToBuilding(locId, cb);
  }

  // =========================================================
  // 🍄👑 3D PICTURE POKER CASINO TABLE (DS CASINO MOTIF!)
  //    Full WebGL 3D Emerald Felt Table, Mahogany Wood Rim, Brass Inlays,
  //    3D Animated Green-Suited Mustachioed Dealer, 3D Card Deck Shoe,
  //    3D Flying & Flipping Cards (exact roll rotation), 3D Gold Coin Stacks,
  //    and exact 3D-to-2D Card Face Projection!
  // =========================================================
  function createPoker3DRenderer(canvas) {
    const gl = acquireWebGL(canvas);
    const L = gl ? createGLProgram(gl) : null;
    const staticBuf = [];

    // Warm luxury casino floor & dark velvet back wall with golden moldings
    pushBox(staticBuf, 0, -1.4, -1.0, 26, 0.5, 22, [0.10, 0.04, 0.06], 0);
    pushBox(staticBuf, 0,  3.2, -9.2, 26, 9.6, 0.6, [0.14, 0.04, 0.07], 0.04);
    pushBox(staticBuf, 0,  5.6, -8.85, 22, 0.24, 0.14, [0.88, 0.72, 0.22], 0.55);
    pushBox(staticBuf, 0,  2.2, -8.85, 22, 0.16, 0.12, [0.88, 0.72, 0.22], 0.40);
    // Warm overhead casino lamp fixture glow reflections
    pushBox(staticBuf, -5.5, 4.6, -8.7, 1.4, 2.2, 0.15, [0.24, 0.08, 0.12], 0.15);
    pushBox(staticBuf,  5.5, 4.6, -8.7, 1.4, 2.2, 0.15, [0.24, 0.08, 0.12], 0.15);

    // Emerald Green Felt Tabletop (13.4 x 8.8)
    pushBox(staticBuf, 0, -0.35, 0.3, 13.4, 0.70, 8.8, [0.06, 0.42, 0.21], 0.04);
    // Inner bright felt playing mat & golden betting divider line!
    pushBox(staticBuf, 0, 0.005, 0.35, 11.4, 0.02, 7.1, [0.08, 0.50, 0.25], 0.05);
    pushBox(staticBuf, 0, 0.02,  0.35, 10.6, 0.015, 0.09, [0.92, 0.78, 0.24], 0.45);

    // Subtle Felt Card-Slot Outlines (5 Dealer slots z=-1.65, 5 Player slots z=+2.35)
    for (const rz of [-1.65, 2.35]) {
      for (let i = 0; i < 5; i++) {
        const sx = (i - 2) * 1.92;
        pushBox(staticBuf, sx, 0.015, rz, 1.56, 0.012, 2.18, [0.05, 0.34, 0.17], 0.02);
      }
    }

    // Polished Mahogany Wooden Rails & Golden Brass Corner Caps!
    pushBox(staticBuf, 0, 0.18, -4.35, 14.4, 0.62, 0.78, [0.32, 0.14, 0.07], 0.04);
    pushBox(staticBuf, 0, 0.18,  4.95, 14.4, 0.62, 0.78, [0.32, 0.14, 0.07], 0.04);
    pushBox(staticBuf, -6.95, 0.18, 0.3, 0.78, 0.62, 9.6, [0.32, 0.14, 0.07], 0.04);
    pushBox(staticBuf,  6.95, 0.18, 0.3, 0.78, 0.62, 9.6, [0.32, 0.14, 0.07], 0.04);
    for (const [cx, cz] of [[-6.95, -4.35], [6.95, -4.35], [-6.95, 4.95], [6.95, 4.95]]) {
      pushBox(staticBuf, cx, 0.24, cz, 0.92, 0.68, 0.92, [0.92, 0.76, 0.22], 0.35);
    }

    // Brass Dealer Card Shoe Tray (x = 5.35, z = -2.2)
    pushBox(staticBuf, 5.35, 0.08, -2.2, 1.85, 0.14, 2.45, [0.76, 0.58, 0.16], 0.22);

    const staticMesh = new Float32Array(staticBuf);
    const staticVbo = gl ? gl.createBuffer() : null;
    const dynVbo = gl ? gl.createBuffer() : null;
    if (gl) { gl.bindBuffer(gl.ARRAY_BUFFER, staticVbo); gl.bufferData(gl.ARRAY_BUFFER, staticMesh, gl.STATIC_DRAW); }

    const FOV = 0.68;
    const EYE = [0, 8.4, 12.6];
    const CTR = [0, 1.05, -1.10];
    let lastMVP = mat4Mul(mat4Persp(FOV, 350 / 252, 0.5, 90), mat4LookAt(EYE, CTR, [0, 1, 0]));

    function getCardWorldPos(c) {
      const slotX = (c.idx - 2) * 1.92;
      const slotZ = c.row === 'dealer' ? -1.65 : 2.35;
      const fly = Math.max(0, Math.min(1, c.fly != null ? c.fly : 1));
      const ease = 1 - Math.pow(1 - fly, 3);
      const fromX = c.fromX != null ? c.fromX : 5.35;
      const fromZ = c.fromZ != null ? c.fromZ : -2.2;
      const arcY = Math.sin(fly * Math.PI) * 1.85;
      const selLift = c.selected ? 0.44 : 0;
      const selFwd = c.selected ? 0.28 : 0;
      const winBounce = c.highlight ? Math.abs(Math.sin(performance.now() * 0.008 + c.idx)) * 0.24 : 0;
      return {
        x: fromX + (slotX - fromX) * ease,
        y: 0.09 + arcY + selLift + winBounce,
        z: fromZ + (slotZ + selFwd - fromZ) * ease,
        flip: c.flip != null ? c.flip : Math.PI
      };
    }

    function projectCard(c, cssW, cssH) {
      const p = getCardWorldPos(c);
      const ctr = projectToScreen(lastMVP, p.x, p.y + 0.04, p.z, cssW, cssH);
      const pR = projectToScreen(lastMVP, p.x + 0.72, p.y + 0.04, p.z, cssW, cssH);
      const pB = projectToScreen(lastMVP, p.x, p.y + 0.04, p.z + 1.02, cssW, cssH);
      const halfW = Math.max(12, Math.abs(pR.x - ctr.x));
      const halfH = Math.max(18, Math.abs(pB.y - ctr.y));
      return { x: ctr.x, y: ctr.y, halfW, halfH, flip: p.flip, visible: ctr.visible };
    }

    return {
      projectCard,
      destroy() { releaseWebGL(gl, [staticVbo, dynVbo], L); },
      render(state) {
        if (!gl || !L) return;
        const sz = syncCanvasSize(canvas);
        if (!sz) return;
        const { w, h } = sz;

        const tNow = performance.now() * 0.001;
        const camSwayX = Math.sin(tNow * 0.55) * 0.24;
        const eye = [EYE[0] + camSwayX, EYE[1], EYE[2]];
        const proj = mat4Persp(FOV, w / Math.max(1, h), 0.5, 90);
        const view = mat4LookAt(eye, CTR, [0, 1, 0]);
        lastMVP = mat4Mul(proj, view);

        gl.viewport(0, 0, w, h);
        gl.clearColor(0.06, 0.02, 0.04, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(L.prog);
        gl.uniformMatrix4fv(L.uMVP, false, lastMVP);
        gl.uniform3f(L.uSunDir, 0.22, 0.92, 0.36);
        gl.uniform3f(L.uSunCol, 1.0, 0.96, 0.86);
        gl.uniform3f(L.uFogCol, 0.08, 0.03, 0.05);
        gl.uniform1f(L.uAmbient, 0.68);
        gl.uniform1f(L.uNeonBoost, 0.85);
        gl.uniform1f(L.uFogStart, 24.0);
        gl.uniform1f(L.uFogSpan, 36.0);

        bindVbo(gl, L, staticVbo);
        gl.drawArrays(gl.TRIANGLES, 0, staticMesh.length / 10);

        const dyn = [];
        const mood = (state && state.dealerMood) || 'idle'; // idle | deal | win | lose | think
        const bob = Math.sin(tNow * (mood === 'win' ? 9 : 2.6)) * (mood === 'win' ? 0.14 : 0.04);
        const dz = -5.45;

        // 1. 3D Green-Suited Mustachioed Casino Dealer ("ミスター・ジュイージ")!
        const greenSuit = [0.09, 0.62, 0.24];
        const darkGreen = [0.05, 0.38, 0.15];
        const skin = [0.98, 0.82, 0.68];
        // Torso (Green Casino Vest + Crisp White Shirt + Red Bow Tie!)
        pushBox(dyn, 0, 1.05 + bob, dz, 2.15, 1.95, 1.10, greenSuit, 0.12);
        pushBox(dyn, 0, 1.32 + bob, dz + 0.54, 0.78, 1.32, 0.12, [0.98, 0.98, 1.0], 0.18);
        pushBox(dyn, 0, 1.82 + bob, dz + 0.62, 0.60, 0.22, 0.12, [0.92, 0.16, 0.22], 0.35);
        pushBox(dyn, -0.20, 1.22 + bob, dz + 0.60, 0.13, 0.13, 0.08, [1.0, 0.84, 0.18], 0.55);
        pushBox(dyn,  0.20, 1.22 + bob, dz + 0.60, 0.13, 0.13, 0.08, [1.0, 0.84, 0.18], 0.55);
        // Head, Expressive Nose, Eyes, Classic Dark Mustache!
        const headYaw = mood === 'deal' ? -0.22 : mood === 'think' ? Math.sin(tNow * 3) * 0.18 : 0;
        const headY = 2.62 + bob + (mood === 'lose' ? -0.16 : 0);
        pushRotBox(dyn, 0, headY, dz + 0.05, 1.22, 1.32, 1.12, headYaw, 0, skin, 0.08);
        pushRotBox(dyn, 0, headY - 0.04, dz + 0.64, 0.32, 0.34, 0.32, headYaw, 0, [0.96, 0.74, 0.58], 0.08);
        pushRotBox(dyn, 0, headY - 0.30, dz + 0.62, 0.86, 0.20, 0.16, headYaw, 0, [0.14, 0.09, 0.06], 0.02);
        pushRotBox(dyn, -0.26, headY + 0.18, dz + 0.59, 0.16, 0.24, 0.10, headYaw, 0, [0.08, 0.10, 0.16], 0.05);
        pushRotBox(dyn,  0.26, headY + 0.18, dz + 0.59, 0.16, 0.24, 0.10, headYaw, 0, [0.08, 0.10, 0.16], 0.05);
        // Iconic Green Peaked Dealer Cap with White Circular Emblem & Visor!
        pushRotBox(dyn, 0, headY + 0.76, dz + 0.05, 1.40, 0.58, 1.32, headYaw, 0, greenSuit, 0.18);
        pushRotBox(dyn, 0, headY + 0.52, dz + 0.74, 1.36, 0.14, 0.58, headYaw, 0, darkGreen, 0.12);
        pushRotBox(dyn, 0, headY + 0.78, dz + 0.70, 0.42, 0.42, 0.08, headYaw, 0, [0.98, 0.99, 1.0], 0.42);
        pushRotBox(dyn, 0, headY + 0.78, dz + 0.75, 0.19, 0.26, 0.04, headYaw, 0, [0.10, 0.72, 0.28], 0.55);
        // Animated White-Gloved Dealer Arms & Hands!
        const armSwingR = mood === 'deal' ? Math.sin(tNow * 16) * 0.65 + 0.65 : mood === 'win' ? 0.9 + Math.sin(tNow * 10) * 0.25 : 0;
        const armLiftL  = mood === 'win' ? 0.9 + Math.cos(tNow * 10) * 0.25 : mood === 'lose' ? -0.35 : 0;
        pushRotBox(dyn, -1.48, 1.25 + bob + armLiftL * 0.75, dz + 0.55, 0.44, 1.15, 0.44, 0, 0.25 + armLiftL * 0.4, greenSuit, 0.1);
        pushBox(dyn, -1.58, 0.85 + bob + armLiftL * 1.35, dz + 1.02, 0.44, 0.40, 0.48, [0.98, 0.98, 1.0], 0.25);
        pushRotBox(dyn,  1.48, 1.25 + bob + (mood === 'win' ? 0.65 : 0), dz + 0.55 + armSwingR * 0.65, 0.44, 1.15, 0.44, 0, -0.25, greenSuit, 0.1);
        pushBox(dyn,  1.68 + (mood === 'deal' ? 0.55 : 0), 0.85 + bob + (mood === 'win' ? 1.1 : 0), dz + 1.02 + armSwingR * 1.15, 0.44, 0.40, 0.48, [0.98, 0.98, 1.0], 0.25);

        // 2. 3D Stacked Card Deck in Shoe (x = 5.35, z = -2.2)
        pushBox(dyn, 5.35, 0.42, -2.2, 1.50, 0.54, 2.12, [0.96, 0.95, 0.90], 0.12);
        pushBox(dyn, 5.35, 0.70, -2.2, 1.46, 0.04, 2.08, [0.78, 0.10, 0.18], 0.25);
        pushBox(dyn, 5.35, 0.73, -2.2, 0.85, 0.02, 1.35, [0.98, 0.84, 0.24], 0.45);

        // 3. 3D Gold Coin Stacks (Bet Pot & Win Celebration Tower!)
        const betCoins = Math.max(0, Math.min(10, (state && state.betCoins) || 1));
        for (let ci = 0; ci < betCoins; ci++) {
          const wob = Math.sin(ci * 1.9) * 0.05;
          pushRotBox(dyn, -5.25 + wob, 0.12 + ci * 0.17, 0.35, 0.88, 0.14, 0.88, ci * 0.4, 0, [1.0, 0.82, 0.16], 0.45);
        }
        const winCoins = Math.max(0, Math.min(14, (state && state.winCoins) || 0));
        for (let wi = 0; wi < winCoins; wi++) {
          const stackCol = wi < 7 ? -5.25 : -4.25;
          const stackIdx = wi % 7;
          pushRotBox(dyn, stackCol, 0.12 + stackIdx * 0.17, 2.55, 0.88, 0.14, 0.88, tNow * 1.2 + wi * 0.5, 0, [1.0, 0.88, 0.24], 0.72);
        }

        // 4. All 10 True 3D Flying & Flipping Cards (Dealer 5 + Player 5)!
        const allCards = [...((state && state.dealerCards) || []), ...((state && state.playerCards) || [])];
        for (const card of allCards) {
          const p = getCardWorldPos(card);
          // Selected / Winning glowing 3D golden aura plate underneath!
          if (card.selected || card.highlight) {
            const gCol = card.selected ? [1.0, 0.86, 0.16] : [0.28, 0.96, 0.58];
            pushBox(dyn, p.x, 0.035, p.z, 1.66, 0.025, 2.28, gCol, 1.1);
          }
          // 3D Card Body (cream front slab + crimson-gold back slab rotating together via roll = flip!)
          const cosF = Math.cos(p.flip);
          const sinF = Math.sin(p.flip);
          const faceUp = cosF >= 0;
          const bodyCol = faceUp ? [0.99, 0.98, 0.95] : [0.76, 0.10, 0.18];
          const rimCol = card.selected ? [1.0, 0.88, 0.18] : [0.90, 0.74, 0.24];
          pushRotBox(dyn, p.x, p.y, p.z, 1.54, 0.055, 2.16, 0, p.flip, rimCol, card.selected ? 0.55 : 0.20);
          pushRotBox(dyn, p.x - sinF * 0.02, p.y + cosF * 0.02, p.z, 1.44, 0.045, 2.06, 0, p.flip, bodyCol, faceUp ? 0.24 : 0.15);
        }

        const dynArr = new Float32Array(dyn);
        gl.bindBuffer(gl.ARRAY_BUFFER, dynVbo);
        gl.bufferData(gl.ARRAY_BUFFER, dynArr, gl.DYNAMIC_DRAW);
        bindVbo(gl, L, dynVbo);
        gl.drawArrays(gl.TRIANGLES, 0, dynArr.length / 10);
      }
    };
  }

  window.__JUN_3D = {
    boot3D,
    walkAndEnter,
    createHorse3DRenderer,
    createBoat3DRenderer,
    createDopaRoyale3DRenderer,
    createPoker3DRenderer,
    BUILDINGS
  };
})();
