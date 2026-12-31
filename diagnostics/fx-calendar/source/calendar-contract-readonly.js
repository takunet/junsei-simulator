/* JUN TRADE economic calendar: read-only legacy projection and a future-version
 * schedule/release contract prototype. NOT connected to price, orders, account,
 * persistence or market500. No network, external prices or real-money advice. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.JunTradeCalendarContract=api})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const SPAN=160,LEGACY_FIRST=17292,STEP=15,MAXT=10000000,VERSION=2;
const CURRENCIES=Object.freeze(['USD','EUR','GBP','AUD','NZD','CAD','CHF','SGD','JPY']);
const INDICES=Object.freeze(['世界株','日本株','信用ストレス','原油','地域通貨','変動性','金','米10年債利回り']);
const freeze=x=>Object.freeze(x),zero=n=>n===0?0:n,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),integer=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b,fail=s=>{throw new RangeError(s)};
// Numeric units are integers. All simulated values are example calibration,
// NEVER copied real release values. Rates are policy-change bp, not rate level.
const raw=[
 ['us-payroll','米雇用統計（NFP）','USD','労働','月次',12,'千人（前月比）',150,90,25,-350,500,'https://www.bls.gov/schedule/news_release/empSit.htm','米雇用統計','米国'],
 ['us-cpi','米消費者物価指数（CPI）','USD','物価','月次',12,'前年比0.1%単位',28,8,1,-20,120,'https://www.bls.gov/schedule/news_release/cpi.htm'],
 ['us-pce','米PCE物価指数','USD','物価','月次',12,'前年比0.1%単位',25,6,1,-20,100,'https://www.bea.gov/data/personal-consumption-expenditures-price-index'],
 ['us-gdp','米実質GDP速報','USD','成長','四半期',4,'前期比年率0.1%単位',22,12,2,-90,120,'https://www.bea.gov/news/schedule/next-year'],
 ['fomc','FOMC政策決定','USD','金利政策','通常年8回の会合（議題は変動）',8,'政策金利変更幅bp',0,0,25,-50,50,'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm'],
 ['eur-hicp','ユーロ圏HICP速報','EUR','物価','月次速報',12,'前年比0.1%単位',23,7,1,-30,120,'https://ec.europa.eu/eurostat/web/hicp/information-data','ユーロ圏物価','欧州'],
 ['ecb','ECB政策決定','EUR','金利政策','約6週ごと',8,'政策金利変更幅bp',0,0,25,-50,50,'https://www.ecb.europa.eu/ecb/decisions/govc/html/index.en.html'],
 ['uk-cpi','英国消費者物価指数（CPI）','GBP','物価','月次',12,'前年比0.1%単位',29,9,1,-20,150,'https://www.ons.gov.uk/economy/inflationandpriceindices/methodologies/howwepublishourconsumerpricesoutputs'],
 ['boe','英中央銀行MPC','GBP','金利政策','通常年8回',8,'政策金利変更幅bp',0,0,25,-50,50,'https://www.bankofengland.co.uk/faq/inflation-and-interest-rates','英中銀会合','英国'],
 ['jp-cpi','全国消費者物価指数（CPI）','JPY','物価','月次',12,'前年比0.1%単位',22,7,1,-30,100,'https://www.stat.go.jp/english/data/cpi/1582.html'],
 ['boj','日銀金融政策決定会合','JPY','金利政策','通常年8回',8,'政策金利変更幅bp',0,0,10,-30,30,'https://www.boj.or.jp/en/about/education/oshiete/seisaku/b20.htm','日銀会合','日本'],
 ['rba','豪RBA金融政策決定','AUD','金利政策','通常年8回',8,'キャッシュレート変更幅bp',0,0,25,-50,50,'https://www.rba.gov.au/monetary-policy/int-rate-decisions/index.html'],
 ['rbnz','NZ RBNZ OCR政策決定','NZD','金利政策','2026年7回、2027年から8回予定',8,'OCR変更幅bp',0,0,25,-50,50,'https://www.rbnz.govt.nz/en/news-and-events/how-we-release-information/ocr-decision-dates-and-financial-stability-report-dates-to-feb-2028'],
 ['boc','カナダ中銀政策決定','CAD','金利政策','通常年8回',8,'政策金利変更幅bp',0,0,25,-50,50,'https://www.bankofcanada.ca/core-functions/monetary-policy/decision-making-process/'],
 ['snb','スイスSNB金融政策評価','CHF','金利政策','通常四半期',4,'政策金利変更幅bp',0,0,25,-50,50,'https://www.snb.ch/en/the-snb/mandates-goals/monetary-policy/decisions'],
 ['mas','シンガポールMAS為替政策','SGD','為替政策','四半期',4,'S$NEER政策スタンス（−1緩和/0維持/+1引締め）',0,0,1,-1,1,'https://www.mas.gov.sg/monetary-policy/Singapores-Monetary-Policy-Framework/faqs/section-4']
];
const RELEASES=freeze(raw.map(([id,name,currency,kind,cadence,weight,unit,base,variation,step,min,max,source,legacyName,legacyArea])=>freeze({id,name,currency,kind,cadence,weight,unit,base,variation,step,min,max,source,legacyName:legacyName??null,legacyArea:legacyArea??null})));
const lookup=new Map(RELEASES.map(p=>[p.id,p]));const legacy=new Map(RELEASES.filter(p=>p.legacyName).map(p=>[p.legacyName,p]));
const publicProfile=p=>freeze({type:p.id,name:p.name,currency:p.currency,kind:p.kind,unit:p.unit,source:p.source,realCadence:p.cadence});
const clock=t=>t*STEP;
function legacySlotRecord(m,seed,d,asOf){
 if(d<0||d>asOf||d<1)return null;
 // The schedule was already public one game tick before release. Query only past/current.
 const prev=m.news(seed,d-1);if(prev.nextTick!==d||!legacy.has(prev.nextName))fail('legacy schedule does not match the canonical cadence');
 const p=legacy.get(prev.nextName),n=m.news(seed,d),v=n.published;
 // A market500 bulletin may override published, keeping internal base fields.
 // Name/tick/area must identify the same *scheduled* item. Never infer its result
 // from the overwritten direction/amplitude or a currency chart.
 const known=v&&v.tick===d&&v.name===p.legacyName&&v.area===p.legacyArea&&typeof v.title==='string';
 return freeze({...publicProfile(p),name:p.legacyName,referenceLabel:p.name,referenceSourceOnly:true,key:'scheduled-v1@'+d,sourceKind:'scheduled',dueTick:d,gameSeconds:clock(d),status:known?'published':'masked-result-unavailable',publishedTick:known?d:null,headline:known?v.title:null,forecast:null,actual:null,previous:null,resultKind:known?'qualitative-game-headline':'unavailable-from-public-view',priceEffectOwner:'existing-regular-engine'});
}
function projectExisting(E,a,{asOf=a?.tick,history=4}={}){
 if(!E||typeof E.forAccount!=='function'||E.STEP!==STEP||!a||!integer(asOf,0,a.tick)||!integer(a.tick,0,E.MAXT)||!integer(a.seed,1,0xffffffff)||!integer(history,0,12))fail('invalid calendar context');
 const m=E.forAccount(a),n=m.news(a.seed,asOf),next=n.nextTick;
 if(!integer(next,asOf+1,MAXT+SPAN)||next-asOf>SPAN||(next-LEGACY_FIRST)%SPAN!==0||!legacy.has(n.nextName))fail('canonical regular schedule changed; use versioned adapter');
 const p=legacy.get(n.nextName),upcoming=next<=MAXT?freeze({...publicProfile(p),name:p.legacyName,referenceLabel:p.name,referenceSourceOnly:true,key:'scheduled-v1@'+next,sourceKind:'scheduled',status:'announced',dueTick:next,gameSeconds:clock(next),remainingTicks:next-asOf,forecast:null,actual:null,previous:null,publishedTick:null,resultKind:'not-yet-published',priceEffectOwner:'existing-regular-engine'}):null;
 const past=[];for(let t=next-SPAN,i=0;i<history&&t>=1;i++,t-=SPAN){const item=legacySlotRecord(m,a.seed,t,asOf);if(item)past.push(item)}
 const b=n.bulletin; // only the public, already-arrived market500 bulletin
 const historical=b&&b.tick<=asOf?freeze({sourceKind:'historical-market',key:b.key,event:b.event??null,publishedTick:b.tick,headline:b.title,phase:b.phase,source:b.source??null}):null;
 return freeze({version:1,asOf,regularSpanTicks:SPAN,gameClockOnly:true,marketCatalogueCount:m.tapeCatalogueCount,marketCatalogueVersion:m.marketCatalogueVersion??null,upcoming,past:freeze(past),historical,priceEffectOwner:'existing-engine-unchanged',numericReleaseAvailable:false});
}
return freeze({SPAN,STEP,LEGACY_FIRST,RELEASES,CURRENCIES,projectExisting});
});
