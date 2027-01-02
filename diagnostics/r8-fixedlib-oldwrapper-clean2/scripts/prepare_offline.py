"""Build-stage unpacking only after independently reviewed acquisition receipt & exact layout.
No interpreter/SDK/Node execution. Invoked inside isolated non-root namespace in future CI."""
import argparse,base64,json,os,shutil,tarfile,sys
from pathlib import Path
from acquire import BASE,load,dump,need,digest,sha_file,clean
def safe_rel(root,text):
 n='.' if text=='.' else clean(text);p=(root/n).resolve();need(p.is_relative_to(root.resolve()),'layout path escapes');return p
from phase2_contract import contract,run_identity
from safe_unpack import materialize
from acquire import verify_manifest_safety
def unpack(raw,ctrl,key,root,receipt,expected,package=None):
 need(shutil.disk_usage(root.parent).free>=3*1024**3,'materialization disk floor')
 x=receipt['artifacts'][key];p=raw/(key+'.tar');m=load(ctrl/(key+'.members.json'))
 need(sha_file(p)==x['archive']['sha256'],'raw archive changed after acquisition')
 obj={'rootHeader':m['rootHeader'],'members':m['members']}
 if m.get('canonicalAliasProof'):obj['canonicalAliasProof']=m['canonicalAliasProof']
 need(digest(obj)==x['membersSHA256'] and len(m['members'])==x['memberCount']and m['totalRegularBytes']==x['regularBytes'],'actual tar manifest changed')
 inv=None
 if package:
  e=expected['npm'][key];inv=load(ctrl/(key+'.inventory.json'))
  need(package==e['package']and x['archive']['sha256']==e['expectedArchive']['sha256']and x['membersSHA256']==e['expectedStrictManifest']['membersSHA256']and digest(inv['rawRecords'])==e['expectedRawRecordsSHA256']and inv['scanComplete']and not inv['unsafeIssues'],'actual npm post-acquisition expectation mismatch')
  verify_manifest_safety(m,'package',False)
 else:
  e=expected['sourceSDKNodeActualPrior'][key]['expectedReceiptExact'];need(x==e,'source/SDK expected receipt mismatch')
  pins=load(BASE/'pins.json');prefix=next((q['root']for q in pins['source']if q['key']==key),'install'if key=='sdk'else 'node-v24.19.0-linux-x64')
  verify_manifest_safety(m,prefix,key in ('sdk','node'))
 proof=materialize(p,root,m,inv,package);dump(ctrl/(key+'.realized-'+root.name+'.json'),proof);return root
def compare_actual_layout(prior,current,a,approved):
 change={'scope','runIdentity','layoutIndependentGO','configurationApproved','downloadedExecutablesApproved'}
 need(set(prior)==set(current)and len(prior)==23 and all(prior[k]==current[k]for k in prior if k not in change),'current stable layout fields differ from actual #404')
 need(prior['scope']=='layout-only'and prior['layoutIndependentGO']is False and prior['configurationApproved']is False and prior['downloadedExecutablesApproved']is False,'prior actual layout scope')
 need(current['scope']=='fixedlib-oldwrapper-clean2'and current['layoutIndependentGO']is True and current['configurationApproved']is True and current['downloadedExecutablesApproved']is True and current['downloadedExecutableInvoked']is False and current['buildPrepared']is False and current['runIdentity']['executionScope']=='fixedlib-oldwrapper-clean2'and current['runIdentity']['officialMain']==a['officialMain']and current['hostClosure']==a['approvedHostClosureSHA256'],'current explicit research scope/layout')
 for k,v in {'expectedNormalizedLiteralTextSHA256':'normalizedCandidateLiteralTextSHA256','expectedResolvedLiteralTextSHA256':'resolvedCandidateLiteralTextSHA256','expectedActualSDKExecHashes':'sdkExecHashes','expectedActualSdkManifestSHA256':'sdkVerifiedMemberManifestSHA256','expectedActualNodeManifestSHA256':'nodeVerifiedMemberManifestSHA256','expectedHostClosureSHA256':'hostClosure','expectedActualSdkCacheSHA256':'sdkCacheManifestSHA256','expectedActualSdkCacheMemberCount':'sdkCacheMemberCount','expectedActualInstalledLockPaths':'canonicalNpmInstallPaths'}.items():
  need(approved[k]==current[v],'current actual layout differs from independently approved scope '+v)
 return True
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--input-root',required=True,type=Path);ap.add_argument('--work',required=True,type=Path);ap.add_argument('--admission',required=True,type=Path);args=ap.parse_args()
 a,expected,layout,scope=contract(args.admission,'root-approved-r8-fixedlib-oldwrapper-clean2-isolated-v1')
 need(scope=='fixedlib-oldwrapper-clean2' and os.getuid()!=0,'build-pair ordinary runner required')
 raw=args.input_root/'bytes';ctrl=args.input_root/'control';receipt=load(ctrl/'acquisition-receipt.json')
 need(receipt.get('success')is True and receipt['phase']=='build-input-only'and receipt.get('downloadedCodeExecuted')is False and receipt.get('strictAcceptedNow')==135 and len(receipt['artifacts'])==135 and receipt['runIdentity']==run_identity(a)and receipt['hostToolAndImageClosureSHA256']==expected['hostToolAndImageClosureSHA256'],'unverified same-run actual135 input')
 need(set(receipt['artifacts'])==set(expected['sourceSDKNodeActualPrior'])|set(expected['npm']),'actual input identity set differs')
 # Check all retained archive/manifest hashes again before any materialization.
 for key,x in receipt['artifacts'].items():
  need(sha_file(raw/(key+'.tar'))==x['archive']['sha256'],'post-receipt archive SHA mismatch: '+key)
  m=load(ctrl/(key+'.members.json'));obj={'rootHeader':m['rootHeader'],'members':m['members']}
  if m.get('canonicalAliasProof'):obj['canonicalAliasProof']=m['canonicalAliasProof']
  need(digest(obj)==x['membersSHA256'],'post-receipt manifest mismatch: '+key)
 w=args.work.resolve();w.mkdir(parents=True,exist_ok=False)
 p=load(BASE/'pins.json');npm_closure=load(BASE/'locks/npm-closure.json')
 npm_install_path_count=len(npm_closure['packages']);need(npm_install_path_count==134 and len(npm_closure['uniqueTarballs'])==131,'layout npm closure count differs')
 ex=w/'extracted';ex.mkdir()
 native=unpack(raw,ctrl,'native',ex/'native-root',receipt,expected)/p['source'][1]['root']
 sdkroot=unpack(raw,ctrl,'sdk',ex/'sdk-root',receipt,expected);noderoot=unpack(raw,ctrl,'node',ex/'node-root',receipt,expected)
 sdk=safe_rel(sdkroot,layout['sdkPrefix']);node=safe_rel(noderoot,layout['nodePrefix'])
 emcc=safe_rel(sdk,layout['sdkEmcc']);empp=safe_rel(sdk,layout['sdkEmpp']);dis=safe_rel(sdk,layout['sdkWasmDis']);binder=safe_rel(sdk,layout['sdkBinder']);toolchain=safe_rel(sdk,layout['sdkCMakeToolchain']);nodeexec=safe_rel(node,layout['nodeExec'])
 cache=safe_rel(sdk,layout['sdkCacheRel']);need(cache.is_dir() and layout['cachePolicy']=='same-verified-sdk-initial-cache-copy-per-variant','initial cache layout unapproved')
 for t in (emcc,empp,dis,binder,toolchain,nodeexec):need(t.is_file(),'approved SDK file missing '+str(t))
 need((sdk/'emscripten'/ 'emcc').resolve()==emcc,'SDK layout not upstream/emscripten for upstream CMake')
 # Upstream was built under EMSDK/upstream; create an isolated symlink, not a source edit.
 emsdk=w/'emsdk';emsdk.mkdir();(emsdk/'upstream').symlink_to(sdk,target_is_directory=True)
 npmroot=w/'npm-closure';npmroot.mkdir()
 pkg_cache=w/'unpacked-npm';pkg_cache.mkdir();pkg_paths={}
 for t in npm_closure['uniqueTarballs']:
  pkg_paths[t['key']]=unpack(raw,ctrl,t['key'],pkg_cache/t['key'],receipt,expected,t)/'package'
 installed_expected={}
 for t in sorted(npm_closure['packages'],key=lambda v:(v['lockPath'].count('node_modules/'),v['lockPath'])):
  dest=npmroot/clean(t['lockPath']);need(not dest.exists(),'duplicate installed lock path')
  dest.parent.mkdir(parents=True,exist_ok=True);shutil.copytree(pkg_paths[t['tarKey']],dest,symlinks=False)
  pkg=load(dest/'package.json');need(pkg['name']==t['name'] and pkg['version']==t['version'],'unpacked lock identity mismatch')
  mm=load(ctrl/(t['tarKey']+'.members.json'))
  from safe_unpack import verify_realized
  # Verify each package immediately, before its nested lock paths are subsequently installed.
  localmap={n[len('package/'):]:v for n,v in mm['members'].items()if n.startswith('package/')}
  verify_realized(dest,{'members':localmap})
  for name,v in localmap.items():
   rel=clean(t['lockPath']+'/'+name);need(rel not in installed_expected,'duplicate actual installed npm member');installed_expected[rel]=v
  if 'package'in mm['members']:
   need(t['lockPath']not in installed_expected,'duplicate package root');installed_expected[t['lockPath']]=mm['members']['package']
 verify_realized(npmroot,{'members':installed_expected})
 need(sha_file(a['approvedHostPython'])==expected['priorHostTools']['python3']['sha256']and sha_file(a['approvedHostCMake'])==expected['priorHostTools']['cmake']['sha256'],'host Python/CMake drift after actual acquisition')
 cli=npmroot/npm_closure['executionOnlyCLI']['entry'];need(cli.is_file(),'pinned dts CLI missing')
 wsrc={}
 for mode in ('A','B'):
  wsrc[mode]=unpack(raw,ctrl,'wrapper',ex/(mode+'-root'),receipt,expected)/p['source'][0]['root']
 # Exact actual layout and initial SDK cache member digest; all source archive bytes/files verified by materialize.
 sdkmanifest=load(ctrl/'sdk.members.json')['members'];nodemanifest=load(ctrl/'node.members.json')['members']
 for layout_member_path,x in layout['pinnedLayoutMembers'].items():
  if layout_member_path in ('cacheMemberCount','cacheCanonicalManifestSHA256'):continue
  actual=(nodemanifest if layout_member_path.startswith(layout['nodePrefix']+'/')else sdkmanifest).get(layout_member_path)
  need(actual==x,'approved layout member metadata differs '+layout_member_path)
 cacheRows={n:v for n,v in sdkmanifest.items()if n.startswith(layout['sdkPrefix']+'/'+layout['sdkCacheRel']+'/')or n==layout['sdkPrefix']+'/'+layout['sdkCacheRel']}
 need(len(cacheRows)==layout['pinnedLayoutMembers']['cacheMemberCount']and digest(cacheRows)==layout['pinnedLayoutMembers']['cacheCanonicalManifestSHA256'],'initial SDK cache manifest mismatch')
 # Produce candidate literal config text and its actual substituted-path hash; do NOT create/execute a config or give approval.
 values=layout['emConfigAssignments'];allowed={'LLVM_ROOT','BINARYEN_ROOT','EMSCRIPTEN_ROOT','NODE_JS','PYTHON'}
 need(set(values)==allowed,'unexpected literal config candidate')
 replacements={'@SDK@':str(sdk),'@NODE@':str(nodeexec),'@PYTHON@':a['approvedHostPython']}
 def literal_candidate(x):
  need(isinstance(x,str),'candidate value not a literal string')
  for k,v in replacements.items():x=x.replace(k,v)
  need('@'not in x and Path(x).is_absolute()and Path(x).exists(),'candidate config path absent/unresolved')
  return x
 def literal_text(rows):return ''.join(k+' = '+repr(v)+'\n'for k,v in sorted(rows.items()))
 normalized=literal_text(values);resolved=literal_text({k:literal_candidate(v)for k,v in values.items()})
 import hashlib
 layout_receipt={'scope':'fixedlib-oldwrapper-clean2','actualInput135':True,'runIdentity':run_identity(a),'allRealizedArchiveFilesVerified':True,'sdkCacheManifestSHA256':digest(cacheRows),'sdkCacheMemberCount':len(cacheRows),'sdkLayoutCandidateSHA256':a['approvedLayoutCandidateSHA256'],'sdkVerifiedMemberManifestSHA256':receipt['artifacts']['sdk']['membersSHA256'],'nodeVerifiedMemberManifestSHA256':receipt['artifacts']['node']['membersSHA256'],'layoutIndependentGO':True,'configurationApproved':True,'downloadedExecutablesApproved':True,'downloadedExecutableInvoked':False,'hostClosure':receipt['hostToolAndImageClosureSHA256'],'literalConfigCandidate':values,'normalizedCandidateLiteralText':normalized,'normalizedCandidateLiteralTextSHA256':hashlib.sha256(normalized.encode()).hexdigest(),'resolvedCandidateLiteralText':resolved,'resolvedCandidateLiteralTextSHA256':hashlib.sha256(resolved.encode()).hexdigest(),'sdkExecHashes':{str(k):sha_file(k)for k in (emcc,empp,dis,binder,toolchain,nodeexec,cli)},'canonicalNpmInstallPaths':npm_install_path_count,'strictSelectedInputObjects':135,'buildPrepared':False}
 # Before any downloaded executable, current actual layout must match all stable fields of original #404 receipt.
 prior_path=BASE/'locks/actual-404-layout-receipt-original.json';prior=load(prior_path)
 need(sha_file(prior_path)==a['approvedActualLayoutReceiptSHA256'],'original #404 layout receipt changed')
 compare_actual_layout(prior,layout_receipt,a,layout)
 dump(ctrl/'realized-layout-receipt.json',layout_receipt)
 dump(ctrl/'layout-against-404-proof.json',{'scope':'current actual complete layout before any downloaded executable; stable fields exact #404 plus explicit independent build-pair scope','originalActualLayoutSHA256':sha_file(prior_path),'currentActualLayoutSHA256':sha_file(ctrl/'realized-layout-receipt.json'),'currentRunIdentity':run_identity(a),'stableFieldsExact':18,'approvalAndCurrentRunFieldsExplicit':True,'downloadedExecutableInvoked':False,'actualInput135':True,'actualInstalled134':True,'product':False})
 # Config literal text exactly the actual approved #404 path/hash, not an arbitrary eval.
 emconfig=w/'emscripten-config.py';emconfig.write_text(resolved)
 need(sha_file(emconfig)==layout['expectedResolvedLiteralTextSHA256']==layout_receipt['resolvedCandidateLiteralTextSHA256'],'generated literal config hash differs from #404')
 shim=w/'shim';shim.mkdir()
 # Upstream invokes npx webidl-dts-gen only. No npm, no install/postinstall, no cache ambiguity.
 npx=shim/'npx'
 npx.write_text('#!/bin/sh\nset -eu\n[ "$#" = 9 ] && [ "$1" = webidl-dts-gen ] && [ "$2" = -e ] && [ "$3" = -d ] && [ "$4" = -i ] && [ "$5" = jolt.idl ] && [ "$6" = -o ] && [ "$8" = -n ] && [ "$9" = Jolt ] && { [ "$7" = "$R70_SOURCE/dist/types.d.ts" ] || [ "$7" = "$R70_SOURCE/dist//types.d.ts" ]; } && [ "$(pwd -P)" = "$R70_SOURCE/Build/R70S" ] || exit 74\nshift\nexec "$R70_NODE" "$R70_CLI" "$@"\n');npx.chmod(0o755)
 for name in ('npm','corepack','pnpm','yarn'):
  blocked=shim/name;blocked.write_text('#!/bin/sh\necho "Unapproved package manager invocation" >&2\nexit 75\n');blocked.chmod(0o755)
 values={'nativeSource':str(native),'emsdk':str(emsdk),'sdk':str(sdk),'sdkCache':str(cache),'emcc':str(emcc),'empp':str(empp),'wasmDis':str(dis),'binder':str(binder),'toolchain':str(toolchain),'node':str(nodeexec),'cli':str(cli),'shim':str(shim),'emconfig':str(emconfig),'A':str(wsrc['A']),'B':str(wsrc['B']),'python':a['approvedHostPython'],'cmake':a['approvedHostCMake'],'npmPackagePaths':npm_install_path_count,'npmTarballs':len(npm_closure['uniqueTarballs']),'noNpmLifecycle':True,'downloadedExecutableInvoked':False,'sourcePhysicsModified':False}
 for k in ('emcc','empp','wasmDis','binder','toolchain','node','cli','python','cmake','emconfig'):values[k+'SHA256']=sha_file(values[k])
 values.update(runIdentity=run_identity(a),actualInput135Verified=True,layoutApproved=True,hostClosure=receipt['hostToolAndImageClosureSHA256'],currentActualLayoutSHA256=sha_file(ctrl/'realized-layout-receipt.json'),original404LayoutSHA256=sha_file(prior_path),layoutAgainst404ProofSHA256=sha_file(ctrl/'layout-against-404-proof.json'))
 dump(w/'prepared-offline.json',values)
if __name__=='__main__':main()
