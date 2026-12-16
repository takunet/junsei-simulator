/* =========================================================
   JUNCHAN FULL-BODY AVATAR CUSTOMIZATION STUDIO
   10 customizable categories from hairstyle down to sock colors!
   (Over 50,000,000 unique combinations — synced to Title, Town 3D,
    Home, HUD portrait, and saved locally!)
========================================================= */
(() => {
  'use strict';

  const CATALOG = {
    hairStyle: [
      { id: 'messy',  name: 'ボサボサ大学生' },
      { id: 'mash',   name: 'マッシュ' },
      { id: 'center', name: 'センターパート' },
      { id: 'spiky',  name: 'ツンツン短髪' },
      { id: 'long',   name: '引きこもりロン毛' },
      { id: 'buzz',   name: '反省坊主' }
    ],
    hairColor: [
      { id: '#1b1828', name: '黒髪' },
      { id: '#5c3a21', name: '焦げ茶' },
      { id: '#eab308', name: '金髪ヤンチャ' },
      { id: '#cbd5e1', name: '銀髪' },
      { id: '#9f1239', name: 'ワイン赤' },
      { id: '#2563eb', name: 'アッシュ青' },
      { id: '#ec4899', name: 'ドパピンク' }
    ],
    skinColor: [
      { id: '#fde2c4', name: '標準' },
      { id: '#ffedd5', name: '色白(引きこもり)' },
      { id: '#f1c29b', name: '健康肌' },
      { id: '#d89b6a', name: '日焼け' },
      { id: '#b07448', name: '小麦肌' }
    ],
    faceAcc: [
      { id: 'none',   name: 'なし' },
      { id: 'glass',  name: '黒縁メガネ' },
      { id: 'shades', name: '黒サングラス' },
      { id: 'band',   name: '鼻絆創膏' },
      { id: 'bags',   name: '徹夜クマ' },
      { id: 'blush',  name: 'ほお紅' }
    ],
    hat: [
      { id: 'none',    name: 'なし' },
      { id: 'halows',  name: 'ハローズ帽' },
      { id: 'beanie',  name: 'ニット帽' },
      { id: 'cap',     name: 'ストリートCAP' },
      { id: 'hachi',   name: '必勝ハチマキ' },
      { id: 'crown',   name: '成金王冠' }
    ],
    topStyle: [
      { id: 'hoodie',  name: 'ヨレヨレパーカー' },
      { id: 'tee',     name: 'プリントTシャツ' },
      { id: 'apron',   name: 'ハローズ制服エプロン' },
      { id: 'suit',    name: '就活スーツ&ネクタイ' },
      { id: 'sukajan', name: '派手スカジャン' },
      { id: 'knit',    name: 'ゆるニット' }
    ],
    topColor: [
      { id: '#334155', name: 'くすみグレー' },
      { id: '#ef4444', name: '勝負レッド' },
      { id: '#2563eb', name: 'ロイヤルブルー' },
      { id: '#16a34a', name: '若葉色' },
      { id: '#f97316', name: 'ハローズオレンジ' },
      { id: '#7c3aed', name: 'ネオンパープル' },
      { id: '#f8fafc', name: 'クリーン白' }
    ],
    bottomColor: [
      { id: '#1e293b', name: '濃紺デニム' },
      { id: '#475569', name: 'スウェット灰' },
      { id: '#0f172a', name: '黒スキニー' },
      { id: '#a16207', name: 'チノベージュ' },
      { id: '#3f6212', name: 'カーゴ緑' },
      { id: '#7f1d1d', name: 'ボルドー' },
      { id: '#38bdf8', name: '淡色デニム' }
    ],
    sockColor: [
      { id: '#ffffff', name: '白リブ靴下' },
      { id: '#111827', name: '黒ソックス' },
      { id: '#ef4444', name: '赤ライン靴下' },
      { id: '#fde047', name: 'ネオン黄靴下' },
      { id: '#34d399', name: 'ミント靴下' },
      { id: '#c084fc', name: '紫ソックス' },
      { id: 'mismatch', name: '左右ちぐはぐ!' }
    ],
    shoeStyle: [
      { id: 'sneaker', name: 'スニーカー' },
      { id: 'sandal',  name: 'ドンキ便所サンダル' },
      { id: 'loafer',  name: '革靴/ローファー' },
      { id: 'boots',   name: 'ワークブーツ' },
      { id: 'high',    name: 'ハイカット' }
    ],
    shoeColor: [
      { id: '#e11d48', name: 'レッド' },
      { id: '#0f172a', name: 'ブラック' },
      { id: '#f8fafc', name: 'ホワイト' },
      { id: '#eab308', name: 'ゴールド' },
      { id: '#0284c7', name: 'ブルー' },
      { id: '#92400e', name: 'ブラウン' },
      { id: '#22c55e', name: 'ネオン緑' }
    ]
  };

  const DEFAULT_AVATAR = {
    hairStyle: 'messy',
    hairColor: '#1b1828',
    skinColor: '#fde2c4',
    faceAcc: 'bags',
    hat: 'none',
    topStyle: 'hoodie',
    topColor: '#334155',
    bottomColor: '#1e293b',
    sockColor: '#ffffff',
    shoeStyle: 'sneaker',
    shoeColor: '#e11d48'
  };

  const PRESETS = [
    { name: 'いつもの服', data: { ...DEFAULT_AVATAR } },
    { name: 'ハローズ夜勤', data: { hairStyle: 'mash', hairColor: '#1b1828', skinColor: '#fde2c4', faceAcc: 'bags', hat: 'halows', topStyle: 'apron', topColor: '#f97316', bottomColor: '#0f172a', sockColor: '#111827', shoeStyle: 'sneaker', shoeColor: '#0f172a' } },
    { name: '就活スーツ', data: { hairStyle: 'center', hairColor: '#1b1828', skinColor: '#fde2c4', faceAcc: 'glass', hat: 'none', topStyle: 'suit', topColor: '#1e293b', bottomColor: '#0f172a', sockColor: '#111827', shoeStyle: 'loafer', shoeColor: '#0f172a' } },
    { name: '成金パチプロ', data: { hairStyle: 'spiky', hairColor: '#eab308', skinColor: '#f1c29b', faceAcc: 'shades', hat: 'crown', topStyle: 'sukajan', topColor: '#ef4444', bottomColor: '#0f172a', sockColor: '#fde047', shoeStyle: 'high', shoeColor: '#eab308' } },
    { name: '休日の散歩', data: { hairStyle: 'mash', hairColor: '#5c3a21', skinColor: '#ffedd5', faceAcc: 'blush', hat: 'beanie', topStyle: 'knit', topColor: '#16a34a', bottomColor: '#a16207', sockColor: '#34d399', shoeStyle: 'boots', shoeColor: '#92400e' } }
  ];

  function hexToRgb01(hex) {
    if (!hex || hex === 'mismatch' || !hex.startsWith('#')) return [0.95, 0.35, 0.55];
    const h = hex.replace('#', '');
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255
    ];
  }

  function getAvatar(s) {
    if (!s) return { ...DEFAULT_AVATAR };
    if (!s.avatar) s.avatar = { ...DEFAULT_AVATAR };
    return Object.assign({ ...DEFAULT_AVATAR }, s.avatar);
  }

  // Wardrobe uses the same figure as the street, with the original SVG as a fallback.
  function renderFullBodySVG(av, mood = 'normal', width = 120, height = 160, facing = 0, action = 'idle') {
    const preview = window.__JUN_WALKER?.portrait(av, mood, width, height, facing, action);
    if (preview) return preview;
    const a = Object.assign({ ...DEFAULT_AVATAR }, av || {});
    const sockL = a.sockColor === 'mismatch' ? '#ef4444' : a.sockColor;
    const sockR = a.sockColor === 'mismatch' ? '#38bdf8' : a.sockColor;

    // Hair back layer (for long hair)
    const hairBack = a.hairStyle === 'long'
      ? `<path d="M36 42 C32 62 34 86 42 92 L78 92 C86 86 88 62 84 42 Z" fill="${a.hairColor}"/>`
      : '';

    // Hair front layer
    let hairFront = '';
    if (a.hairStyle === 'messy') {
      hairFront = `<path d="M34 50 C34 24 46 18 60 18 C74 18 86 25 86 50 C81 38 74 36 67 41 C60 33 49 35 42 44 Z" fill="${a.hairColor}"/>
        <path d="M44 21 L49 32 M60 18 L63 30 M75 22 L71 32" stroke="#ffffff22" stroke-width="2" stroke-linecap="round"/>`;
    } else if (a.hairStyle === 'mash') {
      hairFront = `<path d="M33 52 C33 22 45 17 60 17 C75 17 87 22 87 52 C80 43 72 41 60 41 C48 41 40 43 33 52 Z" fill="${a.hairColor}"/>`;
    } else if (a.hairStyle === 'center') {
      hairFront = `<path d="M34 52 C34 22 46 17 60 17 C74 17 86 22 86 52 C80 44 72 34 60 28 C48 34 40 44 34 52 Z" fill="${a.hairColor}"/>`;
    } else if (a.hairStyle === 'spiky') {
      hairFront = `<path d="M35 46 L30 28 L44 30 L48 14 L58 26 L68 12 L74 28 L88 24 L84 46 C76 37 44 37 35 46 Z" fill="${a.hairColor}"/>`;
    } else if (a.hairStyle === 'long') {
      hairFront = `<path d="M34 54 C34 22 46 17 60 17 C74 17 86 22 86 54 C80 40 70 36 60 39 C50 36 40 40 34 54 Z" fill="${a.hairColor}"/>`;
    } else { // buzz
      hairFront = `<path d="M36 44 C38 24 47 20 60 20 C73 20 82 24 84 44 C76 34 44 34 36 44 Z" fill="${a.hairColor}" opacity="0.82"/>`;
    }

    // Hat layer
    let hatSvg = '';
    if (a.hat === 'halows') {
      hatSvg = `<path d="M35 34 C37 16 83 16 85 34 Z" fill="#f97316" stroke="#fff" stroke-width="1.5"/>
        <rect x="33" y="30" width="58" height="6" rx="3" fill="#ea580c"/>
        <text x="60" y="27" text-anchor="middle" font-size="8" font-weight="900" fill="#fff">HALOWS</text>`;
    } else if (a.hat === 'beanie') {
      hatSvg = `<path d="M34 36 C36 14 84 14 86 36 Z" fill="#6366f1"/>
        <rect x="33" y="30" width="54" height="8" rx="4" fill="#4f46e5"/>
        <circle cx="60" cy="14" r="5" fill="#c7d2fe"/>`;
    } else if (a.hat === 'cap') {
      hatSvg = `<path d="M35 34 C37 16 83 16 85 34 Z" fill="#111827"/>
        <path d="M33 32 L92 32 L88 37 L33 36 Z" fill="#ef4444"/>`;
    } else if (a.hat === 'hachi') {
      hatSvg = `<rect x="34" y="31" width="52" height="7" rx="3" fill="#fff" stroke="#ef4444" stroke-width="1.2"/>
        <text x="60" y="37" text-anchor="middle" font-size="6.5" font-weight="900" fill="#dc2626">必勝</text>`;
    } else if (a.hat === 'crown') {
      hatSvg = `<path d="M42 26 L46 11 L54 19 L60 8 L66 19 L74 11 L78 26 Z" fill="#facc15" stroke="#b45309" stroke-width="1.8"/>`;
    }

    // Eyes & expression
    let eyes = `<circle cx="49" cy="52" r="3.4" fill="#1e293b"/><circle cx="48" cy="50.8" r="1.1" fill="#fff"/>
                <circle cx="71" cy="52" r="3.4" fill="#1e293b"/><circle cx="70" cy="50.8" r="1.1" fill="#fff"/>`;
    let mouth = `<path d="M54 64 Q60 69 66 64" stroke="#7c2d12" stroke-width="2.3" fill="none" stroke-linecap="round"/>`;
    if (mood === 'dopa') {
      eyes = `<circle cx="49" cy="52" r="5" fill="#fff"/><circle cx="49" cy="52" r="2.6" fill="#ff1e42"/>
              <circle cx="71" cy="52" r="5" fill="#fff"/><circle cx="71" cy="52" r="2.6" fill="#ff1e42"/>`;
      mouth = `<path d="M52 63 Q60 72 68 63" stroke="#991b1b" stroke-width="2.6" fill="#fff" stroke-linecap="round"/>`;
    } else if (mood === 'tired') {
      mouth = `<path d="M54 66 Q60 62 66 66" stroke="#7c2d12" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    }

    // Face accessories
    let accSvg = '';
    if (a.faceAcc === 'glass') {
      accSvg = `<rect x="41" y="46" width="16" height="12" rx="3" fill="rgba(255,255,255,0.18)" stroke="#0f172a" stroke-width="2.2"/>
        <rect x="63" y="46" width="16" height="12" rx="3" fill="rgba(255,255,255,0.18)" stroke="#0f172a" stroke-width="2.2"/>
        <line x1="57" y1="51" x2="63" y2="51" stroke="#0f172a" stroke-width="2.2"/>`;
    } else if (a.faceAcc === 'shades') {
      accSvg = `<rect x="40" y="46" width="18" height="11" rx="3" fill="#09090b" stroke="#facc15" stroke-width="1.5"/>
        <rect x="62" y="46" width="18" height="11" rx="3" fill="#09090b" stroke="#facc15" stroke-width="1.5"/>
        <line x1="58" y1="50" x2="62" y2="50" stroke="#facc15" stroke-width="1.8"/>`;
    } else if (a.faceAcc === 'band') {
      accSvg = `<rect x="54" y="55" width="12" height="4.5" rx="1.5" fill="#fef3c7" stroke="#d97706" stroke-width="0.9"/>`;
    } else if (a.faceAcc === 'bags') {
      accSvg = `<path d="M44 58 Q49 61 54 58" stroke="#64748b" stroke-width="1.5" fill="none"/>
        <path d="M66 58 Q71 61 76 58" stroke="#64748b" stroke-width="1.5" fill="none"/>`;
    } else if (a.faceAcc === 'blush') {
      accSvg = `<ellipse cx="42" cy="59" rx="4.5" ry="2.6" fill="#fb7185" opacity="0.55"/>
        <ellipse cx="78" cy="59" rx="4.5" ry="2.6" fill="#fb7185" opacity="0.55"/>`;
    }

    // Tops detail
    let topDetail = '';
    if (a.topStyle === 'hoodie') {
      topDetail = `<path d="M51 77 L53 92 M69 77 L67 92" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>
        <rect x="47" y="98" width="26" height="11" rx="4" fill="rgba(0,0,0,0.18)"/>`;
    } else if (a.topStyle === 'apron') {
      topDetail = `<rect x="45" y="81" width="30" height="33" rx="3" fill="#ea580c" stroke="#fed7aa" stroke-width="1.4"/>
        <text x="60" y="96" text-anchor="middle" font-size="7" font-weight="900" fill="#fff">HALOWS</text>`;
    } else if (a.topStyle === 'suit') {
      topDetail = `<polygon points="52,76 60,96 68,76" fill="#ffffff"/>
        <polygon points="58,79 62,79 61,96 60,99 59,96" fill="#dc2626"/>`;
    } else if (a.topStyle === 'sukajan') {
      topDetail = `<line x1="60" y1="76" x2="60" y2="112" stroke="#fde047" stroke-width="2"/>
        <path d="M42 84 L48 92 M78 84 L72 92" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>`;
    } else if (a.topStyle === 'tee') {
      topDetail = `<text x="60" y="96" text-anchor="middle" font-size="9" font-weight="900" fill="#fde047">DOPA</text>`;
    } else {
      topDetail = `<path d="M44 90 Q60 96 76 90 M44 100 Q60 106 76 100" stroke="rgba(255,255,255,0.28)" stroke-width="2" fill="none"/>`;
    }

    // Shoes detail
    const shoeDetail = a.shoeStyle === 'sandal'
      ? `<rect x="41" y="143" width="16" height="7" rx="3" fill="${a.shoeColor}"/><rect x="63" y="143" width="16" height="7" rx="3" fill="${a.shoeColor}"/>`
      : a.shoeStyle === 'high' || a.shoeStyle === 'boots'
      ? `<rect x="40" y="136" width="17" height="14" rx="4" fill="${a.shoeColor}" stroke="#fff" stroke-width="1.2"/><rect x="63" y="136" width="17" height="14" rx="4" fill="${a.shoeColor}" stroke="#fff" stroke-width="1.2"/>`
      : `<ellipse cx="48" cy="146" rx="10" ry="5.5" fill="${a.shoeColor}" stroke="#fff" stroke-width="1.2"/><ellipse cx="72" cy="146" rx="10" ry="5.5" fill="${a.shoeColor}" stroke="#fff" stroke-width="1.2"/>`;

    return `
      <svg viewBox="0 0 120 160" width="${width}" height="${height}" aria-hidden="true">
        <ellipse cx="60" cy="152" rx="28" ry="6" fill="rgba(0,0,0,0.38)"/>
        <g transform="translate(15 17) scale(.75 .79)">${hairBack}</g>
        <!-- Arms -->
        <rect x="26" y="80" width="13" height="30" rx="6" fill="${a.topColor}"/>
        <circle cx="32.5" cy="111" r="5.5" fill="${a.skinColor}"/>
        <rect x="81" y="80" width="13" height="30" rx="6" fill="${a.topColor}"/>
        <circle cx="87.5" cy="111" r="5.5" fill="${a.skinColor}"/>
        <!-- Legs / Bottoms -->
        <rect x="42" y="109" width="14" height="22" rx="4" fill="${a.bottomColor}"/>
        <rect x="64" y="109" width="14" height="22" rx="4" fill="${a.bottomColor}"/>
        <!-- Socks! (Clearly visible between pants & shoes!) -->
        <rect x="43" y="129" width="12" height="15" rx="2" fill="${sockL}" stroke="rgba(0,0,0,0.22)" stroke-width="1"/>
        <rect x="65" y="129" width="12" height="15" rx="2" fill="${sockR}" stroke="rgba(0,0,0,0.22)" stroke-width="1"/>
        <line x1="43" y1="133" x2="55" y2="133" stroke="rgba(0,0,0,0.2)" stroke-width="1.5"/>
        <line x1="65" y1="133" x2="77" y2="133" stroke="rgba(0,0,0,0.2)" stroke-width="1.5"/>
        <!-- Shoes -->
        ${shoeDetail}
        <!-- Torso -->
        <rect x="38" y="75" width="44" height="38" rx="12" fill="${a.topColor}" stroke="rgba(255,255,255,0.18)" stroke-width="1.4"/>
        ${topDetail}
        <path d="M38 89L44 106L56 110L40 109ZM82 87L75 104L64 109L79 109Z" fill="#0002"/>
        <path d="M54 68H66V79Q60 85 54 79Z" fill="${a.skinColor}"/>
        <g transform="translate(15 17) scale(.75 .79)">
        <circle cx="60" cy="50" r="25" fill="${a.skinColor}" stroke="rgba(0,0,0,0.15)" stroke-width="1.2"/>
        <path d="M37 42Q36 67 64 74Q84 69 85 48Q81 81 56 74Q35 68 37 42" fill="#4c201d33"/>
        <path d="M43 46L54 47M66 47L77 46" stroke="${a.hairColor}" stroke-width="2" stroke-linecap="round"/>
        <path d="M60 52L58 59L62 59" fill="#6d322b38"/>
        ${eyes}
        ${mouth}
        ${accSvg}
        ${hairFront}
        ${hatSvg}
        </g>
      </svg>
    `;
  }

  // Open Full-Screen Avatar Wardrobe Studio!
  // Studio-only crop of the existing portrait. Keeping the pose and wardrobe
  // renderer unchanged also keeps the portrait cache and saved data unchanged.
  function studioPreview(av,facing,action,framing) {
    const zoom=framing==='face';
    const svg=renderFullBodySVG(av,'normal',276,376,facing,zoom?'idle':action);
    if(!zoom)return svg;
    return svg.replace(/\bviewBox="0 0 (\d+) (\d+)"/, (box,width,height)=>{
      const w=Number(width),h=Number(height);
      if(!w||!h)return box;
      // The fallback SVG starts nearer the crown than the rendered mesh.
      const top=w===120&&h===160?.015:.047;
      return `viewBox="${w*.28} ${h*top} ${w*.44} ${h*.44}"`;
    });
  }

  const STUDIO_PREVIEW_STYLE=`
    .av-stage.av-camera-stage {
      box-sizing:border-box;display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);
      align-items:stretch;gap:10px; width:100%;max-width:920px;margin-inline:auto;
    }
    .av-camera-stage [hidden] {display:none !important}
    .av-camera-stage .av-camera-frame {
      position:relative;overflow:hidden;min-height:218px;border-radius:10px;
      background:radial-gradient(ellipse at 43% 27%,#84978f,#415b62 55%,#182f3a);
      box-shadow:inset 0 0 0 1px #ffffff2f;animation:none;
    }
    .av-camera-stage #avModel {position:absolute;inset:9px 6px 24px;line-height:0}
    .av-camera-stage #avModel>svg {display:block;margin:auto;width:100%;height:100%;max-width:none}
    .av-camera-stage .av-frame-tag {
      position:absolute;bottom:7px;left:8px;padding:2px 5px;border-radius:3px;
      background:#091f29bc;color:#deeee8;font:700 10px/1.45 system-ui
    }
    .av-camera-stage .av-controls {display:grid;gap:8px;min-width:0;align-content:center}
    .av-camera-stage .av-camera-label {
      color:#d0edeb;font:700 11px/1.35 system-ui;min-width:0;
    }
    .av-camera-stage :is(.av-view-modes,.av-view-angles) {
      display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;
    }
    .av-camera-stage .av-view-heading {
      display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:3px;
    }
    .av-camera-stage #avFacing {display:block;color:#f9dc9c}
    .av-camera-stage :is([data-av-frame],[data-av-angle], #avRotateBtn) {
      box-sizing:border-box;min-width:0;min-height:44px;padding:5px 3px;border-radius:7px;
      border:1px solid #496772;background:#17313c;color:#edf6f3;
      font:700 12px/1.25 system-ui;text-align:center;cursor:pointer;
    }
    .av-camera-stage #avRotateBtn {min-width:44px;padding-inline:7px;white-space:nowrap}
    .av-camera-stage :is([data-av-frame],[data-av-angle])[aria-pressed=true] {
      background:#a5e8d5;color:#182e34;border-color:#c6f6e9;
      box-shadow:inset 0 -2px #1b696c52;
    }
    .av-camera-stage :is(button,select):focus-visible {outline:2px solid #ffe4a2;outline-offset:2px}
    .av-camera-stage #avPoseControl {display:grid;gap:3px}
    .av-camera-stage #avPoseSelect {
      width:100%;min-height:44px;padding:3px 6px;border-radius:8px;
      background:#203c46;color:#eefdf4;border:1px solid #8bbbaf;font-size:16px;
    }
    .av-camera-stage #avPoseSelect:disabled {opacity:.65}
    .av-camera-stage #avFaceHint {margin:0;color:#d0edeb;font:500 11px/1.42 system-ui}
    .av-camera-stage #avSaveCloseBtn {grid-column:1/-1;width:100%}
    #avStudioTabs,#avStudioOptions {box-sizing:border-box;width:100%;max-width:920px;margin-inline:auto}
    @media (min-width:700px) {
      .av-stage.av-camera-stage {
        grid-template-columns:minmax(180px,290px) minmax(0,1fr);
        column-gap:24px;padding:14px;
      }
      .av-camera-stage .av-camera-frame {min-height:clamp(270px,39vh,366px);grid-row:1/3}
      .av-camera-stage #avModel {inset:12px 10px 25px}
      .av-camera-stage .av-controls {gap:11px}
      .av-camera-stage .av-view-angles {grid-template-columns:repeat(4,minmax(0,1fr))}
      .av-camera-stage #avSaveCloseBtn {grid-column:2;align-self:end}
    }
  `;

  function openAvatarStudio(onCloseExtra = null, returnHome = null) {
    const core = window.__JUN_CORE;
    const rpg = window.__JUN_RPG;
    if (!core || !rpg) return;
    const s = core.getSave();
    const av = getAvatar(s);
    s.avatar = av;

    const TABS = [
      { key: 'hair', label: '髪と顔' },
      { key: 'hat',  label: '帽子と上着' },
      { key: 'low',  label: 'ボトムと靴' },
      { key: 'pre',  label: 'コーデ集' }
    ];
    let curTab = 'hair', facing = 0, action = 'idle', framing = 'full';
    const directions = ['正面', '右向き', '後ろ姿', '左向き'];
    const poses = [['idle','立つ'],['walk','歩く'],['run','走る'],['sit','座る'],
      ['food','食事'],['phone','スマホを見る'],['rest','横になる']];
    const hasWalker = !!window.__JUN_WALKER?.portrait;
    const preview = () => studioPreview(s.avatar,facing,action,framing);

    rpg.openSubView('順ちゃんの着替え', (body) => {
      const render = (focusSelector) => {
        const curAv = s.avatar;
        const group = (prop, label) => `
          <div class="av-lbl" id="av-${prop}">${label}</div>
          <div role="group" aria-labelledby="av-${prop}" style="display:flex;flex-wrap:wrap;gap:8px">
            ${CATALOG[prop].map(it => {
              const sel = curAv[prop] === it.id;
              const color = it.id === 'mismatch' ? 'linear-gradient(90deg,#ef4444 50%,#38bdf8 50%)'
                : it.id.startsWith('#') ? it.id : '';
              const chip = color ? `<span aria-hidden="true" style="display:inline-block;
                width:16px;height:16px;vertical-align:middle;margin-right:5px;border-radius:50%;
                border:1px solid #ffffff55;background:${color}"></span>` : '';
              return `<button class="av-opt ${sel ? 'sel' : ''}" data-prop="${prop}" data-val="${it.id}"
                aria-pressed="${sel}">${chip}${it.name}</button>`;
            }).join('')}
          </div>`;

        const sections = {
          hair: [['hairStyle','髪型'],['hairColor','髪色'],['skinColor','肌の色'],['faceAcc','顔まわり']],
          hat: [['hat','帽子・かぶりもの'],['topStyle','トップス'],['topColor','トップスの色']],
          low: [['bottomColor','ボトムの色'],['sockColor','靴下の色'],['shoeStyle','靴の種類'],['shoeColor','靴の色']]
        };
        const tabHtml = curTab === 'pre' ? `
            <div class="av-lbl">全身を着替える</div>
            <div class="mg-row2">
              ${PRESETS.map((p, i) => `<button class="mg-btn dark av-preset" data-i="${i}">${p.name}</button>`).join('')}
            </div>
            <button class="mg-btn gold" id="avRandomBtn">おまかせで組み合わせる</button>
          ` : sections[curTab].map(([id,label]) => group(id, label)).join('');

        body.innerHTML = `
          <div class="av-stage av-camera-stage">
            <style>${STUDIO_PREVIEW_STYLE}</style>
            <div class="av-preview-bob av-camera-frame">
              <div id="avModel">${preview()}</div>
              <span id="avFrameTag" class="av-frame-tag" aria-hidden="true">${framing==='face'?'顔アップ · 約2.3倍':'全身'}</span>
            </div>
            <div class="av-controls">
              <div class="av-view-modes" role="group" aria-label="プレビューの拡大">
                ${[['full','全身'],['face','顔アップ']].map(([id,label])=>`<button type="button" data-av-frame="${id}"
                  aria-pressed="${framing===id}" aria-controls="avModel">${label}</button>`).join('')}
              </div>
              <div id="avDirectionControl" ${hasWalker?'':'hidden'}>
                <div class="av-view-heading">
                  <div id="avAngleLabel" class="av-camera-label">向き <span id="avFacing" aria-live="polite">${directions[facing]}</span></div>
                  <button type="button" id="avRotateBtn" aria-label="次の向きに回す" aria-controls="avModel"><span aria-hidden="true">↻</span> 次へ</button>
                </div>
                <div class="av-view-angles" role="group" aria-labelledby="avAngleLabel">
                  ${directions.map((label,i)=>`<button type="button" data-av-angle="${i}" aria-pressed="${facing===i}"
                    aria-label="${label}" aria-controls="avModel">${['正面','右','後ろ','左'][i]}</button>`).join('')}
                </div>
              </div>
              <div id="avPoseControl" ${window.__JUN_WALKER?.drawPosed?'':'hidden'}>
                <label class="av-camera-label" for="avPoseSelect">ポーズ見本</label>
                <select id="avPoseSelect" ${framing==='face'?'disabled':''} aria-describedby="avFaceHint">
                  ${poses.map(([id,label])=>`<option value="${id}" ${id===action?'selected':''}>${label}</option>`).join('')}
                </select>
                <p id="avFaceHint">顔アップは立ち姿で表示します。</p>
              </div>
            </div>
            <button type="button" class="mg-btn green" id="avSaveCloseBtn">この服で決定</button>
          </div>

          <div id="avStudioTabs" class="mg-row4">
            ${TABS.map(t => `<button class="mg-btn ${curTab === t.key ? 'gold' : 'dark'} av-tab" aria-pressed="${curTab === t.key}" data-k="${t.key}" style="padding:7px 2px;font-size:10.5px;">${t.label}</button>`).join('')}
          </div>

          <div id="avStudioOptions" class="mg-card" style="gap:8px;">${tabHtml}</div>
        `;

        const renderPreview = () => {
          body.querySelector('#avModel').innerHTML = preview();
          body.querySelector('#avFacing').textContent = directions[facing];
          body.querySelector('#avFrameTag').textContent = framing==='face'?'顔アップ · 約2.3倍':'全身';
          body.querySelector('#avPoseSelect').disabled = framing==='face';
          body.querySelectorAll('[data-av-frame]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.avFrame===framing)));
          body.querySelectorAll('[data-av-angle]').forEach(b => b.setAttribute('aria-pressed',String(Number(b.dataset.avAngle)===facing)));
        };
        body.querySelector('#avRotateBtn').addEventListener('click', () => {
          facing = (facing + 1) % directions.length;
          renderPreview();
        });
        body.querySelectorAll('[data-av-angle]').forEach(b => b.addEventListener('click', () => {
          facing = Number(b.dataset.avAngle);
          renderPreview();
        }));
        body.querySelectorAll('[data-av-frame]').forEach(b => b.addEventListener('click', () => {
          framing = b.dataset.avFrame;
          renderPreview();
        }));
        body.querySelector('#avPoseSelect').addEventListener('change', e => {
          if(framing==='face')return;
          action = e.target.value;
          renderPreview();
        });
        body.querySelectorAll('.av-tab').forEach(b => b.addEventListener('click', () => {
          curTab = b.dataset.k;
          render('.av-tab[aria-pressed="true"]');
        }));
        body.querySelectorAll('.av-opt').forEach(b => b.addEventListener('click', () => {
          s.avatar[b.dataset.prop] = b.dataset.val;
          core.sfx.init(); core.sfx.chucker();
          core.persist(false);
          if (window.__JUN_RPG) window.__JUN_RPG.renderHub();
          render(`.av-opt[data-prop="${b.dataset.prop}"][aria-pressed="true"]`);
        }));
        body.querySelectorAll('.av-preset').forEach(b => b.addEventListener('click', () => {
          s.avatar = { ...PRESETS[Number(b.dataset.i)].data };
          core.sfx.init(); core.sfx.jackpotFanfare();
          core.persist(true);
          render(`.av-preset[data-i="${b.dataset.i}"]`);
        }));
        const rnd = body.querySelector('#avRandomBtn');
        if (rnd) rnd.addEventListener('click', () => {
          for (const k of Object.keys(CATALOG)) {
            const arr = CATALOG[k];
            s.avatar[k] = arr[Math.floor(Math.random() * arr.length)].id;
          }
          core.sfx.init(); core.sfx.chucker();
          core.persist(true);
          render('#avRandomBtn');
        });
        body.querySelector('#avSaveCloseBtn').addEventListener('click', () => {
          core.persist(true);
          rpg.showToast('コーデを保存しました');
          rpg.closeSubView();
          if (onCloseExtra) onCloseExtra();
        });
        if (focusSelector) body.querySelector(focusSelector)?.focus({ preventScroll: true });
      };
      render();
    }, () => {
      if (onCloseExtra) onCloseExtra();
    }, returnHome ? { returnTo: returnHome, backLabel: '← 自宅へ戻る' } : null);
  }

  window.__JUN_AVATAR = {
    CATALOG,
    DEFAULT_AVATAR,
    getAvatar,
    hexToRgb01,
    renderFullBodySVG,
    openAvatarStudio
  };
})();
