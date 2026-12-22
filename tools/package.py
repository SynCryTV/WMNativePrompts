from pathlib import Path
import subprocess,shutil,json,hashlib,sys,struct
if not __debug__: raise RuntimeError("Run without -O")
root=Path(__file__).resolve().parents[1]
out=root/'build'
log=(out/'Cook.log').read_text(encoding="utf-8-sig",errors="replace")
assert "Success - 0 error(s)" in log
mod="WMNativePrompts"
bp="BP_Interact_SetStat"
src=out/'Cook/Phoenix/Mods'/mod/'Content'
tree=out/'Input/Phoenix/Content/Mods'/mod
release=root/'wm-nativeprompts'
wanted=set()
for folder,charge in [("",1.0),("Tap/",0.0)]:
 loc=tree/folder
 loc.mkdir(parents=True,exist_ok=True)
 for ext in (".uasset",".uexp"):
  shutil.copyfile(src/folder/(bp+ext),loc/(bp+ext))
 b=(loc/(bp+'.uasset')).read_bytes()
 data=(loc/(bp+'.uexp')).read_bytes()
 name='/Game/Mods/'+mod+'/'+folder+bp
 wanted.add(name)
 assert name+'.'+bp+'_C' in (release/'client.js').read_text(encoding='utf8')
 for word in ['Interact','CognitionStimuliSourceComponent','OnInteracted','Locked','/'+mod+'/'+folder+bp]:
  assert word.encode()+b'\0' in b,word
 assert b'\x08\x00\x00\x00SetStat\x00' not in b,'SetStat still referenced'
 assert not (src/folder/(bp+'.ubulk')).exists()
 # This build uses named UE4 property tags, not unversioned indices.
 count,offset=struct.unpack_from('<ii',b,161)
 names=[]
 for _ in range(count):
  length=struct.unpack_from("<i",b,offset)[0]
  assert 0<length<1024
  names.append(b[offset+4:offset+3+length].decode())
  offset+=length+8
 if 'ChargeTime' in names:
  tag=struct.pack("<iiiiiiB",names.index("ChargeTime"),0,names.index('FloatProperty'),0,4,0,0)
  assert data.count(tag)==1
  seconds=struct.unpack_from("<f",data,data.index(tag)+len(tag))[0]
  assert seconds==charge,(folder,seconds)
  print(name,'ChargeTime',seconds)
 else:
  assert charge==0 and 'ChargeTime' not in names
  print(name,'default ChargeTime omitted in cooked asset; zero in editor source')
exe=Path(sys.argv[1]).resolve()
assert hashlib.sha256(exe.read_bytes()).hexdigest()=="a145f3557ec60b163ed1b78b2f380232d2753fa30350c8013c98e171db3ae7e7"
def run(*a):subprocess.run([exe,*a],cwd=out,check=True)
toc=release/'paks/WMNativePrompts_P.utoc'
run('to-zen','--version','UE4_27',out/'Input',toc)
run('verify',toc)
run('manifest',toc)
entries=json.loads((out/'pakstore.json').read_text())['oplog']['entries']
assert len(entries)==2 and {e['packagestoreentry']['packagename'] for e in entries}==wanted
