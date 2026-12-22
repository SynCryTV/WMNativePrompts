"use strict";
const vm=require("vm"),fs=require("fs"),assert=require("node:assert/strict");
const read=f=>fs.readFileSync(f,"utf8").replace(/\r/g,"");
const handlers={},timers=new Set(),tasks=[],actors=new Map();
let map="Overland",now=5555,api,serial=0,focus=false,me={x:0,y:0,z:0},refuse=false,dead=false;
const core={focus:{report:()=>({chatOpen:focus})}};
const context={
 console,World:{isReady:()=>true,currentLevelName:()=>map},
 LocalPlayer:{getPosition:()=>me,stateInfo:{isDead:()=>dead}},
 Imports:{get:n=>n==="sb-core"?{client:core}:n==="wm-nativeprompts"?{prompts:api}:{}},
 Exports:{register:(k,v)=>api=v},Events:{on:(k,f)=>(handlers[k]??=[]).push(f)},
 Blueprints:{preload:()=>true,spawn:(path,x,y,z,o)=>{
  assert(path.startsWith('/Game/Mods/WMNativePrompts/'));assert.equal(o.watch[0],"Interact");assert(!o.props.StatToSet);actors.set(++serial,{x,y,z,path});return serial;},
  setCallout:(h,c)=>{actors.get(h).callout=c;return !refuse;},destroy:h=>actors.delete(h)},
 setInterval:cb=>{timers.add(cb);return cb;},clearInterval:t=>timers.delete(t),setTimeout:cb=>tasks.push(cb),
 Date:{now:()=>now}
};
function fire(k,...args){for(const f of handlers[k]||[])f(...args);}
function tick(){now+=450;for(const f of [...timers])if(timers.has(f))f();}
async function flush(){for(const f of tasks.splice(0))f();await new Promise(r=>setImmediate(r));}
function run(code){vm.runInNewContext(code,context);}
async function test(){
 run(read("wm-nativeprompts/client.js"));
 let n=0;
 const opt={owner:"demo",id:"a",title:"A",action:"Open",position:{x:1,y:0,z:0},onInteract:()=>n++};
 const hold=api.create({...opt,hold:true,key:'f'});
 assert.equal(actors.get(serial).path,'/Game/Mods/WMNativePrompts/BP_Interact_SetStat.BP_Interact_SetStat_C');
 const real=()=>fire('objectInteracted',{actor:{class:'BP_Interact_SetStat_C'},position:actors.get(serial)});
 assert(api.press(hold));real();await flush();tick();tick();tick();await flush();
 assert.equal(n,0);assert.equal(tasks.length,0);assert.equal(api.fallback(hold),false);
 const cancelled=serial;me.x=900;tick();fire('blueprintEvent',cancelled,'Interact');await flush();assert.equal(n,0);
 me.x=0;tick();fire('blueprintEvent',cancelled,'Interact');await flush();assert.equal(n,0);
 real();api.press(hold);fire('blueprintEvent',serial,'Interact');fire('blueprintEvent',serial,'Interact');await flush();assert.equal(n,1);
 tick();real();fire('blueprintEvent',serial,'Interact');api.remove(hold);await flush();assert.equal(n,1);
 refuse=true;const bad=api.create({...opt,hold:true,key:'f'});assert(!api.fallback(bad));api.press(bad);await flush();assert.equal(n,1);api.remove(bad);refuse=false;
 n=0;tick();
 console.log("OK hold: no start, timer, stale handle or fallback activation. Completion exactly once.");
 const t=api.create(opt);assert(t>0);assert.equal(actors.size,1);
 fire("blueprintEvent",serial,"Interact");fire("blueprintEvent",serial,"Interact");assert.equal(n,0);await flush();assert.equal(n,1);
 tick();const old=serial;api.remove(t);assert.equal(timers.size,0);
 const current=api.create(opt);fire('blueprintEvent',old,'Interact');await flush();assert.equal(n,1);
 fire("blueprintEvent",serial,"Interact");focus=true;await flush();assert.equal(n,1);
 focus=false;tick();assert.equal(actors.size,1);
 map="Other";fire("worldReady");assert.equal(actors.size,0);map="Overland";fire("worldReady");assert.equal(actors.size,1);
 dead=true;tick();assert.equal(actors.size,0);dead=false;
 fire("resourceStop","demo");assert(!api.has(current));assert.equal(timers.size,0);

 assert.equal(api.create({...opt,action:'Unknown'}),0);
 const oldToken=api.create(opt);
 const newToken=api.create(opt);
 assert(!api.has(oldToken)&&api.has(newToken));
 api.remove(newToken);
 run(read("examples/prompt-demo/client.js"));
 assert.equal(actors.get(serial).callout.title,"Demo · Tap");
 fire("blueprintEvent",serial,"Interact");await flush();tick();
 assert.equal(actors.get(serial).callout.title,"Demo · Hold");
 fire("resourceStop","prompt-demo");assert.equal(timers.size,0);
 console.log('OK tap, focus, map change, cleanup, replacement and demo');
}
test().catch(err=>{console.error(err);process.exitCode=1;});
