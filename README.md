# WM Native Prompts

**ArcaneMP · Hogwarts Legacy · v1.1.0**

[English](#english) | [Deutsch](#deutsch)

## English

A native prompt is the in-world interaction hint drawn by the game. Your JavaScript supplies a title, an action and a callback. The game displays the player's interaction key and translates the action. Here the title is `Gringotts` and the action is `Open`.

WM Native Prompts is free to download and use. If you’d like to support my work, you can [buy me a coffee on Ko-fi](https://ko-fi.com/syncrytv).

![Gringotts bank counter showing the native Open prompt](docs/gringotts.png)

### Install on ArcaneMP

1. Download and extract the GitHub ZIP. Copy [wm-nativeprompts](wm-nativeprompts) to `server/resources/wm-nativeprompts`. Its `package.json`, `client.js`, `server.js` and `paks/` must stay together. The server distributes the bundled `.pak`, `.ucas` and `.utoc` files.
2. To try it, copy [examples/prompt-demo](examples/prompt-demo) to `server/resources/prompt-demo` as a separate resource. Restart the server and reconnect. Look for `[WMNativePrompts] ASSETS_OK · 3/3 Dateien` in the server log.
3. Look around within a metre of your spawn point. Tap the displayed key at **Demo · Tap**, then hold it for one second at **Demo · Hold**. Check the client console. Remove the demo before trying the example below, which uses the same spot.

### Call it from your resource

<img src="docs/pickup.png" width="360" alt="A hat with the native Pickup action">

The free-form title appears above the gold line. The action `Pickup` appears as *Aufheben* in German. The game supplies **F**. Create a sibling folder named `my-loot` with these files.

#### my-loot/package.json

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

#### my-loot/client.js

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

### API

Get the client export with `const api = Imports.get("wm-nativeprompts").prompts;`.

- `api.create(options)` returns a positive token, or 0 for invalid required fields. Supply a nonempty string `id`, a `title`, a supported `action`, a numeric `position` with x, y and z, and an `onInteract` callback. Use your resource name for `owner` so stopping it cleans up. Reusing the owner and ID replaces the previous registration.
- Set `hold: true` for a native one-second hold. Tap is the default. `reach` defaults to 220 cm and `offset` adds 48 cm to Z. The game may limit visible range. The default `area` is the current map. The highest `priority` wins, then the closest point. Default priority is 0. Only one actor is shown at a time.
- `canUse` is a synchronous predicate. Keep it cheap. The optional Spell-Box integration checks focus, chat and creation mode when available.
- `api.has(token)` checks registration. `api.remove(token)` unregisters it.
- `api.press(token)` forwards an existing input handler. A true return means the input was handled. Never call the callback yourself as well. A hold still requires native completion. The optional `key` field does not bind input. Nonempty keys other than `"f"` cap display at 215 cm. Without a token, `press()` only handles active native H/K prompts.
- `api.fallback(token)` reports a tap prompt whose actor failed to load. Only taps support this fallback.

See [all supported actions](wm-nativeprompts/client.js#L8). Check casing, range, map, menu focus and your token if a prompt is missing. Run `node tests/prompts.cjs` for the simulated client tests. The unavailable-prompt warning is intentional. See [building the assets](tools/README.md).

[MIT](LICENSE) covers Wintermere's original code and documentation. Game content, trademarks, screenshots and underlying Creator Kit assets are excluded.

---

## Deutsch

Ein *nativer Prompt* ist der Interaktionshinweis, den das Spiel direkt am Objekt anzeigt. Am Bankschalter siehst du **Gringotts** über der Linie und **F · Öffnen** darunter. Du bestimmst den Titel und die Aktion per JavaScript. Das Spiel zeichnet den Hinweis und zeigt die passende Taste an.

Download und Nutzung von WM Native Prompts sind kostenlos. Wenn du meine Arbeit unterstützen möchtest, kannst du mir [auf Ko-fi einen Kaffee spendieren](https://ko-fi.com/syncrytv).

![Nativer Prompt am Schalter von Gringotts mit der Taste F und der Aktion Öffnen](docs/gringotts.png)

### In ArcaneMP installieren

1. Lade das Repository über **Code → Download ZIP** herunter und entpacke es.
2. Kopiere den Ordner [wm-nativeprompts](wm-nativeprompts) direkt nach `server/resources/`. Behalte den Namen und alle drei Dateien in `paks/` bei. Du brauchst weder npm noch das Creator Kit für die Installation.
3. Kopiere für den ersten Test zusätzlich [examples/prompt-demo](examples/prompt-demo) als eigenen Ordner nach `server/resources/`.
4. Starte den ArcaneMP-Server neu und verbinde dich neu. Im Serverlog sollte `[WMNativePrompts] ASSETS_OK · 3/3 Dateien` stehen. Der Server verteilt die drei Assets beim Verbinden.

```text
server/resources/
├── wm-nativeprompts/
│   ├── package.json
│   ├── client.js
│   ├── server.js
│   └── paks/
│       ├── WMNativePrompts_P.pak
│       ├── WMNativePrompts_P.ucas
│       └── WMNativePrompts_P.utoc
└── prompt-demo/             (optional)
    ├── package.json
    └── client.js
```

**Erster Test** — Die Demo setzt beim Laden der Welt einen Punkt einen Meter in positiver X-Richtung neben die Spielfigur. Dreh dich am Startpunkt um, bis du **Demo · Tap** siehst. Tippe die angezeigte Taste an. Jetzt erscheint **Demo · Hold**. Halte die Taste eine Sekunde, um zurückzuwechseln. Die Demo schreibt jede erfolgreiche Interaktion in die Client-Konsole. Entferne die Demo nach dem Test, damit sie keine anderen Punkte überlagert.

Die Basis-Resource allein erzeugt keine festen Punkte. Deine eigene Client-Resource registriert sie über den Export `prompts`.

### Einen Prompt aus deiner Resource aufrufen

<img src="docs/pickup.png" width="360" alt="Geflickter Zaubererhut mit F und Aufheben">

| Im Bild | Im Code |
| --- | --- |
| Geflickter Zaubererhut | `title: "Geflickter Zaubererhut"` |
| Aufheben | `action: "Pickup"` – das Spiel übersetzt den Aktionsnamen |
| F | Die Interaktionstaste kommt aus der Spielbelegung |
| Was nach dem Drücken passiert | Deine Funktion `onInteract()` |

Erstelle neben `wm-nativeprompts` einen Ordner `my-loot` mit diesen beiden Dateien. Teste ihn ohne die Demo. Beide Beispiele verwenden denselben Startpunkt.

#### 1. `my-loot/package.json`

Die Abhängigkeit lädt den Anbieter vor deiner Resource. Wenn du bereits eine Resource hast, ergänze darin den Eintrag unter `mafiahub.resourceDependencies`.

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

#### 2. `my-loot/client.js`

`Imports.get("wm-nativeprompts").prompts` liefert die Schnittstelle. `create()` registriert den Punkt und liefert eine Nummer zurück. Mit dieser Nummer entfernst du ihn später wieder.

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

Das Beispiel zeigt den Hinweis und schreibt eine Zeile in die Konsole. Es erzeugt keinen Gegenstand. Für echte Beute rufst du aus `onInteract` deinen Server auf. Prüfe dort Charakter, Distanz, Instanz, Berechtigung und Verfügbarkeit, bevor du den Gegenstand vergibst. Entferne den Hinweis nach der Bestätigung. Bei einem dauerhaften Schalter lässt du ihn registriert.

Für den **Bankschalter** im ersten Bild änderst du `title` zu `"Gringotts"` und `action` zu `"Open"`. Übergib die Weltposition des Schalters und öffne in `onInteract` dein eigenes Menü. Für eine **Halteaktion** genügt `hold: true`.

### Referenz

| Option | Bedeutung |
| --- | --- |
| `owner` | Name deiner Resource aus der package.json. Beim Stoppen werden ihre Punkte entfernt. |
| `id` | Pflichtfeld. Nicht leerer String. Gleiches Paar aus Besitzer und ID ersetzt den alten Punkt. |
| `title`, `action` | Pflichtfelder. Frei gewählter Titel und gültiger Aktionsname mit exakter Schreibweise. |
| `position` | Pflichtfeld. Objekt mit drei endlichen Zahlen `{x, y, z}` in Zentimetern. Die Position wird kopiert. |
| `onInteract` | Pflichtfeld. Funktion ohne Argumente, darf ein Promise zurückgeben. |
| `hold` | Standard `false` für Antippen. Bei `true` löst erst der vollständige native Haltevorgang aus. |
| `reach`, `offset` | Standard 220 cm Reichweite und 48 cm Höhe über dem Punkt. Das Spiel kann die Sichtbarkeit weiter begrenzen. |
| `area` | Kurzer Kartenname, z. B. `Overland`. Standard ist die beim Aufruf geladene Karte. |
| `priority` | Standard 0. Die höchste Zahl gewinnt, bei Gleichstand der nächste Punkt. Nur ein Prompt ist gleichzeitig aktiv. |
| `canUse` | Optionale synchrone Funktion. Gib `false` zurück, um den Punkt vorübergehend auszublenden. Keine Netzwerkanfragen darin starten. |
| `key` | Optionaler Hinweis für eigene Tastenlogik. Bindet keine Taste. Andere Werte als `"f"` begrenzen den nativen Hinweis auf 215 cm. |

**Methoden** auf `api`

- `create(options)` gibt einen positiven Token zurück, bei ungültigen Pflichtfeldern 0.
- `has(token)` prüft die Registrierung, auch außerhalb der Reichweite. `remove(token)` entfernt sie und meldet, ob sie existierte.
- `press(token)` leitet einen bereits vorhandenen Tastendruck weiter. `true` bedeutet, dass der Tastendruck behandelt wurde. Bei Halteaktionen entscheidet weiterhin das Spiel über den Abschluss. Rufe den Callback nie zusätzlich auf. Ohne Token berücksichtigt `press()` nur aktive native H/K-Punkte.
- `fallback(token)` ist wahr, wenn ein aktiver Tipp-Prompt keinen nativen Actor hat. Eine eigene Tastenbindung kann dann `press(token)` nutzen. Halteaktionen bleiben bei einem Ladefehler gesperrt.

Alle Aktionsnamen stehen in [actions in client.js](wm-nativeprompts/client.js#L8). Häufige Beispiele sind `Open`, `Talk`, `ReadMail`, `Pickup`, `Search`, `Sit`, `Use` und `Enter`.

### Wenn kein Hinweis erscheint

- Prüfe Ordnernamen, Paketdateien und Log. Ein fehlender Export deutet auf Startreihenfolge oder eine fehlende Resource hin.
- Prüfe den Token, die Karte, die Höhe und die Entfernung. Registriere Punkte nach dem Laden der Welt. Entferne sie beim Verlassen der Zone, beim Charakterwechsel und beim Wechsel der Instanz.
- Schließe Chat und Menüs. Bei vorhandenem `sb-core` berücksichtigt die Mod dessen Fokus und Steuerungssperren. Bei Tod und im knienden Zustand sind Hinweise ausgeblendet.
- Eine eigene F-Bindung sollte nur `press(token)` aufrufen. Bei zwei ausgelösten Aktionen prüfe, ob dein Skript zusätzlich direkt den Callback ausführt.

### Entwicklung und Lizenz

`node tests/prompts.cjs` testet die Client-Logik mit simulierten Spiel-APIs. Die Warnung zum nicht verfügbaren Hinweis ist Teil des Fehlertests. Siehe [Build-Anleitung](tools/README.md) für eigene Asset-Builds.

[MIT](LICENSE) für den eigenen Code und die Dokumentation von Wintermere. Die Lizenz umfasst keine fremden Spielinhalte, Marken, Screenshots oder zugrunde liegenden Creator-Kit-Assets.
