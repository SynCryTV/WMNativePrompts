# WM Native Prompts

**ArcaneMP · Hogwarts Legacy · v1.1.0** | [Deutsch](README.md#deutsch)

A native prompt is the in-world interaction hint drawn by the game. Your JavaScript supplies a title, an action and a callback. The game displays the player's interaction key and translates the action. Here the title is `Gringotts` and the action is `Open`.

WM Native Prompts is free to download and use. If you’d like to support my work, you can [buy me a coffee on Ko-fi](https://ko-fi.com/syncrytv).

![Gringotts bank counter showing the native Open prompt](docs/gringotts.png)

## Install on ArcaneMP

1. Download and extract the GitHub ZIP. Copy [wm-nativeprompts](wm-nativeprompts) to `server/resources/wm-nativeprompts`. Its `package.json`, `client.js`, `server.js` and `paks/` must stay together. The server distributes the bundled `.pak`, `.ucas` and `.utoc` files.
2. To try it, copy [examples/prompt-demo](examples/prompt-demo) to `server/resources/prompt-demo` as a separate resource. Restart the server and reconnect. Look for `[WMNativePrompts] ASSETS_OK · 3/3 Dateien` in the server log.
3. Look around within a metre of your spawn point. Tap the displayed key at **Demo · Tap**, then hold it for one second at **Demo · Hold**. Check the client console. Remove the demo before trying the example below, which uses the same spot.

## Call it from your resource

<img src="docs/pickup.png" width="360" alt="A hat with the native Pickup action">

The free-form title appears above the gold line. The action `Pickup` appears as *Aufheben* in German. The game supplies **F**. Create a sibling folder named `my-loot` with these files.

### my-loot/package.json

```json
{
  "name": "my-loot",
  "version": "1.0.0",
  "private": true,
  "mafiahub": {
    "clientScripts": [
      "client.js"
    ],
    "files": [
      "client.js"
    ],
    "resourceDependencies": [
      {
        "name": "wm-nativeprompts"
      }
    ]
  }
}
```

### my-loot/client.js

```js
let token = 0;

function showHat(position) {
  const api = Imports.get("wm-nativeprompts").prompts;
  if (!api) return;

  token = api.create({
    owner: "my-loot",
    id: "hat-01",
    title: "Geflickter Zaubererhut",
    action: "Pickup",
    position,
    reach: 220,
    offset: 48,
    hold: false,
    onInteract() {
      console.log("Pickup requested for hat-01");
      hideHat();
    }
  });
}

function hideHat() {
  if (token) Imports.get("wm-nativeprompts").prompts?.remove(token);
  token = 0;
}

function start() {
  if (!World.isReady()) return;
  const p = LocalPlayer.getPosition();
  if (p) showHat({ x: p.x + 100, y: p.y, z: p.z });
}

Events.on("worldReady", start);
start();
```

This example logs the interaction and removes the prompt. It does not spawn a hat. In production, register the actual position on zone entry and remove the token on zone exit, character switch or instance change. For pickups, ask your server to verify distance, instance, eligibility and item availability before granting items. Remove the prompt after confirmation. A repeatable bank counter can keep its token and open your own menu instead.

## API

Get the client export with `const api = Imports.get("wm-nativeprompts").prompts;`.

- `api.create(options)` returns a positive token, or 0 for invalid required fields. Supply a nonempty string `id`, a `title`, a supported `action`, a numeric `position` with x, y and z, and an `onInteract` callback. Use your resource name for `owner` so stopping it cleans up. Reusing the owner and ID replaces the previous registration.
- Set `hold: true` for a native one-second hold. Tap is the default. `reach` defaults to 220 cm and `offset` adds 48 cm to Z. The game may limit visible range. The default `area` is the current map. The highest `priority` wins, then the closest point. Default priority is 0. Only one actor is shown at a time.
- `canUse` is a synchronous predicate. Keep it cheap. The optional Spell-Box integration checks focus, chat and creation mode when available.
- `api.has(token)` checks registration. `api.remove(token)` unregisters it.
- `api.press(token)` forwards an existing input handler. A true return means the input was handled. Never call the callback yourself as well. A hold still requires native completion. The optional `key` field does not bind input. Nonempty keys other than `"f"` cap display at 215 cm. Without a token, `press()` only handles active native H/K prompts.
- `api.fallback(token)` reports a tap prompt whose actor failed to load. Only taps support this fallback.

See [all supported actions](wm-nativeprompts/client.js#L8). Check casing, range, map, menu focus and your token if a prompt is missing. Run `node tests/prompts.cjs` for the simulated client tests. The unavailable-prompt warning is intentional. See [building the assets](tools/README.md).

[MIT](LICENSE) covers Wintermere's original code and documentation. Game content, trademarks, screenshots and underlying Creator Kit assets are excluded.
