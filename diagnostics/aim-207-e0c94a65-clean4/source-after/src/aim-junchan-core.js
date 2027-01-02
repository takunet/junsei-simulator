/* アイムジュンチャン: independent A-type cabinet prototype. No host wallet, no DOM,
 * no global RNG, no external asset. Not yet imported by product. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.JunseiNormalSlot=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const SPEC=Object.freeze([
    [273.1,439.8,168.5,.970],[269.7,399.6,161.0,.980],
    [269.7,331.0,148.6,.995],[259.0,315.1,142.2,1.011],
    [259.0,255.0,128.5,1.033],[255.0,255.0,127.5,1.055]
  ].map(Object.freeze));
  // The public manufacturer's 2020 I’m EX diagram: 63 symbol categories
  // transcribed from top to bottom, index 0 = top of each published strip.
  // Generic original graphic art; no proprietary internal stop table.
  // Source: https://www.kitadenshi.co.jp/cms/wp-content/uploads/2020/03/reel.png
  const STRIPS=Object.freeze([
    ['L','7','R','G','R','G','B','C','G','R','G','7','P','G','R','G','C','B','G','R','G'],
    ['R','7','G','C','R','L','G','C','R','B','G','C','R','L','G','C','R','B','G','C','P'],
    ['G','7','B','L','R','G','P','L','R','G','P','L','R','G','P','L','R','G','P','L','R']
  ].map(Object.freeze));
  const N=21, mod=x=>((x%N)+N)%N, MAXSLIP=4;
  const TIMING=Object.freeze({WAIT_MS:4100,READY_AT:360});
  const BIT=Object.freeze({BIG:1,REG:2,GRAPE:4,REPLAY:8,BELL:16,CLOWN:32,CHERRY:64,REACH:128});
  const LINES=Object.freeze([[-1,-1,-1],[0,0,0],[1,1,1],[-1,0,1],[1,0,-1]].map(Object.freeze));
  const PAY=Object.freeze({GRAPE:8,BELL:14,CLOWN:10,CHERRY:1});
  const PUBLIC_CHANCE_LINES=Object.freeze(['BBB','BB7','7B7','7BB','B77','B7B','P7P','PBP']);
  const SPECS=SPEC.map(([bd,rd,,rtp],i)=>{
    const big=1/bd,reg=1/rd,replay=1/7.3,cherry=1/35,bell=1/1024,clown=1/1024;
    // Original preliminary small-role estimate under full collection,
    // immediate bonus entry and 2-bet/14-gross bonus play. Not real-machine
    // small-role probabilities or a guarantee of realised return. Fixed
    // common +0.0065 offset is a separate preliminary calibration from
    // six baseline simulations, never conditioned on a player/result.
    const grape=(rtp*(3+42*big+16*reg)-294*big-112*reg-3*replay-2*cherry-14*bell-10*clown)/8 + .0065;
    if(grape<=0||grape+cherry+bell+clown+replay>=1)throw Error('bad static estimate');
    return Object.freeze({setting:i+1,big,reg,replay,cherry,bell,clown,grape,rtp});
  });
  function visible(p){return p.map((x,i)=>[-1,0,1].map(d=>STRIPS[i][mod(x+d)]));}
  function lineInfo(p,bonus=false){
    let mask=0,cherryPay=0; const lines=[],chanceLines=[];
    for(const line of bonus?[[0,0,0]]:LINES){
      const [a,b,c]=line.map((d,i)=>STRIPS[i][mod(p[i]+d)]);
      let role=null;
      if(a==='7'&&b==='7'&&c==='7')role='BIG';
      else if(a==='7'&&b==='7'&&c==='B')role='REG';
      else if(a===b&&b===c)role=({G:'GRAPE',R:'REPLAY',L:'BELL',P:'CLOWN'})[a];
      if(role){mask|=BIT[role];lines.push({role,line});}
      if(!bonus&&PUBLIC_CHANCE_LINES.includes(a+b+c)){mask|=BIT.REACH;chanceLines.push({pattern:a+b+c,line});}
      if(!bonus&&a==='C'){mask|=BIT.CHERRY;cherryPay++;lines.push({role:'CHERRY',line});}
    }
    // Official additional cherry cues; marked as chance evidence only.
    // The printed payout table says one per left cherry, counted against
    // active lines here; its unpublished additional conditions are not assumed.
    const centerCherry=!bonus&&STRIPS[0][mod(p[0])]==='C';
    const singleCherry=!bonus&&[-1,1].some(d=>STRIPS[0][mod(p[0]+d)]==='C')&&
      ![-1,0,1].some(d=>STRIPS[1][mod(p[1]+d)]==='C');
    if(centerCherry||singleCherry)mask|=BIT.REACH;
    return {mask,lines,chanceLines,centerCherry,singleCherry,cherryPay};
  }
  function officialChance(p,order,bonus=false){
    // Official diagram explicitly applies only to 3BET and left-middle-right.
    if(bonus||order.length===0||order.some((r,i)=>r!==i)||p[0]<0)return [];
    if(order.length===1&&STRIPS[0][mod(p[0])]==='C')return [{kind:'CENTER_CHERRY_OTHERS_RUNNING'}];
    if(order.length!==3||p.some(x=>x<0))return [];
    const i=lineInfo(p,false),out=i.chanceLines.map(x=>({kind:'PUBLISHED_LINE',...x}));
    if(i.centerCherry)out.push({kind:'CENTER_CHERRY'});
    if(i.singleCherry)out.push({kind:'SINGLE_CHERRY'});
    return out;
  }
  function reach7Lines(p,bonus=false){
    if(bonus||p.filter(x=>x>=0).length!==2)return [];
    const stopped=p.map((x,i)=>x>=0?i:-1).filter(x=>x>=0);
    return LINES.filter(line=>stopped.every(i=>STRIPS[i][mod(p[i]+line[i])]==='7')).map(line=>line.slice());
  }
  function specialInterval(kind,previous,interval){
    if(kind!=='BIG'||!previous||interval<1)return null;
    if(interval===1)return 'ONE_G';
    if(interval<=5)return 'TWO_TO_FIVE_G';
    if(previous==='BIG'&&interval===55)return 'FIFTY_FIVE_G';
    if(interval<=100&&interval%11===0)return 'REPEATED_DIGIT';
    return null;
  }
  const idx=(a,b,c)=>(a*N+b)*N+c;
  const masks=[new Uint16Array(N**3),new Uint16Array(N**3)];
  for(let a=0;a<N;a++)for(let b=0;b<N;b++)for(let c=0;c<N;c++){
    const p=[a,b,c],i=idx(...p);
    masks[0][i]=lineInfo(p,false).mask; masks[1][i]=lineInfo(p,true).mask;
  }
  const policyCache=new Map();
  function policy(small,flag,bonus){
    // Never pay a role that was not sampled at lever. Held bonus: allow
    // visible reach evidence, and actual aligned 7/BAR on a non-small spin.
    // It is valid to miss a symbol when the 4-position window cannot reach it.
    const key=[small,flag||'-',bonus?'2':'3'].join('|');
    if(policyCache.has(key))return policyCache.get(key);
    const legalRole=bonus?BIT.GRAPE:small==='NONE'?(flag?BIT[flag]:0):BIT[small];
    const allowReach=flag&&!bonus;
    const table=masks[bonus?1:0]; const memo=new Map();
    function terminal(p){
      const mask=table[idx(...p)], roles=mask&127;
      if(roles&~legalRole || (!allowReach&&(mask&128)))return -1;
      if((small==='GRAPE'||small==='REPLAY')&&!(roles&legalRole))return -1;
      // Prioritise the selected symbol, then a genuine visible reach pattern.
      return roles&legalRole?3:allowReach&&(mask&128)?2:0;
    }
    function safe(p){
      const key=p.map(i=>i+1).join(',');
      if(memo.has(key))return memo.get(key);
      const missing=p.map((x,i)=>x<0?i:-1).filter(x=>x>=0);
      if(!missing.length){const result=terminal(p);memo.set(key,result);return result;}
      // A stop remains safe for every later stop order and every possible
      // physical button phase; do not select a currently attractive but
      // impossible-in-the-next-window state. The best reachable score is
      // retained for presentation preference, not for probability drawing.
      let best=-1;
      for(const i of missing){
        const scores=Array.from({length:N},(_,x)=>{const q=p.slice();q[i]=x;return safe(q);});
        for(let phase=0;phase<N;phase++){
          if(!Array.from({length:MAXSLIP+1},(_,slip)=>scores[mod(phase+slip)]).some(x=>x>=0)){
            memo.set(key,-1);return -1;
          }
        }
        best=Math.max(best,...scores);
      }
      memo.set(key,best);return best;
    }
    const ready=safe([-1,-1,-1])>=0;
    const p={ready,safe};policyCache.set(key,p);return p;
  }
  function stopChoice(p,i,phase,small,flag,bonus){
    const pref=policy(small,flag,bonus);
    if(!pref.ready)throw Error('unproven strip/role policy: '+small+'/'+flag);
    let best=null;
    for(let slip=0;slip<=MAXSLIP;slip++){
      const center=mod(phase+slip),q=p.slice();q[i]=center;
      const score=pref.safe(q);
      if(score>=0&&(!best||score>best.score))best={center,slip,score};
    }
    if(!best)throw Error('no legal stop inside physical window');
    return best;
  }
  function random01(rng){
    const v=rng();if(typeof v!=='number'||v<0||v>=1||!Number.isFinite(v))throw Error('invalid RNG');return v;
  }
  function sample(setting,rng){
    const p=SPECS[setting-1];
    if(!p)throw Error('setting 1..6 required');
    const b=random01(rng),q=random01(rng),cue=random01(rng);
    const flag=b<p.big?'BIG':b<p.big+p.reg?'REG':null;
    let left=q,small='NONE';
    for(const role of ['REPLAY','GRAPE','CHERRY','BELL','CLOWN']){
      left-=p[role.toLowerCase()];if(left<0){small=role;break;}
    }
    // Official: a newly won flag has one-quarter prior notice, with three
    // possible timing stages; later notice is on release of button three,
    // half audible. Equal subdivision among early stages is original.
    const timing=cue<.25?['LEVER','RUN','READY'][Math.min(2,Math.floor(cue*12))]:'RELEASE3';
    const sound=timing==='RELEASE3'&&cue>=.625;
    // Published premium kinds, original example frequency and delay lengths.
    // These are cosmetic conditions on true flags; no boost or extra draws.
    let variant='STANDARD';
    if(flag==='BIG'){
      if(cue<.005)variant='CHANCE_FIRST';
      else if(cue>=.270&&cue<.275)variant='RAINBOW';
      else if(cue>=.300&&cue<.305)variant='JUN_ONLY';
      else if(cue>=.310&&cue<.315)variant='CHANCE_DELAY';
      else if(cue>=.320&&cue<.325)variant='JUN_DELAY';
      else if(cue>=.650&&cue<.655)variant='DELAY_SOUND';
    }
    if(flag&&small==='CHERRY'&&cue>=.50&&cue<.52)variant='CHERRY_HOLD';
    return {flag,small,timing,sound,variant};
  }
  function fresh({setting=1,medals=0,virtualWallet=0,budget=0}={}){
    if(![medals,virtualWallet,budget].every(n=>Number.isSafeInteger(n)&&n>=0)||!SPECS[setting-1])throw Error('invalid initial state');
    return {v:1,setting,phase:'IDLE',medals,virtualWallet,budget,invested:0,exchanged:0,bankSeq:0,
      stake:0,stakePaid:0,lastStartedAt:null,positions:[0,0,0],spin:null,flag:null,flagInterval:null,flagPrevious:null,flagDrawG:null,lamp:false,lampStyle:'STANDARD',
      mode:null,bonusGross:0,big:0,reg:0,normalG:0,sinceAward:0,lastAwardG:null,
      lastAwardType:null,chain:0,special:null,lastPay:0,seq:0,settledSeq:0,coinIn:0,coinOut:0,
      replayCount:0,noticeCount:0,closed:false};
  }
  const clone=s=>JSON.parse(JSON.stringify(s));
  function apply(state,ev,rng){
    const s=clone(state),events=[];
    const end=(accepted=true)=>({state:s,events,accepted});
    const refuse=()=>({state,events:[],accepted:false});
    const modeBet=()=>s.mode?2:3;
    const live=()=>!s.closed&&s.phase==='IDLE';
    const phaseAt=(ms)=>Math.max(s.spin.elapsed||0,ms-s.spin.at,0);
    function notice(stage){
      const spin=s.spin;
      if(spin&&spin.notice===stage&&!spin.notified){
        spin.notified=true;s.lamp=true;s.lampStyle=spin.variant||'STANDARD';s.noticeCount++;
        events.push({type:'lamp',stage,sound:stage==='RELEASE3'&&spin.sound,delayMs:spin.variant==='DELAY_SOUND'?220:0,variant:s.lampStyle,round:s.seq});
      }
    }
    function beginMotor(now){
      const spin=s.spin;if(!spin||spin.started)return;
      if(s.phase==='WAIT')events.push({type:'wait-end',round:s.seq});
      spin.started=true;spin.at=now;spin.elapsed=0;spin.waitRemaining=0;
      s.lastStartedAt=now;s.phase='SPIN';
      // The supplied lever/start clip is synchronized to actual start,
      // separate from the lever input and any accepted wait.
      events.push({type:'lever',round:s.seq,at:now});
      notice('RUN');
    }
    function advance(now){
      if(!s.spin||!Number.isFinite(now))return;
      if(s.phase==='WAIT'){
        s.spin.waitRemaining=Math.max(0,s.spin.at-now);
        if(s.spin.waitRemaining>0)return;
        beginMotor(now); // real observed start, never credit an unrendered past tick
      }
      if(!s.spin.started)return;
      const age=phaseAt(now);s.spin.elapsed=age;
      if(age>=100&&s.lamp&&s.lampStyle==='CHANCE_FIRST'){s.lampStyle='STANDARD';events.push({type:'lamp-segment',round:s.seq});}
      if(age>=TIMING.READY_AT)notice('READY');
    }
    function computePaid(){
      const info=lineInfo(s.spin.positions,!!s.mode);
      if(s.mode)return info.mask&BIT.GRAPE?14:0;
      if(s.flag&&(info.mask&BIT[s.flag]))return 0;
      if(info.mask&BIT.REPLAY)return 0;
      const role=Object.keys(PAY).find(r=>info.mask&BIT[r]);
      return role==='CHERRY'?info.cherryPay:role?PAY[role]:0;
    }
    function postPaid(){
      if(s.spin.payoutApplied)return;
      const paid=s.spin.paid||0;s.spin.payoutApplied=true;
      s.medals+=paid;s.coinOut+=paid;s.lastPay=paid;
      if(paid)events.push({type:'payout',round:s.seq,medals:paid});
    }
    switch(ev.type){
      case 'budget':{
        if(!live()||!Number.isSafeInteger(ev.yen)||ev.yen<s.invested||ev.yen<0)return refuse();
        s.budget=ev.yen;return end();
      }
      case 'purchase':{
        // Pure virtual fixture. Product adapter must transact this state and
        // the existing game wallet atomically through its V5 writer.
        if(!live()||ev.expectedBankSeq!==s.bankSeq||![1000,5000,10000].includes(ev.yen)||
           ev.yen>s.virtualWallet||ev.yen+s.invested>s.budget)return refuse();
        s.virtualWallet-=ev.yen;s.invested+=ev.yen;s.medals+=ev.yen/1000*46;s.bankSeq++;
        events.push({type:'virtual-purchase',seq:s.bankSeq,yen:ev.yen,medals:ev.yen/1000*46});return end();
      }
      case 'bet':{
        if(!live()||s.stake||s.medals<modeBet())return refuse();
        s.stake=modeBet();s.stakePaid=s.stake;s.medals-=s.stake;s.lastPay=0;
        events.push({type:'bet',coins:s.stake,round:s.seq+1});return end();
      }
      case 'lever':{
        if(!live()||s.stake!==modeBet()||!Number.isFinite(ev.now)||ev.expectedSeq!==s.seq)return refuse();
        if(s.mode&&s.bonusGross===0)s.lamp=false;
        const draw=s.mode?{flag:null,small:'GRAPE',timing:null,sound:false}:sample(s.setting,rng);
        const newly=!!(!s.flag&&draw.flag&&!s.mode);
        if(newly){s.flag=draw.flag;s.flagInterval=s.sinceAward+1;s.flagPrevious=s.lastAwardType;s.flagDrawG=s.normalG+1;}
        // Existing held flag never resamples, even after failed alignment.
        s.seq++;s.coinIn+=s.stake;s.stake=0;s.stakePaid=0;s.lastPay=0;
        if(!s.mode){s.normalG++;s.sinceAward++;}
        const waitUntil=s.lastStartedAt===null?ev.now:Math.max(ev.now,s.lastStartedAt+TIMING.WAIT_MS);
        const remaining=waitUntil-ev.now;
        s.spin={round:s.seq,at:waitUntil,requestAt:ev.now,elapsed:0,started:false,waitRemaining:remaining,
          small:draw.small,notice:newly?draw.timing:null,sound:newly&&draw.sound,variant:draw.variant||'STANDARD',
          notified:false,positions:[-1,-1,-1],hold:null,stops:[],mode:s.mode};
        s.phase=remaining>0?'WAIT':'SPIN';events.push({type:'lever-input',round:s.seq});notice('LEVER');
        if(remaining>0)events.push({type:'wait-start',round:s.seq,remainingMs:remaining});
        else beginMotor(ev.now);
        return end();
      }
      case 'tick':{
        if(!s.spin||!Number.isFinite(ev.now))return refuse();
        advance(ev.now);return end();
      }
      case 'resume':{
        if(!s.spin||ev.round!==s.seq||!Number.isFinite(ev.now))return refuse();
        // performance.now() rebases after reload; preserve accepted phase
        // and stop positions. A persisted pressed cap is released exactly
        // once, since the old pointer/key is no longer down.
        if(s.phase==='WAIT'){
          const remaining=Math.max(0,s.spin.waitRemaining||0);
          s.spin.at=ev.now+remaining;s.lastStartedAt=ev.now-(TIMING.WAIT_MS-remaining);
          if(remaining===0)beginMotor(ev.now);
          return end(); // no repeated wait sound on restoring the same input
        }
        s.spin.at=ev.now-(s.spin.elapsed||0);s.lastStartedAt=s.spin.at;
        if(s.spin.hold){const h=s.spin.hold;return apply(s,{type:'release',round:s.seq,reel:h.reel,token:h.token},rng);}
        return end();
      }
      case 'press':{
        if(!s.spin||s.phase!=='SPIN'||s.spin.hold||ev.round!==s.seq||
           ![0,1,2].includes(ev.reel)||s.spin.positions[ev.reel]>=0||
           !Number.isInteger(ev.position)||ev.position<0||ev.position>=N||!Number.isFinite(ev.now)||
           phaseAt(ev.now)<TIMING.READY_AT||typeof ev.token!=='string'||!ev.token)return refuse();
        advance(ev.now);
        const picked=stopChoice(s.spin.positions,ev.reel,ev.position,s.spin.small,s.flag,!!s.mode);
        s.spin.positions[ev.reel]=picked.center;s.positions[ev.reel]=picked.center;
        s.spin.stops.push({reel:ev.reel,input:ev.position,...picked});
        s.spin.hold={reel:ev.reel,token:ev.token,at:ev.now};
        events.push({type:'physical-stop',reel:ev.reel,position:picked.center,slip:picked.slip,round:s.seq});
        const order=s.spin.stops.map(a=>a.reel);
        const sevenLines=reach7Lines(s.spin.positions,!!s.mode);
        if(sevenLines.length&&!s.spin.reach7Emitted){
          s.spin.reach7Emitted=true;
          events.push({type:'reach7',round:s.seq,reel:ev.reel,lines:sevenLines,when:'registered'});
        }
        for(const hint of officialChance(s.spin.positions,order,!!s.mode)){
          if(order.length===1&&hint.kind==='CENTER_CHERRY_OTHERS_RUNNING')events.push({type:'visible-chance',hint,round:s.seq});
        }
        if(!s.spin.positions.includes(-1)){
          s.spin.paid=computePaid();
          s.spin.deferPayout=s.spin.variant==='CHERRY_HOLD'&&!!s.flag&&s.spin.small==='CHERRY'&&
            order.join(',')==='0,1,2'&&s.spin.paid>0;
          if(!s.spin.deferPayout)postPaid();
          else events.push({type:'visible-chance',hint:{kind:'CHERRY_HOLD_NO_IMMEDIATE_PAYOUT'},round:s.seq});
        }
        return end();
      }
      case 'release':{
        if(!s.spin||!s.spin.hold||ev.round!==s.seq||s.spin.hold.reel!==ev.reel||
           s.spin.hold.token!==ev.token)return refuse();
        s.spin.hold=null;
        if(s.spin.positions.includes(-1))return end();
        if(s.settledSeq===s.seq)throw Error('duplicate round settlement');
        notice('RELEASE3');
        const info=lineInfo(s.spin.positions,!!s.mode);let paid=s.spin.paid||0,earned=null;
        postPaid();
        if(s.mode){
          s.bonusGross+=paid;
          if(s.bonusGross>(s.mode==='BIG'?280:98)){
            events.push({type:'bonus-complete',kind:s.mode,gross:s.bonusGross,round:s.seq});
            s.lastAwardG=s.normalG;s.lastAwardType=s.mode;s.sinceAward=0;s.mode=null;s.bonusGross=0;s.lamp=false;
          }
        }else if(s.flag&&(info.mask&BIT[s.flag])){
          earned=s.flag;
          const interval=s.flagInterval||s.sinceAward;
          s.chain=s.lastAwardG!==null&&interval<=100?s.chain+1:1;
          if(earned==='BIG')s.big++;else s.reg++;
          s.special=specialInterval(earned,s.flagPrevious,interval);
          events.push({type:'bonus-enter',kind:earned,round:s.seq,chain:s.chain,interval,special:s.special,drawG:s.flagDrawG,when:'registered'});
          s.mode=s.flag;s.flag=null;s.flagInterval=null;s.flagPrevious=null;s.flagDrawG=null;s.bonusGross=0;
          // Keep a direct notice readable until the next accepted lever.
        }else if(info.mask&BIT.REPLAY){
          s.stake=3;s.stakePaid=0;s.coinOut+=3;s.replayCount++;
          events.push({type:'replay',round:s.seq});
        }
        const hints=officialChance(s.spin.positions,s.spin.stops.map(a=>a.reel),!!s.spin.mode);
        if(!earned&&s.flag&&hints.length)events.push({type:'visible-reach',round:s.seq,hints});
        for(const hint of hints)events.push({type:'visible-chance',hint,round:s.seq});
        s.lastPay=paid;s.settledSeq=s.seq;s.spin=null;s.phase='IDLE';
        events.push({type:'settlement',round:s.seq,paid,earned,lines:info.lines});return end();
      }
      case 'reopen':{
        // A new seat session on the same saved cabinet. Only the production
        // host may copy the current shared game wallet into this pure model,
        // atomically with the existing V5 state. Never a new dedicated wallet.
        if(!s.closed||s.phase!=='IDLE'||ev.expectedBankSeq!==s.bankSeq||
           !Number.isSafeInteger(ev.virtualWallet)||ev.virtualWallet<0||
           !Number.isSafeInteger(ev.budget)||ev.budget<0)return refuse();
        s.virtualWallet=ev.virtualWallet;s.budget=ev.budget;s.invested=0;s.exchanged=0;
        s.closed=false;s.bankSeq++;s.lastStartedAt=null;
        events.push({type:'reopen',seq:s.bankSeq});return end();
      }
      case 'exit':{
        if(!live()||ev.expectedBankSeq!==s.bankSeq)return refuse();
        // Replay BET is not paid credit. Never exchange the free stake.
        const count=s.medals+s.stakePaid,yen=Math.round(count*17.85);
        s.virtualWallet+=yen;s.exchanged+=yen;s.medals=0;s.stake=0;s.stakePaid=0;s.closed=true;s.bankSeq++;
        events.push({type:'virtual-exchange',seq:s.bankSeq,medals:count,yen});return end();
      }
      default:return refuse();
    }
  }
  function publicView(s){
    return {phase:s.phase,positions:s.positions.slice(),spinning:s.phase==='SPIN'&&s.spin?s.spin.positions.map(i=>i<0):[false,false,false],waiting:s.phase==='WAIT',waitRemaining:s.phase==='WAIT'?s.spin.waitRemaining:0,
      lamp:s.lamp,lampStyle:s.lampStyle,mode:s.mode,big:s.big,reg:s.reg,g:s.sinceAward,diff:s.coinOut-s.coinIn,credit:Math.min(50,s.medals),tray:Math.max(0,s.medals-50),
      payout:s.lastPay,special:s.special,bet:s.stake,invested:s.invested,budget:s.budget,virtualWallet:s.virtualWallet};
  }
  return Object.freeze({SPEC,SPECS,STRIPS,BIT,LINES,TIMING,PUBLIC_CHANCE_LINES,visible,lineInfo,officialChance,reach7Lines,specialInterval,sample,fresh,apply,publicView,policy,stopChoice});
});
