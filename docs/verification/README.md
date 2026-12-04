# Verify the editor

The committed `editor-smoke.json` records the production browser run with account entry, a private watch gallery, and the rotating closed watch. It passed fifteen checkpoints without JavaScript exceptions or failed HTTP responses. The screenshots show the same running app. `renderer-error.png` shows an injected 2D canvas failure with the previous watch and editing controls preserved.

## Repeat the browser check

Run from the project root after `npm ci`. Playwright is an optional verification tool, not an application dependency.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run build
node docs/verification/editor-smoke.mjs
```

Set `STUDIO_BROWSER_PATH` to use an existing Chromium executable instead. The recorded Windows run used Node 22.16 and `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`.

The script starts its own production server on port 3143, uses a temporary database, opens a headless browser, and closes both when done. It creates a test account through the registration screen, then checks inline corner naming with Enter/Escape, customization, orbit and camera presets, save failure recovery, reload, update, fullscreen, deletion, leaving during a save, and renderer error recovery. It also checks logout, protected studio entry, login, closed-watch automatic rotation, reduced motion, and narrow account layouts. It writes fresh results and screenshots under `.audit/`.

The editor flow uses reduced motion and verifies that hour and minute hands stay at 10:10. It compares rendered frames within and across seconds to verify quartz ticking and automatic sweeping. It also checks framing changes and clicking Front again after a drag. The Review button returns to the saved gallery, and the header Gallery link works throughout editing. A separate live browser check with reduced motion off verified that Front restores the same rendered watch after a drag; the image comparison excludes control hover states. Earlier checks covered framing transitions and fullscreen Escape. Ordinary dirty-draft back and forward navigation remains outside this flow. It explicitly tests canceling and accepting navigation during an in-flight save. All test accounts and designs stay in the temporary database; the production database is never used.

Impeccable inspected the refined editor at 1920?1080, 1440?900, 1280?800, and 1280?720, plus the small-screen adaptation at 390?844. The desktop sizes keep the title and Next action in view. On small screens the inspector follows the stage and Next requires scrolling; desktop remains the required target. A separate normal-motion browser check verified an 80-character name without page overflow, visible actions in every step at 1280?720, and keyboard focus scrolling the final dial color into view. Its record is `layout-refinement.json`.

The layout scan returned no findings. The broader changed-file scan reports generic Geist warnings and design-token documentation advisories; the font intentionally preserves the user-approved identity. An independent visual review inspected the original marked screenshot and all new captures and returned `ship` with no material fixes.

The account and gallery extension preserves DESIGN.md and its token sidecar. The focused source scan reported the same font warnings and token documentation advisories. A first visual review caught cracks in the folded strap surface. Adjacent triangles now share the same tessellation grid before bending, and the review scored that fix resolved. The runtime check also caught residual orbit damping when reduced motion was enabled; the camera now settles immediately. The Vite proxy preserves the browser's host so the origin guard works in local development.

The final independent visual review returned `ship` after inspecting signup, login, mobile signup, populated and empty gallery states, and the closed landing watch. The eight HTTP tests passed account lifecycle, duplicate/invalid input, session persistence, password/token storage, account isolation, origin checks, rate limiting, durable CRUD, and static-file boundaries. A separate temporary-database review verified legacy-row preservation and session expiration. The live local database's two earlier designs matched the pre-account backup unchanged.

## Evidence paths

The original decision trail points at local `.audit/` files. These committed copies preserve those observations for a repository reviewer:

- `editor-smoke.mjs` and `editor-smoke.json` contain the browser flow and its latest result.
- `studio-landing.png`, `studio-editor.png`, and `view-front.png` show the landing, review step, and front view.
- `redesign-desktop.png` shows the default studio at 1440×900 after the visual review fixes.
- `renderer-error.png` shows the recoverable rendering failure.
- `account-signup.png`, `account-login.png`, and `account-mobile.png` show the final account fields and responsive form.
- `watch-gallery.png` and `watch-gallery-empty.png` show the saved-card and new-watch gallery states.
- `../prototypes/layout-a.png` and `../prototypes/layout-b.png` preserve the layout comparison.

The integration and first browser-verification log entries were written together after the checks. They are an accurate retrospective record rather than timestamps of each individual action. Later corrections append to the trail.
