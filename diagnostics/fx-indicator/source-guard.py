"""Byte-only source contract. This file performs no game/browser/build actions."""
from pathlib import Path
from html.parser import HTMLParser
import json,hashlib,base64,sys
D=Path(__file__).resolve().parent
SOURCE='src/jun-trade-connected.html'
BASE='72f01558422fbb49f4894804fc2452af037f8c03f4a2f7dd2cfd1eea2f856456'
CANDIDATE='6b248803ff029f1c5b26401c61aa335273d167c60e736ca329a5e53ef0ed54f4'
PURE='1a44c82e492ae474569ffa6a814b8eb40d7f424c6af60c3aa6ace5b5701b1e02'
sha=lambda x:hashlib.sha256(x).hexdigest()
class Inspect(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=False);self.resources=[];self.meta=[];self.scripts=0;self.ids=[];self.titles=[];self.title=False
 def handle_starttag(self,t,attrs):
  a=dict(attrs)
  if t in ('html','meta','base'):self.meta.append((t,attrs))
  if t in ('link','iframe','img','audio','video','source','object','embed') or (t=='script' and attrs):self.resources.append((t,attrs))
  if t=='script':self.scripts+=1
  if t=='title':self.title=True
  if 'id' in a:self.ids.append(a['id'])
 def handle_endtag(self,t):
  if t=='title':self.title=False
 def handle_data(self,data):
  if self.title:self.titles.append(data)
def verify_source(base,candidate=None):
 base=Path(base).read_bytes() if isinstance(base,(str,Path)) else base
 candidate=(D/'source/candidate.html').read_bytes() if candidate is None else candidate
 pure=(D/'source/original-indicators.js').read_bytes();edits=json.loads((D/'source/reverse-edits.json').read_text())
 assert sha(base)==BASE and sha(candidate)==CANDIDATE and sha(pure)==PURE and candidate.count(pure)==1
 assert len(edits)==10
 old=base.decode('utf8');new=candidate.decode('utf8');a=old
 forbidden=['fetch(','XMLHttpRequest','WebSocket','localStorage','indexedDB','postMessage','https://','http://','import(','navigator.sendBeacon','EventSource']
 for prior,next_ in edits:
  assert a.count(prior)==1
  assert all(next_.count(k)<=prior.count(k) for k in forbidden),[(k,prior.count(k),next_.count(k)) for k in forbidden if next_.count(k)>prior.count(k)]
  a=a.replace(prior,next_,1)
 assert a.encode('utf8')==candidate
 for prior,next_ in reversed(edits):
  assert a.count(next_)==1;a=a.replace(next_,prior,1)
 assert a.encode('utf8')==base
 x=Inspect();y=Inspect();x.feed(old);y.feed(new)
 assert old.startswith('<!doctype html>') and new.startswith('<!doctype html>') and x.meta==y.meta and x.titles==y.titles and x.resources==y.resources and y.scripts-x.scripts==3
 added=set(y.ids)-set(x.ids);assert set(x.ids)<=set(y.ids) and len(y.ids)==len(set(y.ids));assert {'indicatorSettings','indicatorFocusSettings','indicatorDialog','indicatorReadout','indicatorCurrent','indicatorCurrentStatus','indicatorApply','indicatorCancel','indicatorReset'}<=added
 return {'productSource':SOURCE,'baseHTMLSHA256':sha(base),'candidateHTMLSHA256':sha(candidate),'originalPureModuleSHA256':sha(pure),'originalPureModuleEmbeddedExactlyOnce':True,'candidateBytes':len(candidate),'baseBytes':len(base),'base64Delta':len(base64.b64encode(candidate))-len(base64.b64encode(base)),'exactForwardReverse10':True,'doctypeHeadMetadataCSPResourcesTitlesUnchanged':True,'newInlineScripts':y.scripts-x.scripts,'newIDs':sorted(added),'newRemoteResourceOrPackage':False,'addedNetworkOrStorageTokens':False,'newThirdPartyLicenseDependency':False,'scope':'source-only checks; real egress/UI and full artifact checks separate'}
if __name__=='__main__':print(json.dumps(verify_source(sys.argv[1]),ensure_ascii=False,indent=2))
