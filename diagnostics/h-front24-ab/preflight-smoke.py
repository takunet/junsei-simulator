"""Only synthetic WebGL preflight. No Jolt, H, game state, timing/physical acceptance."""
import sys,json,os,pathlib
from playwright.sync_api import sync_playwright
chrome=sys.argv[1];out=pathlib.Path(sys.argv[2]);uid=int(sys.argv[3]);assert os.getuid()==uid and uid>0
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=chrome,headless=True,args=['--disable-dev-shm-usage'])
 try:
  ctx=b.new_context(viewport={'width':128,'height':128},device_scale_factor=1,service_workers='block');external=[]
  def block(r):external.append(r.request.url);r.abort()
  ctx.route('**/*',block);p=ctx.new_page()
  p.set_content('<html><canvas id="c" width="16" height="16"></canvas></html>')
  v=p.evaluate("""()=>{const gl=document.getElementById('c').getContext('webgl2');if(!gl||gl.isContextLost())return {webgl2:false};gl.clearColor(.3,.5,.7,1);gl.clear(gl.COLOR_BUFFER_BIT);const pix=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix);const d=gl.getExtension('WEBGL_debug_renderer_info');return {webgl2:true,pixel:[...pix],vendor:d?gl.getParameter(d.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR),renderer:d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}}""")
  assert v['webgl2'] and v['pixel'][3]==255 and all(abs(a-d)<=1 for a,d in zip(v['pixel'][:3],[77,128,179])) and not external
  v.update({'browserVersion':b.version,'uid':uid,'syntheticOnly':True,'externalBlocked':external,'actualStarted':False,'product':False,'actualLaunchArgs':['--disable-dev-shm-usage']})
  out.write_text(json.dumps(v,indent=2)+'\n');ctx.close()
 finally:b.close()
