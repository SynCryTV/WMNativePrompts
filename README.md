# WM Native Prompts

**ArcaneMP · Hogwarts Legacy · v1.1.0**  |  Deutsch · [English guide](README.en.md)

Ein *nativer Prompt* ist der Interaktionshinweis, den das Spiel direkt am Objekt anzeigt. Am Bankschalter siehst du **Gringotts** über der Linie und **F · Öffnen** darunter. Du bestimmst den Titel und die Aktion per JavaScript. Das Spiel zeichnet den Hinweis und zeigt die passende Taste an.

![Nativer Prompt am Schalter von Gringotts mit der Taste F und der Aktion Öffnen](docs/gringotts.png)

## In ArcaneMP installieren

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

## Einen Prompt aus deiner Resource aufrufen

<img src="docs/pickup.png" width="360" alt="Geflickter Zaubererhut mit F und Aufheben">

| Im Bild | Im Code |
| --- | --- |
| Geflickter Zaubererhut | `title: "Geflickter Zaubererhut"` |
| Aufheben | `action: "Pickup"` – das Spiel übersetzt den Aktionsnamen |
| F | Die Interaktionstaste kommt aus der Spielbelegung |
| Was nach dem Drücken passiert | Deine Funktion `onInteract()` |

Erstelle neben `wm-nativeprompts` einen Ordner `my-loot` mit diesen beiden Dateien. Teste ihn ohne die Demo. Beide Beispiele verwenden denselben Startpunkt.

### 1. `my-loot/package.json`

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

### 2. `my-loot/client.js`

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

## Referenz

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

## Wenn kein Hinweis erscheint

- Prüfe Ordnernamen, Paketdateien und Log. Ein fehlender Export deutet auf Startreihenfolge oder eine fehlende Resource hin.
- Prüfe den Token, die Karte, die Höhe und die Entfernung. Registriere Punkte nach dem Laden der Welt. Entferne sie beim Verlassen der Zone, beim Charakterwechsel und beim Wechsel der Instanz.
- Schließe Chat und Menüs. Bei vorhandenem `sb-core` berücksichtigt die Mod dessen Fokus und Steuerungssperren. Bei Tod und im knienden Zustand sind Hinweise ausgeblendet.
- Eine eigene F-Bindung sollte nur `press(token)` aufrufen. Bei zwei ausgelösten Aktionen prüfe, ob dein Skript zusätzlich direkt den Callback ausführt.

## Entwicklung und Lizenz

`node tests/prompts.cjs` testet die Client-Logik mit simulierten Spiel-APIs. Die Warnung zum nicht verfügbaren Hinweis ist Teil des Fehlertests. Siehe [Build-Anleitung](tools/README.md) für eigene Asset-Builds.

[MIT](LICENSE) für den eigenen Code und die Dokumentation von Wintermere. Die Lizenz umfasst keine fremden Spielinhalte, Marken, Screenshots oder zugrunde liegenden Creator-Kit-Assets.
