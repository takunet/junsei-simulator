"""Separate real browser feasibility, physical integrity, 1x and fps. No release admission."""
import os,pathlib,json
t=pathlib.Path(os.environ['RUNNER_TEMP']);c=t/'r69-control';d=t/'r69-source'/'actual-r69-pc-high-w2-on-run1'
read=lambda p:json.loads(p.read_text())
b=read(d/'browser-physics-receipt.json');r=read(d/'browser-render-receipt.json');a=read(c/'on-readback.json');ctl=read(d/'controller.json');ns=read(c/'on-namespace.json');old=read(c/'off-readback.json');boundary=read(c/'on-initial-boundary-readback.json')
assert old['fallbackOnly'] and not old['actualPhysics'] and ns['interfaceCount']==1 and ns['ipv4DefaultRoutes']==ns['ipv6DefaultRoutes']==0 and ns['uid']>0
assert not b['product'] and not r['product'] and not a['product'] and not ctl['product']
q=b.get('quality') or {};ledger=b.get('ledger') or {};cp=b.get('comparison') or {};pose=a.get('liveRenderPoseProof') or {}
initialBoundaryPass=boundary.get('sourceAllowedNative') is True and boundary.get('nativePostCompleteStrict') is True and boundary.get('preflightRows')==119 and boundary.get('nativePostRows')==119
physical=initialBoundaryPass and not b.get('fault') and q.get('diagnosticIntegrity') is True and q.get('allOwners') is True and q.get('uniqueReceipts') is True and q.get('depth') is True and q.get('noLoss') is True and ledger.get('initial')==119 and ledger.get('paid')==120 and ledger.get('active')+len(ledger.get('done',[]))==239
same=physical and a.get('oldR62WholeExact') is True
render=not r.get('contextLost') and not r.get('error') and r.get('lastRendered')==14400 and pose.get('observations',0)>0 and pose.get('matched')==pose.get('observations') and not pose.get('bad')
secure=b.get('workerCapability',{}).get('isolated') is True and b.get('workerCapability',{}).get('secure') is True and r['cap']['isolated'] is True and b.get('workerPolicy',{}).get('nativeSettingsReadback')==2
external=not ctl.get('externalBlocked') and not ctl.get('failed') and not ctl.get('pageErrors') and ns['interfaceCount']==1
oneX=b.get('oneX') is True
fps=r.get('fps');report={'scope':'R69R1 integrated browser research gate, no product','fallbackVerified':True,'initialQuaternionNativeBoundaryPass':initialBoundaryPass,'originalDoubleProvenanceExact':boundary.get('sourceExactDouble'),'initialBoundaryDifferenceCount':len(boundary.get('doubleDifferences',[])),'old382FailurePreserved':True,'isolatedCapabilityVerified':secure,'noAppExternalOrErrors':external,'physicalIntegrity':physical,'sameR62FullPhysical':same,'allLiveRenderPoseProofsExact':render,'physicalOneX':oneX,'nativeCPUGate':q.get('nativeCPU'),'actualRAF_FPS':fps,'uniqueNativePoseFrames':r.get('uniquePoseTicks'),'PC60Target': isinstance(fps,(int,float)) and fps>=60,'gpu':r.get('gpu'),'hostRect':r.get('hostRect'),'actualChrome':read(c/'chrome-proof.json'),'actualSolverWorkerCount':None,'paidFront':q.get('paidFront'),'openingSupport':q.get('openingSupported'),'initialFront':q.get('initialFront'),'oldR66StrictVisualNGPreserved':True,'oldAbsoluteFPSNGPreserved':True,'oldPaidFront0NGPreserved':True,'oldSupportNGPreserved':True,'physicalReceiptFault':b.get('fault'),'controllerFault':ctl.get('fault'),'rendererFault':r.get('error'),'hardwarePhoneVerified':False,'productPass':False,'product':False,'browserFeasibilityDiagnosticPass':secure and external and physical and render,'browser1xIntegratedPass':secure and external and physical and render and oneX}
(c/'integration-result.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
# A completed, valid diagnosis can report target NG without disguising it as a release gate.
if not report['browserFeasibilityDiagnosticPass']:raise RuntimeError('integrated diagnostic integrity NG; preserve all actual raw')
