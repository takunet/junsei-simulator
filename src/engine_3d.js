/* =========================================================
   JUNCHAN AAA ZERO-DEP WEBGL 3D ENGINE v2
   1. Onomichi: a coastal town with a working railway and ferry,
      12 facilities, screen-projected signs, orbit camera and free walking.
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
    { id: 'locHome',     icon: '🏠', label: '坂の上の自宅', x: -7.5, z:  4.5, w: 3.4, h: 2.8, d: 3.0, body: [0.92, 0.88, 0.78], roof: [0.58, 0.44, 0.92], neon: [0.72, 0.58, 1.00] },
    { id: 'locHalows',   icon: '🛒', label: 'ハローズ',     x:  7.5, z:  4.5, w: 4.2, h: 2.5, d: 3.2, body: [0.96, 0.94, 0.88], roof: [0.98, 0.48, 0.14], neon: [1.00, 0.62, 0.18] },
    { id: 'locPachinko', icon: '🎰', label: '尾道パーラー', x: -7.5, z: -2.2, w: 4.2, h: 5.0, d: 3.4, body: [0.28, 0.10, 0.28], roof: [0.98, 0.18, 0.52], neon: [1.00, 0.22, 0.58] },
    { id: 'locKoban',    icon: '🚔', label: 'ドパ交番',     x: -2.6, z: -7.0, w: 3.0, h: 3.0, d: 2.6, body: [0.94, 0.96, 0.98], roof: [0.18, 0.28, 0.46], neon: [0.98, 0.18, 0.22] },
    { id: 'locHorse',    icon: '🏇', label: 'WINS競馬',    x:  2.8, z: -7.0, w: 3.6, h: 3.5, d: 2.8, body: [0.88, 0.96, 0.90], roof: [0.14, 0.76, 0.46], neon: [0.22, 0.94, 0.58] },
    { id: 'locBoat',     icon: '🚤', label: 'ボートピア',   x:  7.8, z: -2.2, w: 3.6, h: 3.4, d: 3.0, body: [0.86, 0.94, 0.98], roof: [0.14, 0.68, 0.96], neon: [0.26, 0.84, 1.00] },
    { id: 'locCasino',   icon: '🃏', label: '裏カジノ',     x: -8.2, z: -8.2, w: 3.2, h: 5.4, d: 2.8, body: [0.20, 0.05, 0.10], roof: [0.82, 0.08, 0.24], neon: [1.00, 0.16, 0.32] },
    { id: 'locCareer',   icon: '👔', label: '面接センター', x:  8.2, z: -8.2, w: 3.4, h: 5.0, d: 2.8, body: [0.82, 0.88, 0.96], roof: [0.28, 0.56, 0.94], neon: [0.40, 0.74, 1.00] },
    { id: 'locUniv',     icon: '🏫', label: '大学',         x: -2.8, z:  9.2, w: 4.2, h: 3.6, d: 2.8, body: [0.94, 0.90, 0.82], roof: [0.42, 0.48, 0.90], neon: [0.58, 0.66, 1.00] },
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
    const vsSrc = street ? `
      attribute vec3 aPos, aNorm, aCol;
      attribute float aEmissive;
      uniform mat4 uMVP;
      uniform mediump float uAmbient, uStorm;
      uniform mediump vec3 uSunDir, uSunCol;
      varying mediump vec3 vWorld, vKey, vCol;
      varying mediump float vEmissive, vDepth;
      void main() {
        gl_Position = uMVP * vec4(aPos,1.);
        vWorld = aPos; vCol = aCol; vEmissive = aEmissive; vDepth = gl_Position.w;
        // The key is constant across each flat wall or roof. Evaluate it
        // once at the corners, leaving texture and wave work per fragment.
        vec3 n = normalize(aNorm);
        float night = 1. - smoothstep(.44,.56,uAmbient);
        float sun = max(dot(n,normalize(uSunDir)),0.) * (1. - uStorm*.63);
        vec3 sky = mix(vec3(.86,.94,1.06),vec3(.54,.69,1.06),night);
        vec3 key = uAmbient*sky*(1.+.13*n.y) + sun*uSunCol*.60;
        key += (.105-.105*night)*vec3(1.,.74,.51)*(1.-abs(n.y));
        float base = aEmissive == -1. ? 1. : .91+.09*smoothstep(.08,1.42,aPos.y);
        vKey = key*base;
      }
    ` : `
      attribute vec3 aPos; attribute vec3 aNorm; attribute vec3 aCol; attribute float aEmissive;
      uniform mat4 uMVP;
      varying vec3 vWorld; varying vec3 vNorm; varying vec3 vCol; varying float vEmissive; varying float vDepth;
      void main() {
        vec4 p = uMVP * vec4(aPos, 1.0);
        vWorld = aPos; gl_Position = p; vNorm = aNorm; vCol = aCol; vEmissive = aEmissive; vDepth = p.w;
      }
    `;
    const fsSrc = street ? `
      precision mediump float;
      varying vec3 vWorld, vKey, vCol;
      varying float vEmissive, vDepth;
      uniform vec3 uSunDir, uSunCol, uFogCol;
      uniform float uAmbient, uNeonBoost, uFogStart, uFogSpan;
      uniform float uWaterTime, uStorm, uSeason;
      uniform sampler2D uShops, uRoad;

      void main() {
        vec3 paint = vCol;
        float glow = max(0.0,vEmissive);
        float rain = smoothstep(.5,1.,uStorm);
        float night = 1. - smoothstep(.44,.56,uAmbient);
        vec3 shine = vec3(0.);
        if (vEmissive < -3.5) {
          vec2 tile = fract((vWorld.xz+vWorld.y*.62)*vec2(.46,.88));
          float leaf = texture2D(uShops,vec2(.502,.877)+tile*vec2(.246,.12)).r;
          paint *= .62 + .73*leaf;
          // The seasons follow the same calendar as the phone and NPCs.
          if(uSeason > 2.5) paint = mix(paint,vec3(.41,.42,.34),.54);
          else if(uSeason > 1.5) paint = mix(paint,paint.grb*vec3(1.38,1.04,.74),.81);
          else if(uSeason < .5) paint *= vec3(1.04,1.06,1.);
        } else if (vEmissive < -2.5) {
          paint = texture2D(uShops,vCol.xy).rgb;
          glow = vCol.b * (.23 + night * .96 + max(.0,uSunDir.x)*.58);
        } else if (vEmissive < -1.5) {
          // Two wave trains, with a long broken reflection across the channel.
          vec2 p = vWorld.xz;
          float swell = sin(p.y*4.1 + sin(p.x*1.5 + uWaterTime) + uWaterTime);
          float chop = sin(p.y*18.9 + 2.4*swell + p.x*.89 - uWaterTime*1.8);
          float glitter = smoothstep(.72,.99,chop)*smoothstep(-.15,.86,swell);
          float bay = smoothstep(-23.9,-14.4,p.y);
          float beam = 1.0 - smoothstep(.25,5.,abs(p.x-uSunDir.x*5. + swell));
          paint = mix(vec3(.18,.44,.55),vec3(.07,.53,.52),bay) + swell*.036 + chop*.023;
          paint += uSunCol * (.09 + .15*glitter + beam*(.14 + .59*glitter));
          shine += night*vec3(.96,.61,.27)*pow(max(.0,cos(p.x*2.+swell*.34)),18.)*(.12+.2*chop);
        } else if (vEmissive < -.5) {
          paint = texture2D(uRoad,vWorld.xz/32.+.5).rgb;
          glow = night*max(0.,paint.r-paint.b)*.86;
          float pool = rain*smoothstep(-.24,.16,sin(vWorld.x*.9)+cos(vWorld.z*2.3));
          shine += pool*vec3(.078,.12,.14)*(1.0-night*.65);
          paint *= (1.-rain*.21);
        }
        vec3 colour = paint*(vKey + glow*uNeonBoost) + shine;
        colour = mix(vec3(dot(colour,vec3(.21,.72,.07))),colour,.97-uStorm*.2);
        float fog = clamp((vDepth-uFogStart+uStorm*3.)/uFogSpan,0.,.78);
        gl_FragColor = vec4(mix(colour,uFogCol,fog),1.);
      }
    ` : `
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
        float fogF = clamp((vDepth - uFogStart) / uFogSpan, 0.0, 0.75);
        gl_FragColor = vec4(mix(col, uFogCol, fogF), 1.0);
      }
    `;
    const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
    const prog = gl.createProgram();
    gl.attachShader(prog, mk(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);
    if (street && !gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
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
      uFogSpan: gl.getUniformLocation(prog, 'uFogSpan'),
      ...(street ? Object.fromEntries(['uRoad','uShops','uWaterTime','uStorm','uSeason']
        .map(key=>[key,gl.getUniformLocation(prog,key)])) : {})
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

  function syncCanvasSize(canvas, resolution = 1) {
    const rect = canvas.getBoundingClientRect();
    const cw = rect.width || canvas.clientWidth;
    const ch = rect.height || canvas.clientHeight;
    if (cw < 16 || ch < 16) return null;
    const maxDpr = cw >= 700 ? 2.5 : 2.0;
    const nativeDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const dpr = Math.max(Math.min(nativeDpr, cw <= 600 ? 1 : .70), nativeDpr * resolution);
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

  // Onomichi's street is built locally. All artwork below is generated from
  // paths and geometry; local paint randomness never touches the gameplay RNG.
  const vergeTrees = [[-4.1,7.9],[4.2,8.3],[-4.65,-4.55],[4.95,-4.45],
    [-10.8,3.95],[10.8,4.1],[-10.8,9.6],[10.8,9.6],[-5.4,-9.8],[5.4,-9.8]];
  const lampSites = [[-3.56,-4.65],[3.56,-4.65],[-3.56,5.75],[3.56,5.75],
    [-10.6,-.58],[10.6,-.58],[-10.6,3.3],[10.6,3.3]];
  function paintRng(seed) {
    return () => ((seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296);
  }

  // The roads, gutters and dappled shadows share one mipmapped decal. Baking
  // only at a change of weather or light avoids per-frame shadow draw calls.
  function paintPromenade(slot, weather, season) {
    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = 1024;
    const c = sheet.getContext('2d', { alpha: false });
    const rng = paintRng(812), night = slot >= 3;
    const rect = (x,z,w,d,fill) => { c.fillStyle=fill; c.fillRect(x-w/2,z-d/2,w,d); };
    const circle = (x,z,r,fill) => { c.fillStyle=fill; c.beginPath(); c.arc(x,z,r,0,Math.PI*2); c.fill(); };
    const pool = (x,z,r,col) => {
      const g=c.createRadialGradient(x,z,0,x,z,r);
      g.addColorStop(0,col);g.addColorStop(1,'transparent');circle(x,z,r,g);
    };
    c.translate(512,512); c.scale(32,32);
    rect(0,0,32,32, season==='冬'?'#87816c':'#858c62');
    for(let k=0;k<1450;k++) circle(rng()*32-16,rng()*32-16,rng()*.3,'#d6bc7022');
    // Granite alleys and tiled forecourts, with distinct treads around the station.
    function pavers(x,z,w,d,tile=.58) {
      rect(x,z,w,d,'#88847c');
      for(let i=0;i<w-.06;i+=tile) for(let j=0;j<d-.06;j+=tile){
        const sx=Math.min(tile,w-i), sz=Math.min(tile,d-j);
        rect(x-w/2+i+sx/2,z-d/2+j+sz/2,sx-.022,sz-.022,
          ['#c7bfb1','#c0b8aa','#c2bcae','#cbc4b8'][Math.floor(rng()*4)]);
      }
    }
    pavers(0,-11.6,32,3.8,.76);
    pavers(0,1.2,32,5.96);
    pavers(0,2,6.7,28);
    for(const side of [-1,1]){
      pavers(side*7.55,9.5,7.65,3,.47);
      pavers(side*7.8,-5,7.1,1.58,.37);
      rect(side*8,7,11.9,1.94,'#626261');
      rect(side*11.2,0,1.62,21,'#6b6862');
      rect(side*6.8,6.3,10,.032,'#efe9ce');
      rect(side*6.8,7.68,10,.032,'#efe9ce');
    }
    rect(8.1,7.55,4.74,3.02,'#54555a');
    for(let i=0;i<5;i++)rect(5.92+i*1.09,7.75,.065,2.46,'#d6d3c9');
    for(let i=0;i<4;i++)rect(6.47+i*1.09,8.62,.74,.09,'#bdb7a8');

    // Rotate the same local pavement section for the two axes.
    for(const arm of [0,1]){
      c.save(); c.translate(0,1.2); c.rotate(arm*Math.PI*.5);
      const edge=arm?1.86:2.03;
      rect(0,0,edge*2,34,'#51535a');
      for(const side of [-1,1]){
        for(let j=-17;j<17;j+=.82){
          if(Math.abs(j+.41)<2.4)continue;
          rect(side*(edge+.025),j,.23,.81,'#797975');
          rect(side*(edge+.085),j,.12,.792,'#d3cfc4');
          if(Math.abs(j)>4 && Math.round(j*1.22)%3===0) {
            rect(side*(edge-.103),j,.2,.48,'#2b3439');
            for(let k=-2;k<=2;k++)rect(side*(edge-.103),j+k*.085,.21,.026,'#9c9e9a');
          }
          rect(side*(edge-.32),j,.048,.85,'#f0e8cf');
          if(Math.abs(j)<7.3||arm){
            rect(side*(edge+.52),j,.225,.805,'#d7aa4b');
            for(let k=-1;k<=1;k++)rect(side*(edge+.52+k*.07),j,.03,.75,'#f0ca66');
          }
        }
        for(let lane=.66;lane<1.34;lane+=.58)rect(side*lane,0,.18,26,'#25273416');
      }
      c.restore();
    }
    const chalk='#e2dfd5';
    for(const side of [-1,1]){
      for(let i=3.9;i<16;i+=2){
        if(side===1 || i<6)rect(0,1.2+side*i,.078,1.12,side<0?'#da9741':chalk);
        rect(side*(i+.3),1.2,1.1,.082,chalk);
      }
      rect(side*3.78,1.2+side*.8,.136,1.62,chalk);
      rect(-side*.9,1.2+side*3.47,1.7,.136,chalk);
      for(let k=-3;k<=3;k++){
        rect(k*.48,1.2+side*2.58,.24,1, chalk);
        rect(side*2.88,1.2+k*.43,.99,.215,chalk);
      }
      rect(side*2.46,7.1,.16,1.33,'#cdc490');
      // Painted diamonds on approach to the crossing.
      c.fillStyle=chalk;
      c.beginPath();
      for(const width of [.24,.145]) {
        const x=side*6,z=1.2+side*.87;
        c.moveTo(x-width*2,z); c.lineTo(x,z+width);
        c.lineTo(x+width*2,z);c.lineTo(x,z-width);c.closePath();
      }
      c.fill('evenodd');
    }
    // The two lanes end in a station forecourt, not in the station doors.
    pavers(0,-9.61,9.7,2.27,.41);
    pavers(0,-7.39,2.39,2.36,.35);
    for(const d of [-1,1]){
      rect(d*1.57,-5.58,.113,.95,'#bbb7a3');
      rect(d*.81,-7.23,.112,2.73,'#d3a349');
      for(let j=0;j<3;j++)rect(d*(.53+j*.46),-5.83,.076,.19,'#e7e1c5');
      rect(d*2.1,-9.12,4,.146,'#d3a349');
    }
    for(const [x,z] of [[.81,-4.8],[-1.3,6.7],[4.7,.41],[-4.7,2.24],[3.3,7.12],[-4.4,7.08]]){
      circle(x,z,.265,'#25282a');circle(x,z,.21,'#82817c');circle(x,z,.17,'#323638');
      for(let k=-1;k<=1;k++)rect(x,z+k*.079,.23,.029,'#888a86');
    }
    // Ballast, steel ties, loading stripe and two pedestrian level crossings.
    rect(0,-13.65,32,1.43,'#51463d');
    for(let i=-16;i<16;i+=.245) rect(i,-13.65,.108,1.07,'#877366');
    for(const side of [-1,1]){
      rect(0,-13.65+side*.356,32,.072,'#c9bbb0');
      rect(side*6.16,-13.51,1.42,2.01,'#777570');
      for(let i=0;i<7;i++)rect(side*6.16,-14.46+i*.31,1.38,.027,'#a2a19e');
      rect(side*4.3,-12.72,2.6,.133,'#d4b23f');
    }
    // Deterministic aggregate and sun-bleached paint.
    for(let i=0;i<17500;i++){
      rect((rng()-.5)*31,(rng()-.5)*31,.018+rng()*.045,.022+rng()*.025,
        i%2?'#e8d19330':'#16222438');
    }
    const key = SKY_THEMES[slot].dir;
    const lightX = -key[0]/key[1]*.63, lightZ = -key[2]/key[1]*.63;
    const shadow = weather!=='晴れ' || night?'#0f243a20':'#10233758';
    for(const b of BUILDINGS){
      const {x,z,w,h,d}=b;
      const dx=lightX*h, dz=lightZ*h;
      const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2;
      c.fillStyle=shadow;
      c.beginPath();
      c.moveTo(x0,z1); c.lineTo(x1,z1);
      if(dx>=0)c.lineTo(x1+dx,z1+dz);else c.lineTo(x1,z0);
      c.lineTo(x1+dx,z0+dz); c.lineTo(x0+dx,z0+dz);
      if(dx>=0)c.lineTo(x0,z0);else c.lineTo(x0+dx,z1+dz);
      c.closePath();c.fill();
      for(let r=.08;r<.58;r+=.08)rect(x,z,w+2*r,d+2*r,'#151e2211');
      rect(x,z, w,d,'#786f62');
      if(night)pool(x,z+(z>1.2?-1:1)*(.6+d/2),2.08,'#ffbe70cc');
    }
    const line=(x,z,h,w)=>{
      c.strokeStyle=shadow;c.lineWidth=w;
      c.beginPath();c.moveTo(x,z);c.lineTo(x+lightX*h,z+lightZ*h);c.stroke();
    };
    for(const [x,z] of lampSites) {
      line(x,z,4.4,.122);pool(x,z,.54,'#111e2a91');
      if(night)pool(x-Math.sign(x)*1.08,z,2.35,'#ffd995e8');
    }
    for(const [x,z] of vergeTrees){
      pool(x,z,1.34,'#1e261c99');line(x,z,1.68,.18);
      for(let i=0;i<21;i++){
        const h=1.63+rng()*.77;
        circle(x+lightX*h+rng()*1.36-.68,z+lightZ*h+rng()*1.55-.78,
          .08+rng()*.44,night?'#131d1c16':'#15253525');
      }
    }
    return sheet;
  }

  // Thirty-two painted surfaces (fronts, roofs, side elevations, local
  // street furniture) packed in a single atlas. Each cell is 256 × 128.
  function paintShops() {
    const a=document.createElement('canvas');
    a.width=a.height=1024;
    const c=a.getContext('2d'),rng=paintRng(8712);
    const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
    const label=(text,x,y,px,col,max)=>{
      c.fillStyle=col;c.font='bold '+px+'px sans-serif';
      c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y,max);
    };
    const grad=(y,h,top,base)=>{
      const g=c.createLinearGradient(0,y,0,y+h);
      g.addColorStop(0,top);g.addColorStop(1,base);return g;
    };
    const tile=(index,draw)=>{
      c.save(); c.translate(index%4*256,Math.floor(index/4)*128);
      c.beginPath();c.rect(0,0,256,128);c.clip();
      draw();
      for(let i=0;i<500;i++)box(rng()*256,rng()*128,1.6,1.6,'#1b23321f');
      c.restore();
    };
    const windows=(x,y,w,h,n,lit)=>{
      box(x-3,y-3,w+6,h+7,'#55534e');
      box(x,y,w,h,grad(y,h,'#455361','#88a1a4'));
      for(let i=0;i<n;i++){
        const left=x+i*w/n;
        if(lit&&rng()>.42)box(left,y,w/n,h,grad(y,h,'#ebbc81','#92745e'));
        box(left,y,3,h,'#252e31');box(left+3,y,1,h,'#bbb3a9');
      }
      box(x,y,w,4,'#15161444'); box(x,y+h*.67,w,2,'#343c40');
      box(x,y+h+3,w,2,'#dbd0bf');
    };
    const signs=[
      ['尾 道 駅','ONOMICHI','#2b5048'],['電 脳 横 丁','DOPAMINE','#a6432b'],
      ['質　・　買取','ONOMICHI','#684637'],['潮 見 荘','SHIOMI','#395959'],
      ['ハ ロ ー ズ','MARKET','#bd471a'],['尾 道 パ ー ラ ー','PARLOR','#972a4f'],
      ['交　番','KOBAN','#253b55'],['W I N S','TURF','#225b47'],
      ['ボ ー ト ピ ア','MARINE','#205c79'],['黒 薔 薇','NOIR','#552132'],
      ['しごと相談','WORK','#36526e'],['尾 道 大 学','CAMPUS','#6a4435']
    ];
    signs.forEach(([jp,en,color],id)=>tile(id,()=>{
      box(0,0,256,128,'#1d2b31');
      for(let i=0;i<5;i++){
        const x=8+i*49;
        box(x,48,44,75,grad(48,75,'#344e57','#aab9b6'));
        if(id===4||id===1||id===2||id===5) {
          for(let k=0;k<3;k++){
            box(x+1,81+k*15,42,3,'#524a38');
            for(let j=0;j<6;j++)box(x+2+j*7,72+k*15,5,8,['#b59b55','#4c7279','#eee1be','#bc6747'][Math.floor(rng()*4)]);
          }
        }
        box(x,53,44,3,'#fbddb0'); box(x,99,44,4,color);
        box(x-2,46,1,78,'#d7d3c4');box(x,62,44,2,'#364443');
      }
      box(0,3,256,39,color);
      box(0,5,256,1,'#edd59b');box(0,39,256,1,'#edd59b');
      label(jp,104,24,24,'#fff3db',172);label(en,213,26,12,'#ffdb90',64);
    }));
    ['#77746a','#566163','#755e52','#384950'].forEach((color,id)=>tile(12+id,()=>{
      box(0,0,256,128,color);
      for(let i=0;i<16;i++) {
        box(i*16,0,2,128,'#121b2455');box(i*16+2,0,1,128,'#fffdee44');
        for(let j=0;j<16;j++)if(id>=2)box(i*16+1,j*8,14,1,'#19161c40');
      }
      box(0,0,256,18,grad(0,18,'#1b212c66','#1b212c00'));
      box(0,0,256,2,'#bdb4a8');box(0,124,256,4,'#191a1a77');
    }));
    ['#b0a794','#a09885','#765342','#545558','#585f51','#858378','#323139','#b59a76'].forEach((color,id)=>tile(16+id,()=>{
      box(0,0,256,128,color);
      for(let j=0;j<16;j++){
        box(0,j*8,256,1,'#362f2928');
        for(let i=0;i<9;i++)box(i*32-(j%2)*16,j*8,1,8,'#4a424025');
      }
      if(id===3)windows(4,8,248,106,8,false);
      else for(let i=0;i<3;i++)windows(16+i*81,33,59,56,2,id!==4);
      box(0,0,256,30,grad(0,30,'#181c26a1','#181c2600'));
      box(0,118,256,10,'#292d383d');
      box(5,0,3,128,'#25252955');box(8,0,3,128,'#dfd7cc');
    }));
    tile(24,()=>{
      box(0,0,256,128,'#ede8db');box(8,8,240,70,'#bfd0da');
      for(let i=0;i<9;i++)for(let j=0;j<2;j++){
        box(14+i*26,10+j*32,18,21,['#18548a','#ce362c','#faf9dc','#2f685e'][Math.floor(rng()*4)]);
        box(14+i*26,14+j*32,18,4,'#faf0df');box(13+i*26,32+j*32,20,4,'#434a48');
      }
      box(14,82,142,38,'#ab2422');label('COLD',85,102,22,'#fffdfb',124);
      box(168,83,78,32,'#343836'); box(177,87,29,8,'#aafcda');
    });
    tile(25,()=>{
      box(0,0,256,128,'#e3dfcf'); box(0,15,256,6,'#bb832c');
      box(0,94,256,12,'#c75f26');box(0,108,256,6,'#723d31');
      windows(12,28,232,51,6,true);
      for(const x of [22,201]){
        box(x,24,34,100,'#a3a7a0');box(x+16,24,2,100,'#443b35');
        box(x+3,34,11,43,'#30434e');box(x+20,34,11,43,'#30434e');
      }
    });
    tile(26,()=>{
      box(0,0,256,128,'#989891');
      for(let i=0;i<32;i++)box(0,i*4,256,1.5,'#2d3a3b');
      for(const x of [68,186])for(let r=53;r>0;r-=5){
        c.strokeStyle=r%2?'#242e32':'#96958c';
        c.beginPath();c.arc(x,64,r,0,2*Math.PI);c.stroke();
      }
    });
    tile(27,()=>{
      box(0,0,256,128,'#175364');box(6,5,244,118,'#f4ecdc');box(9,8,238,112,'#175364');
      label('←  海岸通り',127,45,31,'#ffffef',220);label('尾道駅　↑',127,89,26,'#ffffef',220);
    });
    tile(28,()=>{
      box(0,0,256,128,'#383940');
      for(let j=0;j<16;j++)for(let i=0;i<32;i++){
        const l=rng()>.85;
        box(8*i,8*j,7,6,l?'#ffba51':'#282933');
      }
      box(7,23,242,81,'#341e2d');label('PARLOR',126,64,54,'#ffd8a1',221);
    });
    tile(29,()=>{
      box(0,0,256,128,'#9a5645');box(2,2,252,124,'#f7ebd1');
      label('ハローズ',128,51,44,'#ad401a',218);label('FRESH    MARKET',128,95,18,'#356050',215);
    });
    tile(30,()=>{
      box(0,0,256,128,'#8d9385');
      for(let i=0;i<1800;i++){
        const g=83+Math.floor(rng()*117);
        c.fillStyle='rgb('+g+','+g+','+g+')';
        c.beginPath();c.ellipse(rng()*256,rng()*128,4.1,2.46,rng()*2.4,0,2*Math.PI);c.fill();
      }
    });
    tile(31,()=>{
      // A section through the shop floor for the camera cutaway.
      box(0,0,256,128,'#a29988');
      for(let x=0;x<16;x++)for(let y=0;y<8;y++)box(x*16+1,y*16+1,15,15,
        (x+y)%2?'#b5aca0':'#bdb4a8');
      box(0,0,256,7,'#4d4b43'); box(0,0,8,128,'#4d4b43'); box(248,0,8,128,'#4d4b43');
      box(0,121,93,7,'#4d4b43');box(163,121,93,7,'#4d4b43');
      box(96,103,64,24,'#476260');
      for(const x of [15,176]){
        box(x,14,65,43,'#59483b'); box(x+2,16,61,36,'#a67451');
        box(x+6,72,48,11,'#52473d'); box(x+6,73,48,6,'#896d56');
      }
    });
    return a;
  }

  // The same vertex format as the existing renderer: negative emission
  // selects a painted surface, with UVs carried in the colour attribute.
  function panel(buf,id,start,end,top,normal,glow=0) {
    const four=[start,end,end.map((p,i)=>p+top[i]),start.map((p,i)=>p+top[i])];
    for(const i of [0,1,2,0,2,3]){
      const u=(id%4*256+(i===1||i===2?253:3))/1024;
      const v=(Math.floor(id/4)*128+(i<2?125:3))/1024;
      buf.push(...four[i],...normal,u,v,glow,-3);
    }
  }
  function gable(buf,x,y,z,w,d,rise,tile) {
    for(const s of [-1,1]){
      const from=x-s*w/2,to=x+s*w/2,ny=d/2;
      panel(buf,tile,[from,y,z+s*d/2],[to,y,z+s*d/2],[0,rise,-s*d/2],[0,ny,s*rise]);
      pushBox(buf,x,y-.035,z+s*d/2,w,.078,.078,[.19,.21,.22]);
    }
    for(const p of [-1,1]){
      const px=x+p*(w/2-.091);
      const points=[[px,y-.08,z-d/2],[px,y+rise,z],[px,y-.08,z+d/2]];
      for(const point of p===1 ? points : points.reverse())buf.push(...point,p,0,0,.61,.55,.46,0);
    }
    pushBox(buf,x,y+rise,z,w,.092,.098,[.19,.22,.24]);
  }

  // Leaf masses use perturbed rings with interpolated normals, not boxes.
  function canopy(buf,x,y,z,r,shade,seed){
    const rng=paintRng(seed), ring=[];
    for(let j=0;j<7;j++){
      const a=j*Math.PI*2/7, rr=.77+rng()*.35;
      ring.push([Math.cos(a)*rr,rng()*.44-.22,Math.sin(a)*rr]);
    }
    for(let j=0;j<7;j++)for(const s of [-1,1]){
      const a=ring[j],b=ring[(j+1)%7];
      const tip=[0,s*(s===1 ? .94:.58),0];
      const tint=.86+rng()*.19;
      for(const p of s===1?[tip,b,a]:[tip,a,b]){
        const k=tint*(.91+p[1]*.34);
        buf.push(x+p[0]*r,y+p[1]*r,z+p[2]*r,p[0],p[1]+s*.39,p[2],
          shade[0]*k,shade[1]*k,shade[2]*k,-4);
      }
    }
  }

  function buildTownMesh() {
    const buf=[],groups=[];
    // Tight bounds per shopping lot let narrow screens skip distant streets.
    let start=0;
    const finish=(building=null) => {
      const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
      for(let i=start;i<buf.length;i+=10)for(let j=0;j<3;j++){
        low[j]=Math.min(low[j],buf[i+j]);high[j]=Math.max(high[j],buf[i+j]);
      }
      groups.push({first:start/10,count:(buf.length-start)/10,low,high,building});
      start=buf.length;
    };
    const block=(...args)=>pushBox(buf,...args);
    const concrete=[.62,.6,.56], steel=[.28,.31,.33], iron=[.17,.2,.22],
      porcelain=[.87,.86,.8], amber=[1,.74,.32], bronze=[.5,.34,.22];
    block(0,-.25,.73,32,.66,30.5,[1,1,1],-1);
    block(0,-.34,-21,62,.6,13,[.12,.54,.61],-2);
    finish();
    block(0,.03,-14.51,43,.19,.15,concrete);
    for(const sign of [-1,1]){
      block(0,.121,-13.65+sign*.356,35,.076,.06,steel);
      for(let i=0;i<2;i++){
        const x=sign*(5.28+i*1.8);
        block(x,1.09,-12.81,.095,2,.095,iron);
        for(const s of [-1,1]){
          pushRot3Box(buf,x,2,-12.81,.88,.099,.07,0,s*.71,0,amber);
          block(x+s*.094,1.62,-12.74,.15,.18,.08,[.91,.1,.045],.88);
        }
        for(let k=0;k<4;k++)block(x,.29+.28*k,-12.81,.105,.121,.104,amber);
      }
    }
    for(let i=-7;i<=7;i++){
      const x=i*2.16;
      block(x,.31,-14.53,.126,.43,.13,steel);
      block(x,.46,-14.53,2.16,.06,.067,porcelain);
    }
    finish();
    // The hillside district continues uphill past the playable streets.
    for(let row=0;row<3;row++) {
      const z=17.2+row*3.64,y=.4+row*1.53;
      block(0,y/2,z,43,y,3.68,[.35,.4,.31]);
      for(let k=-5;k<=5;k++){
        if(k===0&&row===0)continue;
        const x=k*3.71+(row%2)*1.36;
        block(x,y+.958,z,2.62,1.92,2.6,concrete);
        panel(buf,16+(k+row+6)%3,[x+1.3,y,z-1.315],[x-1.3,y,z-1.315],[0,1.92,0],[0,0,-1],.15);
        gable(buf,x,y+1.96,z,3,2.95,.71,13+(row+k+6)%3);
        canopy(buf,x-1.68,y+1.1,z-.95,.99,[.27,.48,.24],row*67+k);
      }
      finish();
    }
    // Mukaishima: layered ridgelines and a mix of boathouses.
    for(let pass=0;pass<2;pass++){
      let prev;
      for(let i=-11;i<=11;i++){
        const x=i*3,z=-27-pass*6,h=3.2+pass*2.7+Math.sin(i*.67)*1.16+Math.cos(i*2.7)*.61;
        const next=[x,h,z-2.8];
        if(prev){
          const col=pass?[.24,.37,.39]:[.18,.38,.27];
          for(const p of [[x-3,-.3,z],[x,-.3,z],next,[x-3,-.3,z],next,prev]){
            const k=.7+p[1]*.061;
            buf.push(...p,0,.47,.8,...col.map(v=>v*k),0);
          }
        }
        prev=next;
      }
    }
    block(0,.061,-26.28,57,.39,4.05,[.47,.44,.37]);
    block(0,.224,-24.26,57,.092,.12,porcelain);
    const coast=paintRng(9687);
    for(let i=-8;i<=8;i++){
      const x=i*3.2,z=-26.37-coast()*.47;
      if(i%5===-1 || i%5===2){
        for(let j=-1;j<=1;j++){
          const h=1.01+coast()*.86;
          block(x+j,h*.5,z,.16,h,.16,bronze);
          canopy(buf,x+j,h,z,1.34,[.23,.42,.24],i*21+j);
          canopy(buf,x+j,h*.73,z+.91,.86,[.31,.48,.24],i*529+j);
        }
      }else{
        const w=2.04+coast()*.69, h=1.1+coast()*.78;
        const floors=i%3===1||i%4===-2?2:1;
        block(x,.24+h*floors*.5,z,w,h*floors,2.52,concrete);
        for(let j=0;j<floors;j++)panel(buf,16+(i+9)%3,[x-w/2,.24+h*j,z+1.28],
          [x+w/2,.24+h*j,z+1.28],[0,h,0],[0,0,1],.25);
        gable(buf,x,.24+h*floors,z,w+.28,2.88,.48,13+(i+9)%3);
      }
      if(i%2===0) {
        block(x+.24,.24,-23.71,1.2,.16,1.54,bronze);
        for(const side of [-1,1])block(x+.24+side*.5,.26,-23.04,.089,.66,.09,iron);
      }
      block(x-1.49,1.11,-24.85,.078,1.86,.067,steel);
      block(x-1.49,2.04,-24.85,.15,.13,.14,amber,.81);
    }
    finish();
    // Terraces pull away from the playable lanes, offset to create alleys.
    for(const side of [-1,1])for(let row=0;row<3;row++){
      const x=side*(13.94+row*3.46),y=.35+row*1.64;
      block(x,y/2,1,3.46,y,28,[.37,.41,.33]);
      block(x-side*1.71,y/2,1,.092,y+.15,28,concrete);
      for(let i=-3;i<=3;i++){
        const z=i*4.12+1+(row%2)*.43;
        const top=y+1.68+((row+i+4)%3)*.47;
        block(x,(y+top)*.5,z,2.45,top-y,2.41,[.73,.69,.54]);
        gable(buf,x,top,z,2.93,2.88,.69,13+((i+row+4)%3));
        const sx=x-side*1.24;
        panel(buf,16+((i+row+4)%3),[sx,y,z-1.19*side],[sx,y,z+1.19*side],
          [0,top-y,0],[-side,0,0],.22);
        panel(buf,17,[x-1.2,y,z+1.217],[x+1.2,y,z+1.217],[0,top-y,0],[0,0,1],.08);
        block(x,y+.63,z+1.76,.12,1.3,.12,bronze);
        canopy(buf,x,y+1.46,z+1.76,.8,[.29,.49,.24],row*36+i*97);
      }
      for(let j=0;j<9;j++)block(x+side*(j-4)*.39,y+j*.181,-.9,.39,.18,.75,concrete);
      finish();
    }
    // The lamps and wires run along one axis rather than across the player's
    // face. Each cable has a shallow sag between the two insulator brackets.
    for(const [x,z] of lampSites) {
      const side=Math.sign(x);
      block(x,2.18,z,.125,4.24,.125,steel);
      block(x,4.14,z,.88,.068,.082,iron);
      for(const dx of [-.32,.32])block(x+dx,4.23,z,.077,.16,.084,porcelain);
      block(x+side*.18,3.61,z,.24,.43,.26,concrete);
      block(x-side*.3,3.08,z,.72,.064,.084,steel);
      block(x-side*.58,3.03,z,.36,.12,.16,porcelain);
      block(x-side*.58,2.995,z+.01,.39,.066,.18,amber,.94);
      for(let i=0;i<3;i++)block(x,.42+i*.22,z,.135,.095,.135,i===1?amber:iron);
    }
    for(const x of [-3.56,3.56])for(const dx of [-.32,.32]){
      for(let j=0;j<8;j++){
        const sag=n=>4.27-.51*Math.sin(n/8*Math.PI);
        const dz=10.4/8,dh=sag(j+1)-sag(j);
        pushRotBox(buf,x+dx,(sag(j+1)+sag(j))*.5,-4.65+(j+.5)*dz,.018,.018,
          Math.hypot(dz,dh),0,-Math.atan2(dh,dz),iron);
      }
    }
    for(const sign of [-1,1]){
      const x=sign*2.22;
      for(const z of [-3.4,5.65]){
        for(const n of [-1,0,1])block(x,.308,z+n*.8,.052,.49,.052,steel);
        block(x,.449,z,.076,.145,1.83,porcelain);
        for(const n of [-1,1])block(x,.45,z+n*.88,.082,.15,.067,amber,.2);
      }
      block(sign*2.85,1.36,-2.89,.07,2.65,.07,steel);
    }
    panel(buf,27,[-3.58,2.18,-2.84],[-2.14,2.18,-2.84],[0,.73,0],[0,0,1],.11);
    for(const [x,z] of [[-5.36,4.55],[4.89,3.65],[-4.87,-.86]]){
      block(x,.77,z,.7,1.39,.47,x<0?[.79,.13,.09]:porcelain);
      panel(buf,24,[x-.31,.54,z+.24],[x+.31,.54,z+.24],[0,.86,0],[0,0,1],.46);
      block(x,.33,z+.232,.52,.16,.039,iron);
      panel(buf,26,[x+.307,.244,z-.242],[x-.307,.244,z-.242],[0,.25,0],[0,0,-1]);
      block(x,.87,z-.242,.52,.48,.021,porcelain);
      block(x,.87,z-.258,.32,.048,.022,steel);
      block(x,1.47,z,.71,.055,.47,steel);
    }
    block(3.64,.39,4.46,.14,.76,.14,iron);
    block(3.64,.84,4.46,.58,.68,.45,[.8,.12,.06]);
    block(3.64,1,4.7,.44,.102,.045,iron);
    finish();
    for(const [i,[x,z]] of vergeTrees.entries()){
      const green=i%3===1?[.48,.61,.24]:[.27,.53,.29];
      block(x,.18,z,.9,.2,.8,concrete);block(x,.285,z,.82,.03,.73,[.29,.33,.19]);
      block(x,.91,z,.129,1.58,.122,bronze);
      for(let m=0;m<5;m++){
        const angle=(i+m)*2.24;
        const radius=m===0?0:.47;
        const y=m===0?2.32:1.79+Math.cos(angle)*.22;
        canopy(buf,x+radius*Math.cos(angle),y,z+radius*Math.sin(angle),m===0 ? .82:.64,green,i*12+m);
      }
      for(let m=0;m<5;m++){
        const x0=x+(m-2)*.18;
        canopy(buf,x0,.41,z+.28,.21,[.33,.54,.18],m*51);
        block(x0,.536,z+.26,.085,.071,.091,i%2?amber:[.96,.56,.58]);
      }
      finish();
    }
    for(const [id,b] of BUILDINGS.entries()){
      const {x,z,w,d,h}=b, s=z>1.2?-1:1;
      const front=z+s*d*.5, back=z-s*d*.5;
      const shop=(left,y,offset,width,height,depth,col,em=0)=>
        block(x+left*s,y,front+offset*s,width,height,depth,col,em);
      const face=(tile,y,offset,width,height,glow)=>
        panel(buf,tile,[x-s*width/2,y,front+offset*s],[x+s*width/2,y,front+offset*s],[0,height,0],[0,0,s],glow);
      const sideTile=[23,22,18,17,16,22,16,20,21,22,19,18][id];
      const accent=[steel,[.56,.18,.11],bronze,iron,[.78,.28,.09],[.47,.12,.21],
        [.24,.33,.42],[.17,.38,.28],[.23,.36,.48],[.37,.09,.16],steel,bronze][id];
      // Keep the decorated floor below the avatar's feet even when the
      // player passes through a lot (no change to legacy walk boundaries).
      panel(buf,31,[x-s*w/2,.09,front],[x+s*w/2,.09,front],[0,0,-s*d],[0,1,0]);
      block(x,.121,z,w+.17,.097,d+.17,concrete);
      const levels=Math.max(1,Math.round(h/1.51));
      for(let j=0;j<levels;j++){
        const lift=j*h/levels,up=[0,h/levels,0];
        for(const dir of [-1,1]){
          const x1=x+dir*(w/2+.012);
          panel(buf,sideTile,[x1,lift,z+dir*d/2],[x1,lift,z-dir*d/2],up,[dir,0,0],.14);
        }
        panel(buf,sideTile,[x+s*w/2,lift,back-s*.014],[x-s*w/2,lift,back-s*.014],up,[0,0,-s],.17);
      }
      // One recessed storefront plus a clerestory, balcony, or advertising wall.
      face(id,.168,.021,w-.096,1.92,.35);
      shop(0,.87,.058,1.08,1.41,.071,iron);
      for(const side of [-1,1]){
        shop(side*.25,.902,.096,.458,1.25,.036,id===3?bronze:[.25,.34,.35],.08);
        shop(side*.098,.83,.123,.025,.34,.038,porcelain);
        shop(side*(w*.5-.068),h*.5,.03,.084,h,.14,accent);
      }
      shop(0,1.62,.201,w*.99,.11,.49,accent);
      shop(0,1.61,.45,w*.99,.033,.045,amber,.7);
      if(h>2.18)face(id===5?28:sideTile,2.12,.017,w-.1,h-2.14,id===5 ? .61:.14);
      if(id===0||id===3){
        gable(buf,x,h+.04,z,w+.45,d+.49,id===0 ? .78:.59,id===0?13:15);
        if(id===0){
          for(let i=-6;i<=6;i++)shop(i*.4,2.34,.11,.09,.49,.22,bronze);
          for(const sign of [-1,1]){
            const px=x+sign*3.96;
            block(px,2.05,z,2.37,.13,1.45,steel);
            block(px,1,z,.115,2.1,.116,steel);
            block(px,1.971,z+.67,2.12,.061,.066,amber,.6);
            block(px,.44,z+.53,1.48,.127,.34,bronze);
          }
        }else{
          shop(0,2.03,.12,w*.9,.064,.35,concrete);
          for(let k=-6;k<=6;k++)shop(k*.229,2.25,.31,.032,.45,.031,steel);
          shop(0,2.46,.31,w*.87,.058,.057,steel);
          for(let k=-2;k<=2;k++)shop(k*.43,2.49,.27,.32,.39,.064,k%2?porcelain:[.31,.54,.62]);
          for(let k=0;k<9;k++)block(x-w/2-.27,.25+k*.19,z-.98+k*.247,.496,.17,.27,steel);
          pushRotBox(buf,x-w/2-.47,1.66,z,.05,.064,2.81,0,-.65,iron);
        }
      }else{
        block(x,h+.055,z,w+.22,.131,d+.23,accent);
        panel(buf,12+id%2,[x-w/2,h+.126,z+d/2],[x+w/2,h+.126,z+d/2],[0,0,-d],[0,1,0]);
        for(const m of [-1,1]){
          block(x+m*w/2,h+.169,z,.081,.186,d+.101,concrete);
          block(x,h+.169,z+m*d/2,w+.1,.185,.081,concrete);
        }
        const ax=x+w*.267,az=z-s*d*.24;
        block(ax,h+.34,az,.92,.44,.521,concrete);
        panel(buf,26,[ax-.46,h+.562,az+.26],[ax+.46,h+.562,az+.26],[0,0,-.52],[0,1,0]);
        block(x-w*.25,h+.25,z-.4,.83,.213,.71,steel);
        if(id===4 || id===5){
          shop(0,h+.61,-.44,w*.78,1.01,.18,iron);
          face(id===4?29:28,h+.14,-.34,w*.77,.943,.53);
        }
        if(id===5 || id===1 || id===9){
          for(const side of [-1,1]){
            shop(side*(w*.5-.18),h*.54,.091,.14,h*.83,.18,iron);
            shop(side*(w*.5-.18),h*.54,.193,.055,h*.81,.057,b.neon,1);
          }
        }
        if(id===6)shop(w*.38,2,.28,.22,.24,.22,[1,.1,.051],1.19);
        if(id===11){
          block(x,h+.74,z,1.1,1.35,1.09,concrete);
          block(x,h+.8,z-.58,.79,.79,.073,porcelain,.35);
          block(x,h+.967,z-.624,.053,.37,.04,iron);
          block(x-.122,h+.8,z-.624,.276,.051,.04,iron);
          gable(buf,x,h+1.44,z,1.29,1.32,.46,13);
        }
      }
      block(x,h/2,z,w,h,d,b.body.map(v=>v*.69));
      finish(b);
    }
    // Opaque lots precede the continuous ground and water planes. Early
    // depth rejection saves material work behind the shop fronts.
    groups.push(groups.shift());
    return { data:new Float32Array(buf),groups };
  }

  // Cull bounds only when the full box is beyond one clip plane.
  function offscreen(m,lo,hi) {
    for(let axis=0;axis<2;axis++)for(let sign=-1;sign<=1;sign+=2){
      let d=m[15]+sign*m[12+axis];
      for(let k=0;k<3;k++){
        const a=m[k*4+3]+sign*m[k*4+axis];
        d+=a*(a>0?hi[k]:lo[k]);
      }
      if(d<0)return true;
    }
    return false;
  }

  // Sample the sight line from the avatar's feet toward the camera. Only a
  // blocking building is cut down to a plinth; collision and doors stay put.
  function cutaway(b,state,eye){
    if(!b||!eye)return false;
    const x=state.junX,z=state.junZ;
    for(let y=.2;y<b.h+1.2;y+=.36){
      const f=y/eye[1];
      if(Math.abs(x+(eye[0]-x)*f-b.x)<b.w*.5+.35 &&
         Math.abs(z+(eye[2]-z)*f-b.z)<b.d*.5+.28)return true;
    }
    return false;
  }

  function streetPrint(gl,texture,unit,canvas) {
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  // Change only the town canvas backing store. CSS size, pointer coordinates,
  // signs, labels and the simulation time step all remain independent.
  function streetResolution() {
    const levels = [1, .85, .72];
    let last = NaN, level = 0, n = 0, slow = 0, smooth = 0, steady = 0;
    return now => {
      const delta = now - last;
      last = now;
      if (!Number.isFinite(delta) || delta <= 0 || delta >= 500) {
        n = slow = smooth = steady = 0;
        return levels[level];
      }
      n++;
      if (delta > 35) slow++;
      if (delta < 21) smooth++;
      if (n === 24) {
        steady = smooth >= 22 ? steady + 1 : 0;
        if (slow >= 15 && level < levels.length - 1) { level++; steady = 0; }
        else if (steady >= 5 && level > 0) { level--; steady = 0; }
        n = slow = smooth = 0;
      }
      return levels[level];
    };
  }

  // ===== TOWN 3D RENDERER (Title Cinematic + Living Japanese 3D Street!) =====
  function createTownRenderer(canvas, mode = 'town') {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const sampleResolution = streetResolution();
    let pavementKey = '', calendarKey = '', neighbors = [];
    let frameVertices = new Float32Array(0);
    // Navigation can use the state immediately. The static title and indoor
    // views never need to pay for a second context or a full street atlas.
    let gl, L, staticMesh, road, shops, staticVbo, dynVbo, ctx2d;
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      canvas.dataset.townWebgl = 'fallback';
      gl = L = staticMesh = null;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      gl = undefined;
      pavementKey = '';
    });
    function prepareStreet() {
      gl = acquireWebGL(canvas);
      L = gl && createGLProgram(gl, true);
      canvas.dataset.townWebgl = L ? 'active' : 'fallback';
      if (!L) {
        ctx2d = !gl && canvas.getContext('2d');
        return;
      }
      staticMesh = buildTownMesh();
      road = gl.createTexture();
      shops = gl.createTexture();
      staticVbo = gl.createBuffer();
      dynVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, staticVbo);
      gl.bufferData(gl.ARRAY_BUFFER, staticMesh.data, gl.STATIC_DRAW);
      staticMesh.data = null;
      streetPrint(gl,shops,1,paintShops());
    }

    const dynBuf = [];
    const state = {
      time: 0,
      timeSlot: 0,
      sceneryTime: 0, trainX: -28,
      season: '春', weather: '晴れ', subdued: false,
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

    function syncCalendar(save) {
      const day = save?.day || 1;
      const key = day * 5 + state.timeSlot;
      if (calendarKey === key) return;
      const port = window.__JUN_PORT;
      if (!port) return;
      calendarKey = key;
      const calendar = port.calendar(day);
      state.weather = calendar.weather;
      state.season = calendar.season;
      neighbors = [];
      const counts = {};
      for (const visitor of port.neighbors(day,state.timeSlot)) {
        const b = BUILDINGS.find(site => site.id === visitor.loc);
        if (!b) continue;
        const count = counts[b.id] || 0;
        counts[b.id] = count + 1;
        const pos = b.x + (count%2===0 ? 1 : -1)*(b.w*.5-.47);
        const lane = b.z + (b.z>1.2 ? -1 : 1)*(b.d/2+.65+Math.floor(count*.5)*.63);
        neighbors.push({...visitor,axis:'x',pos,lane,speed:0});
      }
    }

    function buildDynamicMesh() {
      dynBuf.length = 0;
      const slot = mode === 'title' ? 2 : state.timeSlot%5;
      const t = state.sceneryTime;
      // Warm yellow local train, stainless doors and roof condensers.
      const train=state.trainX, ferry=Math.sin(t*.12)*11;
      if(!offscreen(state.lastMVP,[train-6.5,.1,-14.3],[train+2.2,1.85,-12.96])){
        for(let car=0;car<2;car++){
          const x=train-car*4.3;
          pushBox(dynBuf,x,.97,-13.65,4.15,1.19,1.14,[.72,.62,.42]);
          panel(dynBuf,25,[x-2.07,.38,-13.065],[x+2.07,.38,-13.065],[0,1.19,0],[0,0,1],.28);
          pushBox(dynBuf,x,1.61,-13.65,4.18,.13,1.19,[.51,.51,.49]);
          for(const sign of [-1,1]){
            pushBox(dynBuf,x+sign*1.36,1.71,-13.65,.75,.123,.67,[.36,.38,.39]);
            pushBox(dynBuf,x+sign*1.28,.295,-13.65,.87,.21,.94,[.18,.2,.21]);
            pushBox(dynBuf,x+sign*2.088,1.21,-13.65,.061,.49,.91,[.2,.32,.37]);
          }
        }
      }
      if(!offscreen(state.lastMVP,[ferry-2.3,0,-19.1],[ferry+2.3,2.1,-16.9])){
        // The ferry cabin and wake bob together.
        const tide=.36+Math.sin(t*1.5)*.045;
        for(const side of [-1,1]){
          const end=ferry+side*1.46;
          pushBox(dynBuf,end,tide+.45,-18,.036,.31,1.43,[.81,.83,.79]);
          for(const p of [-1,1])pushBox(dynBuf,end+p*.26,tide+.421,-18+.74*p,.061,.27,.061,[.67,.67,.69]);
          pushRot3Box(dynBuf,end+side*.245,tide-.065,-18,.88,.49,1.48,0,.31*side,0,[.83,.85,.79]);
        }
        pushBox(dynBuf,ferry,tide,-18,3.42,.61,1.63,[.89,.9,.83]);
        pushBox(dynBuf,ferry,tide-.21,-18,3.53,.18,1.67,[.71,.2,.1]);
        pushBox(dynBuf,ferry,tide+.53,-18,2.2,.53,1.3,[.2,.37,.41]);
        pushBox(dynBuf,ferry,tide+.87,-18,2.6,.15,1.47,[.96,.94,.87]);
        pushBox(dynBuf,ferry-.38,tide+1.04,-18,.62,.23,.72,[.29,.48,.48]);
        pushBox(dynBuf,ferry-.38,tide+1.18,-18,.72,.073,.81,[.93,.9,.83]);
        for(let k=-3;k<=3;k++)pushBox(dynBuf,ferry+k*.454,tide+.055,-17.159,.16,.138,.057,[.12,.19,.21]);
        for(let i=-2;i<=2;i++)pushBox(dynBuf,ferry+i*.48,tide+.56,-17.33,.061,.55,.061,[.84,.83,.77]);
        pushBox(dynBuf,ferry+.58,tide+1.26,-18,.087,.81,.087,[.77,.74,.67]);
        pushBox(dynBuf,ferry+.67,tide+1.54,-18,.34,.17,.081,[.94,.34,.19]);
        for(const side of [-1,1])pushRotBox(dynBuf,ferry,.045,-18+side*.94,3.96,.044,.084,.038*side,0,[.74,.95,.96],.15);
      }
      // Three-lens signals and crossed flags at the market.
      const cycle = t%9;
      for(const [x,z] of [[-2.38,-1.81],[2.38,4.27]]) {
        pushBox(dynBuf,x,1.53,z,.092,2.93,.092,[.36,.39,.42]);
        pushBox(dynBuf,x,3,z,.81,.282,.24,[.16,.19,.21]);
        for(let i=0;i<3;i++){
          const on=i===(cycle<4.5?0:cycle<5.8?1:2);
          const shade=on?[[.07,.86,.55],[1,.8,.09],[.97,.19,.08]][i]:[.27,.3,.32];
          pushBox(dynBuf,x+(i-1)*.251,3,z,.166,.158,.25,shade,on ? .96:0);
        }
      }
      for(const [x,z] of [[5.18,2.44],[-5.32,-.21]]){
        pushBox(dynBuf,x,.99,z,.045,1.9,.045,[.77,.75,.69]);
        pushRotBox(dynBuf,x+.22,1.38,z,.44,1.09,.023,Math.sin(t*2.5)*.18,0,x<0?[.64,.18,.28]:[.89,.46,.21],.13);
      }

      if(!state.subdued && state.weather==='雨'){
        for(let i=0;i<99;i++){
          const x=state.junX-9+(i*1.796)%18,z=state.junZ-10+(i*7.37)%20;
          const y=6-((t*7.1+i*3.73)%6);
          pushBox(dynBuf,x,y,z,.018,.251,.014,[.64,.75,.89],.16);
        }
      }else if(!state.subdued && state.season==='春' && slot<3){
        for(let i=0;i<16;i++){
          const x=-11+((i*29+t*.61)%22),z=-9+((i*17)%19);
          pushRotBox(dynBuf,x,1.2+Math.sin(t*1.73+i)*.76,z,.108,.021,.064,t*.8+i,Math.sin(t*2+i)*.62,[1,.71,.68],.18);
        }
      }

      // Four wheels, angled glazing and paired running lights.
      for(const car of state.cars){
        const lon=car.axis==='x';
        const cx=lon?car.pos:car.lane, cz=lon?car.lane:car.pos;
        if(!lon && (cz< -4.84||cz>7.12))continue;
        if(lon && Math.abs(cx)>11.7)continue;
        if(offscreen(state.lastMVP,[cx-.98,.08,cz-.98],[cx+.98,.94,cz+.98]))continue;
        // Keep the walker visible even when crossing a lane.
        if(Math.abs(cx-state.junX)<(lon?1.12:.71) && Math.abs(cz-state.junZ)<(lon ? .71:1.12))continue;
        const dir=Math.sign(car.speed), dark=[.116,.139,.16];
        const part=(x,y,z,w,h,d,col,e=0)=>pushBox(dynBuf,cx+(lon?z:x),y,cz+(lon?x:z),lon?d:w,h,lon?w:d,col,e);
        part(.046,.092,.044,.934,.014,1.718,[.16,.18,.21]);
        part(0,.368,0,.895,.293,1.684,car.col);
        part(0,.503,-.025*dir,.853,.1,1.56,car.col);
        part(0,.64,-.105*dir,.808,.296,.82,[.219,.314,.352]);
        part(0,.824,-.105*dir,.826,.074,.84,car.col);
        part(0,.664,-.08*dir,.819,.277,.069,dark);
        for(const side of [-1,1]){
          const p=(side*.49-.085)*dir;
          pushRotBox(dynBuf,cx+(lon?p:0),.663,cz+(lon?0:p),.804,.402,.053,lon?Math.PI/2:0,
            -side*dir*.61,[.26,.36,.42]);
          for(const end of [-1,1])part(side*.396,.233,end*.56,.143,.24,.255,dark);
          part(side*.45,.536,.272*dir,.11,.07,.094,car.col);
          part(side*.397,.664,-.487*dir,.052,.271,.088,car.col);
          part(side*.319,.411,.84*dir,.176,.118,.037,[1,.9,.68],.81);
          part(side*.346,.44,-.84*dir,.127,.127,.032,[.87,.131,.11],.61);
        }
        part(0,.291,-.84*dir,.25,.112,.031,[.96,.82,.42]);
        part(0,.331,.844*dir,.383,.13,.019,dark);
      }

      const passer = n => {
        const x = n.axis==='x' ? n.pos : n.lane, z = n.axis==='x' ? n.lane : n.pos;
        const point = projectToScreen(state.lastMVP,x,.86,z,2,2);
        if (!point || point.x<-.2 || point.x>2.2 || point.y<-.38 || point.y>2.38) return;
        if (Math.hypot(x-state.junX,z-state.junZ)<.72) return;
        if (n.speed!==0 && Math.abs(x)>4.48 && n.axis==='x') return;
        window.__JUN_WALKER.drawNPC(dynBuf,n,t);
      };
      for(const n of state.npcs)if(n.axis==='x'||(n.pos>-5.5&&n.pos<7.3))passer(n);
      for(const n of neighbors)passer(n);
      window.__JUN_WALKER.draw(dynBuf,state,mode);
      if (frameVertices.length<dynBuf.length) frameVertices = new Float32Array(dynBuf.length+12288);
      frameVertices.set(dynBuf);
      return frameVertices.subarray(0,dynBuf.length);
    }

    function step(dt) {
      state.time += dt;
      const save = window.__JUN_CORE?.getSave();
      if (mode === 'town') syncCalendar(save);
      state.subdued = !!reduced?.matches || save?.settings?.flashLevel === 'mild';
      const scenicStep = state.subdued ? dt * .38 : dt;
      state.sceneryTime += scenicStep;
      state.trainX = (state.sceneryTime * 4.5) % 55 - 28;
      for (const car of state.cars) {
        car.pos += car.speed * scenicStep;
        if (car.pos > 16) car.pos = -16;
        if (car.pos < -16) car.pos = 16;
      }
      for (const n of state.npcs) {
        n.pos += n.speed * scenicStep;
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

    function updateFloatingLabels(mvp, cssW, cssH, streetEye) {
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
      const player = projectToScreen(mvp,state.junX,1.05,state.junZ,cssW,cssH);
      const placed = [];
      for (let i = 0; i < BUILDINGS.length; i++) {
        const b = BUILDINGS[i];
        const isNear = state.nearestBldg === b;
        const height = cutaway(b,state,streetEye) ? .17 : b.h + .3;
        const pt = projectToScreen(mvp, b.x, height, b.z, cssW, cssH);
        const el = kids[i];
        const half = Math.min(82, b.label.length * 6 + 13);
        const lx = pt && Math.max(half, Math.min(cssW - half, pt.x));
        const ly = pt && Math.max(90, Math.min(cssH - 56, pt.y));
        // The complete directory remains available through one-touch travel.
        const outside = !pt || pt.x < -12 || pt.x > cssW + 12 || pt.y < 20 || pt.y > cssH;
        const overlaps = placed.some(p => Math.abs(p.x - lx) < p.half + half && Math.abs(p.y - ly) < 38);
        const coversPlayer = player && Math.abs(player.x-lx)<half+12 && Math.abs(player.y-ly)<62;
        el.hidden = outside || overlaps || coversPlayer;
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

    function render(dt, now) {
      step(dt);
      const resolution = mode === 'town' && gl && L ? sampleResolution(now) : 1;
      const sz = syncCanvasSize(canvas, resolution);
      if (!sz) return;
      if (gl === undefined) prepareStreet();
      const { w, h, aspect } = sz;
      const rect = canvas.getBoundingClientRect();
      const isWide = aspect > 1.25;

      const slot = mode === 'title' ? 2 : state.timeSlot % SKY_THEMES.length;
      const theme = SKY_THEMES[slot];
      const wet = state.weather === '雨' ? 1 : state.weather === 'くもり' ? .49 : 0;
      const fov = isWide ? 0.66 : 0.76;
      const proj = mat4Persp(fov, aspect, 0.5, 130);
      let view, streetEye;
      if (mode === 'title') {
        const ang = state.time * 0.20;
        const rad = isWide ? 16.5 : 14.5;
        view = mat4LookAt([Math.cos(ang) * rad, (isWide ? 9.4 : 8.8) + Math.sin(state.time * 0.6) * 1.0, Math.sin(ang) * rad], [0, 1.5, 0], [0, 1, 0]);
      } else {
        // Orbitable & Zoomable Cozy Follow Camera (Mouse Wheel + Right-Drag on PC!)
        const zMult = state.camZoom * (isWide ? 1.08 : 1.0);
        // Ease the angle down on the last few metres to the pier, revealing
        // the far shore without changing controls or the orbit radius.
        const shore = Math.max(0,Math.min(1,(-state.smoothZ-5)/4.5))*Math.max(0,Math.cos(state.camYaw));
        const camH = (12.8-3.86*shore*shore*(3-2*shore))*zMult;
        const dist = Math.sqrt((10.2**2+12.8**2)*zMult*zMult-camH*camH);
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
        streetEye = eye;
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
        gl.uniform3fv(L.uFogCol, wet ? theme.fog.map((v,i) => v*(1-wet*.5)+[.28,.32,.34][i]*wet*theme.amb) : theme.fog);
        gl.uniform1f(L.uAmbient, theme.amb);
        gl.uniform1f(L.uNeonBoost, theme.neon);
        gl.uniform1f(L.uFogStart, isWide ? 28.0 : 18.0);
        gl.uniform1f(L.uFogSpan, isWide ? 54.0 : 30.0);

        const key = slot + state.weather + state.season;
        if (pavementKey !== key) {
          streetPrint(gl,road,0,paintPromenade(slot,state.weather,state.season));
          pavementKey = key;
        }
        gl.uniform1i(L.uRoad,0);
        gl.uniform1i(L.uShops,1);
        gl.uniform1f(L.uWaterTime, state.sceneryTime % (Math.PI * 10));
        gl.uniform1f(L.uStorm,wet);
        gl.uniform1f(L.uSeason,['春','夏','秋','冬'].indexOf(state.season));
        bindVbo(gl,L,staticVbo);
        let first=0, count=0;
        for(const group of staticMesh.groups) {
          if(offscreen(mvp, group.low, group.high)) continue;
          if(first+count!==group.first) {
            if(count) gl.drawArrays(gl.TRIANGLES,first,count);
            first=group.first;
            count=0;
          }
          count+=cutaway(group.building,state,streetEye) ? 6 : group.count;
        }
        if(count) gl.drawArrays(gl.TRIANGLES,first,count);

        const dyn = buildDynamicMesh();
        gl.bindBuffer(gl.ARRAY_BUFFER, dynVbo);
        gl.bufferData(gl.ARRAY_BUFFER, dyn, gl.DYNAMIC_DRAW);
        bindVbo(gl, L, dynVbo);
        gl.drawArrays(gl.TRIANGLES, 0, dyn.length / 10);
      } else if (ctx2d) {
        ctx2d.fillStyle = `rgb(${Math.round(theme.sky[0] * 255)},${Math.round(theme.sky[1] * 255)},${Math.round(theme.sky[2] * 255)})`;
        ctx2d.fillRect(0, 0, w, h);
      }

      updateFloatingLabels(mvp, rect.width, rect.height, streetEye);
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
            townRenderer.render(dt, now);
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
    getTownState: () => townRenderer?.state,
    getTownMap: () => BUILDINGS.map(({id,label,x,z})=>({id,label,x,z})),
    walkAndEnter,
    createHorse3DRenderer,
    createBoat3DRenderer,
    createDopaRoyale3DRenderer,
    createPoker3DRenderer,
    BUILDINGS
  };
})();
