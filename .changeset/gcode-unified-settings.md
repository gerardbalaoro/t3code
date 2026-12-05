---
"gcode": minor
---

#### Unify G Code State and Settings Under `~/.t3/gcode/`

G Code now mirrors `~/.t3/` under `~/.t3/gcode/` for its runtimes, macOS desktop credentials, and settings overrides (`desktop-settings.json`, `client-settings.json`, and `settings.json`). Settings readers deep-merge G Code overrides on top of stock T3 Code settings, and writers keep fork-owned and overridden keys in `~/.t3/gcode/` so stock T3 Code settings stay clean.
