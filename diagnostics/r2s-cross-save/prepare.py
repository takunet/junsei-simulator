"""Exact read-only checkout/standalone inverse for current and prior products."""
from pathlib import Path
import os,json,subprocess,hashlib,sys,shutil
from exact_common import h,obj,meta,tree,web,inverse_web
D=Path(__file__).resolve().parent;BASE=Path(os.environ['GITHUB_WORKSPACE']);W=Path(os.environ['RUNNER_TEMP'])/'cross-save-products'
assert os.environ['GITHUB_ACTIONS']=='true' and os.environ['CROSS_SAVE_DIAG_GO']=='d3271a102e5af299964fca2a31aa93a22f686788'
assert not W.exists();W.mkdir()
modes=[('old','prior','10059c493de57c91f4e2fc8b56431f9ce53053de','1712c91d3d2b9b4b46c9647e086ff9da0d65f4a6','c8154a2f13f65fcd4089956a4802037a4328ada347227ee68cb02a8799fd55c6'),('new','base','d3271a102e5af299964fca2a31aa93a22f686788','216c31d65c960d791eb761074185ab8a60c5f75b','b99d0909e7753227283f2a391f6ef4c13ce5f809a3b8a6e40425b0fbfae16889')]
report={}
for mode,where,commit,tr,digest in modes:
 root=BASE/where;git=lambda *a:subprocess.check_output(['git','-C',str(root),*a]).decode().strip()
 assert git('rev-parse','HEAD')==commit and git('rev-parse','HEAD^{tree}')==tr
 m=json.loads((D/(mode+'-map436.json')).read_bytes());assert len(m)==436 and tree(m)==tr and all(meta(root/k)==v for k,v in m.items())
 read=lambda n:(root/n).read_bytes();mf,names=web(read);single,rt,rb=inverse_web(read,mf);assert len(names)==46 and h(single)==digest and all(h(read(k))==m[k]['sha256'] for k in names)
 dest=W/mode;(dest/'scripts').mkdir(parents=True);(dest/'index.html').write_bytes(single);test=root/'scripts/save-cross-tab.cjs';assert h(test.read_bytes())=='b3f0f24a5f24228d920404fbf561aeac6d08b4eaa25213082ba59224daf2b065';shutil.copyfile(test,dest/'scripts/save-cross-tab.cjs')
 report[mode]={'commit':commit,'tree':tr,'all436Exact':True,'web46':True,'standaloneSHA':digest,'standaloneBytes':len(single),'originalTestSHA':h(test.read_bytes()),'runtimeSHA':h(rb)}
(W/'reconstruction.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
