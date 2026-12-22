from pathlib import Path
import json,shutil,hashlib,subprocess,struct,sys,zipfile
if not __debug__: raise RuntimeError("Run without -O")
kit=Path(sys.argv[1]).resolve()
pg=kit/"PhoenixGame"
root=Path(__file__).resolve().parents[1]
mod="WMNativePrompts"
bp="BP_Interact_SetStat"
src=pg/"Content/Gameplay/Blueprints/Utilities"/(bp+".uasset")
b=bytearray(src.read_bytes())
assert hashlib.sha256(b).hexdigest()=="250e75f250e857002efe3e3a05a87329cb9b45d078f7cdd2d77a86c166c74af6"
get=lambda o:struct.unpack_from("<i",b,o)[0]
put=lambda o,n:struct.pack_into("<i",b,o,n)
# UE4.27 Template, graph only in the new mod. Connect Interact straight to the
# OnInteracted dispatcher, removing both exec connections on the SetStat node.
assert [get(o) for o in (82297,69901,70113,68084)]==[22,33,20,22]
assert all(get(o-8)==1 and get(o-4)==0 for o in (82297,69901,70113,68084))
b[82297:82317]=b[70113:70133]
b[68084:68104]=b[69901:69921]
assert get(234)==57 and get(416)==len(b)-4
for j in range(57):
 z=get(238)+104*j
 if j==21:
  assert get(z+36)==69483 and get(z+28)==1337
  put(z+28,get(z+28)-48)
 if get(z+36)>69483:put(z+36,get(z+36)-48)
put(416,get(416)-48)
for off in (70113,69901):
 put(off-8,0)
 del b[off-4:off+20]
dest=pg/"Mods"/mod
uplugin=json.loads((root/"tools/WMNativePrompts.uplugin").read_text(encoding="utf-8-sig"))
uplugin.update(FriendlyName=mod,Description="Wintermere native interaction callouts")
for f,data in [(dest/(mod+".uplugin"),json.dumps(uplugin,indent=2).encode()),(dest/"Content"/src.name,b)]:
 f.parent.mkdir(parents=True,exist_ok=True)
 if f.exists():assert f.read_bytes()==data, str(f)
 else:f.write_bytes(data)
# Hold uses the original one-second charge. Tap has its own package and no charge.
assert hashlib.sha256(b).hexdigest()=="5e9056f0676dbA4b89367a2b760dc1c36fa59c7c4b1e1d3d1685ed744ebe9cf0".lower()
tap=bytearray(b)
assert get(64071)==63 and get(64079)==122 and get(64087)==4 and get(64096)==0x3f800000
struct.pack_into("<f",tap,64096,0.0)
tapfile=dest/"Content"/"Tap"/src.name
tapfile.parent.mkdir(exist_ok=True)
if tapfile.exists():assert tapfile.read_bytes()==tap
else:tapfile.write_bytes(tap)
out=root/"build"
out.mkdir(exist_ok=True)
editor=kit/'Engine/Binaries/Win64/UE4Editor-Cmd.exe'
cmd=[editor,pg/'Phoenix.uproject','-run=Cook','-TargetPlatform=WindowsNoEditor',
  '-DLCName='+mod,'-BasedOnReleaseVersion=PhoenixGameUGC_v1','-CookDir='+str(dest/"Content"),
  '-OutputDir='+str(out/'Cook'),'-unattended','-nop4','-CookSinglePackage','-nullrhi',
  '-nosound','-nosplash','-NoCrashDialog','-abslog='+str(out/'Cook.log')]
with open(out/'Cook-console.log','wb') as log:
 r=subprocess.run(cmd,cwd=editor.parent,stdout=log,stderr=subprocess.STDOUT,creationflags=subprocess.CREATE_NO_WINDOW)
print('Cook',r.returncode)
log=(out/'Cook.log').read_text(encoding='utf-8-sig',errors='replace')
for line in log.splitlines():
 if 'Error:' in line or bp in line or 'Success -' in line:print(line[:230])
assert r.returncode==0 and 'Success - 0 error(s)' in log
