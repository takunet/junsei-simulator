"""Source-only exact R2 two-source prior P1 inverse verification, no build."""
from pathlib import Path
import json,hashlib,base64,sys
from html.parser import HTMLParser
D=Path(__file__).resolve().parent;SOURCE='src/jun-trade-connected.html';CHANNEL='src/jun-finance-channel.js';SOURCES={SOURCE,CHANNEL};BASE='72f01558422fbb49f4894804fc2452af037f8c03f4a2f7dd2cfd1eea2f856456';BASE_CHANNEL='8ccd4bab251bce054bda17494b6848732c96afc6f055a3577e80f7d1d2172ba0';R2='5829b3bce478018596f08ef75a96d21f261341b0a6bc464a9cd9a5ceb04092aa';CANDIDATE='fcbcc859643ab7798836a41707dff3042157cd6bc2f6d160bea492b9e9b7a57a';CANDIDATE_CHANNEL='1967722bb4ba66f2b8b7aac52d415f4e0d59cd575166f7808127c9d18f1a1cec';R1='6b248803ff029f1c5b26401c61aa335273d167c60e736ca329a5e53ef0ed54f4';PURE='1a44c82e492ae474569ffa6a814b8eb40d7f424c6af60c3aa6ace5b5701b1e02';PATCH='65bf8bf3737b2f23f617ab49dbff90466311b99fb851b57d892cc1b27b2146bc';sha=lambda b:hashlib.sha256(b).hexdigest()
class Inspect(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=False);self.meta=[];self.resources=[];self.ids=[];self.scripts=0
 def handle_starttag(self,t,attrs):
  if t in ('html','meta','base'):self.meta.append((t,attrs))
  if t in ('link','iframe','img','audio','video','source','object','embed') or (t=='script' and attrs):self.resources.append((t,attrs))
  if t=='script':self.scripts+=1
  a=dict(attrs)
  if 'id'in a:self.ids.append(a['id'])
def reverse(b,edits):
 a=b.decode()
 for old,new in reversed(edits):assert a.count(new)==1;a=a.replace(new,old,1)
 return a.encode()
def forward(b,edits):
 a=b.decode()
 for old,new in edits:assert a.count(old)==1;a=a.replace(old,new,1)
 return a.encode()
def verify_source(base,base_channel,candidate=None,candidate_channel=None):
 base=Path(base).read_bytes() if isinstance(base,(str,Path)) else base;base_channel=Path(base_channel).read_bytes() if isinstance(base_channel,(str,Path)) else base_channel
 candidate=(D/'source/candidate.html').read_bytes() if candidate is None else candidate;candidate_channel=(D/'source/candidate-channel.js').read_bytes() if candidate_channel is None else candidate_channel
 pure=(D/'source/original-indicators.js').read_bytes();pref=(D/'source/preference-contract.js').read_bytes();adapter=(D/'source/preference-adapter.js').read_bytes();r1=json.loads((D/'source/reverse-r1.json').read_text());r2=json.loads((D/'source/reverse-r2.json').read_text());r3=json.loads((D/'source/reverse-r3.json').read_text())
 assert sha(base)==BASE and sha(base_channel)==BASE_CHANNEL and sha(candidate)==CANDIDATE and sha(candidate_channel)==CANDIDATE_CHANNEL and sha(pure)==PURE and candidate.count(pure)==1
 assert sha((D/'source/product-source.patch').read_bytes())==PATCH and len(r1)==10 and len(r2[SOURCE])==12 and len(r2[CHANNEL])==5
 r2exact=reverse(candidate,r3[SOURCE]);assert sha(r2exact)==R2 and len(candidate)-len(r2exact)==30 and len(r3[SOURCE])==1 and r3[CHANNEL]==[];assert r3[SOURCE][0][1]==r3[SOURCE][0][0]+'#jumpPosition{min-width:44px}\n';previous=reverse(r2exact,r2[SOURCE]);assert sha(previous)==R1 and reverse(previous,r1)==base and forward(forward(forward(base,r1),r2[SOURCE]),r3[SOURCE])==candidate
 assert reverse(candidate_channel,r2[CHANNEL])==base_channel and forward(base_channel,r2[CHANNEL])==candidate_channel
 assert candidate.count(pref)==candidate_channel.count(pref)==candidate_channel.count(adapter)==1 and adapter not in candidate
 assert b'jun_trade_indicator_prefs_v1' not in candidate and candidate_channel.count(b'jun_trade_indicator_prefs_v1')==1
 assert candidate_channel.count(b'store.setItem(key,raw)')==1 and b'win.localStorage.getItem(key)' in candidate_channel
 x=Inspect();y=Inspect();x.feed(base.decode());y.feed(candidate.decode());assert base.startswith(b'<!doctype html>') and candidate.startswith(b'<!doctype html>') and x.meta==y.meta and x.resources==y.resources and set(x.ids)<=set(y.ids) and len(y.ids)==len(set(y.ids))
 assert {'indicatorSettings','indicatorFocusSettings','indicatorDialog','indicatorPreferenceStatus','indStyleDetails','indColor_sma1','indWidth_sma1','indColor_histUp'}<=set(y.ids)
 delta=len(base64.b64encode(candidate))-len(base64.b64encode(base));cd=len(candidate_channel)-len(base_channel)
 return {'productSources':sorted(SOURCES),'baseHTMLSHA256':sha(base),'candidateHTMLSHA256':sha(candidate),'baseChannelSHA256':sha(base_channel),'candidateChannelSHA256':sha(candidate_channel),'originalPureModuleSHA256':sha(pure),'originalPureModuleEmbeddedExactlyOnce':True,'sharedPreferenceContractExactBoth':True,'fixedParentPreferenceStorageAdapterOnly':True,'candidateHTMLBytes':len(candidate),'base64Delta':delta,'channelDelta':cd,'runtimeDelta':delta+cd,'exactForwardReverse18Plus10':True,'R3OnlyCSSJumpPositionMinWidth44':True,'R2SourceRetainedExact':True,'directPatchSHA256':PATCH,'doctypeMetadataCSPResourcesUnchanged':True,'newThirdPartyResourceOrDependency':False,'scope':'source-only checks; actual real browser storage/visibility separate'}
if __name__=='__main__':print(json.dumps(verify_source(sys.argv[1],sys.argv[2]),ensure_ascii=False,indent=2))
