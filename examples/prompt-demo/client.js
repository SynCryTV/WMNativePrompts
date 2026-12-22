"use strict";
// Start this optional demo on a test server. Walk back to the starting spot
// if you move away. The next successful interaction changes the mode.
(() => {
  let token = 0;
  let hold = false;
  function show(position) {
    const api = Imports.get("wm-nativeprompts").prompts;
    if (!api) return;
    if (token) api.remove(token);
    token = api.create({
      owner: "prompt-demo",
      id: "practice",
      title: hold ? "Demo · Hold" : "Demo · Tap",
      action: "Inspect",
      position,
      reach: 220,
      offset: 35,
      hold,
      onInteract() {
        console.log("[prompt-demo] " + (hold ? "Hold" : "Tap") + " OK");
        hold = !hold;
        show(position);
      }
    });
  }
  function start() {
    if (!World.isReady()) return;
    const p = LocalPlayer.getPosition();
    if (p) show({ x: p.x + 100, y: p.y, z: p.z });
  }
  Events.on("worldReady", start);
  start();
})();
