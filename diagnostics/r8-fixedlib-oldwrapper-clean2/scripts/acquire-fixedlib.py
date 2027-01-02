"""Same repository official #424 artifact only. No downloaded executable. Never log signed URL/token."""
import argparse,hashlib,json,os,shutil,urllib.error,urllib.parse,urllib.request
from pathlib import Path
from phase2_contract import contract,run_identity,need,load,sha_file
from frozen_archive import pins,verify_raw_zip,regular
BASE=Path(__file__).resolve().parents[1]
HOST='api.github.com';REPO='takunet/junsei-simulator';PREFIX='https://api.github.com/repos/'+REPO+'/'
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*a,**k):return None
OPENER=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
def request_api(path,token):
 need(path in ('actions/runs/53289903885','actions/jobs/165031747659','actions/artifacts/18461409570','actions/artifacts/18461409570/zip'),'artifact API route')
 return urllib.request.Request(PREFIX+path,headers={'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'Junsei-fixedlib-artifact','Accept-Encoding':'identity'})
def api_json(path,token):
 with OPENER.open(request_api(path,token),timeout=45)as r:
  need(r.status==200 and r.geturl()==PREFIX+path,'unexpected API response')
  b=r.read(2*1024*1024+1);need(len(b)<=2*1024*1024,'API response cap');return json.loads(b)
def check_meta(run,job,artifact,p):
 need(run['id']==p['run'] and run['run_attempt']==1 and run['head_sha']==p['head']and run['head_branch']==p['headBranch'] and run['event']=='pull_request'and run['status']=='completed' and run['conclusion']=='failure'and run['repository']['full_name']==REPO,'original run mismatch')
 need(job['id']==p['job']and job['run_id']==p['run']and job['run_attempt']==1 and job['head_sha']==p['head']and job['status']=='completed'and job['conclusion']=='failure'and job['name']=='oldb_clean2','original job mismatch')
 need(all(next(x for x in job['steps']if x['number']==i)['conclusion']=='success'for i in (6,7,8,9,10,11,12,14)) and next(x for x in job['steps']if x['number']==13)['conclusion']=='failure','original steps/result mismatch')
 need(artifact['id']==p['artifact'] and artifact['name']=='r8-oldb-original-clean2-build-only-evidence'and artifact['size_in_bytes']==p['rawZIPBytes']and artifact['digest']=='sha256:'+p['rawZIP'] and artifact['expired'] is False and artifact['workflow_run']['id']==p['run']and artifact['workflow_run']['head_sha']==p['head']and artifact['workflow_run']['head_branch']==p['headBranch'],'original artifact mismatch/expired')
def redirect_authority(u):
 v=urllib.parse.urlsplit(u)
 # Signed Azure Actions object or GitHub Actions storage only; no arbitrary host/credentials.
 need(v.scheme=='https' and v.hostname is not None and (v.hostname.endswith('.blob.core.windows.net') or v.hostname.endswith('.actions.githubusercontent.com')) and v.username is None and v.password is None and v.port is None and not v.fragment and v.path not in ('','/') and bool(v.query),'unapproved artifact redirect authority')
 return v.hostname
def download_zip(dest,p,token):
 try:
  with OPENER.open(request_api('actions/artifacts/18461409570/zip',token),timeout=45)as r:
   raise RuntimeError('expected official signed redirect, not direct response')
 except urllib.error.HTTPError as e:
  need(e.code==302,'official artifact redirect not 302')
  location=e.headers.get('Location');need(isinstance(location,str),'artifact redirect missing')
  redirect_authority(location)
  e.close()
 # Separate request with no Authorization; never echo redirect URI in errors.
 try:
  req=urllib.request.Request(location,headers={'Accept-Encoding':'identity','User-Agent':'Junsei-fixedlib-artifact'})
  h=hashlib.sha256();n=0
  with OPENER.open(req,timeout=120)as r,dest.open('xb')as f:
   need(r.status==200 and r.geturl()==location,'unexpected signed object response')
   length=r.headers.get('Content-Length')
   if length is not None:need(int(length)==p['rawZIPBytes'],'signed object size header')
   for b in iter(lambda:r.read(1024*1024),b''):
    n+=len(b);need(n<=p['rawZIPBytes'],'signed object size cap');f.write(b);h.update(b)
   f.flush();os.fsync(f.fileno())
  need(n==p['rawZIPBytes']and h.hexdigest()==p['rawZIP'],'official fixed ZIP SHA/size')
 except Exception:
  raise RuntimeError('official fixed ZIP download/validation failed; preserve partial, no retry')from None
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--input',type=Path,required=True);ap.add_argument('--admission',type=Path,required=True);a=ap.parse_args()
 auth,_,_,scope=contract(a.admission,'root-approved-r8-fixedlib-oldwrapper-clean2-input-v1')
 need(scope=='fixedlib-oldwrapper-clean2' and auth['fixedLibAcquisitionGO'] is True,'new fixed lib approval')
 token=os.environ.get('R8_ARTIFACT_READ_TOKEN','');need(token and not token.isspace(),'same repo actions read token absent')
 root=a.input.resolve();need(root==Path('/home/runner/work/_temp/r70s-input'),'wrong input path')
 ctrl=root/'control';c=load(ctrl/'acquisition-receipt.json');need(c['success']is True and c['downloadedCodeExecuted']is False and len(c['artifacts'])==135,'strict acquisition absent')
 p=pins();out=root/'fixedlib-original';out.mkdir(exist_ok=False);receipt=ctrl/'fixedlib-acquisition-receipt.json';need(not receipt.exists()and shutil.disk_usage(root).free>=3*1024**3,'fixed artifact disk/receipt guard')
 data={'success':False,'originalOverallNG':True,'sourceArtifact':p['artifact'],'sourceRun':p['run'],'sourceJob':p['job'],'rawZIP':p['rawZIP'],'frozenLib':p['frozenLib'],'noDownloadedExec':True,'runIdentity':run_identity(auth)}
 try:
  run=api_json('actions/runs/53289903885',token);job=api_json('actions/jobs/165031747659',token);artifact=api_json('actions/artifacts/18461409570',token);check_meta(run,job,artifact,p)
  data['officialMetadataExact']={'run':run['id'],'job':job['id'],'artifact':artifact['id'],'oldConclusion':run['conclusion'],'rawDigest':artifact['digest'],'expiresAt':artifact['expires_at']}
  path=out/'raw-original.zip';download_zip(path,p,token)
  manifest=BASE/'locks/frozen-424-raw-members.json';ng=BASE/'locks/original-424-NG.json';need(sha_file(manifest)==p['rawManifestSHA256']and sha_file(ng)==p['originalNGSHA256'],'frozen evidence hash drift')
  libs=verify_raw_zip(path,p,load(manifest),ng.read_bytes(),load(BASE/'oldb-original-pins.json'),c)
  for i,b in enumerate(libs,1):
   dest=out/f'oldB{i}-libJolt.a'
   with dest.open('xb')as f:f.write(b)
   dest.chmod(0o444);regular(dest,p['frozenLib'],0o444)
  path.chmod(0o444)
  data.update(success=True,raw1134CRCAndSHA=True,old135ObjectsAndOrderExact=True,oldOriginal4ExactBoth=True,separateArchiveInputs=True)
 finally:
  with receipt.open('x')as f:json.dump(data,f,sort_keys=True,indent=2)
if __name__=='__main__':main()
