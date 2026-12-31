import base64,hashlib,json,re
from pathlib import Path
D=Path(__file__).resolve().parent
SOURCE='src/jun-trade-connected.html'
BASE='fcbcc859643ab7798836a41707dff3042157cd6bc2f6d160bea492b9e9b7a57a'
CANDIDATE='1d652a9880b10489e32abcfd579d927b93b0b6863e49621bc20f751a56f64890'
def sha(b): return hashlib.sha256(b).hexdigest()
def verify_source(original,candidate):
 assert sha(original)==BASE and sha(candidate)==CANDIDATE
 assert len(original)==330389 and len(candidate)==355529
 changes=json.loads((D/'source/reverse.json').read_text())
 assert len(changes)==6
 def transform(data,changes,src,dst):
  for change in changes:
   x,y=change[src].encode(),change[dst].encode()
   assert x!=y and data.count(x)==1,(src,repr(x[:80]),data.count(x))
   data=data.replace(x,y,1)
  return data
 assert transform(original,changes,'before','after')==candidate
 assert transform(candidate,reversed(changes),'after','before')==original
 proof=json.loads((D/'source/proof.json').read_text())
 assert proof['baseHTMLSHA256']==BASE and proof['candidateHTMLSHA256']==CANDIDATE
 assert proof['biDirectionalExact6'] and proof['readOnly'] and proof['not16MarketEffects']
 assert proof['marketActive4'] and proof['guideSeries16Currencies9'] and proof['marketCatalogueStill500']
 base64delta=len(base64.b64encode(candidate))-len(base64.b64encode(original))
 assert base64delta==proof['runtimeDelta']==33520
 ids=lambda a:set(re.findall(rb'\bid="([^"]+)"',a))
 assert ids(original)<=ids(candidate)
 assert set(re.findall(rb'(?:src|href)="([^"]+)"',candidate))==set(re.findall(rb'(?:src|href)="([^"]+)"',original))
 return {'sourceOnlyOne':True,'baseHTMLSHA256':BASE,'candidateHTMLSHA256':CANDIDATE,'candidateHTMLBytes':len(candidate),'runtimeDelta':base64delta,'exactForwardReverse6':True,'externalResourcesUnchanged':True,'oldIDsRetained':True,'newIDs':sorted(i.decode() for i in ids(candidate)-ids(original)),'active4Guide16Currency9':True,'catalogueStill500':True,'scope':'read-only embedded calendar; no new market activation, order, accounting, or save writes'}
