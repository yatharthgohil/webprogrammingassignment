# Yatharth's Watch Studio

A desktop watch concept editor with an original procedural 3D watch. Choose a movement, case, bezel, dial, hands, crown, lugs, and strap. Adjust colors and dimensions, rotate the result, and keep named designs in a local SQLite database.

## Run locally

Use Node.js 22.16 or newer.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173. Vite serves the editor and forwards API requests to Express on port 3000.

For the production build:

```sh
npm run build
npm start
```

Open http://127.0.0.1:3000. Express serves the compiled application. Static hosting alone cannot run the designs API.

## Save designs

The first release is a local studio without an account gate. Save creates a named design. Reopening and saving edits updates that design. Saved designs can also be viewed and deleted. Authentication and account ownership are planned separately.

Designs live in `data/studio.sqlite`, outside the public files and excluded from Git. Keep that directory when updating the code. There is no database service or credential setup. Node 22.16 may print its experimental SQLite warning.

The separate PostgreSQL assignment exercise and its data remain in the original checkout. They do not power the studio.

## Check changes

```sh
npm run typecheck
npm run build
npm test
```

The persistence smoke test uses a temporary database. Do not point checks at your saved designs.

## Code ownership

- `shared/watch.ts` defines the watch catalog, configuration schema, dimensions, and defaults.
- `shared/design.ts` defines saved designs and the persistence interface.
- `client/watch/` owns generated geometry, rendering, cameras, and the fixed 10:10 hand presentation.
- Other `client/` files own the editor, navigation, and API client.
- `server/` owns HTTP routes and SQLite persistence.

The renderer receives a validated watch configuration. It owns Three.js resources and releases them when the viewport closes. Controls, saved JSON, and geometry use the same configuration shape.

See `docs/architecture.md` for implementation boundaries and `docs/studio-brief.md` for scope. The `.audit/watch-studio.tsv` file records major build decisions.

## Scope

This is a design concept tool. It does not calculate prices, simulate movement internals, guarantee manufacturing compatibility, or place orders. Custom logos, engraving, chronographs, and account sign-in are future work.
