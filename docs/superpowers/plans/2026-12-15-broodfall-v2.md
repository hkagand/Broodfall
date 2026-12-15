# Broodfall V2 Implementation Plan

**Goal:** Make growing the brood compete with protecting the colony and sending expeditions.

**Architecture:** Keep the dependency-free V1 renderer and styles, preserve V1 at v1.html, and use independent V2 simulation modules with a serializable state. Browser scripts and Node tests use the same domain code.

**Tech Stack:** JavaScript, Canvas, HTML/CSS, node:test.

**Spec:** Approved Broodfall V2 brief and hatchery additions in the December 15 playtest conversation.

## Global constraints
Grounded growth through Hive Queen. No automatic military territory income, advance site spoilers or disaster checklists. Persist V2 separately. Support keyboard, touch and desktop.

## Review focus
- Reject unaffordable batches and invalid allocations without partial spending.
- Keep population, render counts and reserves bounded across seasons.
- Exclude deployed squads from defense; don't reveal the fate of missing scouts.
- Keep controls available during disasters, and never revive a lost colony on reload.
- Check that every hatch category and later tier can be reached on small screens.

### Production and readiness
- [x] Add failing `v2/game.test.js` cases for paid promotions, free descendants, allocation, morale, spoilage, training and victory.
- [x] Implement `Game` in `v2/game.js`: one-second simulation, grounded production, resource ledger, progression and save state. Validate with `node --test`.

### Independent systems
- [x] Test and implement `v2/trails.js` for randomized exploration, party losses, territory and diplomacy. Expose public site reports only.
- [x] Test and implement `v2/seasons.js` for ongoing crisis effects and mitigation. Test pressure and recovery without hidden binary checks.
- [x] Add `v2/sprites.js` for distinct pixel art by caste, retaining the original V1 rendering fallback.

### Interface and handoff
- [x] Preserve V1 and create `index.html`, `v2/app.js`, `v2/panels.js`, `v2/theme.css` with paged hatchery, priorities, scout reports, seasonal conditions, mutations and victory continuation.
- [x] Exercise a full season cycle, inspect narrow and wide layouts, check saves, run `node --test` and IDE diagnostics. No git repository; no commits.
