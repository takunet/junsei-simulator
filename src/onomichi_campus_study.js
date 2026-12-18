/* A short practice draft. All state belongs to the mounted room. */
(() => {
  'use strict';
  const labels=['観察した事実','根拠のある推測','まだ未確認'];
  const notes=[
    ['12時40分、図書館の窓から、雨の当たる中庭の敷石が光って見えた。',0,
      '時刻と場所を添えた、自分の目で見た記録です。'],
    ['渡り廊下の下だけ敷石が乾いていた。屋根が雨をよけたのかもしれない。',1,
      '乾いた石は観察。屋根が原因だという部分は、観察をもとにした推測です。'],
    ['雨が降り始めた時刻は、手元のメモからは分からない。',2,
      '見ていないことは、ほかの記録で確かめるまで空欄にしておきます。']
  ];
  function draw(canvas,seat){
    const c=canvas.getContext('2d');if(!c)return;
    const r=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    const p=(color,...xy)=>{c.fillStyle=color;c.beginPath();xy.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
    const g=(x,y,x2,y2,...colors)=>{const a=c.createLinearGradient(x,y,x2,y2);colors.forEach((color,i)=>a.addColorStop(i/(colors.length-1),color));return a;};
    r(g(0,0,620,250,'#dad7bd','#acb3a4','#5d7068'),0,0,620,274);
    p('#e1ddc4',[0,0],[620,0],[532,38],[94,38]);
    r('#4b655d',31,37,346,152);r(g(32,43,35,177,'#94b2bd','#d3dfcc','#879a81'),40,43,330,137);
    c.save();c.beginPath();c.rect(40,43,330,137);c.clip();
    p('#607f70',[35,143],[129,94],[172,124],[238,88],[379,134],[379,183],[35,183]);
    p('#788f7a',[38,155],[102,136],[181,149],[279,128],[377,150],[377,190],[38,190]);
    p('#a7a994',[177,174],[287,151],[324,151],[210,184]);
    for(let i=0;i<19;i++){const x=46+((i*37)%311);r('rgba(234,242,224,.36)',x,57+(i*17)%102,1,9);}
    p('rgba(241,250,229,.20)',[64,43],[111,43],[194,177],[163,177]);c.restore();
    for(let i=1;i<3;i++)r('#536f66',38+i*109,42,4,141);
    r('#dde0c1',28,183,354,6);
    r('#63746a',419,77,99,106);r('#4d665c',424,78,89,99);
    for(let i=0;i<12;i++)r(i%3===0?'#a2a181':i%2?'#767f6a':'#63786b',428+i*7,83+i%3*2,4,83-i%3*2);
    c.save();if(seat){c.translate(17,-15);c.scale(1.02,1.12);}
    p(g(311,160,320,278,'#c8ac79','#a4865e','#735744'),[102,175],[511,175],[619,274],[0,274]);
    for(let j=0;j<30;j++)r(j%2?'rgba(63,46,34,.10)':'rgba(243,214,149,.12)',Math.max(0,112-5*j),178+j*3,Math.min(620,401+9*j),1);
    p('rgba(241,218,155,.19)',[112,175],[275,175],[294,274],[33,274]);
    if(seat){
      p('#443932',[170,204],[378,202],[421,266],[142,269]);
      p(g(161,208,398,254,'#e8d7a8','#fff2c9','#e7d8b1'),[171,200],[379,199],[417,260],[145,263]);
      for(let j=0;j<5;j++)r('#b8af94',174,212+j*8,198+j*5,1);
      p('#626f43',[468,214],[511,247],[508,252],[465,218]);p('#dbc597',[463,213],[465,218],[468,214]);
    }
    c.restore();
  }
  function mount(shell,onExit){
    const node=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e;};
    const room=node('section','','om-pocket-card campus-study');
    const style=node('style',`
      .campus-study{max-width:680px;margin-inline:auto}
      .campus-study canvas{display:block;width:100%;max-width:620px;height:auto;border:1px solid #749084;border-radius:8px;margin:.35rem auto}
      .campus-study .study-paper{color:#30291f!important;background:repeating-linear-gradient(0deg,transparent 0 22px,#9a825421 23px 24px),linear-gradient(110deg,#fff3cf,#ead8ae);border:1px solid #bfa77c;border-radius:5px;padding:.55rem .68rem;box-shadow:0 4px 12px #0004;line-height:1.55;font-size:.92rem}
      .campus-study .study-paper p,.campus-study .study-paper dt,.campus-study .study-paper dd{color:#30291f!important;margin:.15rem 0}
      .campus-study .study-paper dt{font-weight:700;margin-top:.3rem}
      .campus-study .study-choices{display:flex;justify-content:center;flex-wrap:wrap;gap:.25rem;margin:.3rem 0}
      .campus-study .study-choices button{min-height:44px;margin:0;padding:.32rem .55rem}
      .campus-study .study-flip{animation:campusStudySlip .24s ease-out}
      @keyframes campusStudySlip{from{opacity:.48;transform:translateY(4px)}to{opacity:1;transform:none}}
      @media(prefers-reduced-motion:reduce){.campus-study .study-flip{animation:none}}
      @media(max-width:420px) and (max-height:650px){
        .campus-study:has(.study-paper:not([hidden])) canvas{max-width:218px}
        .campus-study .study-paper{padding:.33rem .5rem}
        .campus-study:has(.study-paper dl) canvas{max-width:101px;margin:.22rem auto}
        .campus-study .study-paper dl{margin:.16rem 0;font-size:.87rem;line-height:1.39}
        .campus-study:has(.study-paper dl) #campusStudyNotice{margin:.24rem 0;line-height:1.22}
        .campus-study:has(.study-paper dl) #campusStudyHeading{margin:.18rem 0}
      }`);
    const h=node('h3','図書館 ｜ 自習室');h.tabIndex=-1;h.id='campusStudyHeading';
    const art=node('canvas');art.width=620;art.height=274;art.setAttribute('aria-hidden','true');
    const tip=node('p','中庭に面した自習席。まちの記録法ゼミのメモを整理できます。');tip.id='campusStudyNotice';tip.setAttribute('role','status');
    const paper=node('article','','study-paper');paper.id='campusStudyPaper';paper.hidden=true;
    const nav=node('div','','study-choices');
    let step=-1,disposed=false,checked=false;
    const dispose=()=>{disposed=true;room.remove();};
    const exit=()=>{dispose();onExit();};
    function button(id,text,fn,primary=false){
      const b=node('button',text,'mg-btn '+(primary?'cyan':'dark'));b.type='button';b.id=id;
      b.onclick=()=>{if(!disposed&&b.isConnected)fn();};return b;
    }
    const out=()=>button('campusStudyExitBtn','入退館ゲートへ戻る',exit);
    function paint(){
      if(disposed)return;
      nav.replaceChildren();
      paper.replaceChildren();paper.classList.remove('study-flip');
      paper.hidden=step<0;draw(art,step>=0);
      if(step<0){
        nav.append(button('campusStudySitBtn','窓辺の自習席に座る',()=>{step=0;paint();},true),out());return;
      }
      if(step===notes.length){
        h.textContent='図書館 ｜ レポートの下書き';
        tip.textContent='机上の控えです。提出されず、退出すると消えます。';
        const dl=node('dl');
        notes.forEach(([text,idx])=>dl.append(node('dt',labels[idx]),node('dd',text)));
        paper.append(node('strong','中庭の雨と敷石'),dl);
        nav.append(out());
      }else{
        const [text,answer,help]=notes[step];
        h.textContent='図書館 ｜ まちの記録法ゼミ';
        tip.textContent='観察メモのうち、この札が伝えていることを仕分けます。';
        paper.append(node('strong','観察メモ '+(step+1)+' / '+notes.length),node('p',text));
        labels.forEach((label,i)=>{
          nav.append(button('campusStudyClass-'+i,label,()=>{
            if(checked)return;
            if(i!==answer){tip.textContent='もう一度見てみよう。'+help;return;}
            checked=true;tip.textContent=help;
            for(const b of nav.querySelectorAll('[id^="campusStudyClass-"]'))b.disabled=true;
            const next=button('campusStudyNextBtn',step===notes.length-1?'下書きをまとめる':'次のメモへ',
              ()=>{step++;checked=false;paint();},true);
            nav.insertBefore(next,nav.lastChild);next.focus();
          }));
        });
        nav.append(out());
      }
      paper.classList.add('study-flip');
      h.focus({preventScroll:true});
    }
    room.append(style,h,art,tip,paper,nav);shell.append(room);paint();h.focus();
    return dispose;
  }
  globalThis.__JUN_CAMPUS_STUDY=Object.freeze({mount});
})();
