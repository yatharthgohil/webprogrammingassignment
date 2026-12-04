# Watch studio build brief

Build a desktop watch concept editor for a university submission and a lasting portfolio project. Replace the old Watch Journal interface. The watch is the product and should occupy most of the editor. Use restrained Apple and Notion inspired typography, warm white panels, precise borders, and a quiet accent color. No decorative dashboard statistics, gradients, emojis, or generic marketing sections.

## First release

- A simple landing page titled Yatharth's Watch Studio.
- A genuine rotatable 3D watch with free original geometry and stylized materials. Live changes to parts, colors, proportions, and movements. Avoid paid assets and external model dependencies.
- Guided assembly with freely revisitable steps for movement, case and bezel, dial and hands, crown and lugs, strap, and review.
- Round, cushion, and rectangular cases. Smooth, fluted, and dive bezels. Leather, rubber, fabric, and metal bracelets. Baton, Arabic, Roman, and minimal dial markers. Several hand and crown styles.
- Quartz, automatic, and manual movements. Keep tick/sweep as a saved movement style; the design preview holds all hands at 10:10:30. Include date and day-date when practical. Chronographs are optional and must visibly work if offered.
- Restrained advanced controls for case diameter and thickness, lug dimensions, material finishes, dial colors, and strap colors. Keep reasonable dimensions and allow broad combinations.
- Create, read, update, and delete saved designs in a real local database. Name designs, reopen them, and view a finished design fullscreen. Simple username and password registration and login lead into each user's private studio.
- Use local SQLite accounts and persistent cookie sessions. OAuth and Supabase deployment remain outside the current scope.

## Out of scope

Pricing, ordering, manufacturing accuracy, custom logos, uploaded assets, engraving, exact branded movement models, a blog, and the personal collection website. Do not add these.

## Delivery

Use a small maintainable stack. Favor one serializable WatchConfig as the shared contract for controls, the renderer, and persistence. Derive option lists from one catalog. Validate database and network boundaries. Avoid plugin frameworks and generic registries for their own sake.

User explicitly authorizes multiple agents, isolated worktrees, commits, and pushes of good milestones. Use ChatGPT and free OpenCode models heavily. Each delegate owns disjoint files and commits its work locally. Parent reviews and integrates. Do not create PRs or deploy unless parent requests it. Do not spawn nested agents.

Keep verification lean. Build and type checks, one real database CRUD smoke test, and one editor interaction smoke flow are sufficient unless defects justify more. Do not add broad tests mirroring implementation.

Preserve existing untracked DATABASE-README.md, database-demo.js, screenshot.ps1, and the local PostgreSQL data. Tracked legacy application code may be replaced. Never delete database data.
