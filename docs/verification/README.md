# Verify the editor

The committed `editor-smoke.json` records the production browser run after the neutral visual redesign. It passed nine checkpoints without JavaScript exceptions or failed HTTP responses. The screenshots show the same running app. `renderer-error.png` shows an injected 2D canvas failure with the previous watch and editing controls preserved.

## Repeat the browser check

Run from the project root after `npm ci`. Playwright is an optional verification tool, not an application dependency.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run build
node docs/verification/editor-smoke.mjs
```

Set `STUDIO_BROWSER_PATH` to use an existing Chromium executable instead. The recorded Windows run used Node 22.16 and `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`.

The script starts its own production server on port 3143, uses a temporary database, opens a headless browser, and closes both when done. It checks customization, orbit and camera presets, save failure recovery, reload, update, fullscreen, deletion, leaving during a save, and renderer error recovery. It writes fresh results and screenshots under `.audit/`.

The repeatable flow uses reduced motion and verifies that Detail and Full watch framing differ and return to the same rendered view. A separate live browser check with reduced motion off verified that framing and camera transitions settle and return to the same view, and that fullscreen Escape works. Ordinary dirty-draft back and forward navigation remains outside this flow. It explicitly tests canceling and accepting navigation during an in-flight save. No account or production database is involved.

Impeccable inspected the editor at 1440×900 and 1280×800 and the small-screen adaptation at 390×844. Both desktop sizes keep the heading and next action in view. On small screens the inspector follows the watch stage, so Next requires scrolling; desktop remains the required target. Its changed-file detector returned no findings. An independent review identified display typography and hint contrast fixes; its follow-up scored both resolved.

## Evidence paths

The original decision trail points at local `.audit/` files. These committed copies preserve those observations for a repository reviewer:

- `editor-smoke.mjs` and `editor-smoke.json` contain the browser flow and its latest result.
- `studio-landing.png`, `studio-editor.png`, and `view-front.png` show the landing, review step, and front view.
- `redesign-desktop.png` shows the default studio at 1440×900 after the visual review fixes.
- `renderer-error.png` shows the recoverable rendering failure.
- `../prototypes/layout-a.png` and `../prototypes/layout-b.png` preserve the layout comparison.

The integration and first browser-verification log entries were written together after the checks. They are an accurate retrospective record rather than timestamps of each individual action. Later corrections append to the trail.
