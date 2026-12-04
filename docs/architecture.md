# Watch studio architecture

The studio is a React and TypeScript application. Direct Three.js owns the canvas. Express serves the built application, account sessions, and the designs API. Node's built-in SQLite stores accounts, sessions, and named watch configurations on disk. Development and production bind to loopback by default.

## One watch configuration

`shared/watch.ts` owns the option catalog, dimension bounds, Zod schema, inferred WatchConfig type, and defaultWatch function. Each design stores its schema version and full configuration. UI controls and geometry read the same configuration. Camera position, selected step, dialogs, and dirty state stay in the client.

`shared/design.ts` owns SavedDesign, DesignInput, validation, API errors, and the Designs client interface. Use conventional POST for creation and PUT for updates. Do not implement revision protocols or automatic retries for this local first release. Saved records have id, name, config, createdAt, and updatedAt. The browser must retain edits after a save error.

`shared/auth.ts` owns registration, login, public user, and session schemas. Account entry returns to the requested studio or saved-designs route. The server requires a valid cookie session for every design operation and filters all queries by that account's identity. Legacy designs with no owner stay preserved and private. Password hashes and session tokens never appear in public user records.

Watch presentation is separate from saved configuration. Editor mode keeps open straps, fixed 10:10 hour/minute hands, and canonical camera views. The seconds hand follows the selected tick or sweep behavior. Landing showcase mode bends the strap geometry into a wrist loop and automatically orbits the watch. Reduced motion disables automatic orbiting, while functional seconds continue to move. Hidden documents pause rendering.

## Ownership

The foundation freezes shared contracts and build configuration first. Each later worker starts from that committed base in a separate tool-managed worktree.

- The renderer owns `client/watch/`. Its public entry exports mountWatch(canvas, config), returning update(config), setView(view), and dispose(). CameraView is three-quarter, front, side, or back. Watch surfaces use XY with Z depth, millimeter units, and straps along Y.
- The editor owns `client/` except `client/watch/`. It owns navigation, the landing page, controls, viewport adapter, draft state, fullscreen, saved designs, and the HTTP adapter.
- Persistence owns `server/` and `test/`. It owns SQL, HTTP routes, shutdown, and one real CRUD smoke test.
- The parent owns shared contracts, package files, integration, documentation, and final review.

Workers do not edit another worker's files, dependency files, or contracts. They report required contract changes to the parent. Each commits locally. The parent reviews, integrates, verifies, and pushes coherent stages.

## Synthesis

Base is Sol candidate 62e2c03, compared with DeepSeek candidate b200b35. MiMo independently reviewed both and favored the base. Both candidates agree on generated Three geometry, one configuration, and SQLite. React reduces manual synchronization across controls, dialogs, and saved drafts. TypeScript catches boundary drift between workers. A single vanilla module application was rejected because it leaves more state synchronization in handwritten DOM code.

The synthesis simplifies persistence and requires field issues for invalid API input. It drops revision metadata and avoids a general-purpose plugin framework, ORM, router dependency, and React Three Fiber. Renderer details can be simplified when needed, but selections must visibly change silhouettes and materials.

## Definition of done

The production build succeeds. Visitors can sign up, log in, log out, and return to their private studio. The running application supports orbiting a watch, changing every offered case and strap style, changing dial appearance and dimensions, revisiting guided steps, saving, reloading, reopening, updating, fullscreen viewing, and deleting. Real HTTP and SQLite checks prove durable CRUD, account isolation, session persistence, and input rejection. Geometry is genuine 3D, and UI save failures keep the draft. No test matrix that duplicates the implementation is required.

## Throughput checkpoint

Blocking first steps are the shared contract and build scaffold. Independent workstreams are renderer, editor, and persistence. Shared writes are eliminated through isolated checkouts and disjoint file ownership. The smallest safe decomposition is those three slices after one foundation. Parent serializes integration and owns dependency resolution.
