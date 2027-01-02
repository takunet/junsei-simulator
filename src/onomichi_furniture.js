/* Onomichi / used and new furnishings. Original procedural product art.
 * Free-life only. No charge/clock mutation until an in-game action is confirmed. */
(() => {
  'use strict';
  const C=Object.freeze({
    bed:['寝具','横になる'],table:['食卓','食事を取る'],desk:['机','作業面'],sofa:['ソファ','腰掛け'],
    chair:['椅子','腰掛け'],shelf:['棚','本や道具の整理'],chest:['収納','衣類の整理'],appliance:['家電','暮らしの備品'],
    plant:['植物','窓辺を飾る'],lamp:['照明','局所照明'],mat:['敷物','足元の保護']
  });
  // [stable key, name, width, depth, height, yen, finish, secondary, product detail].
  const rows={
    bed:[
      ['igusa','井草の敷布団',.86,1.81,.14,3300,'#9aa589','#e4d9b7','薄手。六畳でも場所を取りにくい。'],
      ['single','桐すのこベッド',.98,1.98,.72,14500,'#97684e','#c7d2bd','すのこ板と低めのヘッドボード。'],
      ['drawer-bed','引き出し付きベッド',1.05,2.04,.84,22900,'#786252','#d2b191','側面に二段収納のある箱形。'],
      ['daybed','窓辺のデイベッド',.93,1.86,.87,23600,'#739187','#eae1cc','三方の手すりでソファにも見える寝台。'],
      ['double','ダブルベッド',1.42,2.07,.92,38400,'#6b5146','#b99b83','広い寝室向け。枕二つと背板。']
    ],
    table:[
      ['chabu','丸いちゃぶ台',.76,.76,.33,2800,'#987055','#c99469','脚を折る丸ちゃぶ台。'],
      ['square','角の座卓',.90,.58,.34,4200,'#5a4943','#967157','脚間の広い低い角卓。'],
      ['drop','壁寄せ食卓',.78,.49,.73,6200,'#b4815b','#e2bd86','短辺が浅く、壁沿いに置きやすい。'],
      ['cafe','喫茶の一本脚卓',.71,.71,.71,10800,'#343e40','#b47451','鋳物の一本脚と厚い円盤天板。'],
      ['family','家族の長食卓',1.51,.77,.74,26700,'#79533f','#bd8762','四辺から使える大きな食卓。']
    ],
    desk:[
      ['writing','勉強机',.99,.52,.75,7200,'#886347','#d6aa76','横長の引き出し一段つき。'],
      ['workbench','木工の作業台',1.28,.61,.89,12400,'#684b43','#b99069','低い貫と傷の入った天板。'],
      ['secretary','蛇腹の文机',.71,.55,1.17,16500,'#634e43','#b69572','本を立てる上棚と曲面の蓋。'],
      ['twin-desk','ふたりの机',1.69,.65,.76,23900,'#8a766d','#d8c2a6','左右別々の道具入れ。']
    ],
    sofa:[
      ['canvas-sofa','帆布の一人掛け',.71,.71,.84,10900,'#5f8581','#ad7856','帆布の一席と外に見える木の枠。'],
      ['vinyl-sofa','緑のビニールソファ',1.19,.70,.83,17800,'#3d6661','#658f7b','拭きやすい表面と細い肘掛け。'],
      ['box-sofa','箱肘の二人掛け',1.47,.79,.79,22800,'#8e665d','#c7a491','広い肘置きと二つの座面。'],
      ['l-sofa','片肘のカウチ',1.71,.94,.76,31800,'#697d85','#a2bbc2','低い脚。片側だけ肘置きがある。'],
      ['bench-sofa','長椅子の三人掛け',1.90,.82,.91,43500,'#71534a','#c99373','厚い三つの座面と背面の横桟。']
    ],
    chair:[
      ['stool','丸スツール',.34,.34,.46,1800,'#795947','#c19772','丸座と三脚。机の下に入りやすい。'],
      ['dining-chair','食堂の木椅子',.43,.45,.81,3500,'#8d6a56','#c39875','背の縦桟が目印。'],
      ['school-chair','古い学校椅子',.45,.48,.78,4200,'#567570','#c4a278','金属フレームに板座。'],
      ['armchair','曲げ木のひじ掛け椅子',.59,.58,.90,11600,'#745648','#b5ab8d','手掛かりのある両肘と曲げ木の背。'],
      ['rocker','海辺のロッキングチェア',.65,.84,.98,18700,'#694f41','#bca28a','湾曲した脚と背の編み目。']
    ],
    shelf:[
      ['open-rack','背板のない小棚',.43,.28,.68,2700,'#ac855f','#dab88c','間仕切りにも使える二段棚。'],
      ['bookcase','古い町の本棚',.66,.32,1.17,8500,'#84624c','#c89b6f','積み重ねた本が見える三段。'],
      ['steel-rack','台所のスチールラック',.70,.39,1.31,10900,'#727f7c','#abb6ae','四本の柱と通気のよい格子棚。'],
      ['cabinet-glass','曇りガラス戸棚',.82,.36,1.49,15400,'#6f7068','#a8c2b7','引き違いのガラス扉と下段棚。'],
      ['record-shelf','レコードの格子棚',1.12,.38,1.13,18600,'#65504a','#975b55','レコードを立てられる四角い仕切り。']
    ],
    chest:[
      ['orange-crate','みかんの木箱',.47,.35,.31,1050,'#b18353','#dbb577','持ち手と隙間のある板組み。'],
      ['low-chest','低い整理たんす',.78,.42,.68,8900,'#82614d','#b68866','上に小物を置ける三段のたんす。'],
      ['lockers','鉄製ロッカー',.59,.43,1.68,14900,'#67807d','#94a4a1','通気口つき、幅を取らない縦長収納。'],
      ['wide-bureau','引き出しの大箪笥',1.18,.49,1.10,24800,'#60443b','#b78755','中央で左右に分かれた六杯。']
    ],
    appliance:[
      ['fridge','二枚扉の冷蔵庫',.55,.60,1.55,28500,'#919b92','#c0c7b9','上冷凍・下冷蔵、扉の取っ手を分離。'],
      ['tv','小型ブラウン管テレビ',.53,.47,.46,6900,'#424b4b','#8ea6a5','丸みのある画面とチャンネルつまみ。'],
      ['stereo','レコードプレーヤー',.55,.40,.24,9800,'#6f5348','#b97854','ターンテーブルとトーンアーム。'],
      ['washer','上開きの洗濯機',.59,.59,.97,23400,'#a1aaa1','#d7d9c2','上に操作台と開閉フタ。'],
      ['oven','つまみのオーブン',.47,.39,.32,11500,'#908377','#baa483','横長の窓とアナログ二連つまみ。']
    ],
    plant:[
      ['lemon','レモンの鉢植え',.33,.31,.62,1700,'#ad774f','#66835c','明るい実と素焼きの鉢。'],
      ['fern','葉の広いシダ',.43,.39,.54,2200,'#87948c','#648c6b','横に張る葉。低い鉢で足元向け。'],
      ['cactus','うちわサボテン',.30,.27,.47,2600,'#be946c','#608465','肉厚な枝と背のある鉢。'],
      ['rubber-plant','ゴムの木',.49,.45,1.23,5900,'#777a68','#31594a','広い葉が縦に伸びる大型鉢。']
    ],
    lamp:[
      ['glass-light','硝子の置きランプ',.30,.28,.43,2800,'#704f44','#fabd76','琥珀のガラスと引き紐。'],
      ['reading-light','読書灯',.27,.26,.54,3700,'#56736f','#f2d59b','首が曲がった手元灯。'],
      ['paper-light','丸い和紙の行灯',.37,.37,.74,5200,'#9e805e','#f5e2b9','薄い和紙を通る柔らかい明かり。'],
      ['tripod-light','三脚のフロア灯',.53,.53,1.49,9600,'#584a43','#e5b383','長い三脚と円すい形の笠。']
    ],
    mat:[
      ['doormat','玄関マット',.55,.39,.035,850,'#8b7662','#bab195','短い毛足と滑り止めの縁。'],
      ['woven-mat','細縞の敷物',.88,.58,.027,2400,'#96785d','#d0bc9e','織り幅に合わせた細い縞。'],
      ['kilim','幾何柄の絨毯',1.19,.82,.045,4200,'#965d4d','#e2bc82','中心に菱形のある平織り。'],
      ['shag','広い毛足のラグ',1.52,1.14,.062,8400,'#618583','#9fb6ae','足元が沈む厚手の毛足。']
    ]
  };
  const products=Object.freeze(Object.entries(rows).flatMap(([shape,items])=>items.map(
    ([id,name,w,d,h,price,finish,secondary,detail],variant)=>Object.freeze({id,name,w,d,h,price,shape,finish,secondary,detail,variant})
  )));
  const byId=new Map(products.map(p=>[p.id,p]));
  const key='furnishingV1', MAX_ITEMS=72, ROOM_ITEMS=32, USED_SLOTS=5;
  const validRoom=/^[a-z][a-z0-9-]{1,32}$/;
  const original={
    roomId:'original',unitsPerMeter:1,bounds:[-1.77,-2.48,1.77,3.76],
    blocked:[[-1.75,-1.63,-.72,.30],[-1.87,.57,-1.28,1.64],[-.14,-.08,1.06,.65],
      [1.20,1.86,1.88,3.61],[-1.83,1.83,-1.27,2.46],[-1.84,2.96,-.81,3.9],
      [-.72,2.92,.47,3.79],[-1.77,-2.48,1.77,-1.82],[-.37,.65,.20,2.93]]
  };
  const yen=n=>'¥'+n.toLocaleString('ja-JP');
  const m=n=>Number(n.toFixed(2)).toString();
  const nint=(x,hi=99999999)=>typeof x==='number'&&Number.isInteger(x)&&x>=0?Math.min(x,hi):0;

  function permitted(core,s){
    return core?.mode==='free'&&s?.gameMode==='free'&&s.rpg&&typeof s.rpg==='object';
  }
  const player=()=>window.__JUN_CORE;
  function rectOK(b){
    return Array.isArray(b)&&b.length===4&&b.every(n=>Number.isFinite(n)&&Math.abs(n)<=48)&&b[2]>b[0]&&b[3]>b[1];
  }
  function layout(s) {
    const l=window.__JUN_HOUSING?.layout?.(s);
    if (!l||typeof l.roomId!=='string'||!validRoom.test(l.roomId)||!rectOK(l.bounds))return original;
    const blocked=Array.isArray(l.blocked)?l.blocked.filter(rectOK).slice(0,80):[];
    return {...l,blocked};
  }
  function point(p) {
    if(!p||typeof p.roomId!=='string'||!validRoom.test(p.roomId)||
      !Number.isFinite(p.x)||!Number.isFinite(p.z)||Math.abs(p.x)>48||Math.abs(p.z)>48||
      !Number.isInteger(p.rot)||p.rot<0||p.rot>3)return null;
    return {roomId:p.roomId,x:Math.round(p.x*100)/100,z:Math.round(p.z*100)/100,rot:p.rot};
  }
  function read(s){
    const raw=s?.rpg?.[key]||{},items=[],seen=new Set();
    let serial=nint(raw.serial,100000000);
    if(Array.isArray(raw.items))for(const i of raw.items.slice(0,MAX_ITEMS)){
      const p=byId.get(i?.id),uid=nint(i?.uid);
      if(!p||!uid||seen.has(uid))continue;
      const used=i.used===true;
      const paid=Math.min(p.price,nint(i.paid,p.price));
      const where=point(i.where), previous=point(i.previous);
      items.push({uid,id:p.id,used,paid,where,previous});
      seen.add(uid);serial=Math.max(serial,uid);
    }
    return {serial,items,usedDay:nint(raw.usedDay,1e6),usedTaken:nint(raw.usedTaken,(1<<USED_SLOTS)-1)};
  }
  const intersect=(a,b,pad=0)=>a[0]<b[2]+pad&&a[2]>b[0]-pad&&a[1]<b[3]+pad&&a[3]>b[1]-pad;
  function footprint(p,{x,z,rot}){
    const w=(rot%2?p.d:p.w)/2,d=(rot%2?p.w:p.d)/2;
    return [x-w,z-d,x+w,z+d];
  }
  function check(l,p,position,list,uid){
    if (!position||position.roomId!==l.roomId) return 'この部屋の位置を指定してください。';
    if(list.filter(i=>i.uid!==uid&&i.where?.roomId===l.roomId).length>=ROOM_ITEMS)return "1部屋に配置できる家具は"+ROOM_ITEMS+"点までです。";
    const a=footprint(p,position),b=l.bounds;
    if(a[0]<b[0]+.02||a[1]<b[1]+.02||a[2]>b[2]-.02||a[3]>b[3]-.02)return '壁・床の外には置けません。';
    if(l.blocked.some(b=>intersect(a,b,.02)))return '固定家具・玄関や通路に重なります。';
    if(list.some(i=>i.uid!==uid&&i.where?.roomId===l.roomId&&intersect(a,footprint(byId.get(i.id),i.where),.028)))return '別の家具に重なります。';
    return '';
  }
  const sceneMemo=new WeakMap();
  const none=Object.freeze([]);
  function scene(s){
    if (!permitted(player(),s)||!s.rpg[key]||typeof s.rpg[key]!=='object')return none;
    const l=layout(s),base=s.rpg[key],cached=sceneMemo.get(s);
    const version=l.roomId+':'+l.bounds.join(',')+':'+l.blocked.join('/');
    if(cached&&cached.base===base&&cached.version===version)return cached.render;
    const d=read(s),accepted=[],render=[];
    for(const i of d.items){
      const p=byId.get(i.id);
      if(i.where?.roomId!==l.roomId||check(l,p,i.where,accepted,i.uid))continue;
      accepted.push(i);
      render.push(Object.freeze({...p,uid:i.uid,condition:i.used?'used':'new',...i.where}));
    }
    const result=Object.freeze(render);sceneMemo.set(s,{base,version,render:result});return result;
  }
  const usedPrice=(p)=>Math.max(100,Math.floor(p.price*.67/50)*50);
  const sellPrice=(i)=>Math.min(Math.floor(byId.get(i.id).price*.46/10)*10,Math.floor(i.paid*.60/10)*10);
  function usedItems(s,d){
    const n=nint(s.day,1e6);
    return Array.from({length:USED_SLOTS},(_,slot)=>({
      slot, product:products[(n*13+slot*9)%products.length],
      taken:d.usedDay===n&&Boolean(d.usedTaken&(1<<slot))
    }));
  }
  async function transact(s,d,walletDelta,description,stillOpen){
    const c=player();
    if(!permitted(c,s)||c.getSave()!==s||c.canReplaceSave?.()===false||
      typeof c.persistHousingReplacement!=='function'||
      !Number.isFinite(s.walletYen)||s.walletYen+walletDelta<0||s.walletYen+walletDelta>1e12)return false;
    const balance=s.walletYen+walletDelta, oldWallet=s.walletYen;
    const day=s.day,slot=s.rpg.timeSlot,stock=s.rpg[key],room=layout(s).roomId;
    const log=['DAY'+day+'　'+description,...(Array.isArray(s.rpg.diary)?s.rpg.diary:[])].slice(0,42);
    const cashLedger=(Array.isArray(s.cashLedger)?s.cashLedger:[]).slice();
    if(walletDelta)cashLedger.push({day,delta:walletDelta,balance});
    const next={...s,walletYen:balance,cashLedger:cashLedger.slice(-24),rpg:{...s.rpg,[key]:d,diary:log}};
    // Reuse the housing desk's proven write-before-adopt path. In-flight
    // cancellation, an unavailable store or a new save must not debit cash
    // while leaving the furnishing in another version of the save.
    const expected=()=>stillOpen()&&c.getSave()===s&&s.walletYen===oldWallet&&s.day===day&&
      s.rpg.timeSlot===slot&&s.rpg[key]===stock&&layout(s).roomId===room;
    try {
      if(await c.persistHousingReplacement(s,next,expected)){
        sceneMemo.delete(s);return true;
      }
    }catch(_){}
    return false;
  }
  function firstSpot(l,p,list,uid){
    const [x0,z0,x1,z1]=l.bounds;
    for(let a=.15;a<1;a+=.09){
      const x=Math.round((x0+(x1-x0)*a)*10)/10;
      for(let b=.12;b<1;b+=.072){
        const z=Math.round((z0+(z1-z0)*b)*10)/10;
        for(const rot of [0,1]){
          const q={roomId:l.roomId,x,z,rot};
          if(!check(l,p,q,list,uid))return q;
        }
      }
    }
    return {roomId:l.roomId,x:Math.round((x0+x1)*5)/10,z:Math.round((z0+z1)*5)/10,rot:0};
  }

  // Small true isometric meshes. Furniture and its parts share the same
  // projection, so hardware, trim, shadows and cushions stay on the model.
  function art(p){
    const {shape,finish:f,secondary:u,variant:k,w,d,h}=p;
    const deep='#2c3b3a',wood='#654b40',ivory='#e7dabe',steel='#b8bebe';
    const scale=Math.min(76/(w*.87+d*.61),55/(h+(w+d)*.3));
    const faces=[];
    const swatch=(color,t)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(color.slice(i,i+2),16)*t))).toString(16).padStart(2,'0')).join('');
    const project=([x,y,z])=>[56+(x*.87-z*.61)*scale,72+(x*.31+z*.36-y)*scale].map(n=>n.toFixed(2)).join(',');
    const face=(v,col,t)=>faces.push([v.reduce((n,[x,y,z])=>n+x*.63+z*.87+y*.15,0)/v.length,v,swatch(col,t)]);
    const box=(x,y,z,a,b,c,col,edge=0)=>{
      if(Math.min(a,b,c)<=0)return;
      const l=x-a/2,r=x+a/2,n=z-c/2,s=z+c/2,t=y+b;
      const e=Math.min(a*.22,c*.25,edge);
      face([[l+e,t,n],[r-e,t,n],[r,t,n+e],[r,t,s-e],[r-e,t,s],[l+e,t,s],[l,t,s-e],[l,t,n+e]],col,1.13);
      face([[r,y,n+e],[r,y,s-e],[r,t,s-e],[r,t,n+e]],col,.72);
      face([[l+e,y,s],[r-e,y,s],[r-e,t,s],[l+e,t,s]],col,.93);
      if(e){
        face([[r-e,y,s],[r,y,s-e],[r,t,s-e],[r-e,t,s]],col,.85);
        face([[l,y,s-e],[l+e,y,s],[l+e,t,s],[l,t,s-e]],col,.99);
      }
    };
    const disk=(x,y,z,rx,rz,th,col)=>{
      const v=new Array(15).fill(0).map((_,i)=>{const a=i*Math.PI*2/15;return [x+Math.cos(a)*rx,y+th,z+Math.sin(a)*rz]});
      for(let i=0;i<v.length;i++){
        const j=(i+1)%v.length,f0=v[i],f1=v[j];
        if((f0[0]+f1[0]-x*2)*.6+(f0[2]+f1[2]-z*2)*.8>0)
          face([[f0[0],y,f0[2]],[f1[0],y,f1[2]],f1,f0],col,.76+.12*i/v.length);
      }
      face(v,col,1.11);
    };
    const legs=(top,col=f,mm=.06)=>{
      for(const x of [-w*.38,w*.38])for(const z of [-d*.37,d*.37])box(x,0,z,mm,top,mm,col,.005);
    };
    const handles=(n,start,step,col=steel)=>{
      for(let i=0;i<n;i++)box(0,start+step*i,d*.506,w*.19,.012,.023,col,.004);
    };
    if(shape==='bed'){
      if(k){legs(h*.19,wood,.052);box(0,h*.16,0,w,h*.27,d,f,.022)}
      box(0,k?h*.43:.02,0,w*.97,k?h*.19:h*.69,d*.97,k?ivory:f,.028);
      box(0,k?h*.615:h*.095,d*.16,w*.984,k?.037:h*.55,d*.641,u,.029);
      box(-w*.22,k?h*.62:h*.71,-d*.35,w*.39,k?.054:.034,d*.175,ivory,.025);
      if(k>=3)box(w*.22,h*.61,-d*.35,w*.39,.058,d*.175,ivory,.026);
      if(k)box(0,h*.29,-d*.483,w,h*.71,.060,f,.011);
      if(k===2){for(const x of [-w*.24,w*.24])box(x,h*.20,d*.50,w*.43,h*.16,.022,u,.004);handles(1,h*.29,.05)}
      if(k===3)box(-w*.47,h*.36,0,.042,h*.39,d*.90,f,.014);
    }else if(shape==='table'||shape==='desk'){
      const top=shape==='desk'&&k===2?h*.62:h*.90;
      if(shape==='table'&&(k===0||k===3)){
        if(k===3){disk(0,.01,0,w*.34,d*.34,.038,deep);disk(0,.037,0,.066,.067,top,deep)}
        else legs(top,f,.046);
        disk(0,top,0,w*.50,d*.50,h-top,u);
      }else{
        legs(top,k===1&&shape==='desk'?wood:f,shape==='table'?.06:.075);
        box(0,top,0,w,shape==='desk'&&k===2?.061:h-top,d,u,.038);
        if(shape==='desk'){
          for(const x of (k===3?[-w*.26,w*.26]:[0])){
            box(x,top*.73,d*.28,w*(k===3?.41:.80),.12,d*.39,f,.012);
            box(x,top*.84,d*.495,w*.12,.013,.025,steel,.004);
          }
          if(k===2){box(0,top,-d*.35,w,h-top,.052,f,.012);box(0,h-.064,-d*.23,w,.064,d*.44,u,.011)}
          if(k===1)box(0,top*.29,0,w*.84,.071,d*.71,wood,.009);
        }
      }
    }else if(shape==='chair'||shape==='sofa'){
      const top=shape==='chair'&&k===0?h*.88:h*.42;
      legs(top,f,shape==='chair'?.039:.057);
      if(shape==='chair'&&k===0)disk(0,top,0,w*.5,d*.5,h-top,u);
      else{
        box(0,top,0,w,h*.13,d,f,.025);
        const seats=shape==='sofa'?(k===4?3:k===0?1:2):1;
        for(let j=0;j<seats;j++)box((j-(seats-1)/2)*w*.88/seats,top+h*.105,d*.12,w*.87/seats,h*.11,d*.72,u,.028);
        if(shape==='chair'&&(k===1||k===3)){
          for(let i=0;i<5;i++)box((i-2)*w*.172,top,-d*.43,.032,h*.48,.04,f,.005);
          box(0,h*.91,-d*.45,w*.91,h*.09,.055,u,.017);
        }else box(0,top,-d*.399,w*.94,h-top,d*.19,f,.032);
        if((shape==='sofa'&&k>0)||k===3||k===4)for(const side of k===3&&shape==='sofa'?[-1]:[-1,1])
          box(side*w*.455,top+h*.09,0,w*.09,h*.17,d*.81,f,.023);
        if(shape==='chair'&&k===4)for(const x of [-w*.38,w*.38])box(x,.012,0,.034,.051,d,f,.015);
      }
    }else if(shape==='shelf'||shape==='chest'){
      const n=shape==='shelf'?(k<1?2:k===4?4:3):(k===0?2:k===2?1:3);
      if(shape==='chest'&&k===2){
        box(0,0,0,w,h,d,f,.026);
        for(const x of [-w*.23,w*.23]){
          box(x,.07,d*.51,w*.43,h*.86,.019,u,.007);
          for(let j=0;j<3;j++)box(x,h*(.73+j*.047),d*.524,w*.19,.009,.008,deep,.001);
        }
        box(0,h*.53,d*.535,.021,.105,.018,deep,.004);
      }else if(shape==='chest'){
        box(0,.008,0,w,h-.008,d,f,.02);
        for(let j=0;j<n;j++){
          const y=h*(j+.14)/n;
          box(0,y,d*.498,w*.94,h*.78/n,.016,u,.007);
          if(k>0)box(0,y+.057,d*.513,w*.18,.013,.021,wood,.004);
        }
      }else{
        for(const x of [-w*.46,w*.46])box(x,0,0,w*.075,h,d,f,.012);
        if(k!==0&&k!==2)box(0,0,-d*.474,w*.93,h,d*.045,f,.008);
        for(let j=0;j<=n;j++){
          const y=j*(h-.036)/n;
          box(0,y,0,w,.037,d,u,.01);
          if(j<n&&k!==2){
            const fold=(k===4?.093:.05);
            for(let i=0;i<(k===0?2:4);i++){
              const colour=[ '#94685c','#788b73','#aa954f','#587d89'][i];
              box(-w*.27+i*(fold+.007),y+.04,-d*.14,fold,Math.max(.04,h*(.40+.11*(i%3))/n),d*.45,colour,.006);
            }
          }
        }
        if(k===3)for(const x of [-w*.24,w*.24])box(x,.15,d*.497,w*.41,h*.73,.015,'#52736e',.006);
      }
    }else if(shape==='appliance'){
      box(0,0,0,w,h,d,f,.046);
      if(k===0){
        box(0,.052,d*.49,w*.91,h*.63,.035,u,.01);box(0,h*.70,d*.49,w*.91,h*.28,.035,u,.01);
        box(-w*.31,h*.58,d*.527,.02,h*.19,.035,steel,.007);
      }else if(k===1||k===4){
        box(-w*.10,h*.17,d*.499,w*.68,h*.67,.036,deep,.022);
        box(-w*.10,h*.22,d*.535,w*.60,h*.54,.018,k===1?'#647f80':'#667372',.022);
        for(let j=0;j<2;j++)box(w*.34,h*(.26+j*.30),d*.513,.04,.046,.029,steel,.009);
      }else if(k===2){
        disk(0,h-.019,0,w*.34,d*.43,.022,deep);disk(0,h+.001,0,w*.119,d*.15,.007,u);
        box(w*.35,h,0,.023,.014,d*.54,steel,.007);
      }else{
        box(0,h-.086,0,w*.82,.067,d*.72,u,.046);
        box(0,h-.035,-d*.35,w*.88,.035,.08,f,.02);
      }
    }else if(shape==='plant'){
      const hp=h*(k===2?.31:.24);
      disk(0,0,0,w*.33,d*.35,hp,f);
      disk(0,hp-.033,0,w*.39,d*.39,.040,swatch(f,1.2));
      disk(0,hp+.006,0,w*.34,d*.34,.012,wood);
      box(0,hp,0,.025,Math.max(.05,h-hp-.055),.025,wood,.008);
      const n=k===1?10:8;
      for(let j=0;j<n;j++){
        const t=(j%4+2)/6,a=j*2.38, y=hp+(h-hp)*t;
        const x=w*Math.sin(a)*.28,z=d*Math.cos(a)*.27;
        disk(x,y,z,w*(k===2?.12:.21),d*(k===2?.14:.16),h*.045,u);
        if(!k&&j%3===0)disk(x,y+h*.04,z,.022,.022,.034,'#e5ba51');
      }
    }else if(shape==='lamp'){
      if(k===3)legs(h*.68,f,.033);
      else {disk(0,0,0,w*.34,d*.35,.027,f);disk(0,.028,0,.019,.019,h*.73,f)}
      if(k===2)disk(0,h*.52,0,w*.46,d*.46,h*.43,u);
      else{
        disk(k===1?w*.14:0,h*.69,0,w*.44,d*.42,.024,u);
        disk(k===1?w*.14:0,h*.72,0,w*.32,d*.32,h*.22,u);
        disk(k===1?w*.14:0,h*.94,0,w*.23,d*.24,.020,ivory);
      }
    }else{
      box(0,0,0,w,h,d,f,.021);
      for(let j=1;j<=6;j++)box(0,h+.001,(j-3.5)*d*.123,w*(k===2?(.33+.14*Math.abs(j-3.5)):.84),.004,d*(k===3?.05:.022),u,.003);
    }
    faces.sort((a,b)=>a[0]-b[0]);
    const picture=faces.map(([,verts,colour])=>'<polygon points="'+verts.map(project).join(' ')+'" fill="'+colour+'"/>').join('');
    return `<svg aria-hidden="true" viewBox="0 0 112 95" class="furn-art">
      <ellipse cx="56" cy="73" rx="${(w*.44+d*.33)*scale+5}" ry="${(w+d)*.115*scale+4}" fill="#07100c" opacity=".26"/>${picture}</svg>`;
  }

  function open(initial='shop') {
    const c=player(),hub=window.__JUN_RPG,s0=c?.getSave?.();
    if(!permitted(c,s0)||typeof hub?.openSubView!=='function')return false;
    const tabs={shop:'家具店',used:'中古店',layout:'配置する'};
    let mode=Object.hasOwn(tabs,initial)?initial:'shop';
    let active=true,busy=false,pick=0,draft=null,pending=null,filter='',group='',page=0,status='';
    let body, refresh;
    const cue=f=>hub.showToast?.(f);
    const setStatus=(str)=>{
      status=str;
      const el=body?.querySelector('#furn-status');if(el)el.textContent=str;
    };
    const go=(next)=>{
      if(!Object.hasOwn(tabs,next))return;
      mode=next;pending=null;draft=null;status='';page=0;paint('#furn-tab-'+next);
    };
    const options=()=>Object.entries(C).map(([id,[label]])=>'<option value="'+id+'">'+label+'</option>').join('');
    function get(){const s=c.getSave();return {s,d:read(s),l:layout(s)}}
    function card(p,deal){
      const used=deal!==null,k=used?usedPrice(p):p.price;
      const action=used?'data-furn-used="'+deal.slot+'"':'data-furn-buy="'+p.id+'"';
      const marker=used?(deal.taken?'売約済み':'中古・当日分'):'新品';
      return `<article class="furn-card">
        ${art(p)}<div class="furn-card-copy"><small>${C[p.shape][0]}　/　${marker}</small>
        <h3>${p.name}</h3><p>${p.detail}</p><small>幅 ${m(p.w)} × 奥行 ${m(p.d)} × 高さ ${m(p.h)} m</small></div>
        <button type="button" ${action} ${used&&deal.taken?'disabled':''}
          aria-label="${p.name}を${yen(k)}で購入の確認">${used&&deal.taken?'売約済み':yen(k)+' ・ 確認へ'}</button>
      </article>`;
    }
    function catalog(){
      const board=body.querySelector('#furn-catalog');
      if(!board)return;
      const text=filter.trim().toLocaleLowerCase('ja-JP');
      const display=products.filter(p=>(!group||p.shape===group)&&(!text||(p.name+' '+C[p.shape][0]+' '+p.detail).toLocaleLowerCase('ja-JP').includes(text)));
      const per=12, last=Math.max(0,Math.ceil(display.length/per)-1);page=Math.min(last,Math.max(0,page));
      board.innerHTML=(display.length?'<div class="furn-grid">'+display.slice(page*per,page*per+per).map(p=>card(p,null)).join('')+'</div>':'<p>その条件の家具はありません。</p>')+
        '<div class="furn-pager"><button type="button" id="furn-prev" '+(!page?'disabled':'')+'>前</button><span>'+
        (display.length? (page*per+1)+'–'+Math.min((page+1)*per,display.length)+' / '+display.length+' 件':'0 件')+
        '</span><button type="button" id="furn-next" '+(page>=last?'disabled':'')+'>次</button></div>';
    }
    async function saveChange(s,d,delta,description){
      busy=true;setStatus('保存を確認しています…');paint();
      const result=await transact(s,d,delta,description,()=>active);
      busy=false;
      return result;
    }
    async function recheck(q){
      if(!q||busy)return;
      const {s,d}=get();
      if(!permitted(c,s)||s!==q.save||q.snapshot!==s.rpg[key]||q.balance!==s.walletYen||q.day!==s.day){
        pending=null;setStatus('所持品か残高が変わりました。もう一度確認してください。');paint();return;
      }
      if(q.sell){
        const item=d.items.find(i=>i.uid===q.uid);
        if(!item||item.where||sellPrice(item)!==q.price||q.price<=0){pending=null;setStatus('収納中の家具だけ売れます。');paint();return}
        d.items=d.items.filter(i=>i.uid!==q.uid);
        pending=null;
        const sold=await saveChange(s,d,q.price,q.product.name+'を中古店で売却：'+yen(q.price));
        if(!active)return;
        if(sold){
          pick=0;refresh();setStatus(q.product.name+'を売却しました。'+yen(q.price)+'を受け取りました。');
        }else setStatus(player()?.saveNeedsReload?.()?'保存結果を確認できません。再読み込みして家具と財布を確認してください。':'保存できませんでした。家具と財布は変更していません。');
        paint('#furn-tab-used');return;
      }
      if(q.price>s.walletYen||d.items.length>=MAX_ITEMS||d.serial>=99999998){
        pending=null;setStatus('残高不足、または収納の上限です。');paint();return;
      }
      if(q.slot!==null) {
        const live=usedItems(s,d).find(x=>x.slot===q.slot);
        if(!live||live.taken||live.product.id!==q.product.id||usedPrice(live.product)!==q.price){
          pending=null;setStatus('中古品の在庫が変わりました。');paint();return;
        }
        if(d.usedDay!==s.day){d.usedDay=s.day;d.usedTaken=0;}
        d.usedTaken|=1<<q.slot;
      }
      pick=++d.serial;
      d.items.push({uid:pick,id:q.product.id,used:q.slot!==null,paid:q.price,where:null,previous:null});
      pending=null;
      const bought=await saveChange(s,d,-q.price,q.product.name+'を購入：'+yen(q.price)+'（収納へ）');
      if(!active)return;
      if(bought){
        refresh();setStatus(q.product.name+'を収納に入れました。配置画面から取り出せます。');cue('家具を購入しました');
      }else setStatus(player()?.saveNeedsReload?.()?'保存結果を確認できません。再読み込みして家具と財布を確認してください。':'保存できませんでした。家具と財布は変更していません。');
      paint('#furn-tab-layout');
    }
    function quote(product,slot=null,sell=false,uid=0){
      const {s,d}=get();
      const item=sell&&d.items.find(i=>i.uid===uid);
      if(!product||sell&&(!item||item.where))return;
      pending={product,slot,sell,uid,price:sell?sellPrice(item):slot===null?product.price:usedPrice(product),
        save:s,snapshot:s.rpg[key],balance:s.walletYen,day:s.day};
      paint('#furn-quote');
    }
    function plan(l,d,item){
      const [x0,z0,x1,z1]=l.bounds,dx=x1-x0,dz=z1-z0;
      const factor=Math.min(267/dx,236/dz);
      const ox=(294-dx*factor)/2-x0*factor,oz=(257-dz*factor)/2-z0*factor;
      const r=(b,attrs)=>`<rect x="${b[0]}" y="${b[1]}" width="${b[2]-b[0]}" height="${b[3]-b[1]}" ${attrs}/>`;
      const ax=(p)=>p*factor+ox, az=p=>p*factor+oz;
      const b=[
        `<defs><pattern id="furn-grid-lines" x="${ox}" y="${oz}" width="${factor*.5}" height="${factor*.5}" patternUnits="userSpaceOnUse">
          <path d="M${factor*.5} 0H0V${factor*.5}" fill="none" stroke="#5b6859" stroke-width=".43" opacity=".67"/></pattern>
          <pattern id="furn-aisle" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5L5 0" stroke="#a7b6ab" stroke-width="1" opacity=".35"/></pattern></defs>`,
        r([ax(x0),az(z0),ax(x1),az(z1)],'fill="#243832" stroke="#c9bd96" stroke-width="2"'),
        r([ax(x0),az(z0),ax(x1),az(z1)],'fill="url(#furn-grid-lines)"')
      ];
      l.blocked.forEach(g=>{
        const q=[Math.max(x0,g[0]),Math.max(z0,g[1]),Math.min(x1,g[2]),Math.min(z1,g[3])];
        if(q[2]>q[0]&&q[3]>q[1])b.push(r([ax(q[0]),az(q[1]),ax(q[2]),az(q[3])],'fill="url(#furn-aisle)" stroke="#777f72" stroke-width=".55"'));
      });
      const drawItem=(p,q,colour,stroke,attr='')=>{
        const [xl,zt,xr,zb]=footprint(p,q);
        b.push(r([ax(xl),az(zt),ax(xr),az(zb)],`fill="${colour}" stroke="${stroke}" stroke-width="1.2" rx="2" ${attr}`));
        const dir=[[0,1],[-1,0],[0,-1],[1,0]][q.rot],x=ax(q.x),z=az(q.z);
        b.push(`<path fill="none" stroke="${stroke}" stroke-width="1.35" d="M${x} ${z}l${dir[0]*factor*.13} ${dir[1]*factor*.13}"/>`);
      };
      for(const i of d.items)if(i.where?.roomId===l.roomId&&!(draft&&i.uid===pick)){
        const p=byId.get(i.id);
        drawItem(p,i.where,p.finish,i.uid===pick?'#fff2bb':'#e3ceaa','data-plan-item="'+i.uid+'"');
      }
      if(item&&draft){
        const p=byId.get(item.id),problem=check(l,p,draft,d.items,item.uid);
        drawItem(p,draft,problem?'#7e3e39':'#457d68',problem?'#ffb4a5':'#cef0bf','stroke-dasharray="3 1.5"');
      }
      return `<svg id="furn-plan" tabindex="0" viewBox="0 0 294 257" role="img" aria-label="家具配置図。位置をタップ、または矢印キーで移動。斜線は通路・固定物。">
        ${b.join('')}</svg>`;
    }
    function layoutPane(s,d,l){
      const item=d.items.find(i=>i.uid===pick), p=byId.get(item?.id), where=item?.where;
      const here=where?.roomId===l.roomId, wrong=where&&!here;
      const problem=draft&&p?check(l,p,draft,d.items,pick):'';
      const undo=item?.previous?.roomId===l.roomId;
      return `<section class="furn-arrange">
        <div><p class="furn-legend">現在の間取り　${m(l.bounds[2]-l.bounds[0])}m × ${m(l.bounds[3]-l.bounds[1])}m<br>斜線＝固定物・通路　｜　破線＝プレビュー<br>配置中 ${d.items.filter(i=>i.where?.roomId===l.roomId).length}/${ROOM_ITEMS} 点</p>
          ${plan(l,d,item)}</div>
        <div>
          <h3>所持品　${d.items.length}/${MAX_ITEMS}</h3>
          ${d.items.length?'<div class="furn-stock">'+d.items.map(i=>`<button type="button" data-furn-item="${i.uid}" aria-pressed="${pick===i.uid}">${byId.get(i.id).name}<small>${i.where?(i.where.roomId===l.roomId?'配置中':'別の住居'):'収納中'}${i.used?'・中古':''}</small></button>`).join('')+'</div>':'<p>家具店で購入したものがここに並びます。</p>'}
          ${item?`<div class="furn-selected">${art(p)}<div><b>${p.name}</b><p>${C[p.shape][1]}　｜　幅 ${m(p.w)} × 奥行 ${m(p.d)}m</p></div></div>
          ${draft?`<p id="furn-fit" aria-live="polite">${problem||('配置できます　\u00b7　向き '+(draft.rot*90)+'°')}</p>
          <div class="furn-controls">
            ${[['n','↑ 奥へ'],['w','← 左へ'],['s','↓ 手前へ'],['e','→ 右へ']].map(([k,x])=>`<button type="button" data-furn-nudge="${k}">${x}</button>`).join('')}
            <button type="button" id="furn-turn">90° 回す</button><button type="button" id="furn-place" ${problem?'disabled':''}>配置を保存</button>
            <button type="button" id="furn-discard">取り消す</button></div>`:`<div class="furn-controls">
              <button type="button" id="furn-edit" ${wrong?'disabled':''}>${here?'移動を試す':'配置を試す'}</button>
              ${where?'<button type="button" id="furn-store">'+(wrong?'別の住居から収納':'収納に戻す')+'</button>':''}
              ${undo&&!wrong?'<button type="button" id="furn-restore">ひとつ前の位置に戻す</button>':''}</div>`}` : ''}
        </div></section>`;
    }
    function paint(focus){
      if(!active||!body)return;
      const {s,d,l}=get();
      if(!permitted(c,s))return;
      const quoteHtml=pending? `<section id="furn-quote" class="furn-quote" tabindex="-1">
        <h3>${pending.sell?'売却内容の確認':'購入内容の確認'}</h3>
        <p>${pending.product.name}　・　${pending.sell?'受取':'支払'} ${yen(pending.price)}</p>
        <p>${pending.sell?'売却後は収納からなくなります。':'購入すると収納に入ります。'}</p>
        <p>財布：${yen(s.walletYen)} → ${yen(s.walletYen+(pending.sell?pending.price:-pending.price))}</p>
        <div class="furn-controls"><button type="button" id="furn-confirm" ${(pending.sell?pending.price<1:pending.price>s.walletYen||d.items.length>=MAX_ITEMS)?'disabled':''}>${pending.sell?'この家具を売る':'この家具を買う'}</button>
        <button type="button" id="furn-cancel">戻る（変更なし）</button></div></section>`:'';
      body.innerHTML=`<section class="furn-ui" aria-busy="${busy}"><header><small>ONOMICHI / 古道具と暮らし</small><h2>${tabs[mode]}</h2>
        <p>財布 ${yen(s.walletYen)}　／　所持品 ${d.items.length}/${MAX_ITEMS}</p></header>
        <nav class="furn-tabs" aria-label="家具メニュー" ${busy?'inert':''}>${Object.entries(tabs).map(([id,label])=>`<button type="button" id="furn-tab-${id}" data-furn-tab="${id}" aria-pressed="${mode===id}">${label}</button>`).join('')}</nav>
        <p id="furn-status" role="status"></p>${quoteHtml}
        <div ${pending||busy?'inert':''}>${mode==='shop'?`<div class="furn-filters">
          <label>品名 <input id="furn-filter" type="search" placeholder="例：敷布団" autocomplete="off"></label>
          <label>種類 <select id="furn-group"><option value="">すべて</option>${options()}</select></label>
          </div><div id="furn-catalog"></div>`:mode==='used'?`<h3>本日の中古品</h3><div class="furn-grid">${usedItems(s,d).map(({product,slot,taken})=>card(product,{slot,taken})).join('')}</div>
          <h3>収納品を売る</h3><p>室内の家具は、先に収納へ戻してください。</p>
          <div class="furn-stock">${d.items.filter(i=>!i.where&&sellPrice(i)>0).map(i=>`<button data-furn-sell="${i.uid}" type="button">${byId.get(i.id).name}<small>${yen(sellPrice(i))}へ売却の確認</small></button>`).join('')||'<p>売却できる収納品はありません。</p>'}</div>`
          :layoutPane(s,d,l)}</div></section>`;
      setStatus(status);
      if(mode==='shop'){
        body.querySelector('#furn-filter').value=filter;body.querySelector('#furn-group').value=group;catalog();
      }
      if(focus)body.querySelector(focus)?.focus({preventScroll:true});
    }
    function edit(q,focus){
      draft=q;paint(focus);
    }
    async function commitPlace(cmd) {
      if(busy)return;
      const {s,d,l}=get(),item=d.items.find(i=>i.uid===pick),p=byId.get(item?.id);
      if(!p)return;
      let q=cmd==='place'?draft:cmd==='restore'?item.previous:null;
      if(cmd==='restore'&&!q)return;
      if (cmd!=='store') {
        if(item.where&&item.where.roomId!==l.roomId)return;
        const failure=check(l,p,q,d.items,pick);
        if(failure){setStatus(failure);return;}
      }
      const old=item.where;
      if(cmd==='store'&&!old)return;
      item.where=q;item.previous=old;
      const done=await saveChange(s,d,0,p.name+(cmd==='store'?'を収納へ戻した。':'の配置を変更した。'));
      if(!active)return;
      if(done){
        draft=null;refresh();setStatus(cmd==='store'?'収納しました。空きがあれば元の位置に戻せます。':'配置を保存しました。');
      }else setStatus('変更できませんでした。');
      paint(cmd==='store'?'#furn-restore':'#furn-edit');
    }
    function nudge(dir,focus){
      if(!draft)return;
      const {l}=get(),[a,b,c,d]=l.bounds;
      const [x,z]={n:[0,-1],e:[1,0],s:[0,1],w:[-1,0]}[dir];
      edit({...draft,x:Math.max(a,Math.min(c,Math.round((draft.x+x*.1)*10)/10)),
        z:Math.max(b,Math.min(d,Math.round((draft.z+z*.1)*10)/10))},focus);
    }
    const abort=new AbortController();
    const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:abort.signal});
    hub.openSubView('生活家具 ｜ 古道具と暮らし',(el,refreshMeta)=>{
      body=el;refresh=refreshMeta;
      listen(body,'click',e=>{
        if(busy)return;
        const b=e.target.closest('button');
        if(!b||b.disabled){
          const floor=e.target.closest('#furn-plan');
          if(!floor)return;
          if(!draft){
            const u=e.target.closest('[data-plan-item]')?.dataset.planItem;
            if(u){pick=Number(u);paint('[data-furn-item="'+pick+'"]')}
            return;
          }
          const {l}=get(),[x0,z0,x1,z1]=l.bounds;
          const f=Math.min(267/(x1-x0),236/(z1-z0));
          const mat=floor.getScreenCTM();if(!mat)return;
          const p=floor.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
          const q=p.matrixTransform(mat.inverse());
          const x=x0+(q.x-(294-(x1-x0)*f)/2)/f,z=z0+(q.y-(257-(z1-z0)*f)/2)/f;
          if(x<x0||x>x1||z<z0||z>z1)return;
          edit({...draft,x:Math.round(x*10)/10,z:Math.round(z*10)/10},'#furn-plan');return;
        }
        const {s,d,l}=get(),ds=b.dataset, item=d.items.find(i=>i.uid===pick), p=byId.get(item?.id);
        if(ds.furnTab){go(ds.furnTab);return}
        if(ds.furnBuy){quote(byId.get(ds.furnBuy));return}
        if(ds.furnUsed!==undefined){
          const k=usedItems(s,d).find(x=>x.slot===Number(ds.furnUsed)&&!x.taken);
          if(k)quote(k.product,k.slot); return;
        }
        if(ds.furnSell){
          const own=d.items.find(i=>i.uid===Number(ds.furnSell));
          if(own)quote(byId.get(own.id),null,true,own.uid);
          return;
        }
        if(ds.furnItem){draft=null;pick=Number(ds.furnItem);paint('[data-furn-item="'+pick+'"]');return}
        if(ds.furnNudge){nudge(ds.furnNudge,'[data-furn-nudge="'+ds.furnNudge+'"]');return}
        switch(b.id){
          case 'furn-confirm': recheck(pending); break;
          case 'furn-cancel': pending=null;paint('#furn-tab-'+mode);break;
          case 'furn-prev': page--;catalog();body.querySelector('#furn-prev:not(:disabled),#furn-next:not(:disabled)')?.focus();break;
          case 'furn-next': page++;catalog();body.querySelector('#furn-next:not(:disabled),#furn-prev:not(:disabled)')?.focus();break;
          case 'furn-edit': if(p&&(!item.where||item.where.roomId===l.roomId))edit(item.where||firstSpot(l,p,d.items,pick),'#furn-plan');break;
          case 'furn-discard': draft=null;setStatus('プレビューを取り消しました。家具の位置は変わりません。');paint('#furn-edit');break;
          case 'furn-turn': if(draft)edit({...draft,rot:(draft.rot+1)%4},'#furn-turn');break;
          case 'furn-place': commitPlace('place');break;
          case 'furn-store': commitPlace('store');break;
          case 'furn-restore': commitPlace('restore');break;
        }
      });
      listen(body,'input',e=>{if(e.target.id==='furn-filter'){filter=e.target.value;page=0;catalog()}});
      listen(body,'change',e=>{if(e.target.id==='furn-group'){group=e.target.value;page=0;catalog()}});
      listen(body,'keydown',e=>{
        if(busy){e.preventDefault();return}
        if(e.key==='Escape'&&(draft||pending)){
          if(draft)draft=null;else pending=null;
          e.preventDefault();paint('#furn-tab-'+mode);return;
        }
        if(e.target.id!=='furn-plan'||!draft)return;
        const d={ArrowUp:'n',ArrowDown:'s',ArrowLeft:'w',ArrowRight:'e'}[e.key];
        if(d){e.preventDefault();nudge(d,'#furn-plan');}
        if(e.key.toLowerCase()==='r'){e.preventDefault();edit({...draft,rot:(draft.rot+1)%4},'#furn-plan');}
      });
      paint();
    },()=>{active=false;abort.abort();draft=null;pending=null;body=null});
    return true;
  }

  function mountNav(body){
    const c=player();
    if(!body||!permitted(c,c?.getSave?.())||body.querySelector('#freeFurnitureNav'))return null;
    const nav=document.createElement('nav');
    nav.id='freeFurnitureNav';nav.className='furn-tabs';nav.setAttribute('aria-label','家具');
    for(const [page,label] of [['shop','家具を買う'],['used','中古品・売却'],['layout','家具を配置する']]){
      const b=document.createElement('button');
      b.type='button';b.id='openFurniture-'+page;b.textContent=label;b.onclick=()=>open(page);nav.append(b);
    }
    body.prepend(nav);return nav;
  }
  window.__JUN_FURNITURE=Object.freeze({open,mountNav,scene,catalogue:products});
})();
