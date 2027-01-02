"""Read-only immediate pre-native admission. Exact one official main ref,
credentials/config/prompt/redirect not inherited, no Git writes. --self-test
uses only modeled stdout/status; no network.
"""
import os,re,subprocess,tempfile,sys
EXPECTED='214b5829a455bee6fe786fda422f807f45c08986';URL='https://github.com/takunet/junsei-simulator.git';REF='refs/heads/main'
def verify(expected,code,data):
 if expected!=EXPECTED or re.fullmatch(r'[0-9a-f]{40}',expected)is None:raise ValueError('invalid expected official main')
 if code!=0:raise ValueError('official main read failed; stop before native')
 if data!=f'{expected}\t{REF}\n'.encode():raise ValueError('official main not exactly one expected ref; stop before native')
 return expected
def selftest():
 valid=f'{EXPECTED}\t{REF}\n'.encode();assert verify(EXPECTED,0,valid)==EXPECTED
 rows=[(EXPECTED,1,valid),(EXPECTED,128,b''),(EXPECTED,0,b''),(EXPECTED,0,b'\n'),(EXPECTED,0,valid+valid),(EXPECTED,0,valid+b'\n'),(EXPECTED,0,valid.rstrip()),(EXPECTED,0,valid.replace(REF.encode(),b'refs/heads/dev')),(EXPECTED,0,b'0'*40+b'\trefs/heads/main\n'),(EXPECTED,0,b'other\n'+valid),('0'*40,0,valid)]
 for expected,code,data in rows:
  try:verify(expected,code,data)
  except ValueError:continue
  raise AssertionError('freshness negative accepted')
 print('GUARD R3C NATIVE FRESH MAIN STATIC SELF-TEST 1 valid + 11 rejected; no network')
def actual():
 expected=os.environ['GUARD_R3C_BASE_COMMIT'];assert os.environ.get('GITHUB_ACTIONS')=='true';assert expected==EXPECTED
 with tempfile.TemporaryDirectory(prefix='picker-fresh-main-',dir=os.environ['RUNNER_TEMP'])as clean:
  env={'PATH':'/usr/bin:/bin','HOME':clean,'LC_ALL':'C','GIT_CONFIG_NOSYSTEM':'1','GIT_CONFIG_GLOBAL':'/dev/null','GIT_CONFIG_SYSTEM':'/dev/null','GIT_TERMINAL_PROMPT':'0'}
  r=subprocess.run(['/usr/bin/git','-c','credential.helper=','-c','http.extraHeader=','-c','http.followRedirects=false','ls-remote','--exit-code',URL,REF],cwd=clean,env=env,capture_output=True,timeout=45,check=False)
  print('Picker official main exact:',verify(expected,r.returncode,r.stdout))
if sys.argv==[sys.argv[0],'--self-test']:selftest()
elif sys.argv==[sys.argv[0],'--verify']:actual()
else:raise SystemExit('explicit --self-test or --verify required')
