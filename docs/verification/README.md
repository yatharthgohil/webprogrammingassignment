# Verify the editor

The committed `editor-smoke.json` records the production browser run after the final review fixes. It passed eight checkpoints without JavaScript exceptions or failed HTTP responses. The screenshots show the same running app. `renderer-error.png` shows an injected 2D canvas failure with the previous watch and editing controls preserved.

## Repeat the browser check

Run from the project root after `npm ci`. Playwright is an optional verification tool, not an application dependency.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run build
node docs/verification/editor-smoke.mjs
```

Set `STUDIO_BROWSER_PATH` to use an existing Chromium executable instead. The recorded Windows run used Node 22.16 and the installed Chromium executable in the local Playwright cache.

The script starts its own production server on port 3143, uses a temporary database, opens a headless browser, and closes both when done. It checks customization, orbit and camera presets, save failure recovery, reload, update, fullscreen, deletion, leaving during a save, and renderer error recovery. It writes fresh results and screenshots under `.audit/`.

The run uses reduced motion. It does not verify the interpolated camera transition or normal dirty-draft back and forward navigation. It explicitly tests canceling and accepting navigation during an in-flight save. No account or production database is involved.

## Evidence paths

The original decision trail points at local `.audit/` files. These committed copies preserve those observations for a repository reviewer:

- `editor-smoke.mjs` and `editor-smoke.json` contain the browser flow and its latest result.
- `studio-landing.png`, `studio-editor.png`, and `view-front.png` show the landing, review step, and front view.
- `renderer-error.png` shows the recoverable rendering failure.
- `../prototypes/layout-a.png` and `../prototypes/layout-b.png` preserve the layout comparison.

The integration and first browser-verification log entries were written together after the checks. They are an accurate retrospective record rather than timestamps of each individual action. Later corrections append to the trail.
