"use strict";
(() => {
  const fs=require("node:fs"),path=require("node:path");
  const missing=["pak","ucas","utoc"].filter(ext=>{
    const f=path.join(__dirname,"paks","WMNativePrompts_P."+ext);
    return !fs.existsSync(f)||!fs.statSync(f).size;
  });
  if(missing.length)console.warn("[WMNativePrompts] Paket unvollständig: "+missing.join(", "));
  else console.log("[WMNativePrompts] ASSETS_OK · 3/3 Dateien");
})();
