# WM Native Prompts

**ArcaneMP · Hogwarts Legacy · v1.1.0**

[English](#english) | [Deutsch](#deutsch)

## English

A *native prompt* is an interaction hint the game displays next to an object. At the bank counter, **Gringotts** appears above the gold line and **F · Öffnen** (“Open”) below it. Your JavaScript supplies the title, action and callback. The game draws the prompt, displays the player’s interaction key and translates the action.

WM Native Prompts is free to download and use. If you’d like to support my work, you can [buy me a coffee on Ko-fi](https://ko-fi.com/syncrytv).

![Gringotts bank counter showing the F key and the native Open action](docs/gringotts.png)

### Install on ArcaneMP

1. On GitHub, select **Code → Download ZIP** and extract the archive.
2. Copy the [wm-nativeprompts](wm-nativeprompts) folder directly into `server/resources/`. Keep its name and all three files in `paks/`. Installation requires neither npm nor the Creator Kit.
3. For a first test, copy [examples/prompt-demo](examples/prompt-demo) into `server/resources/` as a separate resource.
4. Restart the ArcaneMP server and reconnect. Look for `[WMNativePrompts] ASSETS_OK · 3/3 Dateien` in the server log. The server distributes the three assets when players connect.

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

**First test** — When the world loads, the demo places a point one metre from your character along the positive X axis. Turn around at your starting position until you see **Demo · Tap**. Tap the displayed key to switch to **Demo · Hold**. Hold the key for one second to switch back. Each successful interaction writes a message to the client console. Remove the demo after testing so it doesn’t compete with your own prompts.

The base resource starts with no fixed interaction points. Your client resource registers them through the `prompts` export.

### Call a prompt from your resource

<img src="docs/pickup.png" width="360" alt="Geflickter Zaubererhut with the F key and the German Pickup action">

| What you see | What controls it |
| --- | --- |
| Geflickter Zaubererhut | `title: "Geflickter Zaubererhut"` |
| Aufheben | `action: "Pickup"` – the game translates the action into the player’s language |
| F | The player’s in-game interaction key binding |
| What happens after pressing the key | Your `onInteract()` callback |

Create a folder named `my-loot` alongside `wm-nativeprompts` and add the two files below. Disable the demo first because both examples use the same starting point.

#### 1. `my-loot/package.json`

The dependency tells ArcaneMP to load the prompt provider before your resource. If you already have a resource, add the dependency to its existing `mafiahub.resourceDependencies` list.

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

`Imports.get("wm-nativeprompts").prompts` gives you the client API. Call `create()` to register the point. Keep the numeric token it returns so you can remove the point later.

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

The example displays a prompt, logs the interaction and removes the prompt. It does not spawn a hat. For actual loot, contact your server from `onInteract`. Have the server verify the character, distance, instance, permissions and item availability before granting the item. Remove the prompt once the server confirms the pickup. For a permanent counter, keep the prompt registered.

To recreate the **bank counter** in the first screenshot, set `title` to `"Gringotts"` and `action` to `"Open"`. Pass the counter’s world position and open your own menu in `onInteract`. To require a **hold**, set `hold: true`.

### API reference

| Option | Meaning |
| --- | --- |
| `owner` | Your resource’s name from package.json. Its points are removed when the resource stops. |
| `id` | Required. A nonempty string. Reusing the same owner and ID replaces the previous point. |
| `title`, `action` | Required. Choose a nonempty title and a supported action name. Action names are case-sensitive. |
| `position` | Required. An object with three finite numbers `{x, y, z}` in centimetres. The API copies the position. |
| `onInteract` | Required. A function called without arguments. It may return a Promise. |
| `hold` | Defaults to `false` for a tap. When `true`, only a completed native one-second hold triggers the callback. |
| `reach`, `offset` | Defaults to 220 cm of range and 48 cm above the point. The game may further limit visibility. |
| `area` | Short map name, e.g. `Overland`. Defaults to the map loaded when you register the point. |
| `priority` | Defaults to 0. The highest number wins. The closest point breaks ties. Only one prompt is active at a time. |
| `canUse` | Optional synchronous function. Return `false` to hide the point temporarily. Avoid network calls inside this function. |
| `key` | Optional hint for custom input handling. It does not bind a key. Nonempty values other than `"f"` cap the native prompt’s range at 215 cm. |

**Methods** on `api`

- `create(options)` returns a positive token, or 0 if a required field is invalid.
- `has(token)` checks whether a point is registered, even when it is out of range. `remove(token)` unregisters it and returns whether it existed.
- `press(token)` forwards a key press from your existing input handler. A return value of `true` means the input was handled. For a hold, the game still decides when it completes. Never call the callback a second time yourself. Without a token, `press()` only handles active native H/K prompts.
- `fallback(token)` returns true when an active tap prompt has no native actor. Your own key binding can then call `press(token)`. Hold actions stay disabled if the actor fails to load.

See [all supported actions in client.js](wm-nativeprompts/client.js#L8). Common examples include `Open`, `Talk`, `ReadMail`, `Pickup`, `Search`, `Sit`, `Use` and `Enter`.

### Troubleshooting

- **Missing export** — Check folder names, package files and the server log. Verify that the resource is installed and starts before your own resource.
- **No prompt** — Check the token, map, height and distance. Register points after the world loads. Remove them when leaving the zone, switching characters or changing instances.
- **Prompt disappears** — Close chat and menus. When `sb-core` is available, the resource respects its focus, chat, character creation and control locks. Prompts are hidden while the player is dead or kneeling near death.
- **Action fires twice** — A custom F binding should only call `press(token)`. Check whether your script also calls the callback directly.

### Development and licence

Run `node tests/prompts.cjs` to test the client logic with simulated game APIs. The unavailable-prompt warning is intentional in the failure test. Follow the [build guide](tools/README.md) to rebuild the assets.

[MIT](LICENSE) covers Wintermere’s original code and documentation. Game content, trademarks, screenshots and underlying Creator Kit assets are excluded.

---

## Deutsch

Ein *nativer Prompt* ist der Interaktionshinweis, den das Spiel direkt am Objekt anzeigt. Am Bankschalter siehst du **Gringotts** über der Linie und **F · Öffnen** darunter. Du bestimmst den Titel und die Aktion per JavaScript. Das Spiel zeichnet den Hinweis und zeigt die passende Taste an.

Download und Nutzung von WM Native Prompts sind kostenlos. Wenn du meine Arbeit unterstützen möchtest, kannst du mir [auf Ko-fi einen Kaffee spendieren](https://ko-fi.com/syncrytv).

Lust auf deutschsprachiges Rollenspiel in Red Dead Redemption 2? Auf [Wintermere](https://wintermere.de/) erwartet dich mystisches Story-RP im Wilden Westen auf RedM.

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
