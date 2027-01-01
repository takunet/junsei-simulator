"""Exact read-only R2 npm strict policy snapshot. No network, SDK, source or main function."""
import base64,hashlib,io,json,posixpath,tarfile,datetime
from pathlib import Path,PurePosixPath
JST=datetime.timezone(datetime.timedelta(hours=9))
def load(p):return json.loads(Path(p).read_bytes())
def dump(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,sort_keys=True,indent=2)+'\n')
def canon(v):return json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
def digest(v):return hashlib.sha256(canon(v)).hexdigest()
def sha_file(p):
 h=hashlib.sha256()
 with open(p,'rb') as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
def need(c,msg):
 if not c:raise RuntimeError(msg)
def clean(name):
 need(isinstance(name,str) and name and '\x00' not in name and '\\' not in name and not name.startswith('/'),'unsafe archive path')
 n=posixpath.normpath(name)
 need(n not in ('','.','..') and not n.startswith('../') and ':' not in PurePosixPath(n).parts[0],'unsafe archive relative path')
 need(not any(p=='..' for p in PurePosixPath(name).parts),'archive traversal')
 return n
def target(name,link,symlink):
 need(isinstance(link,str) and link and not link.startswith('/') and '\x00' not in link and '\\' not in link,'unsafe link')
 n=posixpath.normpath(posixpath.join(posixpath.dirname(name),link) if symlink else link)
 return clean(n)
# R70-S R2: one locked archive and one exact pair of regular-file headers.
# No normalisation exemption for any other archive/path. Both raw records count against caps.
AGENT_BASE_R2 = {'package': {'key': '7a799f568a230f0853301906451ed1816fc47a53f67362542fb12ba70bd00238', 'resolved': 'https://registry.npmjs.org/agent-base/-/agent-base-7.1.4.tgz', 'integrity': 'sha512-MnA+YT8fwfJPgBx3m60MNqakm30XOkyIoH1y6huTQvC0PwZG7ki8NacLBcrPbNoo8vEZy7Jpuk7+jMO+CUovTQ==', 'name': 'agent-base', 'version': '7.1.4'}, 'archiveBytes': 7812, 'archiveSHA256': '7dd4a61668a9a4e8d4e903f1a254f94d53dafd3f316f2b9b597c5ad8c79cb57e', 'archiveIntegrity': 'sha512-MnA+YT8fwfJPgBx3m60MNqakm30XOkyIoH1y6huTQvC0PwZG7ki8NacLBcrPbNoo8vEZy7Jpuk7+jMO+CUovTQ==', 'rawMembers': 12, 'uniqueMembers': 11, 'canonicalPath': 'package/dist/index.js', 'duplicateBytes': 7324, 'duplicateSHA256': 'c6503bd5e007db8b73fedf07b6eaaf4a94d5541953f0d06c8a17d1644c29a0c5', 'rawAliases': [{'ordinal': 3, 'rawPath': 'package/./dist/index.js', 'canonicalPath': 'package/dist/index.js', 'type': '0', 'kind': 'regular', 'mode': 420, 'size': 7324, 'uid': 0, 'gid': 0, 'mtime': 499162500, 'uname': '', 'gname': '', 'devmajor': 0, 'devminor': 0, 'paxHeaders': {}, 'link': '', 'offset': 5120, 'offsetData': 5632, 'sha256': 'c6503bd5e007db8b73fedf07b6eaaf4a94d5541953f0d06c8a17d1644c29a0c5'}, {'ordinal': 4, 'rawPath': 'package/dist/index.js', 'canonicalPath': 'package/dist/index.js', 'type': '0', 'kind': 'regular', 'mode': 420, 'size': 7324, 'uid': 0, 'gid': 0, 'mtime': 499162500, 'uname': '', 'gname': '', 'devmajor': 0, 'devminor': 0, 'paxHeaders': {}, 'link': '', 'offset': 13312, 'offsetData': 13824, 'sha256': 'c6503bd5e007db8b73fedf07b6eaaf4a94d5541953f0d06c8a17d1644c29a0c5'}]}
def agent_base_selected(package):
 return package is not None and (package.get('key')==AGENT_BASE_R2['package']['key'] or (package.get('name')=='agent-base' and package.get('version')=='7.1.4'))
def validate_agent_pair(first,second,first_bytes,second_bytes):
 q=AGENT_BASE_R2
 need([first,second]==q['rawAliases'],'agent-base R2 exact raw headers/ordinals/hash mismatch')
 need(first_bytes==second_bytes and len(first_bytes)==q['duplicateBytes'] and hashlib.sha256(first_bytes).hexdigest()==q['duplicateSHA256'],'agent-base R2 exact duplicate bytes mismatch')
 return True
def agent_header(m,ordinal,n,h):
 return {'ordinal':ordinal,'rawPath':m.name,'canonicalPath':n,'type':m.type.decode('ascii'),'kind':'regular','mode':m.mode,'size':m.size,'uid':m.uid,'gid':m.gid,'mtime':m.mtime,'uname':m.uname,'gname':m.gname,'devmajor':m.devmajor,'devminor':m.devminor,'paxHeaders':m.pax_headers,'link':m.linkname,'offset':m.offset,'offsetData':m.offset_data,'sha256':h}
def inspect_locked_agent_base_r2(path,max_total,max_members,allow_links,package):
 q=AGENT_BASE_R2
 need(package==q['package'] and allow_links is False,'agent-base R2 exact locked identity/no-links mismatch')
 need(Path(path).stat().st_size==q['archiveBytes'],'agent-base R2 exact archive length mismatch')
 raw=Path(path).read_bytes()
 need(hashlib.sha256(raw).hexdigest()==q['archiveSHA256'] and 'sha512-'+base64.b64encode(hashlib.sha512(raw).digest()).decode()==q['archiveIntegrity'],'agent-base R2 exact archive SHA256/SHA512 mismatch')
 import io
 members={};records=[];raw_total=0;small_json=None;alias=None;alias_bytes=None;pair_ok=False
 with tarfile.open(fileobj=io.BytesIO(raw),mode='r|*') as t:
  for ordinal,m in enumerate(t,1):
   need(ordinal<=max_members and ordinal<=q['rawMembers'],'agent-base R2 raw member cap')
   n=clean(m.name)
   need(m.type==tarfile.REGTYPE and m.isfile() and not (m.mode&0o7000) and not m.linkname,'agent-base R2 only regular non-link headers')
   need(n.startswith('package/') and '/node_modules/' not in n and not n.endswith('/node_modules'),'agent-base R2 path/closure')
   raw_total+=m.size;need(raw_total<=max_total,'unpacked bytes cap')
   f=t.extractfile(m);need(f is not None,'unreadable regular file')
   data=f.read(m.size+1);need(len(data)==m.size,'member size mismatch')
   h=hashlib.sha256(data).hexdigest();row=agent_header(m,ordinal,n,h);records.append(row)
   x={'mode':m.mode&0o777,'kind':'file','bytes':len(data),'sha256':h}
   if ordinal==3:
    need(row==q['rawAliases'][0] and n not in members and alias is None,'agent-base R2 first exact alias mismatch')
    alias=row;alias_bytes=data
    continue  # preserved in raw records; never materialized into canonical member map
   if ordinal==4:
    need(alias is not None and alias_bytes is not None and not pair_ok and n not in members,'agent-base R2 canonical peer state')
    pair_ok=validate_agent_pair(alias,row,alias_bytes,data)
   else:
    need(n==m.name and n!=q['canonicalPath'] and n not in members,'agent-base R2 other alias/duplicate forbidden')
   members[n]=x
   if n=='package/package.json':small_json=json.loads(data)
 need(pair_ok and len(records)==q['rawMembers'] and len(members)==q['uniqueMembers'] and q['canonicalPath'] in members,'agent-base R2 exactly one approved pair required')
 need(small_json and small_json['name']==package['name'] and small_json['version']==package['version'],'npm tar identity differs from lock')
 canonical_bytes=sum(x['bytes'] for x in members.values())
 need(raw_total-canonical_bytes==q['duplicateBytes'],'agent-base R2 raw/canonical accounting mismatch')
 proof={'scope':'only exact locked agent-base@7.1.4; raw two identical regular headers; canonical ordinal4 once','archiveSHA256':q['archiveSHA256'],'archiveIntegrity':q['archiveIntegrity'],'rawMemberCount':len(records),'canonicalMemberCount':len(members),'rawRegularBytes':raw_total,'canonicalRegularBytes':canonical_bytes,'duplicateCount':1,'duplicateBytes':q['duplicateBytes'],'canonicalOrdinal':4,'discardedAliasOrdinal':3,'canonicalPath':q['canonicalPath'],'rawRecords':records,'rawAliases':[records[2],records[3]],'exactPairBytesEqual':True,'futureExtractionMustSelectOnlyCanonicalOrdinal4':True}
 return {'members':members,'totalRegularBytes':raw_total,'membersSHA256':digest({'rootHeader':None,'members':members,'canonicalAliasProof':proof}),'rootHeader':None,'packageJson':{k:small_json.get(k) for k in ('name','version','bin','scripts')},'canonicalAliasProof':proof}
# R70-S exact two proxy archives, from independently verified #400 rejected raw archive bytes.
# Unknown duplicate paths/packages remain rejected by unchanged strict R2 rules.
PROXY_R3_EXACT = [{'inventoryOrdinal': 60, 'package': {'integrity': 'sha512-T1gkAiYYDWYx3V5Bmyu7HcfcvL7mUrTWiM6yOfa3PIphViJ/gFPbvidQ+veqSOHci/PxBcDabeUNCzpOODJZig==', 'key': 'f09fb7c55cf94cd7549223198d0bad12565aa056698af665ef01a2a1d63dfae1', 'name': 'http-proxy-agent', 'resolved': 'https://registry.npmjs.org/http-proxy-agent/-/http-proxy-agent-7.0.2.tgz', 'version': '7.0.2'}, 'archiveBytes': 6290, 'archiveSHA256': '785f73faa92bfba8d61da20bf59325ab2b3dca1bbc0bbac523406f404d8a6f02', 'archiveIntegrity': 'sha512-T1gkAiYYDWYx3V5Bmyu7HcfcvL7mUrTWiM6yOfa3PIphViJ/gFPbvidQ+veqSOHci/PxBcDabeUNCzpOODJZig==', 'rawMembers': 8, 'canonicalMembers': 7, 'rawRegularBytes': 23348, 'canonicalRegularBytes': 17260, 'canonicalPath': 'package/dist/index.js', 'aliasOrdinal': 2, 'canonicalOrdinal': 3, 'duplicateBytes': 6088, 'duplicateSHA256': 'fd33b43da34da60d4914780e13fae5d52a7faaa996d687eea5335128de148627', 'rawRecords': [{'canonicalPath': 'package/LICENSE', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 0, 'offsetData': 512, 'ordinal': 1, 'paxHeaders': {}, 'rawPath': 'package/LICENSE', 'sha256': '71368fd0f5b4129191e9afcd1e1ef2dc89a9090d3e4d80bbab92dafd032b3bef', 'size': 1102, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/index.js', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 2048, 'offsetData': 2560, 'ordinal': 2, 'paxHeaders': {}, 'rawPath': 'package/./dist/index.js', 'sha256': 'fd33b43da34da60d4914780e13fae5d52a7faaa996d687eea5335128de148627', 'size': 6088, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/index.js', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 8704, 'offsetData': 9216, 'ordinal': 3, 'paxHeaders': {}, 'rawPath': 'package/dist/index.js', 'sha256': 'fd33b43da34da60d4914780e13fae5d52a7faaa996d687eea5335128de148627', 'size': 6088, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/package.json', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 15360, 'offsetData': 15872, 'ordinal': 4, 'paxHeaders': {}, 'rawPath': 'package/package.json', 'sha256': '38b61961aa0ba3028f2e120b3d883179281f6ba25fe22ff2214bf9f363161b65', 'size': 1084, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/index.d.ts.map', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 17408, 'offsetData': 17920, 'ordinal': 5, 'paxHeaders': {}, 'rawPath': 'package/dist/index.d.ts.map', 'sha256': 'c24e15e36f381c316bbefa0fec612f93862a8b80dcc06539bfe6af2ae076f51c', 'size': 1666, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/index.js.map', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 19968, 'offsetData': 20480, 'ordinal': 6, 'paxHeaders': {}, 'rawPath': 'package/dist/index.js.map', 'sha256': '41a01b3ebea23285de436c64ae15bf3e6040ae17d20de638f2e1dd116327a489', 'size': 4131, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/README.md', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 25088, 'offsetData': 25600, 'ordinal': 7, 'paxHeaders': {}, 'rawPath': 'package/README.md', 'sha256': 'c34be87fe9b9da003d53f739ea18192696a10c25b6d0f0b4173d75d9e621caa3', 'size': 1365, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/index.d.ts', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 27136, 'offsetData': 27648, 'ordinal': 8, 'paxHeaders': {}, 'rawPath': 'package/dist/index.d.ts', 'sha256': '549f76596f8246ed1f027da416528405517d96103486577f38f59bcddddc3675', 'size': 1824, 'uid': 0, 'uname': '', 'type': '0'}], 'rawAliases': [{'canonicalPath': 'package/dist/index.js', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 2048, 'offsetData': 2560, 'ordinal': 2, 'paxHeaders': {}, 'rawPath': 'package/./dist/index.js', 'sha256': 'fd33b43da34da60d4914780e13fae5d52a7faaa996d687eea5335128de148627', 'size': 6088, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/index.js', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 8704, 'offsetData': 9216, 'ordinal': 3, 'paxHeaders': {}, 'rawPath': 'package/dist/index.js', 'sha256': 'fd33b43da34da60d4914780e13fae5d52a7faaa996d687eea5335128de148627', 'size': 6088, 'uid': 0, 'uname': '', 'type': '0'}]}, {'inventoryOrdinal': 63, 'package': {'integrity': 'sha512-vK9P5/iUfdl95AI+JVyUuIcVtd4ofvtrOr3HNtM2yxC9bnMbEdp3x01OhQNnjb8IJYi38VlTE3mBXwcfvywuSw==', 'key': 'da352a5aa4085c000236451eff390d9a1f737654053849b39c85784bde326703', 'name': 'https-proxy-agent', 'resolved': 'https://registry.npmjs.org/https-proxy-agent/-/https-proxy-agent-7.0.6.tgz', 'version': '7.0.6'}, 'archiveBytes': 8998, 'archiveSHA256': '960f89e8e5240882f64249d04a538421dd39d62ffacc138544647cc3251bc0e0', 'archiveIntegrity': 'sha512-vK9P5/iUfdl95AI+JVyUuIcVtd4ofvtrOr3HNtM2yxC9bnMbEdp3x01OhQNnjb8IJYi38VlTE3mBXwcfvywuSw==', 'rawMembers': 12, 'canonicalMembers': 11, 'rawRegularBytes': 35157, 'canonicalRegularBytes': 27706, 'canonicalPath': 'package/dist/index.js', 'aliasOrdinal': 2, 'canonicalOrdinal': 3, 'duplicateBytes': 7451, 'duplicateSHA256': '30165586fac3becbc9dbf2b7b5bdaa802a77ac34af9926208f6e94a3bd87ef31', 'rawRecords': [{'canonicalPath': 'package/LICENSE', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 0, 'offsetData': 512, 'ordinal': 1, 'paxHeaders': {}, 'rawPath': 'package/LICENSE', 'sha256': '8d8c55319c7729d57be811c747452636688d54f19701ee0752b6b15ad3771d9a', 'size': 1101, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/index.js', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 2048, 'offsetData': 2560, 'ordinal': 2, 'paxHeaders': {}, 'rawPath': 'package/./dist/index.js', 'sha256': '30165586fac3becbc9dbf2b7b5bdaa802a77ac34af9926208f6e94a3bd87ef31', 'size': 7451, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/index.js', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 10240, 'offsetData': 10752, 'ordinal': 3, 'paxHeaders': {}, 'rawPath': 'package/dist/index.js', 'sha256': '30165586fac3becbc9dbf2b7b5bdaa802a77ac34af9926208f6e94a3bd87ef31', 'size': 7451, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/parse-proxy-response.js', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 18432, 'offsetData': 18944, 'ordinal': 4, 'paxHeaders': {}, 'rawPath': 'package/dist/parse-proxy-response.js', 'sha256': '36a30ebcd66060fa8e3aba8295854757afbd60f2643d8992814727f249c5eba0', 'size': 3908, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/package.json', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 23040, 'offsetData': 23552, 'ordinal': 5, 'paxHeaders': {}, 'rawPath': 'package/package.json', 'sha256': 'b08c1977d38f14f4be7fb5be33aab545e3e5a6e2e12100733a6ad97dec995206', 'size': 1223, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/index.d.ts.map', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 25088, 'offsetData': 25600, 'ordinal': 6, 'paxHeaders': {}, 'rawPath': 'package/dist/index.d.ts.map', 'sha256': '78df96e77c748b4b4a5a00826f8f8541b488bd6ff1d087dfb2e0c8f729322ba4', 'size': 1393, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/index.js.map', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 27136, 'offsetData': 27648, 'ordinal': 7, 'paxHeaders': {}, 'rawPath': 'package/dist/index.js.map', 'sha256': '8c0c9b0f8b34966e0e8ad5158bba82a8a54901713516ab0ca77c9dd54f645c82', 'size': 4591, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/parse-proxy-response.d.ts.map', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 32256, 'offsetData': 32768, 'ordinal': 8, 'paxHeaders': {}, 'rawPath': 'package/dist/parse-proxy-response.d.ts.map', 'sha256': '1267b18f3c8f2dc5306010da3d4124deba040f8118e92b04e791765a8b581db5', 'size': 448, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/parse-proxy-response.js.map', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 33280, 'offsetData': 33792, 'ordinal': 9, 'paxHeaders': {}, 'rawPath': 'package/dist/parse-proxy-response.js.map', 'sha256': '05da2a26a5ecca3c3f3e40b849467e096d747a5a317cfb1b9aa625ad29200747', 'size': 2946, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/README.md', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 36864, 'offsetData': 37376, 'ordinal': 10, 'paxHeaders': {}, 'rawPath': 'package/README.md', 'sha256': '462697a398c1bbbfd771bf58829aba65a1c620b072749a76a6ab1c25f62e9edc', 'size': 2172, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/index.d.ts', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 39936, 'offsetData': 40448, 'ordinal': 11, 'paxHeaders': {}, 'rawPath': 'package/dist/index.d.ts', 'sha256': '00e87b6148eab98378cb1daf51383be23a0c9ad59f5ed4afdb859212773115d4', 'size': 2004, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/parse-proxy-response.d.ts', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 42496, 'offsetData': 43008, 'ordinal': 12, 'paxHeaders': {}, 'rawPath': 'package/dist/parse-proxy-response.d.ts', 'sha256': '44e22bce546cb7d17dc205a8374d80d7c64e42883b87ef63621bae7485f26ca7', 'size': 469, 'uid': 0, 'uname': '', 'type': '0'}], 'rawAliases': [{'canonicalPath': 'package/dist/index.js', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 2048, 'offsetData': 2560, 'ordinal': 2, 'paxHeaders': {}, 'rawPath': 'package/./dist/index.js', 'sha256': '30165586fac3becbc9dbf2b7b5bdaa802a77ac34af9926208f6e94a3bd87ef31', 'size': 7451, 'uid': 0, 'uname': '', 'type': '0'}, {'canonicalPath': 'package/dist/index.js', 'devmajor': 0, 'devminor': 0, 'gid': 0, 'gname': '', 'kind': 'regular', 'link': '', 'mode': 420, 'mtime': 499162500, 'offset': 10240, 'offsetData': 10752, 'ordinal': 3, 'paxHeaders': {}, 'rawPath': 'package/dist/index.js', 'sha256': '30165586fac3becbc9dbf2b7b5bdaa802a77ac34af9926208f6e94a3bd87ef31', 'size': 7451, 'uid': 0, 'uname': '', 'type': '0'}]}]
def proxy_selected(package):
 if package is None:return None
 for q in PROXY_R3_EXACT:
  p=q['package']
  if package.get('key')==p['key'] or (package.get('name')==p['name'] and package.get('version')==p['version']):return q
 return None
def validate_proxy_pair(q,first,second,a,b):
 need(q in PROXY_R3_EXACT and [first,second]==q['rawAliases'],'exact proxy raw headers/ordinals mismatch')
 need(a==b and len(a)==q['duplicateBytes'] and hashlib.sha256(a).hexdigest()==q['duplicateSHA256'],'exact proxy raw pair bytes mismatch')
 return True
def inspect_locked_proxy_bytes(raw,max_total,max_members,allow_links,package):
 q=proxy_selected(package)
 need(q is not None and package==q['package'] and allow_links is False,'exact proxy locked package identity/no-links mismatch')
 need(len(raw)==q['archiveBytes'] and hashlib.sha256(raw).hexdigest()==q['archiveSHA256'] and 'sha512-'+base64.b64encode(hashlib.sha512(raw).digest()).decode()==q['archiveIntegrity'],'exact proxy archive bytes/SHA256/SHA512 mismatch')
 members={};records=[];raw_total=0;small_json=None;identity_count=0;alias=None;alias_bytes=None;pair_ok=False
 with tarfile.open(fileobj=io.BytesIO(raw),mode='r|*')as t:
  for ordinal,m in enumerate(t,1):
   need(ordinal<=max_members and ordinal<=q['rawMembers'] and isinstance(m.size,int)and m.size>=0,'exact proxy raw member cap')
   n=clean(m.name)
   need(m.type==tarfile.REGTYPE and m.isfile()and m.sparse is None and not (m.mode&0o7000)and not m.linkname and not any(k.startswith('GNU.sparse')for k in m.pax_headers),'exact proxy requires regular non-link non-sparse headers')
   need(n.startswith('package/')and '/node_modules/'not in n and not n.endswith('/node_modules'),'exact proxy package path/closure')
   raw_total+=m.size;need(raw_total<=max_total,'unpacked raw bytes cap')
   f=t.extractfile(m);need(f is not None,'unreadable regular file')
   data=f.read(m.size+1);need(len(data)==m.size,'member size mismatch')
   h=hashlib.sha256(data).hexdigest();row=agent_header(m,ordinal,n,h);records.append(row)
   need(row==q['rawRecords'][ordinal-1],'exact proxy full raw header/order/content hash mismatch')
   if ordinal==q['aliasOrdinal']:
    need(row==q['rawAliases'][0]and n not in members and alias is None,'exact proxy alias state')
    alias=row;alias_bytes=data;continue
   if ordinal==q['canonicalOrdinal']:
    need(alias is not None and alias_bytes is not None and not pair_ok and n not in members,'exact proxy canonical peer state')
    pair_ok=validate_proxy_pair(q,alias,row,alias_bytes,data)
   else:
    need(n==m.name and n!=q['canonicalPath'] and n not in members,'exact proxy other alias/duplicate forbidden')
   members[n]={'mode':m.mode&0o777,'kind':'file','bytes':len(data),'sha256':h}
   if n=='package/package.json':identity_count+=1;small_json=json.loads(data)
 need(pair_ok and records==q['rawRecords']and len(records)==q['rawMembers']and len(members)==q['canonicalMembers']and q['canonicalPath']in members,'exact proxy exactly one approved pair required')
 need(identity_count==1 and isinstance(small_json,dict)and small_json.get('name')==package['name']and small_json.get('version')==package['version'],'exact proxy identity differs from lock')
 canonical_bytes=sum(x['bytes']for x in members.values())
 need(raw_total==q['rawRegularBytes']and canonical_bytes==q['canonicalRegularBytes']and raw_total-canonical_bytes==q['duplicateBytes'],'exact proxy raw/canonical accounting mismatch')
 proof={'scope':'only exact locked '+package['name']+'@'+package['version']+' raw two identical ordinary regular headers, canonical ordinal3 once','archiveSHA256':q['archiveSHA256'],'archiveIntegrity':q['archiveIntegrity'],'rawMemberCount':len(records),'canonicalMemberCount':len(members),'rawRegularBytes':raw_total,'canonicalRegularBytes':canonical_bytes,'duplicateCount':1,'duplicateBytes':q['duplicateBytes'],'canonicalOrdinal':3,'discardedAliasOrdinal':2,'canonicalPath':q['canonicalPath'],'rawRecords':records,'rawAliases':[records[1],records[2]],'exactPairBytesEqual':True,'futureExtractionMustSelectOnlyCanonicalOrdinal3':True}
 return {'members':members,'totalRegularBytes':raw_total,'membersSHA256':digest({'rootHeader':None,'members':members,'canonicalAliasProof':proof}),'rootHeader':None,'packageJson':{k:small_json.get(k)for k in ('name','version','bin','scripts')},'canonicalAliasProof':proof}
def inspect_locked_proxy_r3(path,max_total,max_members,allow_links,package):
 q=proxy_selected(package)
 need(q is not None and Path(path).stat().st_size==q['archiveBytes'],'exact proxy archive length mismatch')
 return inspect_locked_proxy_bytes(Path(path).read_bytes(),max_total,max_members,allow_links,package)
def inspect_tar(path,max_total,max_members,allow_links,package=None):
 if agent_base_selected(package):return inspect_locked_agent_base_r2(path,max_total,max_members,allow_links,package)
 if proxy_selected(package) is not None:return inspect_locked_proxy_r3(path,max_total,max_members,allow_links,package)
 members={};total=0;small_json=None;root_header=None
 with tarfile.open(path,'r|*') as t:
  for m in t:
   # GNU tar may include the inert "." directory header before the real tree.
   if m.isdir() and m.name in ('.','./'):
    need(root_header is None and not (m.mode&0o7000),'duplicate/unsafe root directory header')
    root_header={'mode':m.mode&0o777}
    continue
   n=clean(m.name)
   if package:need(n==m.name,'unapproved npm canonical alias')
   need(n not in members and len(members)<max_members,'duplicate member/cap')
   need(not (m.mode&0o7000),'special permission bit')
   x={'mode':m.mode&0o777}
   if m.isfile():
    total+=m.size;need(total<=max_total,'unpacked bytes cap')
    h=hashlib.sha256();size=0;capture=bytearray() if package and n=='package/package.json' else None
    f=t.extractfile(m);need(f is not None,'unreadable regular file')
    for b in iter(lambda:f.read(1024*1024),b''):
     h.update(b);size+=len(b)
     if capture is not None:
      need(len(capture)+len(b)<=1024*1024,'package metadata cap');capture.extend(b)
    need(size==m.size,'member size mismatch')
    x.update(kind='file',bytes=size,sha256=h.hexdigest())
    if capture is not None:small_json=json.loads(capture)
   elif m.isdir():x['kind']='dir'
   elif m.issym() or m.islnk():
    need(allow_links,'unexpected dependency/source link')
    x.update(kind='symlink' if m.issym() else 'hardlink',link=m.linkname,resolved=target(n,m.linkname,m.issym()))
   else:raise RuntimeError('special archive entry forbidden: '+n)
   members[n]=x
 # No later archive file may be placed through a symlink/hardlink ancestor.
 links={n for n,m in members.items() if m['kind'] in ('symlink','hardlink')}
 for n,x in members.items():
  need(not (set(str(p) for p in PurePosixPath(n).parents)&links),'archive member under link')
  if x['kind']=='hardlink':need(x['resolved'] in members and members[x['resolved']]['kind']=='file','hardlink target not a file')
 if package:
  need(all(n=='package' or n.startswith('package/') for n in members),'npm tar prefix')
  need(not any('/node_modules/' in n or n.endswith('/node_modules') for n in members),'embedded dependency closure forbidden')
  need(small_json and small_json['name']==package['name'] and small_json['version']==package['version'],'npm tar identity differs from lock')
 return {'members':members,'totalRegularBytes':total,'membersSHA256':digest({'rootHeader':root_header,'members':members}),'rootHeader':root_header,'packageJson':{k:small_json.get(k) for k in ('name','version','bin','scripts')} if small_json else None}
