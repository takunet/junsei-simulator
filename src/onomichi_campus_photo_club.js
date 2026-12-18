/* A temporary exercise: composition, shutter, review. Never writes gallery/save state. */
(() => {
  'use strict';
  const frames=[
    {id:'Window',name:'窓の反射',hint:'窓枠を画面の端に。反射に入る山と、ガラスの向こうの机を見比べる。'},
    {id:'Steps',name:'階段と影',hint:'手すりを斜めに入れると、夕方の影が踊り場へ視線を導く。'}
  ];
  function draw(canvas,frame,taken) {
    const c=canvas.getContext('2d');if(!c)return;
    c.setTransform(1,0,0,1,0,0);
    const r=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
    const p=(fill,...points)=>{c.fillStyle=fill;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
    const line=(x,y,x2,y2,color,n=1)=>{c.strokeStyle=color;c.lineWidth=n;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();};
    const g=(x,y,x2,y2,...colors)=>{const v=c.createLinearGradient(x,y,x2,y2);
      colors.forEach((color,i)=>v.addColorStop(i/(colors.length-1),color));return v;};
    r(0,0,720,340,g(0,0,690,340,'#708d8b','#b0a9aa','#d9b081'));
    c.save();
    if(frame?.id==='Window'){c.scale(1.33,1.33);c.translate(-37,-20);}
    if(frame?.id==='Steps'){c.scale(1.35,1.35);c.translate(-179,-48);}
    r(0,0,720,340,g(0,0,720,340,'#9aaca9','#d4cfc3','#b1a290'));
    p('#e2dad0',[0,0],[720,0],[630,43],[96,50]);
    p(g(90,253,139,338,'#beae91','#8e8883','#665f5a'),[0,251],[720,194],[720,340],[0,340]);
    r(62,48,304,166,'#5a665f');
    r(72,53,286,152,g(80,53,87,208,'#759091','#a4b8a9','#dec5a1'));
    c.save();c.beginPath();c.rect(72,53,286,152);c.clip();
    p('#4a6863',[68,151],[111,119],[164,90],[194,112],[268,78],[323,99],[371,137],[371,210],[68,210]);
    p('#72827a',[68,155],[125,139],[174,143],[220,119],[267,143],[307,116],[371,151],[371,210],[68,210]);
    p('rgba(255,224,180,.48)',[92,53],[154,53],[237,207],[214,207]);
    p('rgba(228,232,215,.26)',[227,53],[253,53],[325,207],[316,207]);
    p('rgba(46,58,57,.26)',[72,176],[284,158],[356,175],[357,210],[72,210]);
    for(let j=0;j<5;j++)line(76,151+j*11,359,139+j*9,'rgba(255,240,198,.18)');
    c.restore();
    for(let j=1;j<4;j++)r(70+j*72,52,3,156,'#6c746a');
    r(61,211,306,5,'#ebd2aa');
    for(let i=0;i<77;i++){
      const x=(i*73+31)%709,y=31+(i*47+13)%207;
      if(x<60||x>372)r(x,y,2+i%4,1,i%2?'#dadcd140':'#48585131');
    }
    p('#d4c7ae',[420,265],[559,146],[682,137],[720,203],[720,321],[537,340]);
    for(let i=0;i<12;i++){
      const x=550-i*9,y=161+i*9;
      p(i%2?'#847d71':'#968b78',[x,y],[720,y-11],[720,y-6],[x-8,y+8]);
      line(x,y,720,y-11,'#d9c6a4');
    }
    p('rgba(231,186,135,.44)',[358,225],[470,208],[710,329],[596,340]);
    line(473,219,600,112,'#4d5d58',5);line(601,112,720,102,'#4d5d58',5);
    for(let j=0;j<5;j++)line(473+j*29,220-j*24,473+j*29,251-j*23,'#58635c',2);
    line(472,219,600,111,'#e0d0a7',1.2);
    for(let i=0;i<16;i++)line(0,256+i*6,720,215+i*6,'rgba(64,50,42,.14)');
    c.restore();
    if(!taken){
      r(0,0,720,28,'#1a282e70');r(0,311,720,29,'#1a282e70');
      for(const [x,y,a,b] of [[42,39,1,1],[678,39,-1,1],[42,299,1,-1],[678,299,-1,-1]]){
        line(x,y,x+22*a,y,'#fbebc6',2);line(x,y,x,y+20*b,'#fbebc6',2);
      }
    }
  }
  function mount(host,onExit) {
    const node=(tag,text='',cls='')=>{const el=document.createElement(tag);el.textContent=text;el.className=cls;return el;};
    const card=node('section','','om-pocket-card campus-photo-club');
    const style=node('style',`
      .campus-photo-club{max-width:690px;margin-inline:auto}
      .campus-photo-club p{margin:.36rem 0;line-height:1.4}
      .campus-photo-club figure{margin:.35rem 0;background:#283735;border:1px solid #746e55;border-radius:7px;overflow:hidden}
      .campus-photo-club canvas{display:block;width:100%;max-width:720px;height:auto;margin:auto}
      .campus-photo-club figure[data-taken] canvas{animation:clubPhotoOpen .24s ease-out}
      @keyframes clubPhotoOpen{from{opacity:.55}to{opacity:1}}
      .campus-photo-club figcaption{padding:.4rem .45rem;color:#f1e5cc;font-size:.83rem}
      .campus-photo-club .photo-choices{display:flex;flex-wrap:wrap;gap:.25rem}
      .campus-photo-club button{min-height:44px;margin:0}
      .campus-photo-club button[aria-pressed=true]{outline:2px solid #efce89;outline-offset:-3px}
      #rpgSubView:has(#campusPhotoHeading) #subGuideSlot{display:none}
      @media(prefers-reduced-motion:reduce){.campus-photo-club figure[data-taken] canvas{animation:none}}
    `);
    const h=node('h3','放課後 ｜ 写真部の見学');h.id='campusPhotoHeading';h.tabIndex=-1;
    const detail=node('p','写真部の律のメモ：窓の光と階段の影、どちらが夕方らしく見える？');
    const figure=node('figure');const canvas=node('canvas');
    canvas.width=720;canvas.height=340;canvas.setAttribute('aria-hidden','true');
    const caption=node('figcaption','');caption.id='campusPhotoFrame';figure.append(canvas,caption);
    const message=node('p','');message.id='campusPhotoNotice';message.setAttribute('role','status');
    const buttons=node('div','','photo-choices');
    let selected=null,taken=false,closed=false;
    const dispose=()=>{closed=true;card.remove();};
    const close=()=>{dispose();onExit();};
    const button=(id,text,act,isPrimary=false)=>{
      const b=node('button',text,'mg-btn '+(isPrimary?'cyan':'dark'));b.type='button';b.id=id;
      b.onclick=()=>{if(!closed&&b.isConnected)act();};return b;
    };
    function paint(focus){
      figure.toggleAttribute('data-taken',taken);
      draw(canvas,selected,taken);
      caption.textContent=selected?(taken?'試し撮り ｜ ':'ファインダー ｜ ')+selected.name:'ファインダー ｜ 講義棟の渡り廊下';
      message.textContent=taken?'この一枚は退出すると消えます。写真帖には保存されません。':
        selected?selected.hint:'構図を選んでから、シャッターを切ってみます。';
      buttons.replaceChildren();
      if(taken)buttons.append(button('campusPhotoRetakeBtn','構図を選び直す',()=>{
        taken=false;selected=null;paint('campusPhotoWindow');
      }));
      else{
        for(const frame of frames){
          const id='campusPhoto'+frame.id;
          const choice=button(id,frame.name,()=>{selected=frame;paint(id);});
          choice.setAttribute('aria-pressed',String(selected===frame));buttons.append(choice);
        }
        const shot=button('campusPhotoShotBtn','試し撮り',()=>{
          if(!selected)return;taken=true;paint('campusPhotoRetakeBtn');
        },true);
        shot.disabled=!selected;buttons.append(shot);
      }
      buttons.append(button('campusPhotoExitBtn','受講結果に戻る',close));
      if(focus)card.querySelector('#'+focus)?.focus({preventScroll:true});
    }
    card.append(style,h,detail,figure,message,buttons);
    host.append(card);paint();h.focus();
    return dispose;
  }
  globalThis.__JUN_CAMPUS_PHOTO_CLUB=Object.freeze({mount});
})();
