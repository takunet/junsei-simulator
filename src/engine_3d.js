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

  const PARLOR_LED=4.25, PARLOR_CYCLE_SECONDS=22;
  const BUILDINGS = [
    {id:'locQuay',icon:'⛴',label:'尾道駅・海岸通り',x:0,z:-11.6,w:5.6,h:2.5,d:2.1,body:[.8,.74,.63],roof:[.21,.25,.26],neon:[.32,.85,.81]},
    { id: 'locCenter', icon: '🕹️', label: 'ドパミンゲームセンター', x: -8.1, z: 12.1, w: 4.1, h: 3.35, d: 2.6, body: [.13,.17,.22], roof: [.17,.19,.23], neon: [.98,.31,.12] },
    { id: 'navFinanceBtn', icon: '🏦', label: '金融・質屋', x: 8, z: 12.1, w: 3.2, h: 3.1, d: 2.6, body: [.56,.49,.39], roof: [.23,.21,.18], neon: [.92,.69,.32] },
    { id: 'locHome',     icon: '🏠', label: '坂の上の自宅', x: -7.5, z:  4.5, w: 3.4, h: 2.8, d: 3.0, body: [0.92, 0.88, 0.78], roof: [0.58, 0.44, 0.92], neon: [0.72, 0.58, 1.00] },
    { id: 'locHalows',   icon: '🛒', label: 'ハローズ',     x:  7.5, z:  4.5, w: 4.2, h: 2.5, d: 3.2, body: [0.96, 0.94, 0.88], roof: [0.98, 0.48, 0.14], neon: [1.00, 0.62, 0.18] },
    { id: 'locPachinko', icon: '🎰', label: 'NIKKO十日市店', x: -7.5, z: -2.2, w: 4.2, h: 5.0, d: 3.4, body: [0.28, 0.10, 0.28], roof: [0.98, 0.18, 0.52], neon: [1.00, 0.22, 0.58] },
    { id: 'locKoban',    icon: '🚔', label: 'ドパ交番',     x: -2.6, z: -7.0, w: 3.0, h: 3.0, d: 2.6, body: [0.94, 0.96, 0.98], roof: [0.18, 0.28, 0.46], neon: [0.98, 0.18, 0.22] },
    { id: 'locHorse',    icon: '🏇', label: 'WINS競馬',    x:  2.8, z: -7.0, w: 3.6, h: 3.5, d: 2.8, body: [0.88, 0.96, 0.90], roof: [0.14, 0.76, 0.46], neon: [0.22, 0.94, 0.58] },
    { id: 'locBoat',     icon: '🚤', label: 'ボートピア',   x:  7.8, z: -2.2, w: 3.6, h: 3.4, d: 3.0, body: [0.86, 0.94, 0.98], roof: [0.14, 0.68, 0.96], neon: [0.26, 0.84, 1.00] },
    { id: 'locCasino',   icon: '🃏', label: '裏カジノ',     x: -8.2, z: -8.2, w: 3.2, h: 5.4, d: 2.8, body: [0.20, 0.05, 0.10], roof: [0.82, 0.08, 0.24], neon: [1.00, 0.16, 0.32] },
    { id: 'locCareer',   icon: '👔', label: '面接センター', x:  8.2, z: -8.2, w: 3.4, h: 5.0, d: 2.8, body: [0.82, 0.88, 0.96], roof: [0.28, 0.56, 0.94], neon: [0.40, 0.74, 1.00] },
    { id: 'locUniv',     icon: '🏫', label: '大学',         x: -2.8, z:  9.2, w: 4.2, h: 3.6, d: 2.8, body: [0.94, 0.90, 0.82], roof: [0.42, 0.48, 0.90], neon: [0.58, 0.66, 1.00] },
  ];

  // On-foot collision for the Halows shop only. The entrance prompt sits
  // on the street, not inside the building; scripted travel still owns it.
  const halowsBody=BUILDINGS.find(b=>b.id==='locHalows'), walkRadius=.24;
  const halowsWalk={
    left:halowsBody.x-halowsBody.w*.5-walkRadius,right:halowsBody.x+halowsBody.w*.5+walkRadius,
    front:halowsBody.z-halowsBody.d*.5-walkRadius,back:halowsBody.z+halowsBody.d*.5+walkRadius
  };
  function avoidHalowsOnFoot(x,z,nx,nz) {
    const {left,right,front,back}=halowsWalk;
    if(Math.max(x,nx)<=left||Math.min(x,nx)>=right||Math.max(z,nz)<=front||Math.min(z,nz)>=back)return null;
    // If steering interrupts an existing scripted warp from inside the
    // footprint, don't eject or trap the walker. Let them walk out.
    if(x>left&&x<right&&z>front&&z<back)return null;
    const dx=nx-x,dz=nz-z,wallX=dx>0?left:right,wallZ=dz>0?front:back;
    const x0=dx?(wallX-x)/dx:-Infinity,x1=dx?((dx>0?right:left)-x)/dx:Infinity;
    const z0=dz?(wallZ-z)/dz:-Infinity,z1=dz?((dz>0?back:front)-z)/dz:Infinity;
    const hit=Math.max(0,x0,z0);
    if(hit>=Math.min(1,x1,z1))return null;
    const skin=.0001;
    // Retain the tangent. If this same step clears the end of that face,
    // also use the remaining normal motion. No large-frame tunneling.
    if(x0>z0||(x0===z0&&Math.abs(dz)>Math.abs(dx))){
      const end=dz>0?back:front;
      const remaining=dz&&(nz-end)*dz>0?(nz-end)/dz:0;
      return [wallX-Math.sign(dx)*skin+dx*remaining,nz];
    }
    const end=dx>0?right:left;
    const remaining=dx&&(nx-end)*dx>0?(nx-end)/dx:0;
    return [nx,wallZ-Math.sign(dz)*skin+dz*remaining];
  }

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

  // Offline look-up only: one update when the day or light slot changes.
  // Storm darkens damp surfaces; mist pulls the distance plane in without
  // painting rain where there is none. Legacy story lighting stays intact.
  const TOWN_WX = {
    clear:   {storm:0,    drops:0,  mist:0,    shade:0},
    cloudy:  {storm:.49, drops:0,  mist:.08,  shade:.24},
    drizzle: {storm:.68, drops:25, mist:.145, shade:.31},
    rain:    {storm:1,   drops:52, mist:.34,  shade:.48},
    thunder: {storm:1,   drops:60, mist:.42,  shade:.62},
    fog:     {storm:.29, drops:0,  mist:.78,  shade:.34}
  };
  const SEASON_AIR = {
    春:[.51,.66,.75],夏:[.47,.65,.68],秋:[.65,.59,.47],冬:[.59,.69,.76]
  };
  const AUTUMN_LEAVES=[[.89,.52,.16],[.69,.27,.12],[.86,.65,.23]];
  const RAIN_INK=[.64,.75,.89];
  function townLight(slot, season, weatherKey, newCalendar) {
    const base=SKY_THEMES[slot], wx=TOWN_WX[weatherKey] || TOWN_WX.clear;
    if(!newCalendar)return {sky:base.sky,sun:base.sun,amb:base.amb,
      fog:wx.storm ? base.fog.map((v,i)=>v*(1-wx.storm*.5)+[.28,.32,.34][i]*wx.storm*base.amb) : base.fog};
    const skyMix=slot<3?wx.shade:wx.shade*.22, air=SEASON_AIR[season]||SEASON_AIR.春;
    const tint=wx.mist>.6?[.65,.74,.75]:weatherKey==='thunder'?[.29,.36,.45]:[.45,.55,.61];
    const cold=season==='冬'&&slot<3;
    const chroma=slot<3?.072+wx.mist*.1:.016+wx.mist*.024;
    function grade(rgb, n) {
      return rgb.map((v,i)=>(v*(1-chroma)+air[i]*chroma)*(1-n)+tint[i]*n);
    }
    return {sky:grade(base.sky,skyMix),fog:grade(base.fog,Math.min(.85,skyMix+wx.mist*.46)),
      sun:base.sun.map((v,i)=>v*(1-skyMix*.42)+(i===2&&cold?.045:0)),amb:base.amb*(1-skyMix*.25)};
  }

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
      uniform mediump float uAmbient, uStorm, uParlorPhase;
      uniform mediump vec3 uSunDir, uSunCol;
      varying mediump vec3 vWorld, vKey, vCol;
      varying mediump float vEmissive, vDepth;
      void main() {
        gl_Position = uMVP * vec4(aPos,1.);
        vWorld = aPos; vCol = aCol; vEmissive = aEmissive; vDepth = gl_Position.w;
        if (aEmissive == ${PARLOR_LED}) {
          vEmissive = 1.;
          if (uParlorPhase >= 0.) {
            float phase = uParlorPhase + aPos.y * .52 + step(-7.5,aPos.x) * .86;
            vCol = vec3(.57,.50,.62) + vec3(.28,.24,.25) * cos(vec3(phase) + vec3(0.,-2.0944,2.0944));
          }
        }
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
      uniform float uWaterTime, uStorm, uSeason, uOpacity;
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
        gl_FragColor = vec4(mix(colour,uFogCol,fog),uOpacity);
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
      ...(street ? Object.fromEntries(['uRoad','uShops','uWaterTime','uStorm','uSeason','uOpacity','uParlorPhase']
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
    [-10.8,3.95],[10.8,4.1],[-10.8,9.6],[10.8,9.6],[-9.79,-9.48],[11.93,-10.22]];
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
    // Tar patches, tyre polish and dust along both gutters. Keep wear under
    // the crossing paint and independent of the tree/shadow random stream.
    const wear=paintRng(611);
    for(const axis of [0,1]){
      c.save();c.translate(0,1.2);c.rotate(axis*Math.PI*.5);
      for(const dir of [-1,1]){
        const edge=dir*(axis?1.86:2.03);
        const g=c.createLinearGradient(0,0,edge,0);
        for(const [at,col] of [[0,'#dbd1b209'],[.34,'#1417251c'],[.51,'#ece5d006'],
          [.68,'#14172520'],[.87,'#ece5d010'],[1,'#10171ed0']])g.addColorStop(at,col);
        for(const end of [-1,1])rect(edge/2,end*9.2,Math.abs(edge),14,g);
        for(let i=0;i<8;i++){
          const x=dir*(.23+wear()*1.15),z=(3.6+wear()*10)*(i%2?1:-1);
          rect(x,z,.21+wear()*.37,.3+wear()*.74,i%3?'#29263621':'#bcbaa41a');
          c.lineWidth=.023;c.strokeStyle='#27272c8a';c.beginPath();c.moveTo(x,z);
          for(let k=1;k<8;k++)c.lineTo(x+(wear()-.5)*.14+k*.025,z+k*.17);
          c.stroke();
        }
      }
      c.restore();
    }
    // Local pavement repairs on the home-to-station walk. Paint before
    // road markings and drain covers so nothing changes their silhouettes.
    // Thin feathered seams let the old tyre polish show through the topcoat:
    // a worn road repair, not a sticker or a raised obstacle.
    function resurfaced(x,z,length,width,yaw,seed) {
      c.save();c.translate(x,z);c.rotate(yaw);
      const grain=paintRng(seed);
      const outline=[[-.52,-.17],[-.42,-.39],[-.18,-.46],[.19,-.51],[.42,-.43],[.52,-.24],
        [.51,.13],[.37,.42],[.12,.48],[-.23,.44],[-.46,.32]].map(([u,v])=>
          [(u+(grain()-.5)*.076)*length,(v+(grain()-.5)*.12)*width]);
      const mid=(i,j)=>[(outline[i][0]+outline[j][0])*.5,(outline[i][1]+outline[j][1])*.5];
      c.beginPath();c.moveTo(...mid(outline.length-1,0));
      outline.forEach(([x0,z0],i)=>c.quadraticCurveTo(x0,z0,...mid(i,(i+1)%outline.length)));
      c.closePath();
      const blend=c.createLinearGradient(-length*.51,-width*.42,length*.51,width*.4);
      for(const [at,col] of [[0,'#252b3200'],[.23,'#252c341c'],[.61,'#262b3225'],[.91,'#34394112'],[1,'#34394100']])
        blend.addColorStop(at,col);
      c.lineWidth=.103;c.strokeStyle=blend;c.stroke();
      const bed=c.createLinearGradient(-length*.53,width*.16,length*.53,-width*.34);
      for(const [at,col] of [[0,'#41464f11'],[.26,'#3b3f4954'],[.49,'#353a4457'],[.76,'#4449515c'],[1,'#42474f17']])
        bed.addColorStop(at,col);
      c.fillStyle=bed;c.fill();
      c.clip();
      // Broken highlights and mineral chips, smaller than the original stones.
      for(const col of ['#b9ad8c2b','#25293736']){
        c.beginPath();
        for(let i=0;i<72;i++){
          const gx=(grain()-.5)*length,gz=(grain()-.5)*width;
          c.rect(gx,gz,.012+grain()*.046,.012+grain()*.028);
        }
        c.fillStyle=col;c.fill();
      }
      c.restore();
    }
    resurfaced(-5.55,1.85,2.36,.67,.048,2549);
    resurfaced(.80,-4.91,1.52,.79,Math.PI*.5+.038,8281);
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
    // The bus island, taxi queue and cycle apron read as one intermodal
    // square, with no new route or physical barrier in the walkable lanes.
    pavers(0,-10.55,23.5,4.15,.63);
    pavers(0,-9.65,10.7,2.27,.41);
    const asphaltBay=(x,z,w,d,name,color)=>{
      rect(x,z,w+.15,d+.11,'#93938c');rect(x,z,w,d,'#464b51');
      for(const side of [-1,1])rect(x+side*(w*.5-.1),z,.039,d-.14,'#ada99b');
      c.fillStyle=color;c.font='bold 10px sans-serif';c.textAlign='center';
      c.save();c.translate(x,z+.53);c.scale(.035,.043);c.fillText(name,0,0);c.restore();
    };
    asphaltBay(-6.05,-10.99,5.01,1.45,'BUS  01','#eee6d0');
    asphaltBay(5.03,-10.99,3.68,1.45,'TAXI','#eee6d0');
    asphaltBay(9.57,-11.43,3.19,1.56,'CYCLE','#c3eff0');
    rect(9.57,-10.64,3.21,.15,'#7eaaa8');
    for(let i=0;i<6;i++)rect(8.29+i*.51,-11.5,.026,1.04,'#a4c6c0');
    for(let i=0;i<15;i++){
      const x=-11.45+i*.39;
      rect(x,-9.98,.23,.078,'#d8b964');rect(-x,-9.98,.23,.078,'#d8b964');
    }
    // Stone lanes start between the buildings, and continue under the
    // residential stairs along their clear endpoint.
    for(const x of [-11.05,11.08]){
      const stone=paintRng(343+(x>0?1:0));
      rect(x,9.1,1.73,10.65,'#4b4844');
      for(let i=0;i<24;i++)for(let j=0;j<4;j++){
        const xx=x-.62+j*.41+(i%2?.09:0), zz=4+i*.44, shade=Math.round(112+stone()*39);
        rect(xx,zz,.386,.415,`rgb(${shade+8},${shade+5},${shade-1})`);
        rect(xx,zz+.197,.37,.021,'#dcd2bb70');
        if(stone()>.69)rect(xx-.16,zz,.058,.409,'#687a527b');
      }
      rect(x-.82,9.1,.049,10.6,'#a7a49b');
    }
    const approach=paintRng(713);
    rect(0,13.91,5.24,3.88,'#706d60');
    for(let j=0;j<8;j++)for(let i=0;i<10;i++){
      const x=(i-4.5)*.511,z=12.205+j*.484,t=Math.floor(131+approach()*21);
      rect(x,z,.488,.454,`rgb(${t+10},${t+7},${t})`);
    }
    rect(0,11.86,4.71,.166,'#bab3a8');
    rect(0,12.15,4.45,.027,'#515350');
    for(const x of [-7.5,7.5]){
      rect(x,8.09,5.8,1.18,'#b5a794');
      for(let i=0;i<20;i++)rect(x+(i-9.5)*.28,8.09,.014,1.18,'#6b676275');
    }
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
    pavers(0,-14.6,32,.78,.54);
    rect(0,-14.98,32,.051,'#85a1a2');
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
      for(let r=.07;r<.64;r+=.07)rect(x,z,w+2*r,d+2*r,r<.25?'#11182120':'#151e220a');
      rect(x,z, w,d,'#786f62');
      if(night)pool(x,z+(z>1.2?-1:1)*(.6+d/2),2.08,
        b.id==='locPachinko'?'#d97aaeb8':b.id==='locQuay'?'#ccebf0cc':'#ffbe70cc');
    }
    for(const [x,z,w,d] of [[-6.01,-10.996,3.67,.84],[4.49,-10.99,1.68,.73],[6.25,-10.99,1.68,.73]]){
      rect(x+lightX*.36,z+lightZ*.36,w+.14,d+.14,shadow);
      rect(x,z,w,d,'#1c22254b');
    }
    if(night){
      for(const [x,z,r,col] of [[-6.4,-11.75,2.62,'#bcdbf0c5'],[5.2,-11.72,2.23,'#ffe4b3bc'],
        [9.64,-11.55,1.91,'#bbecd7bc'],[-11.07,7.1,1.53,'#f4b672b2'],[11.07,9.92,1.32,'#ffc071b3']]){
        pool(x,z,r,col);
      }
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
  function paintShops(parlorSign) {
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
    // Light from behind the curtains, weathered cedar and anodised sashes.
    // Moulding and sill placement correspond to the apartment geometry below.
    const joinery=paintRng(7703);
    const apartmentWindow=(x,drawn)=>{
      box(x-5,29,69,69,'#251e1b6b');
      box(x-3,30,65,63,'#463930');
      box(x,33,59,56,grad(33,56,'#49636d','#1e333e'));
      for(const side of [0,1]){
        const open=side===1&&!drawn;
        const left=x+side*30;
        if(!open)box(left,33,28,53,grad(33,53,drawn?'#fce3b4':'#c4b49f','#857564'));
        for(let i=0;i<28;i+=4)if(!open||i>19){
          box(left+i,34,2,51,'#38261645');box(left+i+2,34,1,51,'#fff6d633');
        }
        box(left,33,2,56,'#352d27');box(left+2,33,1,56,'#d9c6a990');
      }
      box(x,33,59,12,grad(33,12,'#1d1616b5','#1e151000'));
      box(x,71,59,3,'#483c36');box(x,70,59,1,'#d5c5ad');
      box(x-4,90,67,3,'#c6b5a2');box(x-4,93,67,15,grad(93,15,'#2b1d179e','#392d1d00'));
    };
    // Reflect the street across several panes, not five identical flat bays.
    const arcadeGlass=()=>{
      const glass=grad(43,80,'#1b2930','#345462');
      glass.addColorStop(.32,'#475461');glass.addColorStop(.72,'#271d28');
      box(0,43,256,84,glass);
      for(const start of [12,168]){
        // Warm islands of machines, receding behind the glass.
        for(let k=4;k>=0;k--){
          const u=start+k*13,y=64+k*1.27;
          box(u,y,13,38-k,'#171f2b');
          box(u+1,y+1,11,3,'#ffbb64');
          box(u+2,y+6,8,14,grad(y+6,14,k%2?'#b54052':'#e6885c','#603552'));
          box(u+1,y+21,11,2,'#ebd9bc');
          box(u+4,y+35,3,18,grad(y+35,18,'#ef996578','#dc4c6b00'));
        }
      }
      box(94,43,68,80,grad(43,80,'#3d3032','#614541'));
      for(let k=0;k<6;k++)box(101+k*10,54,3,54,k%2?'#cca679':'#694742');
      box(94,77,68,43,grad(77,43,'#271f2bc4','#20192351'));
      for(const x of [-15,26,103,161,211]){
        c.fillStyle='#b1e5f422';c.beginPath();
        c.moveTo(x,43);c.lineTo(x+33,43);c.lineTo(x+9,121);c.lineTo(x-9,121);c.fill();
      }
      box(5,45,246,5,'#ffdea2');box(3,50,250,14,grad(50,14,'#ee954573','#ee954500'));
      box(3,94,250,4,'#b49362');box(3,94,250,1,'#f9dea5');
      for(const x of [5,44,81,95,128,161,175,212,250]){
        box(x-2,43,4,82,'#201e28');box(x,43,1,82,'#ebdcc3');
      }
      box(3,118,250,6,'#201e28');box(4,119,248,1,'#cab8ad');
    };
    const signs=[
      ['尾 道 駅','ONOMICHI','#2b5048'],['電 脳 横 丁','DOPAMINE','#a6432b'],
      ['質　・　買取','ONOMICHI','#684637'],['潮 見 荘','SHIOMI','#395959'],
      ['ハ ロ ー ズ','MARKET','#bd471a'],['NIKKO十日市店','PARLOR','#972a4f'],
      ['交　番','KOBAN','#253b55'],['W I N S','TURF','#225b47'],
      ['ボ ー ト ピ ア','MARINE','#205c79'],['黒 薔 薇','NOIR','#552132'],
      ['しごと相談','WORK','#36526e'],['尾 道 大 学','CAMPUS','#6a4435']
    ];
    signs.forEach(([jp,en,color],id)=>tile(id,()=>{
      box(0,0,256,128,'#1d2b31');
      for(let i=0;i<5;i++){
        const x=8+i*49;
        box(x,48,44,75,grad(48,75,'#344e57','#aab9b6'));
        if(id===4||id===1||id===2) {
          for(let k=0;k<3;k++){
            box(x+1,81+k*15,42,3,'#524a38');
            for(let j=0;j<6;j++)box(x+2+j*7,72+k*15,5,8,['#b59b55','#4c7279','#eee1be','#bc6747'][Math.floor(rng()*4)]);
          }
        }
        box(x,53,44,3,'#fbddb0'); box(x,99,44,4,color);
        box(x-2,46,1,78,'#d7d3c4');box(x,62,44,2,'#364443');
      }
      if(id===5)arcadeGlass();
      if(id===3){
        box(0,42,256,86,'#4b3a30');
        for(let i=0;i<43;i++)box(6*i,44,4,80,i%3?'#836042':'#946f53');
        for(const x of [17,180]){
          c.save();c.translate(x,19);apartmentWindow(0,x===17);c.restore();
        }
        box(94,47,68,71,'#372d25');
        for(let k=0;k<12;k++)box(96+k*5.5,53,3,57,grad(53,57,'#896344','#50392c'));
        box(94,53,68,14,grad(53,14,'#271b14a1','#3e2d1900'));
      }
      box(0,3,256,39,id===5?grad(3,39,'#562733','#26252e'):color);
      box(0,5,256,1,'#edd59b');box(0,39,256,1,'#edd59b');
      if(id===5)label(jp,128,23,23,'#ffe4b7',210);
      else if(id===3)label(jp,104,24,24,'#fff3db',172);
      else {label(jp,104,24,24,'#fff3db',172);label(en,213,26,12,'#ffdb90',64);}
    }));
    ['#77746a','#566163','#755e52','#384950'].forEach((color,id)=>tile(12+id,()=>{
      box(0,0,256,128,color);
      for(let i=0;i<16;i++) {
        box(i*16,0,2,128,'#121b2455');box(i*16+2,0,1,128,'#fffdee44');
        for(let j=0;j<16;j++)if(id>=2)box(i*16+1,j*8,14,1,'#19161c40');
      }
      if(id===3){
        // Overlapping glazed pantiles. Highlights run across the rounded
        // crowns; a little salt and moss collects below each drip edge.
        for(let j=0;j<10;j++)for(let i=0;i<16;i++){
          const x=3+i*15.625,y=2+j*12.4;
          const clay=c.createLinearGradient(x,0,x+15.625,0);
          for(const [k,v] of [[0,'#35424b'],[.18,'#54636b'],[.42,'#77848a'],
            [.64,'#48535d'],[.85,'#293640'],[1,'#34404a']])clay.addColorStop(k,v);
          box(x,y,16,13,clay);
          box(x,y,16,12.4,grad(y,12.4,'#0f141ab5',joinery()>.82?'#c5ae6f33':'#73788211'));
          box(x+1,y+10.7,12,1.3,'#e0edec6e');box(x,y+12,16,1.1,'#152229');
        }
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
      if(id===1){
        box(0,0,256,128,'#c5ad8e');
        for(let i=0;i<16;i++){
          box(0,i*8,256,8,grad(i*8,8,'#9f886e','#cdb69a'));
          box(0,i*8+7,256,1,'#39261c55');
        }
        for(let i=0;i<100;i++)box(joinery()*256,0,joinery()*3,joinery()*118,'#754e2b10');
        for(let i=0;i<3;i++)apartmentWindow(16+i*81,i===1);
        box(0,112,256,16,grad(112,16,'#857468','#4f4a46'));
      }
      else if(id===3)windows(4,8,248,106,8,false);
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
      box(0,0,256,128,'#175364');box(6,5,244,51,'#dbded3');box(9,7,238,47,'#175364');
      label('←  海岸通り',125,19,19,'#ffffef',212);label('尾道駅　↑',126,39,16,'#ffffef',212);
      const signs=[['バス  01','#295365'],['タクシー','#816242'],['駐輪場','#316a62'],['渡船  ›','#274958']];
      signs.forEach(([name,tint],i)=>{
        const x=(i%2)*128,y=58+Math.floor(i/2)*35;
        box(x+2,y+1,124,33,'#dce4df');box(x+4,y+3,120,29,tint);
        label(name,x+64,y+17,17,'#f5f7eb',111);
      });
    });
    tile(28,()=>{
      // Enamel marquee with turned-brass trim and backlit channel letters.
      const enamel=c.createRadialGradient(103,42,4,128,55,134);
      enamel.addColorStop(0,'#853b44');enamel.addColorStop(.64,'#592131');enamel.addColorStop(1,'#291c29');
      box(0,0,256,128,enamel);
      const metal=grad(6,116,'#a66032','#ab6839');
      metal.addColorStop(.19,'#f6de9c');metal.addColorStop(.49,'#966639');metal.addColorStop(.79,'#ebbb75');
      for(const i of [7,12]){
        c.strokeStyle=metal;c.lineWidth=i===7?2.6:1;
        c.beginPath();
        if(c.roundRect)c.roundRect(i,i,256-2*i,128-2*i,14);
        else c.rect(i,i,256-2*i,128-2*i);
        c.stroke();
      }
      for(const y of [26,102]){
        for(const x of [34,149])box(x,y,73,1,metal);
        for(const n of [-1,0,1]){
          c.save();c.translate(128+n*11,y);c.rotate(Math.PI*.25);
          const r=n===0?4.4:2.2;box(-r,-r,2*r,2*r,n===0?'#ffe7a2':'#e0a469');c.restore();
        }
      }
      c.save();c.font='bold 52px serif';c.textAlign='center';c.textBaseline='middle';
      for(const [offset,col] of [[4,'#240e12'],[2,'#975320'],[0,'#ffdc94'],[-1,'#ffeabd']]){
        c.fillStyle=col;c.fillText('NIKKO十日市店',128,66+offset,214);
      }
      c.restore();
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
    if(parlorSign){
      // Replace just the albedo of the existing facade panel. Its UV basis
      // maps 250 × 122 texels to 3.68 × 2.79 world units.
      const y=7*128, height=112;
      const width=height*(2.79/122)*(250/3.68)*parlorSign.naturalWidth/parlorSign.naturalHeight;
      box(0,y,256,128,'#fcfcfc');
      c.drawImage(parlorSign,128-width/2,y+64-height/2,width,height);
    }
    return a;
  }

  // The same vertex format as the existing renderer: negative emission
  // selects a painted surface, with UVs carried in the colour attribute.
  function panel(buf,id,start,end,top,normal,glow=0,left=3,right=253,upper=3,lower=125) {
    const four=[start,end,end.map((p,i)=>p+top[i]),start.map((p,i)=>p+top[i])];
    for(const i of [0,1,2,0,2,3]){
      const u=(id%4*256+(i===1||i===2?right:left))/1024;
      const v=(Math.floor(id/4)*128+(i<2?lower:upper))/1024;
      buf.push(...four[i],...normal,u,v,glow,-3);
    }
  }
  function gable(buf,x,y,z,w,d,rise,tile,ceramic=false) {
    for(const s of [-1,1]){
      const from=x-s*w/2,to=x+s*w/2,ny=d/2;
      if(ceramic){
        // Corrugated tile cross section, with each crest on the painted
        // highlight. Slope normals make the two flanks catch opposite keys.
        const edge=t=>[from+(to-from)*t,y,z+s*d/2];
        for(let i=0;i<16;i++){
          const l=i/16,r=(i+1)/16,m=(i+.42)/16;
          const crown=edge(m),up=[0,rise,-s*d/2];
          crown[1]+=.037;
          panel(buf,tile,edge(l),crown,up,[-s*.36*ny,ny,s*rise],0,3+l*250,3+m*250);
          panel(buf,tile,crown,edge(r),up,[s*.27*ny,ny,s*rise],0,3+m*250,3+r*250);
        }
        pushBox(buf,x,y-.09,z+s*(d/2-.09),w,.067,.17,[.32,.25,.19]);
      }else panel(buf,tile,[from,y,z+s*d/2],[to,y,z+s*d/2],[0,rise,-s*d/2],[0,ny,s*rise]);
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
  function canopy(buf,x,y,z,r,shade,seed,close=false){
    const rng=paintRng(seed), ring=[];
    for(let j=0;j<7;j++){
      const a=j*Math.PI*2/7, rr=.77+rng()*.35;
      ring.push([Math.cos(a)*rr,rng()*.44-.22,Math.sin(a)*rr]);
    }
    // Only the street trees need rounded shoulders. Keep the far hillside
    // and the small verge plants at the original two fans per crown.
    const shoulder=close&&ring.map(([a,b,c])=>[a*.71+.11,.46+rng()*.3,b*.26+c*.74]);
    for(let j=0;j<7;j++)for(const s of [-1,1]){
      const a=ring[j],b=ring[(j+1)%7];
      const tip=[0,s*(s===1 ? .94:.58),0];
      const tint=.86+rng()*.19;
      let face=s===1?[tip,b,a]:[tip,a,b];
      if(close&&s===1){
        const u=shoulder[j],v=shoulder[(j+1)%7];
        face=[tip,v,u,u,v,b,u,b,a];
      }
      for(const p of face){
        const k=tint*(.91+p[1]*.34);
        buf.push(x+p[0]*r,y+p[1]*r,z+p[2]*r,p[0],p[1]+s*.39,p[2],
          shade[0]*k,shade[1]*k,shade[2]*k,-4);
      }
    }
  }

  // Local street fixtures use the existing vertex format. These shapes are
  // written once to the static mesh and culled in the same way as buildings.
  function streetBar(buf,a,b,width,col,emissive=0){
    const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2];
    pushRot3Box(buf,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,
      Math.hypot(x,y,z),width,width,-Math.atan2(z,x),Math.atan2(y,Math.hypot(x,z)),0,col,emissive);
  }
  function streetWheel(buf,x,y,z,r,width,col,hollow=false){
    const lo=z-width*.5, hi=z+width*.5, inner=hollow?r*.77:0;
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,b=(i+1)*Math.PI/6,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
      const point=(rr,c,s,d)=>[x+rr*c,y+rr*s,d];
      for(const [d,n] of [[hi,1],[lo,-1]]){
        const outerA=point(r,ca,sa,d),outerB=point(r,cb,sb,d),innerB=point(inner,cb,sb,d),innerA=point(inner,ca,sa,d);
        const face=inner>0?[outerA,outerB,innerB,outerA,innerB,innerA]:[outerA,outerB,innerA];
        for(const p of n===1?face:face.reverse())buf.push(...p,0,0,n,...col,0);
      }
      const rim=[point(r,ca,sa,hi),point(r,ca,sa,lo),point(r,cb,sb,lo),
        point(r,ca,sa,hi),point(r,cb,sb,lo),point(r,cb,sb,hi)];
      for(const p of rim)buf.push(...p,ca+cb,sa+sb,0,...col,0);
    }
  }

  function buildTownMesh() {
    const buf=[],groups=[],quayRoofs=[];
    // Tight bounds per shopping lot let narrow screens skip distant streets.
    let start=0;
    const range=from=>{
      const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
      for(let i=from;i<buf.length;i+=10)for(let j=0;j<3;j++){
        low[j]=Math.min(low[j],buf[i+j]);high[j]=Math.max(high[j],buf[i+j]);
      }
      return {first:from/10,count:(buf.length-from)/10,low,high};
    };
    const finish=(building=null) => {
      groups.push({...range(start),building});
      start=buf.length;
    };
    // Only the two narrow overhangs at the station entrance can participate.
    // They stay in their original world mesh and draw order when opaque.
    const roof=(name,draw)=>{
      const from=buf.length;
      draw();
      quayRoofs.push({...range(from),name,opacity:1});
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
    // Station concourse fixtures sit behind the north walk limit (z=-10.5).
    // Keep the central station facade and the two rail crossings clear.
    const trim=[.21,.25,.27], zinc=[.7,.76,.75], wood=[.54,.39,.26], tire=[.087,.09,.094];
    const baySign=(index,x,y,z,w,h,back=false)=>{
      const dir=back?-1:1,left=3+(index%2)*128, top=59+Math.floor(index/2)*35;
      panel(buf,27,[x-dir*w/2,y,z],[x+dir*w/2,y,z],[0,h,0],[0,0,dir],.75,left,left+121,top,top+32);
    };
    const shelter=(x,z,w,type,color)=>{
      for(const d of [-1,1]){
        block(x+d*(w*.5-.18),1.09,z-.37,.084,2.09,.083,trim);
        streetBar(buf,[x+d*(w*.5-.18),1.91,z-.36],[x+d*(w*.5-.18),2.15,z+.45],.035,steel);
      }
      const dz=.99;
      pushRotBox(buf,x,2.17,z,w,.069,dz,0,-.14,zinc);
      block(x,2.109,z+.472,w,.103,.041,trim);
      block(x,2.037,z+.34,w*.83,.036,.061,[.91,.9,.81],.68);
      block(x,1.764,z+.45,w*.43,.37,.045,color);
      baySign(type,x,1.588,z+.477,w*.418,.346);
      if(type===2)return;
      block(x,.54,z-.132,w*.55,.084,.265,wood);
      for(const d of [-1,1]){
        block(x+d*w*.2,.31,z-.132,.057,.407,.16,steel);
        block(x+d*w*.41,.118,z-.37,.19,.078,.15,concrete);
      }
    };
    shelter(-6.12,-11.84,4.76,0,[.17,.32,.37]);
    const busX=-6.01,busZ=-10.996,busD=.844;
    const bus=[.87,.87,.80], teal=[.21,.42,.41];
    block(busX,.533,busZ,3.62,.653,busD,bus);
    block(busX+1.831,.657,busZ,.101,.466,busD*.86,bus);
    block(busX-1.831,.657,busZ,.101,.466,busD*.86,bus);
    block(busX+1.887,.743,busZ,.026,.245,busD*.779,[.24,.34,.39]);
    block(busX+1.905,.599,busZ,.032,.036,busD*.73,[.43,.47,.46]);
    block(busX,1.023,busZ,3.48,.342,busD*.982,[.18,.28,.32]);
    block(busX,1.222,busZ,3.54,.105,busD*.96,zinc);
    block(busX+.38,1.291,busZ,.93,.064,busD*.72,[.59,.64,.61]);
    block(busX,.499,busZ+.427,3.64,.127,.023,teal);
    for(let j=0;j<6;j++){
      const x=busX-1.52+j*.552;
      block(x,.995,busZ+.422,.47,.234,.018,j%3===0?[.36,.50,.51]:[.26,.363,.39]);
    }
    for(const side of [-1,1]){
      block(busX+side*1.857,.666,busZ,.047,.087,.825,trim);
      for(const z of [-.27,.27])block(busX+side*1.864,.549,busZ+z,.055,.085,.153,
        side===1?[1,.87,.61]:[.8,.21,.15],.31);
      streetWheel(buf,busX+side*1.23,.261,busZ+.389,.222,.113,tire);
      streetWheel(buf,busX+side*1.23,.261,busZ+.453,.081,.019,zinc);
      streetWheel(buf,busX+side*1.23,.261,busZ-.389,.222,.113,tire);
    }
    finish();
    shelter(5.09,-11.86,3.38,1,[.43,.35,.27]);
    const taxi=(x,z,color)=>{
      block(x,.38,z,1.64,.31,.685,color);
      block(x+.075,.583,z,.88,.265,.591,[.20,.30,.34]);
      for(const d of [-1,1]){
        pushRot3Box(buf,x+.08+d*.441,.562,z,.23,.049,.576,0,-d*.77,0,[.34,.46,.49]);
        streetWheel(buf,x+d*.552,.18,z+.316,.136,.123,tire);
        block(x+d*.826,.409,z+.218,.037,.072,.151,d===1?[.97,.9,.69]:[.86,.23,.16],.28);
      }
      block(x+.075,.713,z,.755,.062,.522,color);
      block(x+.113,.773,z,.223,.105,.199,amber,.49);
      block(x,.377,z+.35,.863,.055,.017,[.7,.68,.41]);
    };
    taxi(4.49,-10.994,[.23,.26,.28]);taxi(6.25,-10.994,[.36,.4,.38]);
    finish();
    shelter(9.67,-12.07,3.19,2,[.28,.39,.35]);
    const cycleRng=paintRng(3317);
    for(let i=0;i<4;i++){
      const x=8.45+i*.68,z=-11.527-i%2*.15,c=[.25+cycleRng()*.37,.41,.42+cycleRng()*.14];
      // Wheels lie along the bays; U racks are visible between frames.
      streetBar(buf,[x-.24,.08,z-.38],[x-.24,.55,z-.38],.028,zinc);
      streetBar(buf,[x-.24,.55,z-.38],[x-.24,.55,z+.22],.028,zinc);
      streetBar(buf,[x-.24,.55,z+.22],[x-.24,.08,z+.22],.028,zinc);
      const ringStart=buf.length;
      for(const side of [-1,1])streetWheel(buf,side*.32,.281,0,.213,.026,tire,true);
      for(let k=ringStart;k<buf.length;k+=10){
        const u=buf[k], nx=buf[k+3];buf[k]=x+buf[k+2];buf[k+2]=z-u;buf[k+3]=buf[k+5];buf[k+5]=-nx;
      }
      const rear=[x,.281,z+.32],front=[x,.281,z-.32],crank=[x,.29,z+.019],seat=[x,.625,z+.16],neck=[x,.581,z-.25];
      for(const [a,b] of [[rear,seat],[seat,crank],[rear,crank],[seat,neck],[crank,neck],[neck,front]])
        streetBar(buf,a,b,.029,c);
      streetBar(buf,neck,[x,.69,z-.27],.027,steel);
      block(x,.69,z-.27,.283,.038,.024,trim);
      block(x,.638,z+.167,.128,.035,.161,trim);
    }
    finish();

    // The quay sits outside the playable north limit and doesn't affect
    // the existing ferry or rail route. Planks are narrower than the curb.
    block(0,.024,-14.91,24,.296,.82,[.50,.51,.47]);
    block(0,-.129,-15.33,24,.071,.052,[.29,.34,.31]);
    for(const x of [-7.4,-2.4,2.4,7.4]){
      block(x,.24,-14.897,1.21,.07,.285,wood);
      for(const d of [-1,1])block(x+d*.404,.196,-14.9,.061,.27,.083,trim);
    }
    for(const x of [-10.5,-7.5,-4.5,-1.5,1.5,4.5,7.5,10.5]){
      block(x,.43,-15.318,.071,.55,.071,trim);
      if(x<9.5 && x!==1.5)block(x+1.5,.624,-15.318,3.04,.041,.052,zinc);
    }
    const floatX=3.02;
    block(floatX,.112,-15.9,2.62,.159,1.63,[.416,.34,.255]);
    for(let i=0;i<11;i++){
      const z=-15.21-i*.142;
      block(floatX,.199,z,2.61,.022,.129,i%4===1?[.46,.355,.281]:[.52,.43,.311]);
    }
    pushRotBox(buf,floatX,.089,-16.992,1.47,.073,1.13,0,-.13,[.58,.6,.51]);
    block(floatX,-.014,-17.475,2.33,.115,.53,[.457,.47,.45]);
    for(const side of [-1,1]){
      block(floatX+side*1.16,.238,-15.39,.18,.662,.18,trim);
      block(floatX+side*1.16,.591,-15.39,.196,.08,.196,zinc);
      for(const z of [-15.31,-16.56,-17.68])block(floatX+side*1.16,.024,z,.139,.47,.138,wood);
      streetBar(buf,[floatX+side*1.16,.54,-15.37],[floatX+side*1.16,.42,-16.57],.046,trim);
      streetBar(buf,[floatX+side*.737,.46,-16.46],[floatX+side*.737,.324,-17.52],.043,zinc);
      streetBar(buf,[floatX+side*.734,.031,-17.58],[floatX+side*.734,.351,-17.58],.051,trim);
    }
    block(floatX-1.02,1.12,-15.12,.069,1.96,.076,trim);
    block(floatX-.638,1.834,-15.12,.821,.39,.061,trim);
    baySign(3,floatX-.638,1.64,-15.086,.802,.362);
    for(const x of [-9.5,-3.72,3.72,9.5]){
      block(x,.88,-15.23,.045,1.56,.051,trim);
      block(x,1.652,-15.25,.26,.039,.157,trim);
      block(x,1.629,-15.25,.21,.019,.102,[.93,.83,.65],.81);
    }
    finish();

    // Onomichi's inland silhouette: irregular granite retaining walls
    // flank a narrow stepped approach rather than a road through lawns.
    const rock=paintRng(671);
    const stoneFace=(x0,y,z0,x1,z1,h,rows,perRow)=>{
      const dx=x1-x0,dz=z1-z0;
      const len=Math.hypot(dx,dz), normal=[-dz/len,0,dx/len];
      for(let row=0;row<rows;row++){
        const y0=y+h*row/rows,y1=y+h*(row+1)/rows;
        let t0=0;
        for(let i=0;i<perRow;i++){
          const t1=i===perRow-1?1:(i+1+(rock()-.5)*.55+(row%2===1?.27:0))/perRow;
          const gap=Math.min(.009,.02/len), pad=.014;
          const col=.38+rock()*.17;
          const tint=[col*1.10,col*1.056,col*.97];
          const p=(t,py)=>[x0+dx*t+normal[0]*.014,py,z0+dz*t+normal[2]*.014];
          const a=p(t0+gap,y0+pad),b=p(t1-gap,y0+pad),
            c=p(t1-gap*.4,y1-pad),d=p(t0+gap*.3,y1-pad);
          for(const [j,v] of [a,b,c,a,c,d].entries()){
            const k=j===2||j>=4?1:.83;
            buf.push(...v,...normal,tint[0]*k,tint[1]*k,tint[2]*k,0);
          }
          t0=t1;
        }
      }
    };
    const stair=[.64,.6,.53];
    // Floor under the sloped stairs and solid abutments close edge-on gaps
    // from every orbit without adding collision or another draw group.
    block(0,-.14,19.26,5.1,.43,9.25,[.42,.43,.366]);
    for(let j=0;j<24;j++){
      const y=.118+j*.153,z=12.48+j*.441;
      const x=.19+Math.sin(j*.151)*.36;
      block(x,y*.5-.002,z,1.81-j*.009,y+.006,.45,[.444,.422,.367]);
      block(x,y-.028,z,1.81-j*.009,.078,.474,j%5===3?[.59,.56,.497]:stair);
      block(x,y-.017,z-.22,1.81-j*.009,.046,.051,[.71,.66,.57]);
      if(j%4===0){
        const m=j+Math.min(4,23-j),ze=12.48+m*.441, yy=.118+m*.153;
        const xx=.19+Math.sin(m*.151)*.36;
        for(const d of [-1,1]){
          block(x+d*1.021,y+.352,z,.069,.79,.069,trim);
          streetBar(buf,[x+d*1.021,y+.723,z],[xx+d*1.021,yy+.723,ze],.041,trim);
        }
      }
    }
    for(const dir of [-1,1]){
      block(dir*1.85,.164,13.96,.60,.307,2.97,[.5,.492,.436]);
      stoneFace(dir*1.85+.3,.047,12.477,dir*1.85-.3,12.477,.287,1,2);
      for(let k=0;k<3;k++){
        const z=13.12+k*.77,x=dir*1.85;
        canopy(buf,x,.515,z,.32,[.32,.406,.266],502+dir*k);
      }
      block(dir*2.32,.74,12.77,.086,1.33,.098,wood);
      block(dir*2.32,1.432,12.77,.252,.105,.207,trim);
      block(dir*2.32,1.366,12.779,.201,.073,.16,amber,.55);
    }
    finish();
    for(let row=0;row<3;row++) {
      const z=17.2+row*3.64,y=.4+row*1.53;
      block(0,y*.335,z,3.12,y*.67,3.72,[.379,.386,.319]);
      for(const m of [-1,1]){
        block(m*11.51,y/2,z,20.15,y,3.68,[.29,.33,.26]);
        const near=m*1.44,far=m*21.585;
        stoneFace(Math.max(near,far),Math.max(0,y-.93),z-1.842,Math.min(near,far),z-1.842,
          Math.min(y,.93),row===0?1:3,26);
      }
      for(let k=-5;k<=5;k++){
        if(k===0||k===-1&&row===2)continue;
        const x=k*3.71+(row%2)*.77+Math.sin(k*1.1+row)*.29;
        block(x,y+.958,z,2.62,1.92,2.6,concrete);
        panel(buf,16+(k+row+6)%3,[x+1.3,y,z-1.315],[x-1.3,y,z-1.315],[0,1.92,0],[0,0,-1],.15);
        gable(buf,x,y+1.96,z,3,2.95,.71,13+(row+k+6)%3);
        canopy(buf,x-1.68,y+1.1,z-.95,.99,[.27,.48,.24],row*67+k);
      }
      finish();
    }
    // Mukaishima reads in three layers: revetment and shipyard, irregular
    // roofline, then wooded hills in progressively cooler marine haze.
    for(let pass=2;pass>=0;pass--){
      let prev;
      for(let i=-14;i<=14;i++){
        const x=i*2.6,z=-27-pass*5.5;
        const slope=Math.exp(-(((i-5+pass*2)*.14)**2))*.9+Math.exp(-(((i+8+pass)*.19)**2))*.82;
        const h=1.85+pass*1.21+2.75*slope+Math.sin(i*.62)*.47+Math.cos(i*2.34)*.24;
        const next=[x,h,z-2.8];
        if(prev){
          const col=[[.19,.335,.25],[.24,.363,.343],[.27,.384,.403]][pass];
          const a=[x-2.6,-.3,z],b=[x,-.3,z];
          // Coast-facing normals and an unequal centre point avoid a paper edge.
          const e=[x-1.31,(next[1]+prev[1])*.389,z-1.54-.49*Math.sin(i+pass)];
          for(const p of [a,b,e,a,e,prev,b,next,e,e,next,prev]){
            const k=.74+p[1]*.046+(p===e?.038:0);
            buf.push(...p,0,.44,.87,col[0]*k,col[1]*k,col[2]*k,0);
          }
        }
        prev=next;
      }
    }
    block(0,.061,-26.28,57,.39,4.05,[.47,.44,.37]);
    block(0,-.039,-24.25,57,.206,.15,[.35,.385,.348]);
    block(0,.224,-24.26,57,.092,.12,[.64,.658,.592]);
    for(const dir of [-1,1])for(let i=0;i<18;i++){
      const x=dir*(.77+i*1.5);
      block(x,.05,-24.18,.028,.24,.032,[.24,.28,.278]);
    }
    // Small slipway and steel service gantry, not a copy of a specific shipyard.
    const depot=8;
    block(depot,.208,-24.71,4.18,.21,1.53,[.511,.515,.461]);
    for(const x of [depot-1.53,depot+1.53]){
      streetBar(buf,[x,.21,-24.81],[x,2.97,-24.81],.091,trim);
      streetBar(buf,[x,.21,-25.73],[x,2.97,-24.81],.082,trim);
      streetBar(buf,[x,.37,-24.81],[x,2.4,-25.69],.044,steel);
    }
    streetBar(buf,[depot-1.66,2.972,-24.81],[depot+1.66,2.972,-24.81],.135,[.61,.48,.34]);
    block(depot+.49,2.86,-24.8,.278,.195,.29,[.32,.36,.34]);
    streetBar(buf,[depot+.49,2.8,-24.81],[depot+.49,1.796,-24.81],.025,iron);
    for(const d of [-1,1])pushRotBox(buf,depot+d*.57,.041,-23.924,.072,.038,1.06,0,-.194,trim);
    block(-9.55,.458,-24.41,1.66,.27,.64,[.398,.426,.384]);
    block(-9.55,.61,-24.41,1.76,.062,.72,[.575,.60,.52]);
    for(const x of [-10.17,-8.93])block(x,.211,-24.41,.089,.435,.097,trim);
    const coast=paintRng(9687);
    for(let i=-8;i<=8;i++){
      const x=i*3.2+Math.cos(i*1.77)*.347,z=-26.37-coast()*.76;
      if(i===2||i===3)continue;
      if(i%5===-1 || i%5===2){
        for(let j=-1;j<=1;j++){
          const h=1.01+coast()*.86;
          block(x+j,h*.5,z,.16,h,.16,bronze);
          canopy(buf,x+j,h,z,1.34,[.23,.42,.24],i*21+j);
          canopy(buf,x+j,h*.73,z+.91,.86,[.31,.48,.24],i*529+j);
        }
      }else{
        const w=1.96+coast()*.85,h=1.13+coast()*.53;
        const floors=i%3===1||i%4===-2?2:1;
        const tint=[[.67,.635,.551],[.52,.451,.331],[.59,.622,.58]][(i+9)%3];
        block(x,.24+h*floors*.5,z,w,h*floors,2.52,tint);
        for(let j=0;j<floors;j++)panel(buf,16+(i+9)%3,[x-w/2,.24+h*j,z+1.28],
          [x+w/2,.24+h*j,z+1.28],[0,h,0],[0,0,1],.25);
        gable(buf,x,.24+h*floors,z,w+.28,2.88,.35+(i%2===0?.19:0),13+(i+9)%3);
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
      block(x-side*1.71,y/2,1,.092,y+.15,28,[.335,.35,.315]);
      if(row<2){
        const wx=x-side*1.762;
        stoneFace(wx,Math.max(.02,y-.91),1-side*14,wx,1+side*14,
          Math.min(.91,y),row===0?1:3,35);
      }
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
      for(let j=0;j<9;j++)block(x+side*(j-4)*.39,y+j*.181,-.9,.39,.18,.75,stair);
      if(row===0){
        for(const z of [4.3,9.28]){
          block(side*11.77,.53,z,.18,1.08,.12,wood);
          block(side*11.756,1.067,z,.195,.13,.162,trim);
          block(side*11.683,1.045,z,.013,.063,.103,amber,.66);
        }
      }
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
    panel(buf,27,[-3.58,2.18,-2.84],[-2.14,2.18,-2.84],[0,.53,0],[0,0,1],.11,3,253,3,55);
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
      const green=i%3===1?[.39,.52,.24]:[.23,.44,.26];
      block(x,.18,z,.9,.2,.8,concrete);block(x,.285,z,.82,.03,.73,[.29,.33,.19]);
      block(x,.91,z,.129,1.58,.122,bronze);
      for(let m=0;m<5;m++){
        const angle=(i+m)*2.24;
        const radius=m===0?0:.47;
        const y=m===0?2.32:1.79+Math.cos(angle)*.22;
        canopy(buf,x+radius*Math.cos(angle),y,z+radius*Math.sin(angle),m===0 ? .82:.64,green,i*12+m,true);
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
      if(id===3||id===5){
        // One continuous UV layout across the recessed doors, angled
        // reveals and display glass. The canopy overhangs the outer panes.
        const jamb=[3,81,95,161,175,253],depth=[.2,.2,.033,.033,.2,.2];
        const sx=u=>(u-128)*(w-.16)/250;
        const foot=i=>[x+s*sx(jamb[i]),.168,front+s*depth[i]];
        const metal=id===3?[.36,.24,.16]:[.55,.38,.23];
        for(let i=0;i<5;i++){
          const a=foot(i),b=foot(i+1);
          panel(buf,id,a,b,[0,1.43,0],[a[2]-b[2],0,b[0]-a[0]],.46,jamb[i],jamb[i+1],43);
        }
        if(id===5){
          panel(buf,id,[x-s*(w-.11)/2,1.6,front+s*.13],[x+s*(w-.11)/2,1.6,front+s*.13],
            [0,.5,0],[0,0,s],.49,3,253,3,41);
        }else{
          shop(0,1.833,.078,w-.14,.463,.132,[.31,.23,.17]);
          shop(0,2.247,.35,1.42,.387,.055,bronze);
          panel(buf,id,[x-s*.69,2.077,front+s*.38],[x+s*.69,2.077,front+s*.38],
            [0,.343,0],[0,0,s],.19,7,201,4,40);
        }
        for(const side of [-1,1]){
          shop(side*sx(161),.888,.058,.04,1.44,.072,metal);
          shop(side*sx(175),.888,.20,.049,1.44,.081,metal);
          shop(side*(w*.5-.08),.888,.119,.108,1.44,.226,accent);
          shop(side*.101,.864,.086,.028,.36,.044,porcelain);
          shop(side*(w*.25+.32),.214,.133,w*.5-.78,.089,.224,steel);
        }
        shop(0,.188,.12,sx(175)*2,.039,.21,concrete);
      }else{
        face(id,.168,.021,w-.096,1.92,.35);
        // The walk clamp at z=-10.5 is unchanged. Keep the station's
        // decorative glazing and handles just behind it, not inside the
        // avatar standing at the edge of the platform approach.
        const atQuay=id===0;
        shop(0,.87,atQuay?.021:.058,1.08,1.41,atQuay?.028:.071,iron);
        for(const side of [-1,1]){
          shop(side*.25,.902,atQuay?.039:.096,.458,1.25,atQuay?.012:.036,[.25,.34,.35],.08);
          shop(side*.098,.83,atQuay?.042:.123,.025,.34,atQuay?.011:.038,porcelain);
        }
      }
      for(const side of [-1,1])shop(side*(w*.5-.068),h*.5,.03,.084,h,.14,accent);
      const canopyBand=()=>{
        shop(0,1.62,.201,w*.99,.11,.49,accent);
        shop(0,1.61,.45,w*.99,.033,.045,amber,.7);
      };
      if(id===0)roof('station-band',canopyBand);
      else canopyBand();
      if(id===5){
        shop(0,h*.5+1.06,.077,w-.42,h-2.12,.16,iron);
        face(28,2.15,.166,w-.52,h-2.21,.55);
        for(const y of [2.135,h-.025])shop(0,y,.174,w-.49,.061,.082,bronze);
        for(const m of [-1,1])shop(m*(w*.5-.25),h*.5+1.06,.178,.053,h-2.1,.091,bronze);
      }else if(h>2.18)face(sideTile,2.12,.017,w-.1,h-2.14,.14);
      if(id===3){
        // Common services, east of the playable entrance and opposite the
        // exterior stair. Keep the fixtures close to the existing walls;
        // the dark steel and aged enamel borrow the hall's quiet palette.
        const mount=[.295,.319,.312], enamel=[.644,.659,.599], lip=[.765,.777,.704],
          recess=[.146,.181,.184], porcelainCase=[.731,.713,.62], pvc=[.536,.531,.47];
        const quad=(a,b,c,d,n,tint)=>{
          for(const p of [a,b,c,a,c,d])buf.push(...p,...n,...tint,0);
        };

        // A shallow four-door bank, bolted below the east window. Recessed
        // slots and a narrow lip stay legible without a bright painted sign.
        const mailX=x+1.224, mailY=.554, mailZ=front-.217;
        const label=(cx,cy,pz,sx,sy,tint)=>quad(
          [cx-sx/2,cy-sy/2,pz],[cx-sx/2,cy+sy/2,pz],
          [cx+sx/2,cy+sy/2,pz],[cx+sx/2,cy-sy/2,pz],[0,0,-1],tint);
        block(mailX,mailY,mailZ,.64,.395,.044,mount);
        block(mailX,mailY+.191,mailZ-.035,.667,.031,.126,lip);
        block(mailX,mailY-.173,mailZ-.032,.65,.041,.112,enamel);
        for(const i of [-1,1])for(const j of [-1,1]){
          const mx=mailX+i*.15,my=mailY+j*.084;
          block(mx,my,mailZ-.046,.283,.151,.057,enamel);
          label(mx-.009,my+.032,mailZ-.076,.193,.021,recess);
          label(mx-.009,my+.045,mailZ-.077,.196,.011,lip);
          label(mx-.048,my-.038,mailZ-.076,.105,.025,j<0?[.697,.681,.565]:[.747,.759,.693]);
          label(mx+.091,my-.038,mailZ-.076,.017,.014,mount);
        }

        // A small air-conditioner condenser. The folded case stays within
        // the eave's x envelope; a recessed fan, circular rim and grille
        // remain visible when walking around the corner. Wall brackets
        // keep the ground and its tactile paving clear.
        const serviceWall=x+w*.5, unitZ=front+.467, unitY=1.245;
        block(serviceWall+.086,unitY,unitZ,.168,.172,.56,porcelainCase);
        block(serviceWall+.087,unitY+.082,unitZ,.182,.023,.578,lip);
        for(const zz of [unitZ-.192,unitZ+.20]){
          block(serviceWall+.084,unitY-.092,zz,.174,.023,.041,mount);
          streetBar(buf,[serviceWall+.021,unitY-.152,zz],[serviceWall+.117,unitY-.093,zz],.025,mount);
        }
        const fanZ=unitZ-.13, n=[1,0,0];
        const fanPoint=(a,r,faceX)=>[serviceWall+faceX,unitY+Math.sin(a)*r*.76,fanZ+Math.cos(a)*r*.76];
        for(let k=0;k<10;k++){
          const a=k*Math.PI/5,b=(k+1)*Math.PI/5;
          buf.push(serviceWall+.172,unitY,fanZ,...n,...recess,0,
            ...fanPoint(b,.102,.172),...n,...recess,0,...fanPoint(a,.102,.172),...n,...recess,0);
          quad(fanPoint(a,.090,.185),fanPoint(b,.090,.185),
            fanPoint(b,.105,.185),fanPoint(a,.105,.185),n,mount);
        }
        const rotor=[.389,.433,.411];
        for(let k=0;k<3;k++){
          const a=k*Math.PI*2/3;
          quad(fanPoint(a,.017,.179),fanPoint(a+1.06,.068,.179),
            fanPoint(a+.68,.084,.179),fanPoint(a-.26,.074,.179),n,rotor);
        }
        block(serviceWall+.185,unitY,fanZ,.013,.041,.042,mount);
        for(const off of [-.068,-.034,0,.034,.068]){
          const yy=unitY+off*.76,zLen=Math.sqrt(.090**2-off**2)*1.52;
          block(serviceWall+.199,yy,fanZ,.009,.008,zLen,lip);
        }
        const zz=unitZ+.121;
        for(const yy of [unitY-.033,unitY-.01,unitY+.013,unitY+.036]){
          quad([serviceWall+.171,yy-.005,zz-.061],[serviceWall+.171,yy+.005,zz-.061],
            [serviceWall+.171,yy+.005,zz+.061],[serviceWall+.171,yy-.005,zz+.061],n,mount);
        }
        // An aged cover joins the service outlet to the unit; the smaller
        // drain drops along the blind corner, not across the doorstep.
        const pipeZ=front+.052;
        block(serviceWall+.027,.772,pipeZ,.040,1.123,.05,pvc);
        block(serviceWall+.033,unitY-.026,(pipeZ+unitZ-.268)*.5,.041,.045,unitZ-.268-pipeZ,pvc);
        block(serviceWall+.027,1.333,pipeZ+.03,.042,.061,.103,pvc);
        for(const yy of [.424,.783,1.17])block(serviceWall+.031,yy,pipeZ,.048,.022,.064,mount);
      }
      if(id===0||id===3){
        if(id===0){
          // Original interpretation of the station's tile wings, deep eaves
          // and open viewing deck. The roofline leaves a view across the port.
          gable(buf,x-w*.323,h+.027,z,w*.374+.16,d+.49,.48,15);
          gable(buf,x+w*.311,h+.027,z,w*.392+.16,d+.49,.48,15);
          block(x-.032,h+.052,z,w*.229,.083,d-.016,wood);
          block(x-.032,h+.352,z-d*.499,w*.241,.033,.052,zinc);
          for(const end of [-1,1])block(x+end*w*.107-.032,h+.204,z-d*.495,.047,.32,.051,trim);
          for(let i=-2;i<=2;i++)shop(i*.222,2.278,.135,.041,.401,.071,trim);
          for(const side of [-1,1]){
            for(let i=0;i<6;i++)shop(side*(.84+i*.327),2.37,.143,.059,.38,.217,bronze);
          }
          shop(0,.175,.167,w-.2,.108,.39,concrete);
          roof('station-awning',()=>{
            shop(0,1.733,.289,w-1.3,.098,.629,[.38,.42,.407]);
            shop(0,1.674,.393,w-1.69,.028,.148,[.84,.91,.93],.8);
          });
          for(const m of [-1,1]){
            shop(m*(w*.5-.43),.901,.378,.091,1.51,.094,[.3,.32,.32]);
            shop(m*(w*.5-.26),.955,.145,.14,1.61,.24,[.63,.589,.51]);
          }
        }else{
          gable(buf,x,h+.04,z,w+.45,d+.49,.59,15,true);
          // Cast-on window hoods, sills and gutter returns give the back
          // and end walls depth when the player emerges on the side lane.
          for(const side of [-1,1]){
            block(x+side*(w/2-.093),h*.5,back+.069,.079,h-.08,.081,steel);
            block(x+side*(w/2-.093),h-.068,back+.16,.085,.091,.26,steel);
          }
          for(let floor=0;floor<levels;floor++)for(let k=0;k<3;k++){
            const t=(45.5+k*81-128)/250;
            for(const edge of [.24,.75]){
              const cy=(floor+edge)*h/levels,wood=edge>.5?iron:bronze;
              block(x+w*t,cy,back+.066,w*.284,.05,.146,wood);
              for(const side of [-1,1])if(!(side<0&&floor===levels-1&&k===2))block(x+side*(w/2+.061),cy,z+d*t,d*.044,.05,d*.281,wood);
            }
          }
          shop(0,2.03,.12,w*.9,.064,.35,concrete);
          for(let k=-6;k<=6;k++)shop(k*.229,2.25,.31,.032,.45,.031,steel);
          shop(0,2.46,.31,w*.87,.058,.057,steel);
          for(let k=-2;k<=2;k++)shop(k*.43,2.49,.27,.32,.39,.064,k%2?porcelain:[.31,.54,.62]);
          // Apartment's west service stair. Preserve the exact former nine
          // tread centres, usable top heights and widths. The dark void
          // between the folded treads is intentional: the load sits on the
          // two steel stringers, not on floating cosmetic blocks.
          const wall=x-w/2, stairX=wall-.27, stairZ=z-.98, run=.247, rise=.19;
          const tread=k=>({z:stairZ+k*run,y:.335+k*rise});
          const top=tread(8), mortar=[.48,.455,.403], blueGrey=[.36,.407,.421],
            nose=[.61,.64,.603], darkSteel=[.188,.216,.222],
            patina=[.327,.303,.251], oldDoor=[.374,.444,.412];
          const strip=(left,y,near,right,far,tint)=>{
            for(const [sx,sz] of [[left,near],[left,far],[right,far],[left,near],[right,far],[right,near]])
              buf.push(sx,y,sz,0,1,0,...tint,0);
          };
          for(let k=0;k<9;k++){
            const at=tread(k);
            block(stairX,at.y-.035,at.z,.496,.07,.27,k%4===2?[.405,.434,.421]:blueGrey);
            block(stairX,at.y-.031,at.z-.119,.481,.061,.028,nose);
            block(stairX,at.y-.075,at.z+.096,.469,.032,.035,darkSteel);
            // Low-contrast stripes at the nosing, wide enough to read at
            // street scale without painting a bright hazard stripe.
            for(const l of [-1,1]){
              const stripe=stairX+l*.152;
              strip(stripe-.045,at.y+.001,at.z-.085,stripe+.045,at.z-.073,patina);
            }
          }
          const zLand=top.z+.19, zPost=top.z+.332;
          for(const side of [-1,1]){
            const beamX=stairX+side*.187;
            streetBar(buf,[beamX,.175,stairZ-.106],[beamX,top.y-.102,zPost],.058,darkSteel);
            if(side<0){
              const outer=wall-.474;
              for(const k of [0,2,4,6,8]){
                const a=tread(k);
                block(outer,a.y+.249,a.z,.034,.498,.034,blueGrey);
                block(outer,a.y+.018,a.z,.057,.039,.056,darkSteel);
              }
              streetBar(buf,[outer,.842,stairZ-.018],[outer,top.y+.514,top.z],.038,blueGrey);
              streetBar(buf,[outer,.627,stairZ-.018],[outer,top.y+.295,top.z],.021,darkSteel);
              streetBar(buf,[outer,top.y+.514,top.z],[outer,top.y+.514,zPost],.038,blueGrey);
              streetBar(buf,[outer,top.y+.295,top.z],[outer,top.y+.295,zPost],.021,darkSteel);
              block(outer,top.y*.5+.244,zPost,.041,top.y+.428,.041,blueGrey);
              block(outer+.011,.133,zPost,.096,.109,.096,mortar);
            }
          }
          // The upper floor now has an actual recessed landing and door.
          // It is scenery: the ground-level locHome door and all navigation
          // stay exactly where the legacy game placed them.
          block(wall-.253,top.y-.053,zLand,.505,.106,.38,blueGrey);
          block(wall-.253,top.y-.104,zLand+.177,.464,.05,.023,darkSteel);
          for(let k=0;k<5;k++){
            const zz=zLand-.13+k*.058;
            strip(wall-.470,top.y+.001,zz-.006,wall-.038,zz+.006,nose);
          }
          // Replace just the old upper west window with the blank portion
          // of this siding tile, keeping its grain and a visible jamb reveal.
          panel(buf,sideTile,[wall-.029,h*.5,z+1.01],[wall-.029,h*.5,z+1.39],
            [0,h*.5,0],[-1,0,0],.12,77,94);
          panel(buf,sideTile,[wall-.029,h*.5,z+.50],[wall-.029,h*.5,z+1.01],
            [0,h*.5,0],[-1,0,0],.12,77,94);
          const doorZ=zLand-.072, doorH=.806;
          block(wall-.024,top.y+doorH*.50,doorZ,.052,doorH+.066,.53,darkSteel);
          block(wall-.051,top.y+doorH*.49,doorZ,.035,doorH,.445,oldDoor);
          block(wall-.075,top.y+.548,doorZ,.016,.179,.323,darkSteel);
          block(wall-.086,top.y+.552,doorZ,.014,.131,.274,[.362,.468,.467],.028);
          block(wall-.095,top.y+.565,doorZ,.004,.019,.263,[.587,.681,.649]);
          block(wall-.083,top.y+.315,doorZ+.137,.019,.025,.051,nose);
          block(wall-.146,top.y+doorH+.048,doorZ,.269,.042,.67,blueGrey);
          block(wall-.133,top.y+doorH+.025,doorZ-.198,.071,.015,.067,[.86,.742,.52],.34);
          // Service pipe and collars are wall-mounted clear of both doors.
          const drain=z+d*.46;
          block(wall-.063,1.389,drain,.052,2.50,.057,[.45,.43,.38]);
          for(const y of [.38,1.14,2.02,2.56])block(wall-.063,y,drain,.073,.031,.075,darkSteel);
          block(wall-.12,.155,drain,.178,.052,.054,[.445,.426,.38]);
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
          if(id===4)face(29,h+.14,-.34,w*.77,.943,.53);
          else panel(buf,5,[x-s*w*.77/2,h+.14,front-s*.34],[x+s*w*.77/2,h+.14,front-s*.34],
            [0,.943,0],[0,0,s],.53,3,253,3,41);
        }
        if(id===5 || id===1 || id===9){
          for(const side of [-1,1]){
            shop(side*(w*.5-.18),h*.54,.091,.14,h*.83,.18,iron);
            shop(side*(w*.5-.18),h*.54,.193,.055,h*.81,.057,b.neon,id===5?PARLOR_LED:1);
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
    return { data:new Float32Array(buf),groups,quayRoofs };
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

  function blocksRoofSight(roof,eye,x,y,z) {
    // Slab intersection on the camera-to-avatar segment, not the infinite
    // ray: roof behind the avatar should never change.
    let l=0,r=.995;
    const dx=x-eye[0],dy=y-eye[1],dz=z-eye[2];
    for(let i=0;i<3;i++){
      const d=i===0?dx:i===1?dy:dz;
      if(Math.abs(d)<.00001){
        if(eye[i]<roof.low[i]||eye[i]>roof.high[i])return false;
      }else{
        const a=(roof.low[i]-eye[i])/d,b=(roof.high[i]-eye[i])/d;
        l=Math.max(l,Math.min(a,b)); r=Math.min(r,Math.max(a,b));
        if(l>r)return false;
      }
    }
    return true;
  }

  function fadeQuayRoofs(roofs,state,eye,dt,quiet,active) {
    const x=state.junX,z=state.junZ;
    active.length=0;
    for(const roof of roofs){
      const behind=eye && z<-9.90 && z>=-10.55 && eye[2]>-9.60;
      const target=behind && (blocksRoofSight(roof,eye,x,1.31,z) ||
        blocksRoofSight(roof,eye,x,1.50,z) || blocksRoofSight(roof,eye,x,1.67,z)) ? .22 : 1;
      const k=1-Math.exp(-Math.max(0,dt)*(target<roof.opacity?15:8));
      roof.opacity=quiet || Math.abs(target-roof.opacity)<.012 ? target : roof.opacity+(target-roof.opacity)*k;
      if(roof.opacity<.999)active.push(roof);
    }
    return active;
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
    const fadedRoofs=[];
    // Navigation can use the state immediately. The static title and indoor
    // views never need to pay for a second context or a full street atlas.
    let gl, L, staticMesh, road, shops, staticVbo, dynVbo, ctx2d;
    const parlorSign=document.getElementById('parlorSignSource');
    const signReady=()=>parlorSign?.complete && parlorSign.naturalWidth>0;
    let signPainted=false;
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
      signPainted=signReady();
      streetPrint(gl,shops,1,paintShops(signPainted?parlorSign:null));
    }

    const dynBuf = [];
    const state = {
      time: 0,
      timeSlot: 0,
      sceneryTime: 0, trainX: -28,
      season: '春', weather: '晴れ', weatherKey:'clear', yearlyClimate:false, light:null, subdued: false,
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

    const bicycle=mode==='town'?window.__JUN_BICYCLE?.create(state,{canvas,buildings:BUILDINGS}):null;

    function syncCalendar(save) {
      const day = save?.day || 1;
      const modeKey=window.__JUN_CORE?.mode==='free'?1:0;
      const key = day * 10 + state.timeSlot * 2 + modeKey;
      if (calendarKey === key) return;
      const port = window.__JUN_PORT;
      if (!port) return;
      calendarKey = key;
      const calendar = port.calendar(day);
      state.weather = calendar.weather;
      state.season = calendar.season;
      state.yearlyClimate=modeKey===1&&typeof calendar.weatherKey==='string';
      state.weatherKey=state.yearlyClimate?calendar.weatherKey : calendar.weather==='雨'?'rain':calendar.weather==='くもり'?'cloudy':'clear';
      state.light=townLight(state.timeSlot % SKY_THEMES.length,state.season,state.weatherKey,state.yearlyClimate);
      canvas.dataset.townWeather=state.weatherKey;
      canvas.dataset.townSeason=calendar.season;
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

      const drops=state.yearlyClimate?(TOWN_WX[state.weatherKey]?.drops||0):state.weather==='雨'?99:0;
      if(!state.subdued && drops>0){
        const intensity=state.yearlyClimate?drops/60:1;
        for(let i=0;i<drops;i++){
          const drift=state.yearlyClimate?(t*(.16+intensity*.46))%18:0;
          const x=state.junX-9+(i*1.796+drift)%18,z=state.junZ-10+(i*7.37)%20;
          const y=6-((t*(4+intensity*3.1)+i*3.73)%6);
          pushBox(dynBuf,x,y,z,.013+.005*intensity,.12+.131*intensity,.014,RAIN_INK,.16);
        }
      }else if(!state.subdued && state.season==='春' && slot<3){
        for(let i=0;i<16;i++){
          const x=-11+((i*29+t*.61)%22),z=-9+((i*17)%19);
          pushRotBox(dynBuf,x,1.2+Math.sin(t*1.73+i)*.76,z,.108,.021,.064,t*.8+i,Math.sin(t*2+i)*.62,[1,.71,.68],.18);
        }
      }else if(!state.subdued && state.yearlyClimate && state.season==='秋' && slot<3){
        // Local leaf planes roll, settle and lift again in the sheltered lane.
        for(let i=0;i<14;i++){
          const u=((t*(.19+(i%4)*.029)+i*.381)%1);
          const x=-8+(i*4.37)%16+1.12*u,z=-7+(i*5.21)%15+Math.sin(u*6.28+i)*.23;
          const y=.052+1.55*(1-u)*(1-u);
          pushRotBox(dynBuf,x,y,z,.126,.018,.069,t*.62+i,Math.sin(t*1.9+i)*.79,AUTUMN_LEAVES[i%3],.115);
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
      if(!bicycle?.draw(dynBuf,window.__JUN_CORE?.getSave()?.avatar))window.__JUN_WALKER.draw(dynBuf,state,mode);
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

      if (!bicycle?.tick(dt)) {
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
          const sprintMult = state.sprinting ? 1.52 : 1.0;
          const spd = 7.6 * sprintMult * dt;
          const startX=state.junX, startZ=state.junZ;
          const nxWorld=Math.max(-11.5,Math.min(11.5,startX+wx*spd));
          const nzWorld=Math.max(-10.5,Math.min(11.5,startZ+wz*spd));
          const slide=mode==='town'?avoidHalowsOnFoot(startX,startZ,nxWorld,nzWorld):null;
          state.junX=slide?slide[0]:nxWorld;
          state.junZ=slide?slide[1]:nzWorld;
          // A held direction is not a footstep when we meet the shore.
          // When sliding along the edge, count only that actual travel.
          const covered=Math.hypot(state.junX-startX,state.junZ-startZ);
          state.walking=covered>1e-5;
          if(state.walking){
            if(slide)state.heading=Math.atan2(state.junX-startX,state.junZ-startZ);
            state.walkPhase+=covered/7.6;
          }
          state.targetX = state.junX; state.targetZ = state.junZ;
        } else {
          // Priority 2: Click/Tap-to-walk / Auto-dash to target building
          const dx = state.targetX - state.junX, dz = state.targetZ - state.junZ;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.2) {
            const r = Math.min(1, (9.8 * dt) / dist);
            const x=state.junX,z=state.junZ,nx=x+dx*r,nz=z+dz*r;
            const slide=mode==='town'&&!state.onArrive?avoidHalowsOnFoot(x,z,nx,nz):null;
            if(slide){
              state.junX=slide[0];state.junZ=slide[1];
              const covered=Math.hypot(state.junX-x,state.junZ-z);
              state.walking=covered>1e-5;
              if(state.walking){
                state.heading=Math.atan2(state.junX-x,state.junZ-z);
                state.walkPhase+=covered/9.8;
              }else{
                state.targetX=state.junX;state.targetZ=state.junZ;
              }
            }else{
              state.heading=Math.atan2(dx,dz);
              state.walking=true;
              state.walkPhase+=dt;
              state.junX=nx;state.junZ=nz;
            }
          } else {
            state.walking = false;
            state.onArrive?.();
          }
        }

      }

      // Detect nearest building entrance for Animal-Crossing "🚪 Enter!" prompt!
      let near = null, nearD = 3.2;
      const frontDoor=alternateHome();
      for (const b of BUILDINGS) {
        const custom=b.id==='locHome'?frontDoor:null;
        const doorZ=custom ? custom.z : b.z > 1.2 ? b.z - b.d * 0.5 - 0.8 : b.z + b.d * 0.5 + 0.8;
        const d = Math.hypot(state.junX-(custom?.x??b.x), state.junZ-doorZ);
        if (d < nearD) { nearD = d; near = b; }
      }
      state.nearestBldg = near;
      state.homeDoor=frontDoor;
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
        const custom=b.id==='locHome'?state.homeDoor:null;
        const height = custom?1.7:cutaway(b,state,streetEye) ? .17 : b.h + .3;
        const pt = projectToScreen(mvp,custom?.x??b.x,height,custom?.z??b.z,cssW,cssH);
        const el = kids[i];
        const label=custom?(custom.ferry?'渡船口・自宅へ':'自宅・'+custom.label):b.label;
        if(el.textContent!==label)el.textContent=label;
        const half = Math.min(82, label.length * 6 + 13);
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
      const profile=TOWN_WX[state.weatherKey]||TOWN_WX.clear;
      const wet=profile.storm, mist=state.yearlyClimate?profile.mist:0;
      const light=state.light&&mode==='town'?state.light:theme;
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
        if(!signPainted && signReady()){
          streetPrint(gl,shops,1,paintShops(parlorSign));
          signPainted=true;
        }
        gl.viewport(0, 0, w, h);
        gl.clearColor(light.sky[0], light.sky[1], light.sky[2], 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(L.prog);
        gl.uniformMatrix4fv(L.uMVP, false, mvp);
        gl.uniform3fv(L.uSunDir, mode === 'title' ? TITLE_KEY : theme.dir);
        gl.uniform3fv(L.uSunCol, light.sun);
        gl.uniform3fv(L.uFogCol, light.fog);
        gl.uniform1f(L.uAmbient, light.amb);
        gl.uniform1f(L.uOpacity, 1);
        gl.uniform1f(L.uNeonBoost, theme.neon);
        gl.uniform1f(L.uFogStart, (isWide?28:18)*(1-mist*.61));
        gl.uniform1f(L.uFogSpan, (isWide?54:30)*(1-mist*.56));

        const key = slot + state.weather + state.season;
        if (pavementKey !== key) {
          streetPrint(gl,road,0,paintPromenade(slot,state.weather,state.season));
          pavementKey = key;
        }
        gl.uniform1i(L.uRoad,0);
        gl.uniform1i(L.uShops,1);
        gl.uniform1f(L.uWaterTime, state.sceneryTime % (Math.PI * 10));
        gl.uniform1f(L.uParlorPhase, state.subdued ? -1 : state.sceneryTime % PARLOR_CYCLE_SECONDS / PARLOR_CYCLE_SECONDS * (2 * Math.PI));
        gl.uniform1f(L.uStorm,wet);
        gl.uniform1f(L.uSeason,['春','夏','秋','冬'].indexOf(state.season));
        const roofs=fadeQuayRoofs(staticMesh.quayRoofs,state,streetEye,dt,reduced?.matches||state.subdued,fadedRoofs);
        let roofPass=false;
        bindVbo(gl,L,staticVbo);
        let first=0, count=0;
        const batch=(start,vertices)=>{
          if(!vertices)return;
          if(first+count!==start) {
            if(count)gl.drawArrays(gl.TRIANGLES,first,count);
            first=start;count=0;
          }
          count+=vertices;
        };
        for(const group of staticMesh.groups) {
          if(offscreen(mvp, group.low, group.high)) continue;
          const cut=cutaway(group.building,state,streetEye);
          if(!cut && group.building?.id==='locQuay' && roofs.length){
            let at=group.first;
            for(const roof of roofs){
              batch(at,roof.first-at);
              at=roof.first+roof.count;
            }
            batch(at,group.first+group.count-at);
            roofPass=true;
          }else batch(group.first,cut?6:group.count);
        }
        if(count) gl.drawArrays(gl.TRIANGLES,first,count);

        const dyn = buildDynamicMesh();
        gl.bindBuffer(gl.ARRAY_BUFFER, dynVbo);
        gl.bufferData(gl.ARRAY_BUFFER, dyn, gl.DYNAMIC_DRAW);
        bindVbo(gl, L, dynVbo);
        gl.drawArrays(gl.TRIANGLES, 0, dyn.length / 10);

        if(roofPass){
          // Paint blended eaves after the avatar. Retain normal depth tests
          // but don't let transparent pixels punch a hole in the depth pass.
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
          bindVbo(gl,L,staticVbo);
          for(let i=roofs.length-1;i>=0;i--){
            const roof=roofs[i];
            gl.uniform1f(L.uOpacity,roof.opacity);
            gl.drawArrays(gl.TRIANGLES,roof.first,roof.count);
          }
          gl.depthMask(true);
          gl.disable(gl.BLEND);
          gl.uniform1f(L.uOpacity,1);
        }
      } else if (ctx2d) {
        ctx2d.fillStyle = `rgb(${Math.round(light.sky[0] * 255)},${Math.round(light.sky[1] * 255)},${Math.round(light.sky[2] * 255)})`;
        ctx2d.fillRect(0, 0, w, h);
      }

      updateFloatingLabels(mvp, rect.width, rect.height, streetEye);
    }

    return {
      render, state, bicycle,
      walkToBuilding(locId, cb) {
        const parkOnArrival = bicycle?.leaveForTravel(locId);
        const b = BUILDINGS.find(x => x.id === locId);
        if (!b) { if (cb) cb(); return; }
        const custom=locId==='locHome'?alternateHome():null;
        const doorX=custom?Math.max(-11.3,Math.min(11.3,custom.x)):b.x;
        const doorZ=custom?Math.max(-10.5,Math.min(11.3,custom.z)):b.z > 1.2 ? b.z - b.d * 0.5 - 0.85 : b.z + b.d * 0.5 + 0.85;
        state.targetX = doorX;
        state.targetZ = doorZ;
        // Finish long warps under the travel overlay even on a slow device.
        const arrive = () => {
          if (state.onArrive !== arrive) return;
          state.onArrive = null;
          parkOnArrival?.();
          state.junX = state.smoothX = doorX;
          state.junZ = state.smoothZ = doorZ;
          state.camYaw = (custom?.z??b.z)>1.2?Math.PI:0;
          state.heading = (custom?.z??b.z)>1.2?0:Math.PI;
          cb?.();
        };
        state.onArrive = arrive;
        setTimeout(arrive, 600);
      },
      walkToNormalized(nx, nz) {
        if(bicycle?.mounted())return;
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
    // Separate track lighting: the specular lobe of a short coat moves with
    // the broadcast camera. Local procedural textures only; no per-frame RNG.
    function derbyLight() {
      const prog = gl.createProgram();
      const attach = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(prog, shader);
        gl.deleteShader(shader);
      };
      attach(gl.VERTEX_SHADER, `
        attribute vec3 aPos, aNorm, aCol;
        attribute float aEmissive;
        attribute vec2 aSurface;
        uniform mat4 uMVP;
        varying vec3 pos, normal, paint;
        varying float material, depth;
        varying vec2 uv;
        void main() {
          gl_Position = uMVP * vec4(aPos, 1.);
          pos = aPos; normal = aNorm; paint = aCol;
          material = aEmissive; depth = gl_Position.w; uv = aSurface;
        }
      `);
      attach(gl.FRAGMENT_SHADER, `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
          precision highp float;
        #else
          precision mediump float;
        #endif
        varying vec3 pos, normal, paint;
        varying float material, depth;
        varying vec2 uv;
        uniform vec3 uEye;
        uniform float uFlash;
        uniform sampler2D uPattern;
        float grain(vec2 p) {
          vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
          q += dot(q,q.yzx+7.31);
          return fract((q.x+q.y)*q.z)-.5;
        }
        void main() {
          if (material < -2.5) {
            gl_FragColor=vec4(.025,.047,.052,paint.r);
            return;
          }
          vec3 n=normalize(normal);
          vec3 base=paint;
          vec3 key=normalize(vec3(.52,.85,-.34));
          float diffuse=max(0.,dot(n,key));
          vec3 light=vec3(.42,.46,.53)+vec3(.13,.15,.17)*n.y
                   +vec3(.69,.61,.49)*diffuse;
          vec3 shine=vec3(0.);
          if (material < -2.15) {
            vec2 leaf=vec2(pos.x+pos.z*.42,pos.y+pos.z*.79);
            float scatter=texture2D(uPattern,leaf*.233).r+texture2D(uPattern,leaf*.54).r;
            base *= .76+.27*scatter;
            base += vec3(.058,.083,.028)*smoothstep(.9,1.41,scatter);
          } else if (material < -1.5) {
            // Broken rows of colour and windows in the distant stands.
            vec2 tiers=floor(vec2(pos.x*12.2+pos.y*1.15,pos.y*10.));
            float crowd=grain(tiers);
            base *= .88+crowd*.41;
            base += vec3(.089,.064,.035)*step(.23,crowd);
          } else if (material < -.5) {
            float blade=texture2D(uPattern,pos.xz*.477).r-.5;
            float patch=texture2D(uPattern,pos.xz*.061).r-.5;
            base *= 1.+(.21*blade+.09*patch)*(1.-smoothstep(9.,34.,depth));
          } else if (material > .5 && material < 1.5) {
            vec3 hair=texture2D(uPattern,uv).rgb;
            float dapple=step(.62,base.b)*step(.62,base.r)*hair.g;
            base *= .991+.079*(hair.b-.5)-.153*dapple;
            vec3 eye=normalize(uEye-pos);
            vec3 h=normalize(eye+key);
            float gloss=max(dot(n,h),0.);
            float edge=1.-max(dot(n,eye),0.);
            float g2=gloss*gloss, g4=g2*g2, g8=g4*g4, g16=g8*g8;
            shine = vec3(1.,.89,.72)*(.16*g16+.10*g16*g16*g16*g8);
            shine += vec3(.16,.2,.26)*edge*edge*(.55+.45*n.y);
            light += vec3(.16,.10,.045)*(1.-abs(n.y));
          } else if (material > 1.5) {
            light=vec3(1.18);
          }
          vec3 color=base*light+shine;
          float fog=smoothstep(9.,79.,depth)*.74;
          color=mix(color,vec3(.76,.82,.84),fog);
          gl_FragColor=vec4(mix(color,vec3(1.),uFlash*.25),1.);
        }
      `);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.deleteProgram(prog);
        return createGLProgram(gl);
      }
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      return {
        prog,
        ...Object.fromEntries(['aPos','aNorm','aCol','aEmissive','aSurface'].map(k => [k, gl.getAttribLocation(prog,k)])),
        ...Object.fromEntries(['uMVP','uEye','uFlash','uPattern'].map(k => [k, gl.getUniformLocation(prog,k)]))
      };
    }
    const L = gl ? derbyLight() : null;

    // Seamless local material swatch: leaf clusters, irregular dapples and
    // fine hair. Mips suppress shimmer as horses recede down the straight.
    function patternTexture() {
      const n=128, rgb=new Uint8Array(n*n*3);
      let seed=1784;
      for(let y=0; y<n; y++) for(let x=0; x<n; x++) {
        const u=x*2*Math.PI/n, v=y*2*Math.PI/n;
        const wave=Math.cos(u*5+Math.sin(v*3))+Math.sin(v*7+2*Math.cos(u*4));
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const rough=seed/4294967296-.5;
        const k=(y*n+x)*3;
        rgb[k]=127+wave*26+rough*125;
        rgb[k+1]=Math.max(0,Math.min(255,(wave-.26)*130+rough*54));
        rgb[k+2]=127+62*Math.sin(v*43+u*2+Math.cos(v*12+u*3))+rough*116;
      }
      const tex=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,n,n,0,gl.RGB,gl.UNSIGNED_BYTE,rgb);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_NEAREST);
      return tex;
    }
    const pattern=L && L.uEye ? patternTexture() : null;
    const uvVbo=pattern ? gl.createBuffer() : null;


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

    if (!gl || !L) return { sampleHorseOval, render() {}, destroy() {} };

    const staticBuf = [];
    // Wide outer stadium park ground & infield emerald turf base
    pushBox(staticBuf, 0, -0.58, 0, 148, 0.5, 96, [.288,.413,.229], 0);
    // Infield center meadow & inner dirt training track oval
    pushBox(staticBuf, 0, -0.30, 0, 54, 0.42, 36, [.313,.452,.241], 0);
    // Sparkling infield decorative pond + central flowerbed island
    pushBox(staticBuf, -4, -0.06, 0, 22, 0.08, 12, [0.12, 0.52, 0.78], 0.12);
    pushBox(staticBuf, -4,  0.04, 0,  8, 0.16,  5, [0.22, 0.62, 0.26], 0);
    pushBox(staticBuf, -4,  0.22, 0,  3.2, 0.22, 2.2, [0.98, 0.42, 0.58], 0.25);

    // Build full 360° Oval Turf Course (88 smooth segments with mown grass stripes & white rails!)
    const SEG_N = 88;
    const segLen = (PERIM / SEG_N) * 1.16;
    for (let k = 0; k < SEG_N; k++) {
      const pMid = ((k + 0.5) / SEG_N) * 100;
      const turfCol = (k % 2 === 0) ? [.34,.488,.242] : [.385,.53,.27];
      // Join adjacent stripes edge-to-edge. Overlapping boxes flickered
      // along the seams, and rendered five faces for each strip of grass.
      const edge=(n,offset)=>{
        const pt=sampleHorseOval(n*100/SEG_N,2.6);
        return [pt.x+Math.sin(pt.yaw)*offset,.02,pt.z+Math.cos(pt.yaw)*offset];
      };
      const a=edge(k,-5.3), b=edge(k,5.3), c=edge(k+1,5.3), d=edge(k+1,-5.3);
      for (const point of [a,b,c,a,c,d]) staticBuf.push(...point,0,1,0,...turfCol,pattern ? -1 : 0);
      // Inner dirt track strip just inside inner rail
      const dirtPt = sampleHorseOval(pMid, -2.5, -0.8);
      pushRotBox(staticBuf, dirtPt.x, -0.18, dirtPt.z, segLen * 0.92, 0.26, 3.6, dirtPt.yaw, 0, [0.64, 0.50, 0.34], 0);

      // Continuous Inner & Outer White Running Rails + spaced posts
      const inPt = sampleHorseOval(pMid, 0, -1.75);
      inPt.x -= Math.sin(inPt.yaw)*1.54; inPt.z -= Math.cos(inPt.yaw)*1.54;
      const outPt = sampleHorseOval(pMid, 5, 2.05);
      outPt.x += Math.sin(outPt.yaw)*.77; outPt.z += Math.cos(outPt.yaw)*.77;
      pushRotBox(staticBuf, inPt.x, 0.56, inPt.z, segLen * 1.04, 0.054, 0.055, inPt.yaw, 0, [0.98, 0.99, 1.0], 0.18);
      pushRotBox(staticBuf, outPt.x, 0.98, outPt.z, segLen * 1.04, 0.073, 0.084, outPt.yaw, 0, [0.96, 0.97, 0.99], 0.15);
      if (k % 2 === 0) {
        pushBox(staticBuf, inPt.x, 0.28, inPt.z, 0.057, 0.56, 0.057, [0.95, 0.96, 0.98], 0.12);
        pushBox(staticBuf, outPt.x, 0.52, outPt.z, 0.08, 1.04, 0.08, [0.95, 0.96, 0.98], 0.10);
      }
    }

    // Stagger smooth crowns in two layers around the far fence. Build
    // these once, not with the moving race mesh. Trigonometric variations
    // are deterministic and independent of the simulation random stream.
    function crown(x,y,z,rx,ry,rz,paint) {
      const previous=[];
      for(let j=0;j<=5;j++) {
        const lat=(j/5-.5)*Math.PI;
        const row=[];
        for(let k=0;k<9;k++) {
          const angle=k*Math.PI*2/9;
          const nx=Math.cos(lat)*Math.cos(angle), ny=Math.sin(lat), nz=Math.cos(lat)*Math.sin(angle);
          const light=.92+.25*ny+.062*Math.sin(k*4.13+x);
          row.push([x+nx*rx,y+ny*ry,z+nz*rz,nx,ny,nz,
            paint[0]*light,paint[1]*light,paint[2]*light,pattern ? -2.25 : 0]);
        }
        if (j) {
          for(let k=0;k<9;k++) {
            const l=(k+1)%9;
            if(j!==1) staticBuf.push(...previous[k],...row[k],...previous[l]);
            if(j!==5) staticBuf.push(...row[k],...row[l],...previous[l]);
          }
        }
        previous.splice(0,9,...row);
      }
    }
    for(let k=0;k<54;k++) {
      const pt=sampleHorseOval((k+.16*Math.cos(k*8.3))*100/54,5,2);
      if (pt.z>28 && Math.abs(pt.x)<27) continue;
      const outX=Math.sin(pt.yaw), outZ=Math.cos(pt.yaw);
      const h=3.23+1.05*Math.sin(k*7.45)+.48*Math.cos(k*4.8);
      crown(pt.x+outX*12,h*.55,pt.z+outZ*12,6,h+1.36,6,[.221,.357,.315]);
      crown(pt.x+outX*7,h*.32,pt.z+outZ*7,4.25,h*.82,4.12,[.295,.411+.061*Math.sin(k*4.14),.235]);
    }
    for(const [x,z] of [[-19,-8],[-19,8],[14,-9],[14,9],[-12,-11],[6,-11],[-12,11]]) {
      pushBox(staticBuf,x,1,z,.29,2,.29,[.32,.235,.164]);
      crown(x,2.57,z,1.52,2.25,1.35,[.254,.418,.224]);
    }

    // Giant Infield Turf Vision Jumbotron facing the Home Straight & Grandstand!
    pushBox(staticBuf, 6, 4.2, 6.5, 1.1, 8.4, 1.1, [0.34, 0.38, 0.44], 0.05);
    pushBox(staticBuf, 6, 7.8, 6.5, 13.6, 5.2, 0.9, [0.10, 0.14, 0.22], 0.12);
    pushBox(staticBuf, 6, 7.8, 7.0, 12.4, 4.3, 0.22, [.233,.415,.497], 0);

    // Furlong Distance Marker Poles along Corner 4 & Home Stretch (600m, 400m, 200m to go!)
    const fProgs = [
      { p: 76, col: [0.22, 0.72, 0.98] },
      { p: 85, col: [0.98, 0.82, 0.16] },
      { p: 93, col: [0.96, 0.24, 0.24] }
    ];
    for (const fp of fProgs) {
      const pt = sampleHorseOval(fp.p, 5, 1.8);
      pt.x += Math.sin(pt.yaw)*1.04; pt.z += Math.cos(pt.yaw)*1.04;
      pushBox(staticBuf, pt.x, 1.7, pt.z, 0.24, 3.4, 0.24, [0.96, 0.97, 0.99], 0.22);
      pushBox(staticBuf, pt.x, 3.3, pt.z, 0.92, 0.92, 0.45, fp.col, 0.72);
    }

    // Stagger the seating, steel canopy and glazing in depth. Keep the
    // finish mirror on the far rail, never between the camera and runners.
    for (let sx=-25;sx<=25;sx+=10) {
      pushBox(staticBuf,sx,2.65,40,9.94,5.3,4.8,[.35,.389,.419]);
      for(let k=0;k<5;k++) {
        pushBox(staticBuf,sx,1.13+.896*k,35.9+k*.61,9.97,.844,1.54,[.42,.425,.46],L && L.uEye ? -2 : 0);
        pushBox(staticBuf,sx,.709+.896*k,35.084+k*.61,9.98,.12,.25,[.75,.75,.7]);
      }
      pushBox(staticBuf,sx,5.916,39.63,9.82,.92,1.22,[.23,.331,.36]);
      pushBox(staticBuf,sx,6.62,37.65,9.984,.161,7.85,[.86,.853,.823]);
      pushBox(staticBuf,sx,6.46,33.77,9.984,.184,.16,[.083,.173,.174]);
      pushBox(staticBuf,sx+4.78,3.25,35.9,.126,6.51,.206,[.42,.471,.497]);
    }
    pushBox(staticBuf,START_X,.017,25.1,.242,.016,10.2,[.945,.93,.91]);
    pushBox(staticBuf,START_X,2.27,30.4,.24,4.54,.24,[.756,.151,.134]);
    pushBox(staticBuf,START_X,3.88,30.4,.695,.695,.28,[.96,.737,.264]);
    pushBox(staticBuf,START_X,4.64,30.4,1.17,.211,.76,[.22,.25,.27]);

    // Bin the immutable track triangles by world position. Conservative
    // bounds keep everything seen by the camera, including edge-crossing
    // branches and rails. A single indexed draw submits only visible tiles.
    const tiles = new Map();
    const trackVertices = staticBuf.length/10;
    const visibleTrack = gl ? new Uint16Array(trackVertices) : null;
    const staticVbo = gl ? gl.createBuffer() : null;
    const trackIbo = gl ? gl.createBuffer() : null;
    const dynVbo = gl ? gl.createBuffer() : null;
    const gateVbo = gl ? gl.createBuffer() : null;
    if (gl) {
      // Hash the exact float32 bits sent to WebGL, without one string or
      // array allocation per input vertex when a bet redraws this canvas.
      const source=new Float32Array(staticBuf);
      const bits=new Uint32Array(source.buffer);
      const unique=new Float32Array(source.length);
      const packed=new Uint32Array(unique.buffer);
      const slots=new Uint32Array(2**Math.ceil(Math.log2(trackVertices*2)));
      const mask=slots.length-1;
      let uniqueCount=0;
      function vertexIndex(at) {
        let hash=2166136261;
        for (let k=0;k<10;k++) hash=Math.imul(hash^bits[at+k],16777619);
        let cell=(hash^(hash>>>16)) & mask;
        while (slots[cell]) {
          const index=slots[cell]-1;
          let k=0;
          while (k<10 && packed[index*10+k]===bits[at+k]) k++;
          if (k===10) return index;
          cell=(cell+1)&mask;
        }
        const index=uniqueCount++;
        slots[cell]=index+1;
        for (let k=0;k<10;k++) packed[index*10+k]=bits[at+k];
        return index;
      }
      for (let i=0;i<trackVertices;i+=3) {
        const a=i*10, b=a+10, c=a+20;
        const tx=Math.floor((staticBuf[a]+staticBuf[b]+staticBuf[c])/24);
        const tz=Math.floor((staticBuf[a+2]+staticBuf[b+2]+staticBuf[c+2])/24);
        const key=tx*1024+tz;
        let tile=tiles.get(key);
        if (!tile) {
          tile={lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],indices:[],visible:false};
          tiles.set(key,tile);
        }
        for (let k=0;k<3;k++) {
          tile.lo[k]=Math.min(tile.lo[k],staticBuf[a+k],staticBuf[b+k],staticBuf[c+k]);
          tile.hi[k]=Math.max(tile.hi[k],staticBuf[a+k],staticBuf[b+k],staticBuf[c+k]);
        }
        tile.indices.push(vertexIndex(a),vertexIndex(b),vertexIndex(c));
      }
      for (const tile of tiles.values()) tile.indices=Uint16Array.from(tile.indices);
      gl.bindBuffer(gl.ARRAY_BUFFER,staticVbo);
      gl.bufferData(gl.ARRAY_BUFFER,unique.subarray(0,uniqueCount*10),gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,trackIbo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,visibleTrack.byteLength,gl.DYNAMIC_DRAW);
      staticBuf.length=0;
    }
    let trackVisibleCount=0;
    function drawTrackMesh(mvp) {
      let change=false;
      for (const tile of tiles.values()) {
        const visible=!offscreen(mvp,tile.lo,tile.hi);
        if (visible!==tile.visible) {
          tile.visible=visible;
          change=true;
        }
      }
      bindVbo(gl,L,staticVbo);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,trackIbo);
      if (change) {
        trackVisibleCount=0;
        for (const tile of tiles.values()) if (tile.visible) {
          visibleTrack.set(tile.indices,trackVisibleCount);
          trackVisibleCount+=tile.indices.length;
        }
        gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,visibleTrack.subarray(0,trackVisibleCount));
      }
      if (trackVisibleCount) gl.drawElements(gl.TRIANGLES,trackVisibleCount,gl.UNSIGNED_SHORT,0);
    }

    // Gate helmet / racing silk colors (JRA authentic 1-6 gate hues + contrasting jockey sash!)
    const SILK_MAIN = [[0.96,0.97,0.99],[0.14,0.16,0.22],[0.94,0.20,0.24],[0.18,0.48,0.98],[0.96,0.80,0.14],[0.16,0.78,0.34]];
    const SILK_TRIM = [[0.92,0.18,0.24],[0.98,0.82,0.18],[0.98,0.98,1.0],[0.98,0.98,1.0],[0.16,0.24,0.68],[0.98,0.88,0.20]];
    // Realistic glossy thoroughbred coats: Bay, Dark Bay, Chestnut, Dapple Grey, Seal Brown, Liver Chestnut
    const COAT_MAIN = [[0.46,0.24,0.11],[0.18,0.13,0.11],[0.68,0.36,0.14],[0.86,0.87,0.90],[0.30,0.18,0.11],[0.54,0.23,0.12]];
    const COAT_DARK = [[0.24,0.12,0.06],[0.10,0.08,0.08],[0.46,0.22,0.09],[0.68,0.70,0.75],[0.17,0.10,0.07],[0.32,0.13,0.07]];
    const MANE_COL  = [[0.10,0.07,0.05],[0.07,0.06,0.06],[0.48,0.24,0.09],[0.74,0.76,0.80],[0.09,0.07,0.06],[0.16,0.08,0.05]];

    const cam={x:0,y:0,z:0,ly:0,lz:0,fov:0};

    // A reusable indexed stream for six animated rigs. A ring is
    // [x,y,z, sagittal radius, lateral radius, optional tint]. Its normal
    // follows both the centreline and the change of section (including caps).
    const rigVbo = gl ? gl.createBuffer() : null;
    const rigIbo = gl ? gl.createBuffer() : null;
    const rig = new Float32Array(24000 * 10);
    const surfaceUV=new Float32Array(24000*2);
    const faces = new Uint16Array(24000 * 6);
    const circles = Array.from({ length: 17 }, (_, n) => Array.from({ length:n }, (_, j) =>
      [Math.cos(j*2*Math.PI/n), Math.sin(j*2*Math.PI/n)]));
    let vertexCount = 0, faceCount = 0, originX, originZ, cosYaw, sinYaw, lean;

    function vertex(x, y, z, nx, ny, nz, color, material, tint) {
      surfaceUV[vertexCount*2]=x*1.38+z*.345;
      surfaceUV[vertexCount*2+1]=y*1.35+z*.48;
      const p = vertexCount++ * 10;
      // Apply lean around the planted foot, not the centre of the body.
      const lateral = z + y*lean;
      rig[p] = originX + x*cosYaw + lateral*sinYaw;
      rig[p+1] = y;
      rig[p+2] = originZ - x*sinYaw + lateral*cosYaw;
      rig[p+3] = nx*cosYaw + nz*sinYaw;
      rig[p+4] = ny - lean*nz;
      rig[p+5] = -nx*sinYaw + nz*cosYaw;
      rig[p+6] = color[0]*tint; rig[p+7] = color[1]*tint; rig[p+8] = color[2]*tint;
      rig[p+9] = material;
    }

    // Scale tessellation by actual projected size. Keep silhouette rings
    // on the barrel and head; cords and the far pair of legs need less.
    let lod=0, hiddenSide=false, profile=false;
    function loft(path, color, sides = 8, material = 0) {
      const keep = sides>=9 ? 1 : 0;
      const reduction=hiddenSide ? .42 : lod===2 ? .83 : lod===1 ? .59 : .48;
      sides=Math.max(sides<=6 && (hiddenSide || lod===0) ? 3 : 4,Math.round(sides*reduction)+keep);
      const ring = circles[sides];
      for (let i=0; i<path.length; i++) {
        const here = path[i], a = path[i-1] || here, b = path[i+1] || here;
        const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2];
        const length = Math.sqrt(dx*dx+dy*dy+dz*dz) || 1;
        const span = Math.sqrt(dx*dx+dy*dy) || 1;
        const ax = -dy/span, ay = dx/span;
        const bx = -ay*dz/length, by = ax*dz/length, bz = span/length;
        const r = here[3], s = here[4];
        const da = (b[3]-a[3])/length, db = (b[4]-a[4])/length;
        const first = vertexCount;
        for (let j=0; j<sides; j++) {
          const u=ring[j][0], v=ring[j][1];
          const forward = -(da*s*u*u + db*r*v*v)/length;
          const nx = ax*s*u + bx*r*v + dx*forward;
          const ny = ay*s*u + by*r*v + dy*forward;
          const nz = bz*r*v + dz*forward;
          const inv = 1/(Math.sqrt(nx*nx+ny*ny+nz*nz) || 1);
          const tone = (here[5] || 1)*(material === 1 ? .96+.09*ny*inv+.026*u*v : 1);
          vertex(here[0]+ax*r*u+bx*s*v, here[1]+ay*r*u+by*s*v, here[2]+bz*s*v,
                 nx*inv,ny*inv,nz*inv,color,material,tone);
          if (!i) continue;
          const k=first+j, l=j+1===sides ? first : k+1;
          faces[faceCount++]=k-sides; faces[faceCount++]=l-sides; faces[faceCount++]=k;
          faces[faceCount++]=l-sides; faces[faceCount++]=l; faces[faceCount++]=k;
        }
      }
    }

    function oval(x,y,z,rx,ry,rz,color, sides = 8, material = 0) {
      if (lod===0 && sides<=8) {
        loft([[x-rx,y,z,.008,.008],[x,y,z,ry,rz],[x+rx,y,z,.008,.008]],color,sides,material);
        return;
      }
      if ((lod<2 || hiddenSide) && sides<=8) {
        loft([[x-rx,y,z,.004,.004],[x-rx*.37,y,z,ry,rz],[x+rx*.43,y,z,ry*.95,rz*.95],
              [x+rx,y,z,.004,.004]], color,sides,material);
        return;
      }
      loft([[x-rx,y,z,.001,.001], [x-rx*.66,y,z,ry*.75,rz*.75], [x,y,z,ry,rz],
            [x+rx*.66,y,z,ry*.75,rz*.75], [x+rx,y,z,.001,.001]], color,sides,material);
    }

    function tether(a,b,r,color,tip = r) {
      // One-sided ribbon for projected tack and number strokes.
      const dx=b[0]-a[0], dy=b[1]-a[1];
      const scale=1/(Math.sqrt(dx*dx+dy*dy) || 1);
      const vx=-dy*scale, vy=dx*scale, facing=a[2]<0 ? -1 : 1;
      const i=vertexCount;
      vertex(a[0]-vx*r*facing,a[1]-vy*r*facing,a[2],0,0,facing,color,0,1);
      vertex(b[0]-vx*tip*facing,b[1]-vy*tip*facing,b[2],0,0,facing,color,0,1);
      vertex(b[0]+vx*tip*facing,b[1]+vy*tip*facing,b[2],0,0,facing,color,0,1);
      vertex(a[0]+vx*r*facing,a[1]+vy*r*facing,a[2],0,0,facing,color,0,1);
      faces[faceCount++]=i; faces[faceCount++]=i+1; faces[faceCount++]=i+2;
      faces[faceCount++]=i; faces[faceCount++]=i+2; faces[faceCount++]=i+3;
    }

    const shade = [1,1,1];
    function shadow(x,z,length,width,alpha) {
      if (!L.uEye || (lod===0 && length<.4)) return;
      const center=vertexCount;
      vertex(x,.028,z,0,1,0,shade,-3,alpha);
      for (let j=0;j<12;j++) {
        const [u,v]=circles[12][j];
        vertex(x+u*length,.028,z+v*width,0,1,0,shade,-3,0);
        faces[faceCount++]=center; faces[faceCount++]=center+(j+1)%12+1; faces[faceCount++]=center+j+1;
      }
    }
    const ivory = [.96,.93,.84], leather = [.135,.083,.052], boot = [.077,.072,.087];
    const brass = [.9,.64,.26], bone = [.34,.28,.24], ink = [.035,.031,.032];
    const blaze = [.95,.90,.80], skin = [.8,.53,.37], sides = [-1,1];

    // During stance the hoof sweeps back by the local track
    // distance. Smoothstep returns it in flight with matching end velocities.
    function horseLeg(front, side, index, phase, stride, drive, rise, pitch, coat, dark, detail) {
      const sign = front ? 1 : -1;
      const baseX = front ? .59 : -.66;
      const z = side*(front ? .157 : .185);
      const u = (phase/(2*Math.PI)+(front ? .59 : .02)+(side<0 ? .125 : 0))%1;
      const contact = .235;
      const flight = Math.max(0,(u-contact)/(1-contact));
      const swing = flight*Math.PI;
      const arc = Math.sin(swing), sweep = Math.cos(swing);
      const fold = arc*arc*drive;
      const lift = fold*(.48+(front ? .105 : -.085)*sweep);
      const reach = stride*(contact*.5-u+flight*flight*(3-2*flight));
      const toe = baseX + reach - fold*sweep*(front ? 1.08 : .99) + side*.055*(1-drive);
      const y = .022+lift; // Sole cap is .002 lower, level with the turf at .020.
      // Fetlock sinks under load, rebounds for the push, then folds up.
      const load = u<contact ? Math.sin(Math.PI*u/contact)**2*drive : 0;
      const rootX = baseX-.04*sign+.078*drive*Math.cos((u+.115)*2*Math.PI);
      const rootY = 1.12+rise+pitch*rootX-.018*load;
      const ankleX = toe-.048+.085*fold-.031*load;
      const ankleY = y+.143-.036*load;
      const dx = ankleX-rootX, dy = ankleY-rootY;
      const d = Math.sqrt(dx*dx+dy*dy);
      const flex = Math.min(.34,Math.sqrt(Math.max(.001,.235-.25*d*d)));
      const bend = sign*(.025+.044*(front?0:1)+flex*(.38+.62*drive));
      const kx = rootX+dx*.51-bend*dy/d;
      const ky = rootY+dy*.51+bend*dx/d;
      const shoulderX = rootX+(front ? -.075 : .037);
      const stifleX = rootX+dx*.23+(front ? -.034 : .116);
      const stifleY = rootY+dy*.23;
      const n = detail ? 9 : 6;
      if (lod===0 || hiddenSide || (lod===1 && !front)) {
        loft([[shoulderX,rootY+.3,z*.78,.16,.14],[rootX,rootY+.038,z,.192,.145],
              [stifleX,stifleY,z,.095,.074],[kx,ky,z,.056,.05,.73],
              [ankleX,ankleY,z,.04,.04,.57],[toe-.012,y+.052,z,.041,.04,.55]],coat,6,1);
        loft([[toe,y+.086,z,.045,.04],[toe+.03*fold,y-.002,z,.075,.059]],boot,5);
        return;
      }
      // Continuous muscle bellies over the scapula and hindquarters.
      loft([[shoulderX,rootY+.406,z*.51,.048,.041],
            [shoulderX,rootY+.254,z*.84,front?.205:.248,.161,1.09],
            [rootX,rootY+.069,z*.95,front?.211:.238,.17],
            [rootX,rootY-.053,z,front?.151:.175,.136],
            [stifleX,stifleY,z,front?.094:.116,.083,.94],
            [kx,ky+.06,z,.047,.045,.83],
            [kx,ky,z,.054,.05,.78], [kx,ky-.028,z,.037,.032,.68]],coat,n,1);
      const sock = (index===0 && side===-1) || index===2 || (index===5 && !front);
      const stop = sock ? .58 : .9;
      const sx = kx+(ankleX-kx)*stop, sy = ky+(ankleY-ky)*stop;
      loft([[kx,ky+.018,z,.049,.043], [kx,ky,z,.054,.047],
            [kx*.72+ankleX*.28,ky*.72+ankleY*.28,z,.031,.031],
            [sx,sy,z,.033,.032]],dark,6,1);
      loft([[sx,sy,z,.035,.034], [ankleX,ankleY,z,.047,.041],
            [toe-.012,y+.058,z,.034,.038]],sock ? ivory : dark,6);
      const roll = fold*.048;
      loft([[toe-.012,y+.088,z,.038,.04], [toe-.012,y+.067,z,.055,.052],
            [toe+roll,y+.014,z,.078,.064], [toe+roll,y,z,.072,.06],
            [toe+roll,y-.002,z,.002,.002]],index===3 ? bone : boot,7,1);
      shadow(toe,z,.24,.146,.47*(1-lift*1.8));
    }

    function horseHead(index, drive, rise, pitch, nod, phase, time, coat, dark, mane, detail) {
      const pollX = 1.04+.116*drive+.06*nod;
      const pollY = 1.98+rise+pitch-.105*drive+.067*nod;
      const muzzleX = pollX+.373+.07*drive;
      const muzzleY = pollY-.355+.034*nod;
      const neckY = 1.54+rise+pitch*.6;
      // Deep root at the withers, an arched taper at the poll and a
      // separate cheek, bridge and muzzle. Leave space under the jaw.
      loft([[.39,neckY-.35,0,.208,.20,.83], [.615,neckY-.24,0,.32,.244],
            [.736,neckY-.064,0,.269,.203,1.06],
            [pollX-.154,pollY-.17,0,.201,.158,1.03],
            [pollX-.055,pollY-.05,0,.148,.129],
            [pollX+.028,pollY,0,.098,.096]],coat,detail?13:9,1);
      loft([[pollX-.079,pollY+.041,0,.032,.037],
            [pollX-.016,pollY-.017,0,.141,.115],
            [pollX+.09,pollY-.088,0,.174,.133],
            [pollX+.18,pollY-.139,0,.139,.112,1.06],
            [muzzleX-.084,muzzleY+.086,0,.089,.083,.96],
            [muzzleX,muzzleY,0,.078,.08,.68]],coat,detail?12:8,1);
      loft([[muzzleX-.069,muzzleY+.04,0,.073,.077],
            [muzzleX-.009,muzzleY,0,.091,.093],
            [muzzleX+.045,muzzleY-.046,0,.076,.083],
            [muzzleX+.073,muzzleY-.057,0,.004,.007]],dark,9,1);
      const flutter = Math.sin(time*2+index)*.041;
      for(const side of sides) {
        const z=side*.074;
        loft([[pollX-.047,pollY+.047,z,.045,.033],
              [pollX-.044,pollY+.128,z*1.12,.036,.023],
              [pollX-.017+flutter*side,pollY+.227,z*1.29,.003,.003]],dark,6,1);
        if (side>0 && profile) continue;
        oval(pollX+.20,pollY-.033,.107*side,.036,.029,.014,ink,6,1);
        if (detail) oval(pollX+.21,pollY-.024,side*.12,.008,.007,.005,ivory,5);
        if (detail) oval(muzzleX+.04,muzzleY+.003,side*.083,.033,.021,.011,ink,6);
        // Raised cheek pieces, bronze bit rings, noseband and reins.
        if (detail) tether([pollX-.021,pollY+.074,.098*side],[pollX+.076,pollY-.11,.14*side],.014,leather);
        tether([pollX+.076,pollY-.11,.14*side],[muzzleX-.062,muzzleY-.046,.09*side],.013,leather);
        if (detail) tether([muzzleX-.104,muzzleY,.079*side],[muzzleX+.029,muzzleY+.111,.053*side],.018,ivory);
        if (detail) oval(muzzleX-.061,muzzleY-.047,side*.091,.026,.025,.018,brass,6);
        loft([[muzzleX-.062,muzzleY-.046,side*.092,.009,.009],
              [1.075,neckY-.12,side*.19,.009,.009],
              [.766,neckY+.141,side*.222,.012,.012]],leather,5);
      }
      if (index===0 || index===2 || index===4) {
        loft([[pollX+.186,pollY+.038,0,.016,.042],
              [pollX+.268,pollY-.024,0,.017,.036],
              [muzzleX+.028,muzzleY+.106,0,.013,.021]],blaze,6);
      }

      // Tapered locks trail from staggered points on the crest.
      loft([[.51,neckY+.048,0,.018,.022],[.697,neckY+.154,0,.062,.057],
            [pollX-.133,pollY+.024,0,.077,.063],
            [pollX+.028,pollY+.111,0,.033,.041]],mane,7,1);
      for (let j=0; j<5; j+=lod===0 ? 3 : lod===1 ? 2 : 1) {
        const f = j*.18, x=pollX-.071-(pollX-.66)*f;
        const y=pollY+.056+(neckY+.136-pollY-.056)*f;
        const wave = Math.sin(phase*1.3+j*.7)*drive;
        loft([[x,y,-.026,.036,.038],[x-.096,y-.014+wave*.025,-.069,.047,.037],
              [x-.19-.073*drive,y-.13+.081*drive+.035*wave,-.124,.003,.003]],mane,5,1);
      }
    }

    const raceNumbers=[
      [[-.037,.041],[0,.075],[0,-.076]],
      [[-.043,.048],[-.022,.074],[.029,.074],[.048,.044],[.039,.015],[-.048,-.068],[.048,-.068]],
      [[-.045,.063],[.025,.074],[.045,.045],[.011,.007],[-.018,.003],[.024,-.002],[.049,-.029],[.025,-.071],[-.044,-.066]],
      [[.026,-.075],[.026,.073],[-.054,-.026],[.052,-.026]],
      [[.045,.074],[-.036,.074],[-.042,.008],[.022,.013],[.048,-.018],[.042,-.051],[.013,-.076],[-.042,-.067]],
      [[.035,.071],[-.003,.065],[-.039,.019],[-.044,-.037],[-.013,-.076],[.022,-.069],[.045,-.036],[.023,.002],[-.036,-.003]]
    ];

    function jockey(index, drive, rise, pitch, phase, detail, finalPush) {
      const silk = SILK_MAIN[index], trim = SILK_TRIM[index];
      const y=1.55+rise, pump=.037*drive*Math.cos(phase-.45);
      const hip=y+.173+pump;
      const shoulder=hip+.287-drive*.106+pitch*.41;
      const hat=shoulder+.164, head=.489+drive*.074;
      // Saddle pad, piping, cantle and girth wrap the ribcage.
      oval(-.074,y-.017,0,.417,.09,.275,leather,9);
      for (const side of sides) {
        if (side>0 && profile) continue;
        const z=side*.339;
        loft([[-.489,y-.167,z*.81,.108,.042],[-.356,y-.174,z,.161,.053],
              [-.017,y-.161,z*1.047,.184,.045],[.245,y-.145,z,.148,.03]],silk,8);
        tether([-.41,y-.301,z*1.063],[.209,y-.281,z*1.063],.014,trim);
        if (detail && side<0) {
          const numeral=raceNumbers[index];
          const digit=([dx,dy])=>[-.292-dx,y-.17+dy,z*1.201];
          for(let k=1;k<numeral.length;k++) {
            tether(digit(numeral[k-1]),digit(numeral[k]),.013,index===0 || index===4 ? ink : ivory);
          }
        }
        tether([.199,y-.066,z],[.188,y-.58,z*.73],.033,leather);
        // Bent jockey knee and heel held low in a glinting stirrup.
        loft([[-.194,hip+.005,z*.39,.022,.064],[-.137,hip,z*.44,.112,.119],
              [.06,hip-.098,z*.82,.102,.093],[.239,y-.1,z,.078,.073],
              [.245,y-.132,z,.049,.05]],ivory,8);
        loft([[.235,y-.089,z,.056,.066],[.187,y-.153,z*1.12,.071,.069],
              [.056,y-.327,z*1.18,.055,.05],[.054,y-.388,z*1.17,.044,.049]],boot,7,1);
        oval(.112,y-.381,z*1.18,.113,.049,.046,boot,6);
        if (detail) tether([.044,y-.426,z*1.2],[.166,y-.426,z*1.2],.012,brass);
        if (detail) tether([-.05,y-.111,z*1.19],[.044,y-.426,z*1.2],.009,leather);
      }
      // Curved racing silks lean forward, with a contrasting shoulder panel.
      loft([[-.169,hip-.022,0,.049,.115],[-.083,hip+.026,0,.127,.154],
            [.104,hip+.073,0,.133,.159],[.295,shoulder-.035,0,.161,.204],
            [.382,shoulder,0,.125,.181],[head-.033,shoulder+.053,0,.063,.077]],silk,10);
      loft([[.063,hip+.063,0,.139,.161],[.15,hip+.088,0,.149,.176]],trim,9);
      for (const side of sides) {
        if (side>0 && profile) continue;
        const handY=y+.129+pitch*.6+pump;
        const elbow=.285+drive*.068+pump;
        loft([ [.287,shoulder+.025,side*.143,.078,.079],
               [.37,shoulder-.025,side*.188,.087,.077],
               [elbow,handY-.043,side*.249,.052,.051]],silk,7);
        loft([[elbow-.033,handY-.046,side*.243,.051,.04],
              [elbow+.026,handY-.035,side*.25,.062,.059],
              [.684,handY,side*.22,.039,.04]],trim,7);
        oval(.718,handY,side*.218,.076,.052,.047,boot,6);
        if (side<0 && finalPush) {
          tether([.73,handY,-.224],[.035,handY+.133+.13*Math.sin(phase*2),-.318],.009,leather);
        }
      }
      // Helmet shell, rim, face and smoke-tinted goggles.
      oval(head,hat-.058,0,.125,.142,.113,skin,9);
      oval(head-.019,hat+.035,0,.151,.132,.142,silk,10,1);
      oval(head+.045,hat+.006,0,.193,.023,.14,boot,9);
      oval(head+.078,hat-.038,0,.066,.041,.119,ink,8,1);
      if (lod===2) {
        for (const side of sides) {
          tether([head-.047,hat-.008,side*.11],[head+.055,hat-.15,side*.081],.012,boot);
          tether([head-.04,hat+.16,side*.025],[head+.089,hat+.124,side*.027],.011,trim);
        }
      }
    }

    function racehorse(horse, pt, i, selected, racing, time, detailed) {
      originX=pt.x; originZ=pt.z; cosYaw=Math.cos(pt.yaw); sinYaw=Math.sin(pt.yaw);
      const speed=racing ? horse.curSpeed || 0 : 0;
      const drive=Math.min(1,speed/1.4);
      // Match runHorseRace's phase clock for gallop and run-out. Outer
      // lanes trace a longer arc per phase on the two semicircles.
      const radius=pt.turnStrength>0 ? Math.hypot(Math.abs(pt.x)-HALF_STR,pt.z) : R_REF;
      const stride=speed ? PERIM*.02*Math.PI*(radius/R_REF)*
        (horse.pos>=200 ? 1/7.4 : speed/(12.5+speed*2.2)) : 0;
      const phase=horse.phase || 0;
      const breath=Math.sin(time*2.1+i*.83);
      const rise=.016*breath*(1-drive)+drive*(.054+.063*Math.cos(phase-.84));
      const pitch=.063*Math.sin(phase+.2)*drive;
      const nod=breath*.42*(1-drive)+Math.sin(phase-.77)*drive;
      const coat=COAT_MAIN[i], dark=COAT_DARK[i], mane=MANE_COL[i];
      lean=pt.bank*drive*.7;
      shadow(-.22,.23,1.88,.64,.56);
      shadow(.16,.05,1.15,.42,.36);
      for(const side of sides) {
        hiddenSide=side>0;
        horseLeg(false,side,i,phase,stride,drive,rise,pitch,coat,dark,detailed);
        horseLeg(true,side,i,phase,stride,drive,rise,pitch,coat,dark,detailed);
      }
      hiddenSide=false;
      // Rounded croup, tucked flank, deep girth, sloping shoulder and breast.
      const y=1.208+rise;
      loft([[-.974,y+.026-pitch,0,.048,.084,.74],[-.923,y+.061-pitch,0,.217,.244],
            [-.796,y+.069-pitch,0,.313,.313],[-.603,y+.078-pitch*.6,0,.337,.332,1.04],
            [-.371,y+.036-pitch*.4,0,.316,.299,.85],[-.155,y,0,.342,.318],
            [.123,y-.024,0,.384,.354,1.04],[.387,y+pitch*.4,0,.408,.359],
            [.603,y+.021+pitch*.6,0,.377,.312,1.03],
            [.788,y+.031+pitch,0,.254,.226],[.872,y+.031+pitch,0,.021,.026]],coat,detailed?14:10,1);
      horseHead(i,drive,rise,pitch,nod,phase,time,coat,dark,mane,detailed);
      // The dock leads the motion. Separate switches lag down the tail.
      const dock=y+.206-pitch;
      const swish=.082*Math.sin(time*2.86+i);
      const extent=lod<2 ? 0 : 1;
      for(let j=-extent; j<=extent; j++) {
        const wave=Math.sin(phase-.56*j)*drive;
        loft([[-.817,dock,.025*j,.065,.057],
              [-1.029,dock-.028,.035*j,.092,.066],
              [-1.151-.207*drive,dock-.28+.202*drive,.053*j+swish,.084,.049],
              [-1.209-.379*drive,dock-.615+.43*drive+.082*wave,.058*j+swish,.059,.042],
              [-1.226-.592*drive+.084*j,dock-.978+.685*drive+.148*wave+.067*j,.077*j+swish,.003,.004]],mane,6,1);
      }
      jockey(i,drive,rise,pitch,phase,detailed,horse.skillActive || (racing && horse.pos>175));
      if (selected) {
        const sy=2.554+rise+.043*Math.sin(time*3+i);
        loft([[0,sy,0,.002,.002],[0,sy+.172,0,.118,.118],[0,sy+.213,0,.001,.001]],[1,.773,.123],6,2);
      }
      if (racing && (horse.yajiBoost>0 || horse.skillActive)) {
        const glow=horse.yajiBoost>0 ? [1,.41,.09] : selected ? [1,.84,.14] : [.11,.87,1];
        for(const side of sides) {
          loft([[-2.8,.095,side*.337,.001,.001],[-1.225,.078,side*.365,.016,.045],
                [.52,.072,side*.39,.001,.001]],glow,5,2);
        }
      }
    }

    const clodMesh=[];
    let gatePosition, gateState, gateCount=0;
    function buildGate(dyn,shift,gateOpen) {
      const frame=[.105,.209,.216], rail=[.72,.75,.69];
      pushBox(dyn,START_X,2.95,25.05+shift,2.26,.159,7.96,frame);
      const angle=gateOpen*1.45;
      for (let g=0;g<=6;g++) {
        const z=R_INNER+.71+g*1.28+shift;
        for (const side of sides) {
          pushBox(dyn,START_X+side*1.03,1.48,z,.071,2.96,.089,frame);
        }
        pushBox(dyn,START_X,.659,z,2.11,.936,.055,frame);
        if (g===6) continue;
        pushBox(dyn,START_X+1.143,2.944,z+.64,.038,.138,1.115,SILK_MAIN[g]);
        for(const side of sides) {
          const x=START_X+1.065+Math.sin(angle)*.315;
          const mid=z+.64+side*(.64-.315*Math.cos(angle));
          const yaw=side*angle;
          pushRotBox(dyn,x,.521,mid,.052,.718,.615,yaw,0,frame);
          for(let j=0;j<3;j++) pushRotBox(dyn,x,.9+j*.214,mid,.048,.036,.611,yaw,0,rail);
          pushBox(dyn,x+.317*Math.sin(angle),.864,mid-side*.307*Math.cos(angle),.05,.973,.047,rail);
        }
      }
    }

    return {
      sampleHorseOval,
      destroy() {
        if (pattern) gl.deleteTexture(pattern);
        releaseWebGL(gl,[staticVbo,trackIbo,dynVbo,gateVbo,rigVbo,rigIbo,uvVbo],L);
      },
      render(horses, picked, racing, opts = {}) {
        if (!gl || !L) return;
        const sz = syncCanvasSize(canvas);
        if (!sz) return;
        const { w, h, aspect } = sz;

        const gateOpen = opts.gateOpen || 0;
        const flash = opts.goalFlash || 0;
        const clods = opts.clods || [];
        const camMode = opts.camMode || 'auto';
        let top1=horses[0];
        if (!top1) return;
        for (let i=1;i<horses.length;i++) if (horses[i].pos>top1.pos) top1=horses[i];
        const leadP=top1.pos;
        const tNow = performance.now() * 0.001;

        // Smooth camera *offsets*, not world positions. Otherwise faster race
        // speeds leave the lens several lengths behind, especially on bends.
        const p1=sampleHorseOval(Math.max(0,leadP),0);
        const fx=Math.cos(p1.yaw), fz=-Math.sin(p1.yaw);
        const lane=h=>Math.max(-.45,Math.min(7.35,(h.gate-1)*1.28+(h.laneOffset || 0)));
        const leadLane=lane(top1);
        // Give an inside challenger room to enter the frame without
        // eclipsing the leader or cropping its legs under the mobile HUD.
        const insideGap=horses.reduce((gap,h)=>Math.max(gap,leadLane-lane(h)-Math.abs(leadP-h.pos)*2),0);
        const idle=!racing && leadP<.5;
        const aerial=!idle && camMode==='aerial';
        const close=!idle && !aerial && (camMode==='closeup' || leadP>=176 || (leadP>=84 && leadP<=104));
        const narrow=aspect<1.78;
        const ahead=idle ? (narrow?11.6:9.35) : aerial ? -7.5 : close ? 2.05 : leadP<8 ? 6.1 : 4.47;
        const distance=idle ? 4.34 : aerial ? 14.5 : close ? (narrow?6.25:5.88)+.86*insideGap : 7.21+.48*insideGap;
        const altitude=idle ? 2.57 : aerial ? 11.5 : close ? 1.87 : 2.97;
        const targetY=idle ? 1.56 : aerial ? 1.03 : close ? (narrow?1.78:1.48) : (narrow?1.65:1.39);
        const offset=idle ? -3.2 : -leadLane;
        const lens=idle ? (narrow?.519:.476) : aerial ? .66 : close ? .625 : .537;
        const lerp=cam.fov===0 ? 1 : .164;
        cam.x+=(ahead-cam.x)*lerp;
        cam.y+=(altitude-cam.y)*lerp;
        cam.z+=(distance-cam.z)*lerp;
        cam.fov+=(lens-cam.fov)*lerp;
        cam.ly+=(targetY-cam.ly)*lerp;
        cam.lz+=(offset-cam.lz)*lerp;
        const side=cam.z+cam.lz;
        const eye=[p1.x+fx*cam.x+fz*side,cam.y,p1.z+fz*cam.x-fx*side];
        const look=[p1.x+fz*cam.lz,cam.ly,p1.z-fx*cam.lz];
        const proj=mat4Persp(cam.fov,w/Math.max(1,h),.25,220);
        const mvp=mat4Mul(proj,mat4LookAt(eye,look,[0,1,0]));

        gl.viewport(0,0,w,h);
        gl.clearColor(.592+flash*.3,.767+flash*.15,.86,1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(L.prog);
        gl.uniformMatrix4fv(L.uMVP,false,mvp);
        if (L.uEye) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D,pattern);
          gl.uniform1i(L.uPattern,0);
          gl.uniform3fv(L.uEye,eye);
          gl.uniform1f(L.uFlash,flash);
        } else {
          gl.uniform3f(L.uSunDir,.48,.86,-.34);
          gl.uniform3f(L.uSunCol,1,.94,.84);
          gl.uniform3f(L.uFogCol,.67,.78,.86);
          gl.uniform1f(L.uAmbient,.55+flash*.24);
          gl.uniform1f(L.uNeonBoost,.16);
          gl.uniform1f(L.uFogStart,18);
          gl.uniform1f(L.uFogSpan,70);
        }

        drawTrackMesh(mvp);

        // Closed and fully-open gates are stationary for most frames.
        // Only resubmit their fixed geometry when the doors or cart move.
        const shift=leadP>14 ? (leadP-14)*.6 : 0;
        if (leadP<36) {
          if (gatePosition!==shift || gateState!==gateOpen) {
            const gate=[];
            buildGate(gate,shift,gateOpen);
            gateCount=gate.length/10;
            gl.bindBuffer(gl.ARRAY_BUFFER,gateVbo);
            gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(gate),gl.DYNAMIC_DRAW);
            gatePosition=shift;
            gateState=gateOpen;
          }
          bindVbo(gl,L,gateVbo);
          gl.drawArrays(gl.TRIANGLES,0,gateCount);
        }

        const dyn=clodMesh;
        dyn.length=0;
        // The race emits the clods (including their launch and lifetime).
        for (const cl of clods) {
          const r=Math.max(.023,cl.life*.109);
          pushRotBox(dyn,cl.x,cl.y,cl.z,r*1.54,r*.65,r,cl.life*5,cl.y*4,cl.col,0);
        }
        if (dyn.length) {
          gl.bindBuffer(gl.ARRAY_BUFFER,dynVbo);
          gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(dyn),gl.STREAM_DRAW);
          bindVbo(gl,L,dynVbo);
          gl.drawArrays(gl.TRIANGLES,0,dyn.length/10);
        }

        vertexCount=faceCount=0;
        horses.forEach((horse,i) => {
          const pt=sampleHorseOval(Math.max(0,horse.pos),i,horse.laneOffset || 0);
          const projected=projectToScreen(mvp,pt.x,1.32,pt.z,w,h);
          if (!projected) return;
          const pixels=proj[5]*h*.5/projected.d;
          if (projected.x < -pixels*2.9 || projected.x > w+pixels*2.9) return;
          lod=pixels>135 ? 2 : pixels>59 ? 1 : 0;
          const eyeSide=(eye[0]-pt.x)*Math.sin(pt.yaw)+(eye[2]-pt.z)*Math.cos(pt.yaw);
          profile=!idle && !aerial && eyeSide < -.7*projected.d;
          racehorse(horse,pt,i,picked.includes(i),racing,tNow,lod>0);
        });
        gl.bindBuffer(gl.ARRAY_BUFFER,rigVbo);
        gl.bufferData(gl.ARRAY_BUFFER,rig.subarray(0,vertexCount*10),gl.STREAM_DRAW);
        bindVbo(gl,L,rigVbo);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,rigIbo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faces.subarray(0,faceCount),gl.STREAM_DRAW);
        if (uvVbo) {
          gl.bindBuffer(gl.ARRAY_BUFFER,uvVbo);
          gl.bufferData(gl.ARRAY_BUFFER,surfaceUV.subarray(0,vertexCount*2),gl.STREAM_DRAW);
          gl.enableVertexAttribArray(L.aSurface);
          gl.vertexAttribPointer(L.aSurface,2,gl.FLOAT,false,0,0);
        }
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        gl.depthFunc(gl.LEQUAL);
        gl.drawElements(gl.TRIANGLES,faceCount,gl.UNSIGNED_SHORT,0);
        gl.depthFunc(gl.LESS);
        gl.disable(gl.BLEND);
        if (uvVbo) gl.disableVertexAttribArray(L.aSurface);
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

    function overview(replace = false) {
      // A WebGL canvas cannot be switched to 2D even after releasing the context.
      const surface = replace ? canvas.cloneNode(false) : canvas;
      const ctx = surface?.getContext('2d', { alpha: false });
      const stage = canvas?.parentElement;
      const cam = stage?.querySelector('#bCamBtn');
      if (cam) {
        cam.disabled = true;
        cam.textContent = ctx ? '2D全景' : '映像なし';
        cam.setAttribute('aria-label', ctx ? '2D全景。カメラ切り替えは3D表示時のみ利用できます。' : '競艇映像を表示できません。');
      }
      if (!ctx) return { sampleOval, render() {}, destroy() {} };
      if (replace) canvas.replaceWith(surface);
      surface.dataset.boatView = '2d';
      surface.setAttribute('aria-label', '競艇レースの2D全景。艇番号と走行位置を表示します。タイムと順位は映像の下にあります。');
      // The overview stays fixed, including during the start, turn and finish.
      const speedFx = stage?.querySelector('#boatSpeedFx');
      if (speedFx) speedFx.hidden = true;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
      const skill = stage?.querySelector('#boatSkillBanner');
      const mini = stage?.querySelector('#boatMiniMap');
      const backdrop = document.createElement('canvas');
      const bg = backdrop.getContext('2d', { alpha: false });
      const fleet = Array.from({ length: 6 }, () => ({ lx: 0, ly: 0, anchor: -1 }));
      const offsets = [0,-1, 0,1, 1,-1, -1,-1, 1,1, -1,1, 1.8,0, -1.8,0,
        2,-1, -2,-1, 2,1, -2,1, .45,-1.9, -.45,1.9, 2.4,0, -2.4,0];
      const tau = Math.PI * 2;
      const numberColors = ['#fff','#111827','#b93339','#184fc3','#f4cd4a','#087041'];
      let pixelRatio, width, height, cx, cy, sx, sy, safeTop, mapX, mapY, size, radius, idleDrawn, quiet;
      function oval(g, x, y, rx, ry) {
        g.beginPath();
        g.ellipse(x, y, rx, ry, 0, 0, tau);
      }
      function stageArt(w, h) {
        backdrop.width = w;
        backdrop.height = h;
        const cw = surface.clientWidth || w;
        pixelRatio = w / cw;
        width = cw;
        height = h / pixelRatio;
        safeTop = Math.max(42, (cam?.parentElement.offsetTop ?? 6) + (cam?.parentElement.offsetHeight ?? 32) + 4);
        mapX = width - (mini?.offsetWidth || 78) - 8;
        mapY = height - (mini?.offsetHeight || 44) - 9;
        cx = width * .5;
        cy = (safeTop + mapY) * .5;
        sx = (width - 44) / 42;
        sy = Math.max(1.5, Math.min(sx * .78, (mapY - safeTop - 20) / 23));
        size = Math.min(1.6, Math.max(.88, width / 370));
        radius = Math.max(8.5, 8 * size);
        if (!bg) return;
        bg.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        const water = bg.createLinearGradient(0, 0, width * .34, height);
        water.addColorStop(0, '#254956'); water.addColorStop(.35, '#316d7f');
        water.addColorStop(.68, '#185367'); water.addColorStop(1, '#0b3043');
        bg.fillStyle = water; bg.fillRect(0, 0, width, height);
        const light = bg.createRadialGradient(width*.31, cy, 2, width*.31, cy, width*.56);
        light.addColorStop(0, 'rgba(166,228,220,.19)');
        light.addColorStop(1, 'rgba(16,52,67,0)');
        bg.fillStyle = light; bg.fillRect(0, 0, width, height);
        // Quay and terraces. Static, including the reflected bands and ripples.
        const quay = Math.max(14, cy - 14.8 * sy);
        bg.fillStyle = '#263d49'; bg.fillRect(0, 0, width, quay);
        for (let y = quay - 8; y > 8; y -= 6) {
          bg.fillStyle = '#405e6c'; bg.fillRect(0, y, width, 1.3);
          bg.fillStyle = '#2f4c5a'; bg.fillRect(0, y + 2, width, 2);
        }
        bg.fillStyle = '#a5b2ac'; bg.fillRect(0, quay - 1, width, 2);
        bg.fillStyle = '#173944'; bg.fillRect(0, quay + 1, width, 3);
        for (let x = 10; x < width; x += 18) {
          bg.fillStyle = '#122d3a'; bg.fillRect(x, quay - 1, 2, 5);
          bg.fillStyle = 'rgba(189,214,214,.12)'; bg.fillRect(x - 4, quay + 5, 11, 2);
        }
        bg.lineCap = 'round';
        let grain = 32147;
        const texture = () => ((grain = (Math.imul(grain, 1664525) + 1013904223) >>> 0) / 4294967296);
        for (let i = 0; i < 188; i++) {
          const x = texture() * width;
          const y = quay + 6 + texture() * (height - quay - 7);
          const len = (3 + texture()*26) * (.65 + y / height);
          bg.strokeStyle = i % 5 ? 'rgba(184,232,241,.11)' : 'rgba(216,247,238,.21)';
          bg.lineWidth = i % 3 ? .65 : 1;
          bg.beginPath(); bg.moveTo(x, y); bg.quadraticCurveTo(x+len*.46, y-1.3, x+len, y-.25); bg.stroke();
        }
        for (const lane of [-.7, 6.7]) {
          bg.beginPath();
          for (let n = 0; n <= 64; n++) {
            const p = sampleOval(n * 100 / 64, lane);
            if (!n) bg.moveTo(cx + p.x * sx, cy + p.z * sy);
            else bg.lineTo(cx + p.x * sx, cy + p.z * sy);
          }
          bg.strokeStyle = lane < 0 ? '#b2d8d270' : '#b2d8d24a';
          bg.lineWidth = 1; bg.stroke();
        }
        bg.lineWidth = 1.6;
        for (let z = 3.5; z < 13.8; z += .82) {
          bg.strokeStyle = z % 1.64 < .82 ? '#fff9da' : '#dc987f';
          bg.beginPath(); bg.moveTo(cx, cy + z * sy); bg.lineTo(cx, cy + (z + .6) * sy); bg.stroke();
        }
        for (const x of [cx - 12.5 * sx, cx + 12.5 * sx]) {
          oval(bg, x, cy+2, 7*size, 3*size); bg.fillStyle='#0c2c4380'; bg.fill();
          oval(bg, x, cy, 5*size, 4*size); bg.fillStyle='#dc5b27'; bg.fill();
          oval(bg, x-.6*size, cy-1.8*size, 3.5*size, 2.3*size); bg.fillStyle='#fff2d9'; bg.fill();
        }
        bg.font = '600 10px system-ui, sans-serif'; bg.fillStyle='#c4e0e5';
        bg.textAlign='left'; bg.fillText('START / FINISH', 31, height-11);
        bg.strokeStyle='#fff0bc'; bg.lineWidth=1.6;
        bg.beginPath(); bg.moveTo(12, height-14); bg.lineTo(25, height-14); bg.stroke();
      }
      // Project a short wake down the same course as the hull. Use the sprite's
      // stern in screen pixels (the hull is enlarged for this broadcast view).
      // Scratch is shared by the six boats and never becomes simulation state.
      const wash = new Float32Array(11 * 4);
      function wake(bt, i) {
        const power = Math.min(1, Math.max(0, (bt.curSpeed || 0) / 2.12));
        if (power < .035) return;
        const drift = bt.turnDrift || 0, stern = 10.7 * size;
        const length = size * (9 + 34 * power), step = length / 10;
        const rx = 13.6 + i * .85 + drift, rz = 5.6 + i * .85 + drift * .65;
        let progress = bt.progress;
        for (let j = 0; j <= 10; j++) {
          const a = progress * tau / 100, ca = Math.cos(a), sa = Math.sin(a);
          const dx = ca * rx * sx, dy = -sa * rz * sy;
          const scale = Math.max(1, Math.hypot(dx, dy)), tx = dx / scale, ty = dy / scale;
          const k = j * 4;
          wash[k] = cx + sa * rx * sx - tx * stern;
          wash[k+1] = cy + ca * rz * sy - ty * stern + 1.3;
          wash[k+2] = -ty; wash[k+3] = tx;
          progress -= step * 100 / (tau * scale);
        }
        const bend = Math.pow(Math.abs(Math.sin(bt.progress * tau / 100)), 3);
        const flick = bt.progress * 2.8 + i * 1.7;
        // Centre propeller boils break into spaced, progressively finer curls.
        // The continuous foundation starts exactly beneath the outboard.
        ctx.save();
        ctx.beginPath(); ctx.moveTo(wash[0], wash[1]);
        for (let j=1; j<=8; j++) {
          const k=j*4, w=size*(1+j*.22);
          ctx.lineTo(wash[k]+wash[k+2]*w,wash[k+1]+wash[k+3]*w);
        }
        ctx.lineTo(wash[40],wash[41]);
        for (let j=8; j>=0; j--) {
          const k=j*4, w=size*(1+j*.22);
          ctx.lineTo(wash[k]-wash[k+2]*w,wash[k+1]-wash[k+3]*w);
        }
        const foam=ctx.createLinearGradient(wash[0],wash[1],wash[40],wash[41]);
        foam.addColorStop(0,'#e1f3eb'); foam.addColorStop(.5,'#bddee0cb'); foam.addColorStop(1,'#aacdd700');
        ctx.closePath(); ctx.globalAlpha=.26*power; ctx.fillStyle=foam; ctx.fill();
        for (let j=0; j<9; j++) {
          const k=j*4, fade=1-j/10, spread=size*(.65+j*.18);
          const side=.52*Math.sin(flick-j*1.9)*spread;
          const x=wash[k]+wash[k+2]*side, y=wash[k+1]+wash[k+3]*side;
          ctx.strokeStyle=j<3?'#edf8e5':'#c6e5e0';
          ctx.globalAlpha=power*fade*.88;
          ctx.lineWidth=(.65+fade*1.2)*size;
          ctx.beginPath(); ctx.moveTo(x-wash[k+2]*spread,y-wash[k+3]*spread);
          ctx.quadraticCurveTo(x-wash[k+3]*size,y+wash[k+2]*size,
            x+wash[k+2]*spread*.65,y+wash[k+3]*spread*.65); ctx.stroke();
        }
        // The outer chine throws more water as the boat comes around the buoy.
        for (const side of [-1,1]) {
          const out = side > 0 ? bend * power : 0;
          ctx.beginPath();
          for (let j=0; j<=10; j++) {
            const k=j*4, t=j/10, w=side*size*(2.75+t*(4+power*3+out*6));
            const x=wash[k]+wash[k+2]*w, y=wash[k+1]+wash[k+3]*w;
            if (j) ctx.lineTo(x,y); else ctx.moveTo(x,y);
          }
          ctx.globalAlpha=power*(.31+.17*out);
          ctx.strokeStyle=foam; ctx.lineWidth=size*(1.5+.9*out); ctx.stroke();
        }
        ctx.restore();
      }
      function drawHull(p, paint) {
        ctx.save(); ctx.translate(p.x, p.y + 1.3); ctx.rotate(p.yaw); ctx.scale(size, size);
        oval(ctx, -1, 1, 12, 5.5); ctx.fillStyle='#0727378f'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(-9, -4); ctx.lineTo(1.4, -4.1);
        ctx.quadraticCurveTo(8.7, -3.4, 12, -.8); ctx.quadraticCurveTo(7.1, 4.6, .8, 4.7);
        ctx.lineTo(-9, 4.1); ctx.closePath();
        ctx.fillStyle='#f0f4eb'; ctx.fill(); ctx.strokeStyle='#183544'; ctx.lineWidth=1; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-8, -2.8); ctx.lineTo(2, -2.7); ctx.lineTo(9, -.6);
        ctx.lineTo(1.3, 2.8); ctx.lineTo(-8, 2.6); ctx.closePath(); ctx.fillStyle=paint; ctx.fill();
        ctx.fillStyle='#091522'; ctx.fillRect(-11.1, -2.5, 3.4, 4.8);
        ctx.fillStyle='#91a2a5'; ctx.fillRect(-10.9, -2.4, 2.5, 1);
        oval(ctx, -2, 0, 3.4, 2.8); ctx.fillStyle='#273b45'; ctx.fill();
        oval(ctx, -.4, -.45, 2.3, 2.05); ctx.fillStyle='#fbfbef'; ctx.fill();
        ctx.restore();
      }
      function putLabels(boats) {
        const gap = radius * 2 + 1.6;
        for (let i = 0; i < boats.length; i++) {
          const p = fleet[i], sign = p.y > cy ? -1 : 1;
          function place(x, y) {
            if (x < radius+3 || y < safeTop+radius || x > width-radius-3 || y > height-radius-5 ||
              (x+radius+1 > mapX && y+radius+2 > mapY)) return false;
            for (let j = 0; j < boats.length; j++) {
              const t = fleet[j];
              if (Math.abs(x-t.x) < radius+8*size && Math.abs(y-t.y) < radius+5*size) return false;
              if (j < i && (x-t.lx)**2 + (y-t.ly)**2 < gap**2) return false;
            }
            p.lx = x; p.ly = y;
            return true;
          }
          // Keep the last valid placement to avoid numbers hopping at close passes.
          const d = radius + 9;
          let placed = false;
          for (let k = -1; k < offsets.length; k += k < 0 ? 1 : 2) {
            const id = k < 0 ? p.anchor : k;
            if (id < 0 || (k >= 0 && id === p.anchor)) continue;
            if (place(p.x + offsets[id] * d, p.y + offsets[id+1] * d * sign)) {
              p.anchor = id; placed = true; break;
            }
          }
          if (!placed) {
            // A dense pack can run six abreast. Use the spare water around it.
            p.anchor = -1;
            let nearest = Infinity;
            for (let y=safeTop+radius; y<height-radius-21; y+=gap) {
              for (let x=radius+4; x<width-radius; x+=gap) {
                const dist = (x-p.x)**2 + (y-p.y)**2;
                if (dist < nearest && place(x,y)) nearest=dist;
              }
            }
          }
          ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(p.lx,p.ly);
          ctx.strokeStyle = p.picked ? '#ffe387' : '#d6e9ec';
          ctx.lineWidth = p.picked ? 1.4 : .9; ctx.stroke();
        }
        ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.font='800 '+Math.max(13, Math.round(radius*1.37))+'px system-ui, sans-serif';
        for (let i = 0; i < boats.length; i++) {
          const p = fleet[i], bt = boats[i];
          oval(ctx,p.lx,p.ly,radius,radius);
          ctx.fillStyle=numberColors[i]; ctx.fill();
          ctx.strokeStyle=p.picked ? '#ffe387' : '#122d41';
          ctx.lineWidth=p.picked ? 2.2 : 1.35; ctx.stroke();
          ctx.fillStyle=bt.tCol; ctx.fillText(String(bt.lane),p.lx,p.ly+.5);
        }
      }
      return {
        sampleOval,
        destroy() {},
        render(boats, picked, opts = {}) {
          const sz = syncCanvasSize(surface, .6);
          if (!sz || !boats.length) return;
          const resized = backdrop.width !== sz.w || backdrop.height !== sz.h || !size;
          if (resized) stageArt(sz.w, sz.h);
          const still = !!reduced?.matches;
          if (quiet !== still) {
            if (skill) skill.style.transition = skill.style.transform = still ? 'none' : '';
            quiet = still;
          }
          if (!opts.racing && idleDrawn && !resized) return;
          idleDrawn = !opts.racing;
          ctx.setTransform(1,0,0,1,0,0);
          if (bg) ctx.drawImage(backdrop,0,0); else { ctx.fillStyle='#21576a'; ctx.fillRect(0,0,sz.w,sz.h); }
          ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
          ctx.lineCap='round';
          for (let i=0;i<boats.length;i++) {
            const bt=boats[i], p=sampleOval(bt.progress,i,bt.turnDrift || 0), v=fleet[i];
            v.x=cx+p.x*sx; v.y=cy+p.z*sy;
            v.yaw=Math.atan2(-Math.sin(p.yaw)*sy,Math.cos(p.yaw)*sx);
            v.picked=picked.includes(i);
            if (opts.racing && !still) wake(bt,i);
          }
          for (let i=0;i<boats.length;i++) drawHull(fleet[i],boats[i].color);
          putLabels(boats);
        }
      };
    }

    // A single local-space mesh is instanced with six paint schemes. The reflection
    // pass uses the same geometry and poses, downsampled before water refraction.
    if (!gl) return overview();
    const prog = gl.createProgram();
    if (!prog) { releaseWebGL(gl, []); return overview(true); }
    function shader(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(prog, s);
      gl.deleteShader(s);
    }
    shader(gl.VERTEX_SHADER, `
      attribute vec3 aPos, aNorm, aCol;
      attribute float aEmissive;
      uniform mat4 uMVP;
      uniform mat3 uBasis;
      uniform vec3 uCenter, uPaint;
      uniform float uLean, uMirror, uMotor;
      varying vec3 pos, n, albedo;
      varying vec3 marking;
      varying float surface;
      void main() {
        vec3 p = aPos;
        p.z -= uLean * max(0., p.y-.32);
        if (p.x < -.99) p.y += uMotor * smoothstep(.99, 1.11, -p.x);
        pos = uBasis * p + uCenter;
        n = uBasis * aNorm;
        albedo = aCol.x < 0. ? uPaint * (-aCol.x) : aCol;
        // Project continuous race numbers over the vest back and outer runner.
        vec2 label = aEmissive > 2.5
          ? vec2((aPos.x-.238)*sign(aPos.z),.09-aPos.y)/.176
          : vec2(aPos.z,.578-aPos.y)/.171;
        marking = vec3(label,aNorm.x);
        surface = aEmissive;
        gl_Position = uMVP * vec4(pos.x, pos.y * uMirror, pos.z, 1.);
      }`);
    shader(gl.FRAGMENT_SHADER, `
      #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
      #else
      precision mediump float;
      #endif
      uniform sampler2D uNoise, uReflect, uDigits;
      uniform float uLane;
      uniform vec3 uEye;
      uniform vec2 uViewport;
      uniform float uTime, uFlash;
      varying vec3 pos, n, albedo;
      varying vec3 marking;
      varying float surface;
      void main() {
        vec3 v = normalize(uEye-pos);
        vec3 sun = normalize(vec3(.41,.78,.48));
        vec3 color;
        float alpha = 1.;
        if (surface < -2.5) {
          // Floating ribbons carry local foam coordinates in the normal slot.
          float edge = 1. - smoothstep(.28,1.,abs(n.x));
          vec2 st = vec2(n.y*1.5-uTime*.46, n.x*.15);
          float fizz = texture2D(uNoise,st*1.56).r;
          float churn = texture2D(uNoise,st*.12).g*.48 + texture2D(uNoise,st*.5).r*.32 + fizz*.20;
          alpha = n.z * edge * smoothstep(.14,.66,churn+.1-n.y*.26) * (.74+.26*fizz);
          color = mix(vec3(.27,.61,.69),albedo, smoothstep(.31,.72,churn));
        } else if (surface < -1.5) {
          alpha = n.z * (1.-smoothstep(.0,1.,length(n.xy)));
          color = albedo;
        } else if (surface < -.5) {
          vec2 q = pos.xz;
          vec2 swell = texture2D(uNoise, q*vec2(.026,.049) + uTime*vec2(.007,.013)).rg;
          vec2 wind = texture2D(uNoise, vec2(q.x*.067+q.y*.043,q.y*.19) - uTime*vec2(.018,.036)).gb;
          vec2 slope = (swell-.5)*.26 + (wind-.5)*.18;
          vec3 wave = normalize(vec3(slope.x,1.,slope.y));
          float fresnel = pow(1.-clamp(dot(v,wave),0.,1.),3.);
          vec3 deep = mix(vec3(.025,.20,.26),vec3(.085,.46,.52),.47 + .33*sin(q.y*.23+q.x*.12));
          vec3 sky = vec3(.62,.81,.93);
          color = mix(deep,sky,clamp(.20 + fresnel*.72 + slope.y*.67 + slope.x*.43,.02,.94));
          vec4 mirror = texture2D(uReflect,gl_FragCoord.xy/uViewport + slope*vec2(.036,.085));
          color = mix(color,mirror.rgb,mirror.a*(.31+.39*fresnel));
          float sparkle = max(dot(wave,normalize(sun+v)),0.);
          color += vec3(1.,.96,.83) * (.42*pow(sparkle,60.)+.77*pow(sparkle,380.));
        } else {
          vec3 norm = normalize(n);
          float diffuse = max(dot(norm,sun),0.);
          vec3 base = albedo;
          float gloss = surface;
          if(surface > 1.9) {
            gloss = surface > 2.5 ? .83 : .31;
            if(abs(marking.x)<.5 && abs(marking.y)<.5 && (surface>2.5 || marking.z<0.)) {
              vec4 badge = texture2D(uDigits,vec2((marking.x+.5+uLane)/8.,marking.y+.5));
              base = mix(base,badge.rgb,badge.a);
            }
          }
          float rim = pow(1.-clamp(abs(dot(norm,v)),0.,1.),4.);
          float shine = pow(max(dot(norm,normalize(sun+v)),0.),42.);
          color = base * (.55 + norm.y*.10 + diffuse*vec3(.50,.48,.44));
          float horizon = reflect(-v, norm).y;
          float glint = smoothstep(.05,.24,horizon) * (1.-smoothstep(.27,.78,horizon));
          color += max(gloss-.64,0.) * glint * vec3(.28,.35,.42);
          color += .057*max(-norm.y,0.)*vec3(.13,.65,.87);
          color += gloss * (.43*shine + .16*rim) * vec3(.9,.96,1.);
          color = mix(color,vec3(.65,.8,.9),smoothstep(11.,64.,distance(pos,uEye))*.62);
        }
        gl_FragColor = vec4(color + uFlash*vec3(.29,.24,.15),alpha);
      }`);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      releaseWebGL(gl, []);
      return overview(true);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(prog);
    const L = { prog };
    for (const key of ['aPos','aNorm','aCol','aEmissive']) L[key] = gl.getAttribLocation(prog,key);
    for (const key of ['uMVP','uBasis','uCenter','uPaint','uLean','uMirror','uMotor',
      'uEye','uTime','uViewport','uFlash','uNoise','uReflect','uDigits','uLane']) L[key] = gl.getUniformLocation(prog,key);

    function makeTexture(slot, loc, repeat) {
      const tex = gl.createTexture();
      gl.activeTexture(slot);
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.uniform1i(loc,slot-gl.TEXTURE0);
      const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,repeat ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      return tex;
    }
    const noise = makeTexture(gl.TEXTURE0,L.uNoise,true);
    const grain = new Uint8Array(128*128*4);
    // Fixed local sequence: drawing extra frames never consumes a race RNG call.
    for (let k=0, seed=137; k<grain.length; ++k) {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      grain[k] = seed >>> 24;
    }
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,grain);
    gl.generateMipmap(gl.TEXTURE_2D);
    // Local vector glyphs baked at startup, with no external font dependency.
    const digits = makeTexture(gl.TEXTURE2,L.uDigits,true);
    const labels = document.createElement('canvas');
    labels.width=1024; labels.height=128;
    const ctx=labels.getContext('2d');
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.font='bold 104px sans-serif';
    for (let i=0; i<6; ++i) {
      const x=i*128+64;
      ctx.fillStyle='#f8f8ee';
      ctx.beginPath(); ctx.arc(x,64,60,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#132338';
      ctx.fillText(i+1,x,70);
    }
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,labels);
    gl.generateMipmap(gl.TEXTURE_2D);
    const mirror = makeTexture(gl.TEXTURE1,L.uReflect,false);
    let mirrorW=0, mirrorH=0;

    const white=[.97,.97,.93], ink=[.034,.054,.081], gunmetal=[.14,.19,.24];
    const metal=[.57,.65,.68], red=[.95,.13,.08], gold=[1,.76,.08], paint=[-1,0,0];
    const liveries=[white,[.09,.11,.15],red,[.055,.36,.96],gold,[.045,.73,.35]];
    const tau = 2*Math.PI;
    const mesh=[];
    function vertex(p,normal,col,gloss) { mesh.push(...p,...normal,...col,gloss); }
    function polygon(a,b,c,d,normal,col,gloss=.7) {
      for (const p of [a,b,c,a,c,d]) vertex(p,normal,col,gloss);
    }
    // Loft transverse stations (x, bottom, top, half-beam) along the bow.
    // Narrow edge facets on both chines catch highlights even at race distance.
    function shell(stations, offset, colors) {
      let prev;
      stations.forEach(([x,lo,hi,w],index) => {
        const h=hi-lo;
        const ring=[[lo,-.72],[lo,.72],[lo+h*.29,1],[hi-h*.18,1],[hi,.83],[hi,-.83],
          [hi-h*.18,-1],[lo+h*.29,-1]].map(([y,z])=>[x,y,offset+z*w]);
        for (let j=0;j<8;++j) {
          const k=(j+1)%8;
          if (prev) {
            const a=prev[j], b=prev[k], d=ring[j];
            const ny=a[2]-b[2], nz=b[1]-a[1];
            const nx=-(ny*(d[1]-a[1])+nz*(d[2]-a[2]))/(d[0]-a[0]);
            const len=Math.hypot(nx,ny,nz);
            const runner=offset && Math.abs(offset)>.31 && ((j===2 && offset>0) || (j===6 && offset<0));
            polygon(a,b,ring[k],d,[nx/len,ny/len,nz/len],colors[Math.min(j,8-j)],runner ? 3 : .95);
          }
          if (index===0 || index===stations.length-1) {
            const normal=[index===0?-1:1,0,0];
            for(const p of [ring[j],ring[k],[x,(lo+hi)/2,offset]]) vertex(p,normal,colors[2],.65);
          }
        }
        prev=ring;
      });
    }
    // Smooth elliptical sections around Y. Also used for layered fairings,
    // the motor cowling, helmets and tapered floating course markers.
    function revolve(x,z,profile,col,gloss=.7,steps=12) {
      let prev;
      profile.forEach(([y,rx,rz=rx,dx=0],i)=>{
        const above=profile[Math.min(i+1,profile.length-1)], below=profile[Math.max(0,i-1)];
        const slope=(below[1]-above[1])/Math.max(.0001,above[0]-below[0]);
        const next=[];
        for(let j=0;j<=steps;++j) {
          const a=tau*j/steps, c=Math.cos(a), s=Math.sin(a);
          const nz=s*rx/Math.max(.001,rz), size=Math.hypot(c,slope,nz);
          next.push([[x+dx+rx*c,y,z+rz*s],[c/size,slope/size,nz/size]]);
          if(prev && j) for (const [p,n] of [prev[j-1],prev[j],next[j],prev[j-1],next[j],next[j-1]]) vertex(p,n,col,gloss);
        }
        prev=next;
      });
    }
    function strut(a,b,r,col) {
      const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2], len=Math.hypot(x,y,z);
      const width=Math.hypot(x,z);
      const u=width ? [-z/width,0,x/width] : [1,0,0];
      const v=[y*u[2]/len,(z*u[0]-x*u[2])/len,-y*u[0]/len];
      const point=(p,n)=>p.map((e,i)=>e+r*n[i]);
      let last=u;
      for (let j=1;j<=6;j++) {
        const angle=tau*j/6;
        const n=u.map((e,i)=>e*Math.cos(angle)+v[i]*Math.sin(angle));
        polygon(point(a,last),point(a,n),point(b,n),point(b,last),n,col);
        last=n;
      }
    }
    const deck=[ink,gunmetal,white,metal,paint];
    shell([[-.90,-.08,.245,.32],[-.57,-.13,.255,.355],[.16,-.12,.265,.354],
      [.69,-.03,.255,.307],[1.04,.094,.236,.231],[1.30,.197,.233,.075]],0,deck);
    // Split planing runners with a raised inner spray rail and a recessed footwell.
    for(const side of [-1,1]) {
      shell([[-.78,.008,.22,.026],[-.03,-.083,.24,.081],[.56,-.092,.237,.095],
        [.95,.018,.223,.065],[1.15,.142,.212,.021]],side*.322,[ink,metal,paint,white,white]);
      shell([[-.82,.238,.27,.04],[-.37,.24,.327,.063],[.28,.243,.37,.064],
        [.64,.239,.264,.041]],side*.254,[gunmetal,gunmetal,paint,white,paint]);
      strut([-.83,.222,side*.317],[.39,.228,side*.398],.011,ink);
    }
    shell([[-.80,.23,.26,.13],[-.54,.24,.273,.215],[.235,.24,.274,.22]],0,[ink,ink,ink,ink,ink]);
    shell([[.185,.258,.466,.223],[.325,.253,.437,.242],[.63,.248,.35,.204],
      [1.2,.222,.239,.054]],0,[ink,white,paint,metal,paint]);
    shell([[.19,.439,.521,.18],[.29,.422,.5,.192],[.49,.377,.39,.151]],0,
      [gunmetal,ink,gunmetal,metal,ink]);
    // Central white racing flash tapering toward the prow.
    polygon([.43,.413,-.066],[.43,.413,.066],[.69,.345,.053],[.69,.345,-.053],[.25,.96,0],white);
    polygon([.69,.345,-.053],[.69,.345,.053],[1.18,.246,.012],[1.18,.246,-.012],[.2,.98,0],white);
    // Transom, tilt brackets, gear case and multi-piece outboard with heat vents.
    shell([[-.955,.012,.32,.254],[-.886,.002,.311,.281]],0,[ink,metal,gunmetal,metal,metal]);
    for (const s of [-1,1]) {
      strut([-.91,.087,s*.173],[-1.1,.355,s*.095],.031,metal);
      strut([-.89,.235,s*.225],[-1.1,.269,s*.107],.018,ink);
    }
    revolve(-1.074,0,[[-.19,.043,.029,-.055],[.115,.066,.043],[.19,.075,.061],
      [.258,.12,.09],[.31,.105,.093]],gunmetal,.94);
    revolve(-1.08,0,[[.276,.112,.11],[.32,.156,.128],[.347,.163,.13],[.35,.091,.08]],metal,1);
    revolve(-1.08,0,[[.342,.152,.128],[.373,.179,.154],[.512,.18,.154],
      [.553,.15,.13],[.571,.103,.094],[.574,0]],ink,1.35,16);
    for(const [h,c] of [[.392,paint],[.419,metal],[.476,gunmetal],[.493,gunmetal]]) {
      revolve(-1.08,0,[[h,.186,.16],[h+(c===paint ? .023:.009),.186,.16]],c,.8,16);
    }
    // Crouched racer: padded vest, bent sleeves, dark gloves and a wraparound visor.
    revolve(-.38,0,[[.264,.142,.132],[.383,.187,.157],[.454,.144,.149,.043]],ink);
    revolve(-.33,0,[[.369,.143,.153],[.461,.152,.166,.056],[.513,.169,.177,.075],
      [.591,.173,.19,.104],[.647,.158,.186,.141],[.696,.096,.117,.181]],paint,2,16);
    revolve(-.33,0,[[.441,.159,.173,.051],[.479,.169,.182,.061]],ink,.22);
    revolve(-.33,0,[[.461,.165,.178,.056],[.478,.17,.184,.061]],white,.22);
    revolve(-.14,0,[[.64,.12,.128],[.682,.127,.134],[.711,.097,.102]],ink,.41);
    for(const s of [-1,1]) {
      const shoulder=[-.181,.6,.15*s], elbow=[-.119,.419,.218*s], grip=[.129,.433,.133*s];
      revolve(shoulder[0],shoulder[2],[[.548,.054],[.598,.084],[.637,.074],[.668,.041],[.674,0]],paint,.33,10);
      strut(shoulder,elbow,.074,paint);
      strut([-.358,.498,.108*s],[-.238,.659,.124*s],.019,gunmetal);
      strut([-.161,.516,.182*s],[-.156,.493,.19*s],.078,ink);
      strut(elbow,grip,.059,white);
      strut([.052,.43,.159*s],[.082,.431,.149*s],.062,gunmetal);
      revolve(elbow[0],elbow[2],[[.357,.025],[.408,.069],[.455,.067]],paint,.31,8);
      revolve(.128,.133*s,[[.382,.016],[.41,.059],[.476,.044],[.481,0]],ink,.6,8);
      strut(grip,[.212,.422,.051*s],.017,metal);
    }
    revolve(-.081,0,[[.674,.103,.113],[.696,.133,.13],[.762,.148,.139],
      [.828,.153,.147],[.88,.13,.129],[.919,.079,.08],[.933,.046,.044],[.94,0]],white,1.04,20);
    revolve(-.081,0,[[.695,.14,.135],[.734,.154,.145],[.76,.155,.146]],paint,.78,20);
    revolve(-.081,0,[[.741,.156,.148],[.754,.157,.15]],ink,.77,20);
    revolve(-.081,0,[[.817,.157,.151],[.845,.155,.148]],paint,.79,20);
    revolve(-.014,0,[[.718,.079,.1],[.756,.12,.15],[.801,.119,.146],
      [.833,.075,.119]],ink,1.65,16);
    revolve(-.009,0,[[.792,.118,.15],[.806,.114,.148]],[.29,.52,.64],1.2,16);
    const boatCount=mesh.length/10;

    // Reflected details smaller than a texel are omitted. Keeping the same
    // chine, paint, cowling and rider silhouette avoids a second full draw.
    shell([[-.92,-.09,.248,.31],[.24,-.1,.26,.401],[.84,.02,.235,.35],
      [1.28,.19,.225,.071]],0,[ink,gunmetal,paint,white,paint]);
    revolve(-1.08,0,[[.024,.066],[.371,.183],[.533,.163],[.571,0]],ink,.67,7);
    revolve(-.32,0,[[.263,.155],[.527,.18,.18,.079],[.685,.15,.15,.172]],paint,.31,7);
    revolve(-.086,0,[[.676,.107],[.798,.148],[.916,.078],[.942,0]],white,.78,7);
    const standsStart=mesh.length/10;

    // White-capped quay, spectator tiers and clock tower give the water
    // something to reflect at the lower broadcast angles.
    for (const side of [-1,1]) {
      pushBox(mesh,0,.28,side*16,50,.76,.52,gunmetal);
      pushBox(mesh,0,.68,side*16,50,.12,.62,white);
      pushBox(mesh,side*24,.41,0,.64,.94,32,gunmetal);
      pushBox(mesh,side*24,.91,0,.72,.12,32,white);
      for(let x=-22;x<=22;x+=2) pushBox(mesh,x,.4,side*15.71,.16,.66,.09,ink);
    }
    for (let row=0;row<7;row++) {
      pushBox(mesh,0,1+row*.34,-16.72-row*.35,42,.39,.44,row%2 ? [.29,.46,.57]:metal);
    }
    for(let x=-20;x<=20;x+=4) {
      strut([x,1.15,-16.97],[x,4.6,-18.14],.061,white);
      strut([x,3.84,-17.88],[x,4.94,-15.96],.043,metal);
    }
    polygon([-22,4.96,-15.92],[22,4.96,-15.92],[22,4.32,-20],[-22,4.32,-20],
      [0,.98,-.13],white);
    pushBox(mesh,0,4.96,-15.96,44,.21,.15,[.09,.38,.54]);
    pushBox(mesh,0,2.99,-15.49,3.96,4.38,.41,ink);
    const dial=(a,r,z)=>[Math.sin(a)*r,3+Math.cos(a)*r,z];
    for(let j=0;j<48;j++) {
      const a=tau*j/48;
      for(const p of [dial(a,1.81,-15.27),dial(a+tau/48,1.81,-15.27),dial(0,0,-15.27)]) {
        vertex(p,[0,0,1],white,.23);
      }
      if(!(j%4)) strut(dial(a,1.38,-15.24),dial(a,1.7,-15.24),.046,ink);
    }
    const mark=(x,z,r,c)=>{
      revolve(x,z,[[-.074,r*.84],[.06,r],[.15,r*.95],[r*1.22,r*.47]],c,.76,16);
      revolve(x,z,[[r*1.22,r*.47],[r*1.58,r*.302],[r*1.62,0]],white,.8,16);
    };
    for(const x of [-12.5,12.5]) mark(x,0,.73,[1,.31,.045]);
    for(const [x,z1,z2,c] of [[0,3.3,13.8,red],[-7.8,3.6,13,gold],[-14.8,1.8,11,[.06,.66,.91]]]) {
      mark(x,z1,.359,c); mark(x,z2,.359,c);
    }
    for(let j=0;j<26;j++) {
      pushBox(mesh,0,.009,3.47+j*.4,.075,.018,.39,j%2 ? red:white);
    }
    const promenadeStart=mesh.length/10;
    // Walkway outside the retaining wall also fills the far corners of the
    // overhead broadcast, where an unbounded sky would break the shoreline.
    pushBox(mesh,0,-.36,0,94,.41,72,[.44,.51,.51]);
    for(const side of [-1,1]) {
      pushBox(mesh,side*26,.02,0,2.8,.15,34,[.74,.74,.69]);
      pushBox(mesh,0,.02,side*18,50,.14,2.91,[.74,.74,.69]);
      for(let x=-22;x<23;x+=3) pushBox(mesh,x,.102,side*18,.036,.01,2.91,metal);
    }
    const waterStart=mesh.length/10;
    polygon([-25,0,-17],[-25,0,17],[25,0,17],[25,0,-17],[0,1,0],white,-1);
    const clockStart=mesh.length/10;
    strut([0,-.23,0],[0,1.46,0],.064,red);
    const clockCount=mesh.length/10-clockStart;
    const staticVbo=gl.createBuffer(), fxVbo=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,staticVbo);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW);
    mesh.length=0;
    const target=gl.createFramebuffer(), depth=gl.createRenderbuffer();
    function resizeMirror(w,h) {
      const scale=Math.min(.56,400/w,240/h);
      const rw=Math.max(1,Math.round(w*scale)), rh=Math.max(1,Math.round(h*scale));
      if (rw===mirrorW && rh===mirrorH) return;
      mirrorW=rw; mirrorH=rh;
      gl.bindTexture(gl.TEXTURE_2D,mirror);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,rw,rh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mirror,0);
      gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,rw,rh);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    const identity=[1,0,0,0,1,0,0,0,1];
    function basis(yaw,pitch,roll) {
      const c=Math.cos(yaw), s=Math.sin(yaw), u=Math.cos(pitch), v=Math.sin(pitch);
      const a=Math.cos(roll), b=Math.sin(roll);
      return [c*u,v,-s*u, s*b-c*v*a,u*a,c*b+s*v*a, c*v*b+s*a,-u*b,c*a-s*v*b];
    }

    // Dynamic ribbons and spray go into one reusable stream, never back into
    // simulation data. Negative materials are foam (-3), soft contact (-2).
    let fx=new Float32Array(8192*10), size=0;
    function fxPoint(x,y,z,u,v,alpha,col,mat) {
      if (size+10>fx.length) {
        const bigger=new Float32Array(fx.length*2);
        bigger.set(fx); fx=bigger;
      }
      fx[size++]=x; fx[size++]=y; fx[size++]=z;
      fx[size++]=u; fx[size++]=v; fx[size++]=alpha;
      fx[size++]=col[0]; fx[size++]=col[1]; fx[size++]=col[2];
      fx[size++]=mat;
    }
    const froth=[.89,.97,.98], shade=[.006,.064,.09];
    const corners=[[-1,-1],[-1,1],[1,1],[-1,-1],[1,1],[1,-1]];
    // Two cross-sections for each of the three ribbons. Reuse them rather
    // than allocating new vertices and arrays for every segment each frame.
    const rows=Array.from({length:6},()=>Array.from({length:3},()=>new Float32Array(6)));
    const weave=[0,1,4,0,4,3,1,2,5,1,5,4];
    // One reusable prop-wash spine: centre and lateral axis at each water section.
    const segments=17, jet=new Float32Array((segments+1)*5);
    function trail(p,time) {
      const {x,z,yaw,load,turn,i,progress,drift,boost}=p;
      const c=Math.cos(yaw),s=Math.sin(yaw);
      for (const [u,v] of corners) {
        const along=1.53*u-.08, across=v*.63;
        fxPoint(x+c*along+s*across,.012,z-s*along+c*across,u,v,.82,shade,-2);
      }
      if (load<.01) return;
      // Re-sample the course in *arc length*, not equal increments of race
      // progress. Each jet starts at its real attachment point, even in a turn.
      const length=1.18+load*4.8, step=length/segments;
      // Ease in only under power on the bends, never on the run-up.
      const bank=progress>10 ? Math.max(0,Math.min(1,(turn-.32)*2.1,(load-.53)*3.5)):0;
      const sweep=bank*bank*(3-2*bank);
      let at=progress;
      for (let j=0;j<=segments;j++) {
        const t=j/segments, d=t*length;
        const q=sampleOval(at,i,drift), co=Math.cos(q.yaw), si=Math.sin(q.yaw);
        const phase=d*7.9-time*7.4+i*1.7;
        const ripple=Math.sin(phase)*.039+Math.cos(phase*2.4)*.018;
        for (let side=-1;side<=1;side++) {
          const origin=side ? .13 : 1.09;
          const spread=side*(.36+d*(.245+turn*.078*side)+ripple*.66);
          const width=side ? .055+.12*load+.16*t : .11+.174*load+.57*t;
          const crest=side ? .044+.086*turn : .237+.075*turn+.10*sweep;
          const y=.019+load*(crest*Math.sin(Math.min(Math.PI,d*(side ? 2.91:2.91-.72*sweep)))+Math.abs(ripple))*(1-t);
          const alpha=load*(side ? .87:1.22)*(1-t*t);
          const row=rows[side+1+(j%2)*3], old=rows[side+1+(1-j%2)*3];
          const col=boost && !side && d<.7 ? boost:froth;
          for(let u=-1;u<=1;u++) {
            const out=spread+u*width, pt=row[u+1];
            pt[0]=q.x-origin*co+si*out;
            pt[1]=y*(1-.61*Math.abs(u));
            pt[2]=q.z+origin*si+co*out;
            pt[3]=u; pt[4]=t; pt[5]=alpha;
          }
          if (!side && sweep) {
            const k=j*5;
            jet[k]=row[1][0]; jet[k+1]=y; jet[k+2]=row[1][2];
            jet[k+3]=si; jet[k+4]=co;
          }
          if(j) for(const k of weave) {
            const pt=k<3 ? old[k]:row[k-3];
            fxPoint(pt[0],pt[1],pt[2],pt[3],pt[4],pt[5],col,-3);
          }
        }
        const angle=at*tau/100, rx=13.6+.85*i+drift, rz=5.6+.85*i+.65*drift;
        at-=step*100/(tau*Math.hypot(rx*Math.cos(angle),rz*Math.sin(angle)));
      }
      // Carry spray above the curved prop wash, not along an infinite tangent.
      // The race's separate splash simulation and particle lifetimes are unchanged.
      for(let j=0;j<34;j++) {
        const life=(time*(.98+load*.62)+j*.618+i*.37)%1;
        const d=life*(1.1+load*(1.1+.57*Math.sin(j*7.2)));
        const width=life*(.13+.48*load)*Math.sin(j*2.22);
        let px=x-c*(1.11+d)+s*width, pz=z+s*(1.11+d)+c*width;
        let y=.057+load*life*(1-life)*(1.1+.89*Math.cos(j*3.8));
        if (sweep) {
          // Always inside the final section: d < 1.1+1.67*load < length.
          const at=d/step, a=Math.floor(at), k=a*5, f=at-a, g=1-f;
          const si=jet[k+3]*g+jet[k+8]*f, co=jet[k+4]*g+jet[k+9]*f;
          px+=sweep*(jet[k]*g+jet[k+5]*f+si*width*.75-px);
          pz+=sweep*(jet[k+2]*g+jet[k+7]*f+co*width*.75-pz);
          y+=sweep*(jet[k+1]*g+jet[k+6]*f+.04-.45*y);
        }
        droplet(px,y,pz,.046*load*(1-life),c,s);
      }
    }
    function droplet(x,y,z,r,c,s) {
      fxPoint(x,y+r,z,0,1,.82,froth,-2);
      fxPoint(x-r*2*c,y-r,z+r*2*s,-1,-1,.58,froth,-2);
      fxPoint(x+r*c,y-r*.4,z-r*s,1,-1,.91,froth,-2);
    }
    function locator(p,time) {
      const y=1.15+Math.sin(time*3+p.i)*.045;
      for (let j=0;j<4;j++) {
        const color=j%2 ? gold:[1,.94,.46];
        for(const a of [j,j+1]) fxPoint(p.x+.153*Math.cos(a*tau/4+time),y+.19,p.z+.153*Math.sin(a*tau/4+time),0,0,1,color,-2);
        fxPoint(p.x,y,p.z,0,0,1,color,-2);
      }
    }

    const reduceBoatMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    function pose(bt,i,racing,picked,time) {
      const progress=bt.progress, drift=bt.turnDrift || 0;
      const p=sampleOval(progress,i,drift);
      const load=racing ? Math.min(1.16,Math.max(0,(bt.curSpeed ?? 1.9)/2.12)) : 0;
      const turn=Math.pow(p.turnStrength,5)*load;
      const phase=progress*4.6+i*1.3+time*2.5;
      const wave=Math.sin(phase)*.7+Math.cos(phase*1.78)*.3;
      const torque=Math.sin(time*51+i)*.006*load;
      const roll=.28*turn+.022*wave+torque;
      // A finished hull settles off plane as its existing race speed falls.
      // The small trim transient is visual only; the racing line stays untouched.
      const ease=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
      const settling=racing&&bt.finished&&!reduceBoatMotion?.matches ?
        ease((progress-200)/.9)*(1-ease((progress-202.8)/2.2))*Math.max(0,1-load/.95):0;
      const pitch=.055*load+(.012+.024*load)*Math.cos(phase)-.22*settling;
      const matrix=basis(p.yaw,pitch,-roll);
      const y=.009+.046*load+(.008+.019*load)*wave-.026*settling;
      const boost=racing && (bt.yajiBoost>0 ? [1,.46,.12] : bt.skillActive && (picked ? gold:[.23,.91,1]));
      return {...p,i,y,drift,progress,load,turn,torque,matrix,boost,picked};
    }

    function camera(fleet,aspect,mode,racing) {
      // Keep the racing line stable in screen space: follow the selected
      // driver's rear quarter in close-up and the whole field in TV mode.
      const lead=fleet.reduce((a,b)=>a.progress>b.progress?a:b);
      if(mode==='aerial') {
        const d=Math.max(37,53/aspect);
        return [[0,d*.89,d*.46],[0,0,0],.91];
      }
      if(mode==='closeup') {
        const p=fleet.find(q=>q.picked)||lead, c=Math.cos(p.yaw), s=Math.sin(p.yaw);
        const distance=Math.max(1.09,1.36/aspect);
        const offset=canvas.clientWidth<500 ? .24 : -.16;
        const height=canvas.clientWidth<500 ? .695 : .39;
        return [[p.x+(-2.28*c+3.16*s)*distance,2.1*distance,p.z+(2.28*s+3.16*c)*distance],
          [p.x+offset*c,height,p.z-offset*s],.56];
      }
      const x=fleet.reduce((t,p)=>t+p.x,0)/fleet.length;
      const z=fleet.reduce((t,p)=>t+p.z,0)/fleet.length;
      const blend=racing ? Math.min(1,Math.max(0,(lead.progress+7.8)*.125)) : 0;
      const a=-.54 + blend*(Math.atan2(x,z*1.52)+.05);
      const c=Math.cos(a), s=Math.sin(a);
      let distance=9.65;
      for(const p of fleet) {
        const across=(p.x-x)*c-(p.z-z)*s, front=(p.x-x)*s+(p.z-z)*c;
        const near=front*.793;
        distance=Math.max(distance,near+(Math.abs(across)+1.49)/(.32*aspect),
          near+(Math.abs(front)*.61+1.24)/.298);
      }
      return [[x+s*distance*.793,distance*.61,z+c*distance*.793],[x,canvas.clientWidth<500 ? .64 : .33,z],.72];
    }
    let fallback;
    const onContextLost = () => { fallback = overview(true); };
    canvas.addEventListener?.('webglcontextlost', onContextLost, { once: true });
    return {
      sampleOval,
      destroy() {
        canvas.removeEventListener?.('webglcontextlost', onContextLost);
        gl.deleteFramebuffer(target);
        gl.deleteRenderbuffer(depth);
        gl.deleteTexture(mirror);
        gl.deleteTexture(digits);
        gl.deleteTexture(noise);
        releaseWebGL(gl,[staticVbo,fxVbo],L);
      },
      render(boats,picked,opts={}) {
        if (fallback) { fallback.render(boats, picked, opts); return; }
        const sz=syncCanvasSize(canvas);
        if (!sz || !boats.length) return;
        const {w,h,aspect}=sz;
        const time=performance.now()*.001;
        const fleet=boats.map((bt,i)=>pose(bt,i,opts.racing,picked.includes(i),time));
        const [eye,aim,fov]=camera(fleet,aspect,opts.camMode,opts.racing);
        const mvp=mat4Mul(mat4Persp(fov,aspect,.1,130),mat4LookAt(eye,aim,[0,1,0]));
        gl.useProgram(prog);
        gl.uniformMatrix4fv(L.uMVP,false,mvp);
        gl.uniform3fv(L.uEye,eye);
        gl.uniform2f(L.uViewport,w,h);
        gl.uniform1f(L.uTime,time%1000);
        gl.uniform1f(L.uFlash,opts.goalFlash||0);
        bindVbo(gl,L,staticVbo);
        const model=(matrix,x,y,z,lean=0,motor=0)=>{
          gl.uniformMatrix3fv(L.uBasis,false,matrix);
          gl.uniform3f(L.uCenter,x,y,z);
          gl.uniform1f(L.uLean,lean);
          gl.uniform1f(L.uMotor,motor);
        };
        function scene(reflected) {
          gl.uniform1f(L.uMirror,reflected ? -1:1);
          model(identity,0,0,0);
          gl.drawArrays(gl.TRIANGLES,standsStart,(reflected ? promenadeStart:waterStart)-standsStart);
          model(basis(0,-time*1.8,0),0,3,-15.16);
          gl.drawArrays(gl.TRIANGLES,clockStart,clockCount);
          for(const p of fleet) {
            model(p.matrix,p.x,p.y,p.z,.53*p.turn,p.torque);
            gl.uniform3fv(L.uPaint,liveries[p.i%6]);
            gl.uniform1f(L.uLane,p.i%6);
            if(reflected) gl.drawArrays(gl.TRIANGLES,boatCount,standsStart-boatCount);
            else gl.drawArrays(gl.TRIANGLES,0,boatCount);
          }
        }
        resizeMirror(w,h);
        gl.bindFramebuffer(gl.FRAMEBUFFER,target);
        gl.bindTexture(gl.TEXTURE_2D,noise);
        gl.viewport(0,0,mirrorW,mirrorH);
        gl.clearColor(0,0,0,0);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        scene(true);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.bindTexture(gl.TEXTURE_2D,mirror);
        gl.viewport(0,0,w,h);
        gl.clearColor(.67,.83,.9,1);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        scene(false);
        model(identity,0,0,0);
        gl.drawArrays(gl.TRIANGLES,waterStart,6);
        size=0;
        for(const p of fleet) {
          trail(p,time);
          if (p.picked) locator(p,time);
        }
        for(const sp of opts.sprays || []) droplet(sp.x,sp.y*.64,sp.z,sp.life*.072,.8,.6);
        bindVbo(gl,L,fxVbo);
        gl.bufferData(gl.ARRAY_BUFFER,fx.subarray(0,size),gl.DYNAMIC_DRAW);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        gl.drawArrays(gl.TRIANGLES,0,size/10);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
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
  let townPhoto = null;
  function takeTownPhoto() {
    if (!townRenderer || townPhoto) return Promise.resolve(null);
    return new Promise(resolve => {
      const callback = result => { clearTimeout(deadline); resolve(result); };
      const deadline = setTimeout(() => {
        if (townPhoto === callback) townPhoto = null;
        resolve(null);
      }, 2500);
      townPhoto = callback;
    });
  }
  function completeTownPhoto() {
    if (!townPhoto) return;
    const callback = townPhoto;
    townPhoto = null;
    const source = document.getElementById('town3dCanvas');
    try {
      if (!source || source.dataset.townWebgl !== 'active' || source.width < 100) { callback(null); return; }
      const thumb = document.createElement('canvas');
      thumb.width = 320;
      thumb.height = 208;
      const sx=Math.min(source.width, source.height*thumb.width/thumb.height);
      const sy=Math.min(source.height, source.width*thumb.height/thumb.width);
      thumb.getContext('2d').drawImage(source, (source.width-sx)/2, (source.height-sy)/2, sx,sy,0,0,thumb.width,thumb.height);
      callback(thumb.toDataURL('image/jpeg', .68));
    } catch (_) { callback(null); }
  }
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
            completeTownPhoto();
          }
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }
  }

  let homeRaw, homeId, homePoint=null;
  function alternateHome() {
    const core=window.__JUN_CORE;
    if(core?.mode!=='free'||!window.__JUN_HOUSING)return null;
    const save=core.getSave(),raw=save?.rpg?.housing;
    if(raw===homeRaw&&raw?.active===homeId)return homePoint;
    homeRaw=raw; homeId=raw?.active;
    const house=window.__JUN_HOUSING.current(save);
    const point=house?.id&&house.id!=='original'?house.anchor:null;
    homePoint=point&&Number.isFinite(point.x)&&Number.isFinite(point.z)?point:null;
    return homePoint;
  }

  function walkAndEnter(locId, cb) {
    if (!townRenderer) { cb(); return; }
    townRenderer.walkToBuilding(locId, cb);
  }

  // =========================================================
  // Black Rose: offline WebGL gaming table, articulated dealer and real chips.
  // Card projection and the existing game engine remain the source of truth.
  // ==========================================================
  function createPoker3DRenderer(canvas) {
    const gl = acquireWebGL(canvas);
    const L = gl ? createGLProgram(gl) : null;
    const staticBuf = [];

    // Cache the unit sphere topology. Smooth inverse-scaled normals preserve
    // skin/plastic shading without turning every curved item into a flat box.
    function sphere(rings,sides){
      const vertices = [];
      const point=(r,c)=>{
        const elevation=Math.PI*r/rings, azimuth=Math.PI*2*c/sides;
        return [Math.sin(elevation)*Math.sin(azimuth),Math.cos(elevation),Math.sin(elevation)*Math.cos(azimuth)];
      };
      for(let r=0;r<rings;r++)for(let c=0;c<sides;c++){
        const a=point(r,c), b=point(r+1,c), d=point(r,c+1), e=point(r+1,c+1);
        if(r>0)vertices.push(a,b,d);
        if(r<rings-1)vertices.push(b,e,d);
      }
      return vertices;
    }
    const fullSphere=sphere(7,12), detailSphere=sphere(4,8);
    function oval(buf,x,y,z,rx,ry,rz,col,em=0,yaw=0,slant=0) {
      const co=Math.cos(yaw),si=Math.sin(yaw),cb=Math.cos(slant),sb=Math.sin(slant);
      for(const [u,v,w] of Math.max(rx,ry,rz)>=.34?fullSphere:detailSphere){
        const dx=u*rx,dy=v*ry,dz=w*rz;
        const px=dx*cb-dy*sb, py=dx*sb+dy*cb;
        const nx=u/rx,ny=v/ry,nz=w/rz;
        const nx2=nx*cb-ny*sb,ny2=nx*sb+ny*cb;
        const inv=1 / Math.hypot(nx2,ny2,nz);
        buf.push(x+px*co+dz*si,y+py,z-px*si+dz*co,
          (nx2*co+nz*si)*inv,ny2*inv,(-nx2*si+nz*co)*inv,...col,em);
      }
    }
    const chipRings = [[-.069,.392],[-.05,.438],[.045,.438],[.069,.397]];
    const rimColors = [[.27,.13,.08],[.71,.49,.19],[.86,.67,.36],[.37,.23,.09]];
    function chip(buf,x,y,z,spin){
      const n=20;
      const emit=(r,theta,normal,col)=>buf.push(x+r[1]*Math.sin(theta),y+r[0],z+r[1]*Math.cos(theta),
        normal[0],normal[1],normal[2],...col,.025);
      for(let i=0;i<n;i++){
        const t=spin+i*Math.PI*2/n, u=spin+(i+1)*Math.PI*2/n;
        for(let k=0;k<3;k++){
          const a=chipRings[k],b=chipRings[k+1];
          const incline=k===0?-.62:k===2?.65:0;
          const nrm=q=>[Math.sin(q),incline,Math.cos(q)];
          const col=k===1?rimColors[i%4]:rimColors[k];
          emit(a,t,nrm(t),col);emit(a,u,nrm(u),col);emit(b,u,nrm(u),col);
          emit(a,t,nrm(t),col);emit(b,u,nrm(u),col);emit(b,t,nrm(t),col);
        }
        const top=chipRings[3], crown=[.069,.31], nup=[0,1,0];
        emit(top,t,nup,rimColors[2]);emit(top,u,nup,rimColors[2]);emit(crown,u,nup,rimColors[2]);
        emit(top,t,nup,rimColors[2]);emit(crown,u,nup,rimColors[2]);emit(crown,t,nup,rimColors[2]);
        const blank=[.49,.348,.19];
        emit(crown,t,nup,blank);emit(crown,u,nup,blank);emit([.069,0],0,nup,blank);
      }
    }

    // Warm luxury casino floor & dark velvet back wall with golden moldings
    pushBox(staticBuf, 0, -1.4, -1.0, 26, 0.5, 22, [0.10, 0.04, 0.06], 0);
    pushBox(staticBuf, 0,  3.2, -9.2, 26, 9.6, 0.6, [0.14, 0.04, 0.07], 0.04);
    pushBox(staticBuf, 0,  5.6, -8.85, 22, 0.24, 0.14, [0.88, 0.72, 0.22], 0.55);
    pushBox(staticBuf, 0,  2.2, -8.85, 22, 0.16, 0.12, [0.88, 0.72, 0.22], 0.40);
    // Warm overhead casino lamp fixture glow reflections
    pushBox(staticBuf, -5.5, 4.6, -8.7, 1.4, 2.2, 0.15, [0.24, 0.08, 0.12], 0.15);
    pushBox(staticBuf,  5.5, 4.6, -8.7, 1.4, 2.2, 0.15, [0.24, 0.08, 0.12], 0.15);

    for (const x of [-7.8,-4.0,4.0,7.8]) {
      pushBox(staticBuf,x,3.70,-8.805,3.26,3.25,.12,[.095,.023,.043],.012);
      for(const side of [-1,1]){
        pushBox(staticBuf,x+side*1.58,3.7,-8.70,.042,3.19,.032,[.45,.255,.098],.09);
        pushBox(staticBuf,x,3.7+side*1.58,-8.70,3.17,.042,.032,[.45,.255,.098],.09);
      }
    }
    for(const x of [-5.5,5.5]){
      oval(staticBuf,x,4.52,-8.53,.32,.54,.18,[.75,.421,.172],.36);
      oval(staticBuf,x,4.47,-8.42,.201,.367,.091,[.96,.761,.436],.7);
    }
    for(const x of [-6.86,6.86])pushBox(staticBuf,x,.486,.28,.045,.026,8.86,[.56,.346,.13],.08);
    // Emerald Green Felt Tabletop (13.4 x 8.8)
    pushBox(staticBuf, 0, -0.35, 0.3, 13.4, 0.70, 8.8, [0.035, 0.24, 0.143], 0.02);
    // Inner bright felt playing mat & golden betting divider line!
    pushBox(staticBuf, 0, 0.005, 0.35, 11.4, 0.02, 7.1, [0.047, 0.34, 0.218], 0.02);
    pushBox(staticBuf, 0, 0.02,  0.35, 10.6, 0.015, 0.09, [0.92, 0.78, 0.24], 0.45);

    // Subtle Felt Card-Slot Outlines (5 Dealer slots z=-1.65, 5 Player slots z=+2.35)
    for (const rz of [-1.65, 2.35]) {
      for (let i = 0; i < 5; i++) {
        const sx = (i - 2) * 1.92;
        pushBox(staticBuf, sx, 0.015, rz, 1.56, 0.012, 2.18, [0.034, 0.255, 0.159], 0.01);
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
    const chipVbo = gl ? gl.createBuffer() : null;
    let chipKey = '', chipCount = 0;
    function drawStacks(state) {
      const bets = Math.max(0, Math.min(10, (state && state.betCoins) || 1));
      const wins = Math.max(0, Math.min(14, (state && state.winCoins) || 0));
      const key = bets + ':' + wins;
      if (key !== chipKey) {
        const buf = [];
        for(let n=0;n<bets;n++)chip(buf,-5.25+Math.sin(n*1.9)*.05,.12+n*.17,.35,n*.4);
        for(let n=0;n<wins;n++)chip(buf,n<7?-5.25:-4.25,.12+(n%7)*.17,2.55,n*.5);
        gl.bindBuffer(gl.ARRAY_BUFFER,chipVbo);
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(buf),gl.STATIC_DRAW);
        chipCount=buf.length/10;
        chipKey=key;
      }
      if(chipCount){
        bindVbo(gl,L,chipVbo);
        gl.drawArrays(gl.TRIANGLES,0,chipCount);
      }
    }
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
      destroy() { releaseWebGL(gl, [staticVbo, dynVbo, chipVbo], L); },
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

        // Wool jacket, cheeks, jaw, cap and bent, visible arm volumes.
        const wool=[.046,.262,.173], lapel=[.103,.357,.247], ink=[.058,.045,.038];
        const skin=[.80,.585,.432], cheek=[.828,.552,.399], glove=[.77,.776,.738];
        oval(dyn,0,1.14+bob,dz,.98,1.03,.49,wool);
        oval(dyn,0,1.55+bob,dz+.386,.475,.575,.15,[.816,.808,.745]);
        for(const side of [-1,1]){
          pushRot3Box(dyn,side*.42,1.58+bob,dz+.473,.35,.83,.06,side*.15,-side*.25,0,lapel);
          oval(dyn,side*.148,1.85+bob,dz+.56,.18,.072,.044,[.46,.046,.08],.008,0,side*.28);
        }
        oval(dyn,0,1.85+bob,dz+.57,.067,.067,.057,[.40,.058,.094]);
        const headYaw=mood==='deal'?-.22:mood==='think'?Math.sin(tNow*3)*.14:0;
        const headY=2.69+bob-(mood==='lose'?.11:0);
        const cs=Math.cos(headYaw),sn=Math.sin(headYaw);
        function feature(x,y,z,rx,ry,rz,col,em=0,slant=0){
          oval(dyn,x*cs+z*sn,headY+y,dz-x*sn+z*cs,rx,ry,rz,col,em,headYaw,slant);
        }
        feature(0,-.46,0,.22,.38,.22,[.668,.451,.327]);
        feature(0,.02,.006,.52,.663,.435,skin);
        feature(0,-.286,.18,.32,.30,.290,cheek);
        feature(0,.18,-.12,.539,.525,.398,ink);
        for(const side of [-1,1]){
          feature(side*.487,-.035,.01,.107,.162,.106,cheek);
          feature(side*.238,-.098,.348,.182,.141,.080,cheek);
          feature(side*.193,.086,.403,.115,.047,.025,[.87,.817,.731]);
          feature(side*.194+.015,.085,.426,.043,.041,.016,[.112,.129,.117]);
          feature(side*.195,.164,.399,.126,.028,.026,ink,0,-side*.12);
          feature(side*.135,-.233,.428,.169,.056,.048,ink,0,side*.25);
        }
        feature(0,-.037,.414,.083,.168,.104,skin);
        feature(0,-.301,.428,.124,.020,.021,[.359,.17,.147]);
        feature(0,.518,.002,.585,.198,.46,wool);
        feature(0,.426,.099,.592,.087,.448,lapel);
        feature(0,.402,.422,.496,.043,.258,[.099,.185,.139],0);
        feature(0,.494,.414,.074,.064,.026,[.766,.502,.194],.028);
        const reach=mood==='deal'?.44+.43*Math.sin(tNow*9.0):0;
        const lift=mood==='win'?.62+.08*Math.sin(tNow*5):0;
        for(const side of [-1,1]){
          const out=side<0?0:reach;
          oval(dyn,side*.917,1.55+bob+lift*.30,dz+.267+out*.24,.261,.53,.268,wool,0,0,side*.33);
          oval(dyn,side*1.096,1.044+bob+lift*.68,dz+.61+out*.52,.214,.25,.403,wool,0,0,-side*.08);
          oval(dyn,side*1.09,1.035+bob+lift*.72,dz+.829+out*.58,.180,.126,.196,[.815,.811,.749]);
          oval(dyn,side*1.08,1.026+bob+lift*.73,dz+.983+out*.6,.19,.106,.215,glove,0,0,side*.12);
        }

        // 2. 3D Stacked Card Deck in Shoe (x = 5.35, z = -2.2)
        pushBox(dyn, 5.35, 0.42, -2.2, 1.50, 0.54, 2.12, [0.96, 0.95, 0.90], 0.12);
        pushBox(dyn, 5.35, 0.70, -2.2, 1.46, 0.04, 2.08, [0.78, 0.10, 0.18], 0.25);
        pushBox(dyn, 5.35, 0.73, -2.2, 0.85, 0.02, 1.35, [0.98, 0.84, 0.24], 0.45);

        // Table chips only change when the existing UI updates its count.
        drawStacks(state);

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
    getBicycle: () => townRenderer?.bicycle?.snapshot(),
    takeFerryBike: () => townRenderer?.bicycle?.takeFerryBike(),
    takeTownPhoto,
    getTownMap: () => {
      const door=alternateHome();
      return BUILDINGS.map(({id,label,x,z})=>id==='locHome'&&door?{id,label:door.label,x:door.x,z:door.z}:{id,label,x,z});
    },
    walkAndEnter,
    createHorse3DRenderer,
    createBoat3DRenderer,
    createDopaRoyale3DRenderer,
    createPoker3DRenderer,
    BUILDINGS
  };
})();
