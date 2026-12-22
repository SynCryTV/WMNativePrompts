"use strict";
(() => {
  // Only the mod copy has the Interact -> OnInteracted graph without SetStat.
  const tapPath="/Game/Mods/WMNativePrompts/Tap/BP_Interact_SetStat.BP_Interact_SetStat_C";
  const holdPath="/Game/Mods/WMNativePrompts/BP_Interact_SetStat.BP_Interact_SetStat_C";
  const points=new Map();
  const valid=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
  const actions=new Set(["Steal","Locked","Sleep","PlaceToken","ForcePlant","Empty","Water","LightTorch","WhisperPassword","TicklePear","Rotate","Reveal","Roll","StealthTakedown","Identify","Invoke","Dive","ViewPensieve","To","Open","Enter","Talk","Use","Pickup","Search","Read","ReadMail","Sit","Start","Interact","Collect","View","Inspect","Join","Equip","Travel","Pet","Exit","Close","Loot","Begin","Wait","Investigate","Place","Unlock","PickPlant","HarvestByproduct"]);
  let next=0,live=null,timer=null,blocked=0,warning=false;
  const level=()=>World.currentLevelName()?.split("/").pop()?.split(".")[0]?.replace(/^UEDPIE_\d+_/,"");
  function drop(){
    const prev=live;
    live=null;
    if(!prev)return;
    try{if(prev.handle)Blueprints.destroy(prev.handle);}catch{}
  }
  function choose(){
    if(!points.size || Date.now()<blocked)return;
    try{
      if(!World.isReady() || LocalPlayer.stateInfo?.isDead?.() || LocalPlayer.stateInfo?.isNearDeathKneeling?.())return;
      const core=Imports.get("sb-core")?.client;
      const f=core?.focus?.report();
      if(core?.inCreator?.()||f?.owner||f?.chatOpen||f?.controlsLocked)return;
      const me=LocalPlayer.getPosition();
      if(!valid(me))return;
      const area=level();
      let best;
      for(const row of points.values()){
        if(row.area && row.area!==area)continue;
        const p=row.position;
        const d=Math.hypot(me.x-p.x,me.y-p.y,me.z-p.z);
        if(d>row.reach)continue;
        if(best && (row.priority<best.row.priority || (row.priority===best.row.priority && d>=best.d)))continue;
        if(row.canUse){try{if(!row.canUse())continue;}catch{continue;}}
        best={row,d};
      }
      return best;
    }catch{return;}
  }
  function refresh(){
    const best=choose();
    if(!best)return drop();
    const {row,d}=best, p=row.position;
    // A single native actor for the entire counter. H/K still work at distance.
    if(row.key!=="f" && row.key && d>215)return drop();
    if(live?.row===row && (live.handle || Date.now()<row.retryAt))return;
    drop();
    let handle=0;
    try{
      handle=Blueprints.spawn(row.hold?holdPath:tapPath,p.x,p.y,p.z+row.offset,{props:{Locked:false},watch:["Interact"]});
      if(!handle || !Blueprints.setCallout(handle,{title:row.title,action:row.action}))throw Error("spawn/callout");
      row.attempts=0;row.retryAt=0;
      live={row,handle};
    }catch{
      if(handle)try{Blueprints.destroy(handle);}catch{}
      row.attempts=(row.attempts||0)+1;
      row.retryAt=Date.now()+(row.attempts<3?1500:15000);
      live={row,handle:0};
      if(!warning){warning=true;console.warn("[WMNativePrompts] Nativer Hinweis nicht verfügbar. Halteaktionen bleiben gesperrt.");}
    }
  }
  function remove(token){
    if(!points.delete(token))return false;
    if(live?.row.token===token)drop();
    if(timer!==null&&!points.size){clearInterval(timer);timer=null;}
    return true;
  }
  function create(o){
    if(!o || (o.hold!==undefined && typeof o.hold!=="boolean") || !valid(o.position) || typeof o.id!=="string" || !o.id || typeof o.title!=="string" ||
       !o.title.trim() || !actions.has(o.action) || typeof o.onInteract!=="function")return 0;
    const owner=typeof o.owner==="string"?o.owner:"";
    for(const row of points.values())if(row.owner===owner&&row.id===o.id)remove(row.token);
    const token=++next;
    const {x,y,z}=o.position;
    points.set(token,{token,id:o.id,owner,hold:o.hold===true,position:{x,y,z},area:o.area||level()||"",title:o.title.trim(),action:o.action,
      key:o.key||"",label:o.label||o.title,priority:Number.isFinite(o.priority)?o.priority:0,
      offset:Number.isFinite(o.offset)?o.offset:48,reach:Number.isFinite(o.reach)?o.reach:220,
      canUse:o.canUse,onInteract:o.onInteract});
    if(timer===null)timer=setInterval(refresh,200);
    refresh();
    return token;
  }
  // Coalesce F, InteractionInitiated and the Blueprint event for this actor.
  // Never destroy the actor on the native interaction stack.
  let otherUntil=0;
  function activate(event,source){
    const keyboard=source==="key";
    if(!event || event!==live)return false;
    // A key press and InteractionInitiated only start a hold. Consume both
    // without arming a timer or falling through to loot. The engine completes it.
    if(event.row.hold && (source!=="complete" || !event.handle))return true;
    if(!keyboard)event.confirmed=true;
    if(event.pending)return true;
    if(keyboard && Date.now()<otherUntil)return false;
    event.pending=true;
    setTimeout(()=>{
      if(live!==event)return;
      event.pending=false;
      if(!event.confirmed && Date.now()<otherUntil)return;
      if(choose()?.row!==event.row)return drop();
      blocked=Date.now()+350;
      drop();
      try{Promise.resolve(event.row.onInteract()).catch(()=>console.warn("[WMNativePrompts] Aktion fehlgeschlagen."));}
      catch{console.warn("[WMNativePrompts] Aktion nicht mehr verfügbar.");}
    },keyboard?65:0);
    return true;
  }
  function press(token){
    if(!live)return false;
    if(token===undefined){
      // F at a nearby arena or dungeon. Long-range shortcuts remain H/K.
      if(!live.handle || !["h","k"].includes(live.row.key))return false;
    }else if(live.row.token!==token)return false;
    return activate(live,"key");
  }
  Events.on("blueprintEvent",(handle,name)=>{
    if(handle && name==="Interact" && handle===live?.handle)activate(live,"complete");
  });
  Events.on("objectInteracted",a=>{
    if(!live)return;
    const {row,handle}=live,p=row.position,q=a?.position;
    if(handle && !a?.levelObject && !a?.entity && valid(q) &&
       /^BP_Interact_SetStat(?:_C)?$/i.test(a.actor?.class) &&
       Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z-row.offset)<5)activate(live,"start");
    else if(a?.levelObject || a?.entity || !/BP_Interact_SetStat/i.test(a?.actor?.class))otherUntil=Date.now()+160;
  });
  Events.on("worldReady",()=>{
    drop();
    for(const row of points.values()){row.attempts=0;row.retryAt=0;}
    refresh();
  });
  Events.on("resourceStop",name=>{
    for(const row of points.values())if(name==="wm-nativeprompts"||row.owner===name)remove(row.token);
  });
  Exports.register("prompts",{create,remove,press,has:t=>points.has(t),fallback:t=>!!live && live.row.token===t && !live.row.hold && live.handle===0});
  try{Blueprints.preload(tapPath);}catch{}
})();
