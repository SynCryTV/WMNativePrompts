# Optional asset build

The server resource already contains the cooked files. These Windows steps are only for rebuilding them. Work in a fresh checkout. Close the editor first and use a Creator Kit installation where you can create a separate mod. Use Python 3.10+ without optimization. The scripts rely on assertions.

1. Run `python tools/cook.py "<path to HogwartsLegacyCreatorKit>"`. The directory must contain Engine and PhoenixGame. The script checks the exact template hash, creates the WMNativePrompts mod under PhoenixGame/Mods and cooks it. Existing differing mod files stop the build. The original template stays intact.
2. Run `python tools/package.py "<path to retoc.exe>"`. Use the retoc 0.1.5 build matching the SHA-256 in the script. It checks the cooked paths, interaction dispatcher, charge times and absence of the SetStat call, then writes and verifies the IoStore package in wm-nativeprompts/paks.
3. Run `node tests/prompts.cjs`. Restart a test server with the resource and demo, reconnect, then test tap, hold, release before completion and leaving range.

If a hash or graph check fails, stop and inspect your tool or template version. The byte offsets only apply to the pinned template. Keep the two Blueprint paths in client.js in sync with the cooked package. Do not point them at the original game Blueprint.
