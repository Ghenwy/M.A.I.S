# 10x Analysis: MAIS+ assetsGraficos
**MAIS+ Framework Strategic Product Thinking**
Session 1 | Date: 2026-03-04 | Analyst: M.A.R.V.I.S (MAIS+ Agent)

---

## MAIS+ Context Analysis

### Codebase Deep Dive

| Dimension | Finding |
|-----------|---------|
| Existing Resources | 70 graphic files (9 logos, 12 graficos, 33 icons, 1 sprite, 7 JPEGs, 2 wallpapers, 6 videos). Total ~7.1 MB. |
| Available Data | Zero analytics, zero usage telemetry. No asset manifest, no versioning, no build pipeline. |
| Patterns | Two logo generations (v1 Arial + v2 Inter). Three competing color palettes. Sprite uses CSS vars, standalone icons use hardcoded hex. Icons embed isotipo mini-mark. |
| Tech Debt | P0: 3 color palettes, none matching product_ui tokens. P0: All text in SVGs uses forbidden fonts (Arial/Inter). P0: White isotipo cells invisible on white bg. P1: Broken aria-labelledby on all icons. ~50 of 70 files orphaned (no runtime reference). No build pipeline. No documentation. |

### User Understanding

| Dimension | Insight |
|-----------|---------|
| Real Personas | Developers consuming assets in README/docs (GitHub rendering), WebOS Vite app (wallpapers), remote monitor dashboard (maiswp.jpeg), AI agents using design prompt as reference. |
| Jobs To Be Done | Render MAIS+ brand consistently across surfaces: GitHub README, WebOS desktop, monitoring dashboards, future marketing/docs sites, social media. |
| Pain Points | No single source of truth for colors. Manual asset copies between assetsGraficos/ and webos/public/ (no sync). No dark-mode icon variants. No prefers-reduced-motion. No documentation = every consumer guesses. |
| Latent Needs | Programmatic asset pipeline (auto-optimize, auto-sprite, auto-export). Brand token enforcement at build time. Multi-format export (SVG -> PNG -> ICO -> WebP). Component-ready icon system (React/Svelte). |

### Market Position

| Aspect | Analysis |
|--------|---------|
| Competitors | Enterprise design systems (Carbon, Atlassian, Primer) ship token-validated, multi-format, documented assets with CI gates. |
| MAIS+ Differentiators | The isotipo mini-mark in every icon is distinctive. The 7-cell grid identity is strong. Six brand videos exist (rare for a framework). |
| Emerging Trends | SVG sprite -> icon font -> SVG component libraries. CSS-in-SVG via custom properties. Automated visual regression. AI-generated brand variants. |

---

## Current Value Assessment
**Core Problem Solved**: Provides visual identity assets (logos, icons, videos) for the MAIS+ ecosystem.
**Who Uses It**: README display (GitHub), WebOS app, remote monitor dashboard, AI design agents.
**Current Limitations**: 3 competing color palettes / all fonts violate brandbook / ~71% assets orphaned / zero documentation / zero build pipeline / no dark-mode icons / no accessibility on logos.
**MAIS+ Value Prop**: The 7-cell isotipo is a strong, distinctive mark. The icon system's embedded mini-mark pattern is unique and recognizable.

---

## 4 GAME-CHANGERS (Massive Opportunities)
*MAIS+ Framework - Transformative Moves*

### GC1. Brand Token Pipeline -- Single Source of Truth

**Concept**: Create a `tokens.json` master file that defines ALL brand colors, fonts, spacing, and radii. A build script reads tokens.json and generates: (a) CSS custom properties, (b) Tailwind theme config, (c) SVG color replacements, (d) Figma tokens. Every SVG is processed through SVGO + token injection at build time. No hardcoded hex values survive in any SVG.

**Why 10x**: Eliminates the P0 color fragmentation (3 palettes -> 1). Every surface -- README, WebOS, dashboards, future sites -- renders brand-correct assets automatically. New color updates propagate in seconds, not hours of manual edits.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 3 competing color palettes across 70 files. Zero files use canonical product_ui tokens. 100% of text SVGs use forbidden fonts. Manual edits required per file per change. |
| Target Persona | Framework maintainers (1-2 people) who update assets + downstream consumers (WebOS, README, dashboards) |
| Why Now | Asset library has grown to 70 files with zero governance. Every new surface (WebOS, monitor) copies and diverges. Debt compounds with each addition. |
| Must-Be-True | (1) tokens.json can express all brand variants (product_ui + marketing). (2) SVGO custom plugin can replace hex values. (3) Font replacement in SVG is feasible without path conversion. RISKIEST: (3) -- fonts in SVG must be converted to paths or the viewer must have the font. |
| Metric Delta | Color consistency: 0% compliant -> 100% compliant. Manual edit time per palette change: ~2h (70 files) -> ~5s (one token, one build). |
| MAIS+ Alignment | Core identity -- MAIS+ is a framework about determinism and automation. Manual brand management contradicts the ethos. |
| Fallback Plan | If font-to-path is infeasible in SVG, convert logo text to paths once manually; future edits are color-only via tokens. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Automated token pipeline for assets |
| Why 1 | Assets have wrong colors and fonts |
| Why 2 | No single source of truth exists |
| Why 3 | Assets were created ad-hoc by different tools/people |
| Why 4 | No governance or build process was established |
| **ROOT PROBLEM** | **No design-system-as-code infrastructure exists** |
| Best Solution | Yes -- tokens.json + build pipeline is the standard industry solution |
| Alternative | Manual audit and fix all 70 files (one-time, no automation) -- cheaper but debt returns |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Over-engineering: pipeline becomes complex to maintain. Token schema becomes bloated. |
| Killer Threats | If MAIS+ pivots brand identity, pipeline must be flexible enough to absorb change. |
| Worst Case | Build script breaks, assets go stale. Mitigation: CI gate that detects token drift. |
| Validation Path | Start with 5 SVGs (isotipo, favicon, 2 logos, 1 icon). If pipeline works end-to-end, scale to all 70. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | tokens.json + SVGO plugin + build script |
| R2 Refined | Add CI validation gate to prevent token drift. Handle font-to-path via manual conversion for logos (pragmatic). |
| R3 Mature | tokens.json (product_ui + marketing variants) + SVGO custom plugin (color replacement) + font paths in logos + CI drift check + Tailwind/CSS export. Scope: 70 files, ~1 week implementation. |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] -> **91/100 [MUST DO]**
- **Confidence**: High -- industry-proven pattern (Style Dictionary, Theo, token pipelines)
- **Effort**: 1 week (token schema + SVGO config + build script + CI gate)
- **Unlocks**: All other improvements become trivial once tokens are centralized
- **Remaining Risks**: Font handling in SVG -> Mitigation: convert text to paths in logos

---

### GC2. Component Icon Library -- Framework-Native Icons

**Concept**: Transform the 20-symbol sprite + 33 standalone SVGs into a proper component icon library. Export as: (a) Svelte components (for WebOS), (b) React components (for future UIs), (c) vanilla JS `<use>` pattern with the sprite, (d) individual optimized SVGs. Each icon component accepts `size`, `color`, `aria-label` props. Tree-shakeable. Typed. Documented.

**Why 10x**: Current icons are raw SVGs with broken accessibility and no dark-mode support. A component library makes every icon instantly usable in any MAIS+ surface with correct a11y, theming, and tree-shaking. The embedded isotipo mini-mark becomes a recognizable brand element across all UIs.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 33 standalone SVGs with broken `aria-labelledby` (100% failure rate). Zero dark-mode support. 4 icons missing from color set. Zero component wrappers. Each consumer must manually handle sizing, color, a11y. |
| Target Persona | WebOS developers (Svelte), future product developers (React/vanilla), README/docs consumers (raw SVG) |
| Why Now | WebOS is actively building UI. Every new screen needs icons. The sprite exists but is unused. The icon system is 80% complete structurally but 0% consumable. |
| Must-Be-True | (1) Svelte/React wrappers can embed SVG inline without bundle bloat. (2) Tree-shaking works per-icon. (3) The isotipo mini-mark renders well at 16px. RISKIEST: (3) -- mini-mark at very small sizes may become visual noise. |
| Metric Delta | Icon integration time: ~15min per icon (copy SVG, fix a11y, add styling) -> ~5s (`import { Shield } from '@mais/icons'`). A11y compliance: 0% -> 100%. |
| MAIS+ Alignment | MAIS+ Framework ships 37 skills and 34 agents. A proper icon library is infrastructure-grade, matching the framework's maturity. |
| Fallback Plan | If component generation is too complex, fix the sprite + document `<use>` pattern. Still 5x improvement. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Component icon library |
| Why 1 | Icons are unusable in components |
| Why 2 | No wrapper, no props, no a11y |
| Why 3 | Icons were designed as static files, not as components |
| Why 4 | No frontend build pipeline existed when icons were created |
| **ROOT PROBLEM** | **Assets designed for designers, not for developers** |
| Best Solution | Yes -- component library bridges design-to-code gap |
| Alternative | Document `<use>` sprite pattern only -- cheaper but no a11y/theming props |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Over-abstraction: icon components become complex. Bundle size increases if not tree-shakeable. |
| Killer Threats | If MAIS+ adopts a third-party icon set (Lucide, Heroicons), this work is wasted. |
| Worst Case | Icons render inconsistently across Svelte/React/vanilla. Mitigation: single SVG source, multiple thin wrappers. |
| Validation Path | Build 3 Svelte icon components (Shield, Dashboard, Settings). Test in WebOS. If clean, generate rest via script. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Generate Svelte + React components from SVG source files |
| R2 Refined | Add size/color/aria-label props. Fix broken aria-labelledby. Add `<desc>` elements. Add `prefers-color-scheme` media query in CSS vars. |
| R3 Mature | Build script: SVG source -> SVGO optimize -> Svelte/React/vanilla wrappers -> TypeScript types -> barrel exports. Fix 4 missing color icons. Add `soul` isotipo mini-mark. CI: visual regression on icon set. |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **93/100 [MUST DO]**
- **Confidence**: High -- standard pattern (Heroicons, Lucide, Radix Icons all do this)
- **Effort**: 1 week (script + templates + 33 components + docs)
- **Unlocks**: Every future MAIS+ UI surface gets brand-correct, accessible icons for free
- **Remaining Risks**: Mini-mark at 16px -> Mitigation: size threshold below which mini-mark hides

---

### GC3. Automated Asset Sync + Optimization Pipeline

**Concept**: A single `node .claude/core/scripts/assets/build.js` that: (1) reads all SVGs from assetsGraficos/, (2) runs SVGO optimization, (3) injects brand tokens, (4) generates PNG/WebP rasters at standard sizes (16, 32, 64, 128, 256, 512), (5) generates ICO/ICNS for platform favicons, (6) syncs to webos/public/ (no more manual copies), (7) outputs an asset-manifest.json with checksums and metadata, (8) validates all assets against brandbook rules (colors, fonts, a11y).

**Why 10x**: Currently zero pipeline exists. Manual copies diverge (webos favicon differs from assetsGraficos favicon). No raster exports exist. No optimization. Every new surface requires manual asset preparation. This pipeline makes asset delivery fully automated and deterministic.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | webos/public/favicon.svg has DIFFERENT content than assetsGraficos/favicon.svg. 2 wallpapers manually copied (byte-identical but unlinked). Zero PNG/WebP/ICO exports. Zero optimization (SVGO never applied). No manifest. |
| Target Persona | Framework maintainers + any new surface (docs site, marketing page, mobile app) that needs brand assets |
| Why Now | WebOS is the first real consumer surface. As more surfaces appear (docs site, Telegram branding, presentations), manual sync becomes untenable. |
| Must-Be-True | (1) SVGO can run in Node.js pipeline. (2) sharp or canvas can rasterize SVG to PNG/WebP. (3) Sync can be one-directional (assetsGraficos -> consumers). RISKIEST: (2) -- SVG-to-PNG with correct font rendering requires fonts installed on build machine. |
| Metric Delta | Asset preparation per new surface: ~2h manual -> ~10s (run build script). Sync drift: frequent (proven by favicon divergence) -> zero (automated). |
| MAIS+ Alignment | MAIS+ Framework already has build scripts for changelog, health checks, release gates. An asset pipeline is the missing piece in the CI/CD story. |
| Fallback Plan | If rasterization is too complex, skip PNG/WebP and deliver SVG-only + manual favicon. Still 3x improvement from optimization + sync alone. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Automated asset build pipeline |
| Why 1 | Assets diverge between source and consumers |
| Why 2 | No sync mechanism exists |
| Why 3 | Nobody built one yet |
| Why 4 | Asset management was low priority until WebOS |
| **ROOT PROBLEM** | **Assets treated as static files, not as build artifacts** |
| Best Solution | Yes -- treat assets like code: source -> build -> distribute |
| Alternative | Symlinks from webos/public/ to assetsGraficos/ -- zero-cost but no optimization/raster export |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Pipeline too slow (SVG rasterization). Over-engineering: too many export formats nobody uses. |
| Killer Threats | If project moves to a CDN or external asset host, local pipeline loses value. |
| Worst Case | Build script breaks silently, assets go stale again. Mitigation: CI health check for manifest freshness. |
| Validation Path | Build sync for 2 files (favicon + maiswp.jpeg) between assetsGraficos and webos/public/. If it works, expand. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | SVGO + sharp + sync script |
| R2 Refined | Add asset-manifest.json with checksums. Add CI freshness check. Skip ICO/ICNS (niche). Focus: SVG optimization + PNG@2x + WebP + sync. |
| R3 Mature | `build.js`: SVGO (remove metadata, inject tokens) + sharp (PNG 32/64/128/256/512 + WebP) + sync (assetsGraficos -> webos/public/ + future targets) + manifest.json + CI gate. |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] -> **85/100 [MUST DO]**
- **Confidence**: High -- Node.js + SVGO + sharp is battle-tested
- **Effort**: 3-5 days
- **Unlocks**: Reliable multi-format asset delivery to any MAIS+ surface
- **Remaining Risks**: Font rendering in rasterization -> Mitigation: convert logo text to paths first (GC1 dependency)

---

### GC4. Brand Compliance CI Gate -- Zero Drift Enforcement

**Concept**: A CI check (or pre-commit hook) that scans every SVG in assetsGraficos/ and validates: (a) all hex colors match tokens.json, (b) no forbidden fonts (Arial, Inter, Roboto), (c) all logos/graficos have `<title>` + `<desc>` + `role="img"`, (d) animated SVGs include `prefers-reduced-motion`, (e) no hardcoded `width`/`height` (viewBox only), (f) white cells have visible treatment on transparent backgrounds. Reports violations with exact file:line and auto-fix suggestions.

**Why 10x**: Currently every asset is manually created with no validation. The result: 3 color palettes, forbidden fonts everywhere, broken a11y. A CI gate makes brand drift impossible. Every PR that touches assets is automatically validated. The framework's own quality standard (deterministic, evidence-driven) applies to its visual identity.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 0/70 files fully compliant with brandbook. 100% of text SVGs use forbidden fonts. 100% of logo SVGs lack accessibility. 3 distinct color palettes coexist. No gate prevents more drift. |
| Target Persona | Any contributor who adds or modifies graphic assets |
| Why Now | The framework already has `framework-health.js` and `release-gate.js` for code quality. Assets are the ungoverned gap. |
| Must-Be-True | (1) SVG can be parsed as XML to extract hex values and font declarations. (2) tokens.json is the single source of truth (GC1 dependency). (3) a11y rules are codifiable. RISKIEST: None -- all are standard XML operations. |
| Metric Delta | Brand compliance: 0% -> 100% enforced. Regression: possible (any PR) -> impossible (CI gate). |
| MAIS+ Alignment | MAIS+ already enforces CleanCode gates (CCN <= 15, LOC <= 125). Extending this to visual assets is natural and on-brand. |
| Fallback Plan | If full CI integration is too heavy, ship as a local script (`node validate-assets.js`) run manually. Still prevents most drift. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | CI gate for brand compliance |
| Why 1 | Assets violate brandbook |
| Why 2 | No validation exists |
| Why 3 | Nobody checks assets against brand rules |
| Why 4 | Brand rules are in a markdown file, not machine-readable |
| **ROOT PROBLEM** | **Brand rules are not codified as executable validators** |
| Best Solution | Yes -- transform rules into code, run in CI |
| Alternative | Manual brand review per PR -- does not scale, human error |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | False positives blocking valid PRs. Rules too strict for edge cases (e.g., third-party logos with their own colors). |
| Killer Threats | None -- this is pure defensive infrastructure with no competitive risk. |
| Worst Case | Gate is too noisy, developers ignore it. Mitigation: clear error messages with auto-fix suggestions. |
| Validation Path | Run validator against current 70 files. Verify it catches all known P0 issues. Tune thresholds. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Script that parses SVG XML and checks hex values + fonts |
| R2 Refined | Add a11y checks (title, desc, role). Add viewBox-only check. Add prefers-reduced-motion check for animated SVGs. Output structured JSON report. |
| R3 Mature | `validate-assets.js`: parse XML -> check colors vs tokens.json -> check fonts vs allowlist -> check a11y elements -> check dimensions -> check animation a11y -> JSON report with file:line:rule:suggestion. Integrable as pre-commit hook or CI step. |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[3]/Diff[2]/MAIS+[3] -> **88/100 [MUST DO]**
- **Confidence**: High -- XML parsing is trivial, rules are well-defined
- **Effort**: 2-3 days
- **Unlocks**: Permanent brand integrity. Confidence in asset quality for any consumer.
- **Remaining Risks**: Edge cases (third-party assets) -> Mitigation: allowlist file for exceptions

---

## 6 MID-RANGE IMPROVEMENTS
*MAIS+ Framework - High-Leverage Enhancements*

### MR1. Fix All P0 Brand Violations (Manual Remediation)

**What**: Audit and fix all 70 files: replace 3 color palettes with canonical product_ui tokens, convert text to paths (or use approved fonts), fix white-cell visibility.
**Why Powerful**: Immediate brand coherence. Does not require pipeline (GC1) -- just disciplined manual work. Can be done now while pipeline is built.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| 3 palettes, wrong fonts, invisible cells | All asset consumers | Brand is visually incoherent today | Assets can be edited without breaking layout | 0% -> 100% brand compliance | Core identity |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Manual edits introduce new errors | None | Some SVGs break rendering | Visual diff before/after each file |

**Refinement**: R1: Batch fix colors -> R2: Convert fonts to paths in logos -> R3: Fix white cells with E8E8E8 or stroke | **Confidence**: High

**Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[1]/MAIS+[3] -> **82/100 [STRONG]**
**Effort**: 2-3 days | **Unlocks**: Immediately correct brand on all current surfaces

---

### MR2. Asset Documentation + Manifest

**What**: Create `ASSETS.md` with usage guidelines (when to use each logo variant, icon naming, video specs) + `asset-manifest.json` (file paths, checksums, dimensions, color tokens used, a11y status).
**Why Powerful**: Zero documentation exists. Every new developer or AI agent must reverse-engineer the asset library. A manifest enables programmatic discovery.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| Zero docs for 70 files | Developers, AI agents, designers | WebOS active development needs clear asset guidance | Assets are stable enough to document | Onboarding time: ~1h -> ~5min | Framework completeness |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Docs go stale | Assets change without doc update | Misleading docs | CI check: manifest checksum vs actual files |

**Refinement**: R1: ASSETS.md with inventory -> R2: Add usage guidelines per category -> R3: Add machine-readable manifest.json with checksums | **Confidence**: High

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[1]/MAIS+[3] -> **72/100 [STRONG]**
**Effort**: 1 day | **Unlocks**: Self-service asset discovery for all consumers

---

### MR3. Accessibility Remediation -- All SVGs WCAG 2.1 Compliant

**What**: Add `<title>`, `<desc>`, correct `aria-labelledby` (with matching `id` attributes) to all logos and graficos. Fix broken `aria-labelledby` on all 33 standalone icons. Add `prefers-reduced-motion` media query to loader-animated.svg.
**Why Powerful**: 0% of logos/graficos have any a11y. 100% of standalone icons have broken aria. The loader violates WCAG 2.1 motion requirements.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| Zero a11y on logos, broken aria on icons, no motion-safe on loader | Screen reader users, WCAG audits | MAIS+ rules require A11y for MVP+ scope | SVG a11y is well-defined (title + desc + role) | 0% WCAG -> 100% WCAG for SVG assets | MAIS+ rules mandate a11y |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| a11y attributes add file size | None | Marginal size increase (~50 bytes per file) | axe-core SVG audit |

**Refinement**: R1: Add title+desc to all logos -> R2: Fix aria-labelledby ids on icons + add desc -> R3: Add prefers-reduced-motion to loader | **Confidence**: High

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[1]/MAIS+[3] -> **72/100 [STRONG]**
**Effort**: 1 day | **Unlocks**: WCAG compliance claim for all MAIS+ assets

---

### MR4. Dark-Mode Icon System

**What**: Add `prefers-color-scheme: dark` media query to all standalone color icons' CSS variables. Define dark-mode token values in the `:root` style block. The sprite already uses CSS custom properties -- document how consumers should set them for dark contexts.
**Why Powerful**: WebOS has a working theme toggle (dark/light). Icons currently have zero dark-mode awareness. On dark backgrounds, the isotipo mini-mark's colors may clash or be invisible.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| Zero dark-mode support in icon CSS | WebOS users toggling theme, any dark-mode UI | WebOS theme toggle is FULLY wired (confirmed in memory) | CSS media queries in SVG are supported by modern browsers | Dark-mode icon quality: 0% -> 100% | WebOS active feature |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Some browsers ignore media queries in inline SVG | If used via `<img>` tag, CSS media queries don't apply | Fallback to light colors on unsupported contexts | Test in WebOS Svelte components + GitHub README |

**Refinement**: R1: Add media query to standalone icons -> R2: Document sprite CSS var overrides for dark contexts -> R3: Add dark token values to tokens.json for pipeline integration | **Confidence**: Medium (browser support varies for SVG media queries)

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **71/100 [STRONG]**
**Effort**: 2 days | **Unlocks**: Brand-correct dark-mode across all MAIS+ UIs

---

### MR5. Orphan Asset Audit + Cleanup

**What**: Classify all ~50 orphaned assets as: (a) KEEP -- needed for future documented use, (b) ARCHIVE -- move to `.claude/Framework/archive/assets/`, (c) DELETE -- genuinely unused. Reduce library from 70 to essential core (~30-40 files).
**Why Powerful**: 71% of assets have no runtime reference. Carrying dead assets inflates repo size, confuses consumers, and makes audits harder. A lean library is easier to govern.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| ~50 of 70 files orphaned | Repo hygiene, onboarding clarity | Before pipeline (GC3) processes all files, remove dead weight | Orphaned != unneeded (some may be for future use) | Library size: 70 -> ~35 active files | MAIS+ Root Garbage Prevention rule |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Delete something needed later | Future surface needs an archived asset | Asset must be recovered from git history or archive | git history as safety net + archive directory |

**Refinement**: R1: Tag all files as KEEP/ARCHIVE/DELETE -> R2: Get user confirmation on DELETE list -> R3: Execute cleanup + update manifest | **Confidence**: High

**Scoring**: Reach[1]/Impact[2]/Effort[3]/Diff[1]/MAIS+[2] -> **61/100 [INTERESTING]**
**Effort**: 0.5 days | **Unlocks**: Leaner library, faster pipeline runs, clearer inventory

---

### MR6. WebOS Asset Integration -- Symlinks + Live Sync

**What**: Replace manual copies in `webos/public/` with either: (a) symlinks to assetsGraficos/ originals, or (b) a Vite plugin that resolves `@mais-assets/` imports to the canonical location. Eliminate the diverged favicon. Ensure WebOS always uses the latest source-of-truth assets.
**Why Powerful**: Proven divergence exists (favicon.svg differs between directories). Manual copies are the root cause. Any solution that eliminates the copy step eliminates drift permanently.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| webos/public/favicon.svg != assetsGraficos/favicon.svg | WebOS developers | WebOS is actively developing; more assets will be needed | Vite can resolve assets from outside webos/ directory | Asset drift: occasional -> zero | Determinism principle |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Symlinks break on Windows | Vite might not resolve outside project root | WebOS build fails | Test Vite build with symlink/alias before committing |

**Refinement**: R1: Symlinks for wallpapers + favicon -> R2: Vite alias for icon imports -> R3: Remove all manual copies, single source | **Confidence**: Medium (Vite alias config needed)

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[1]/MAIS+[3] -> **68/100 [INTERESTING]**
**Effort**: 1 day | **Unlocks**: Zero-drift asset consumption from any MAIS+ surface

---

## 10 GEMS (Quick Wins)
*MAIS+ Framework - Small Changes, Massive Impact*

### Gem 1. Fix Broken aria-labelledby on All Icons
**What**: Add `id="title"` to `<title>` elements and add `<desc id="desc">` to all 33 standalone icons. ~2 lines per file.
**Impact**: 100% of standalone icons go from broken a11y to correct a11y.
**Effort**: 2 hours (scripted find-and-replace).
**Why Gem**: Highest a11y ROI for minimal effort. Fixes a systemic bug.
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[STRONG]**

---

### Gem 2. Add prefers-reduced-motion to loader-animated.svg
**What**: Add `@media (prefers-reduced-motion: reduce) { .cube { animation: none; opacity: 1; } }` inside the existing `<style>` block.
**Impact**: WCAG 2.1 AA compliance for the one animated asset. Prevents motion sickness triggers.
**Effort**: 15 minutes.
**Why Gem**: One line of CSS fixes a WCAG violation.
**Scoring**: Reach[1]/Impact[2]/Effort[3] -> **[STRONG]**

---

### Gem 3. Fix White Isotipo Cells -- Use #E8E8E8 on Transparent Backgrounds
**What**: In isotipo.svg, loader-animated.svg, and v1 logos: replace `fill="#FFFFFF"` with `fill="#E8E8E8"` for "off" cells (the favicon already does this correctly).
**Impact**: Isotipo visible on white backgrounds. Currently invisible.
**Effort**: 30 minutes.
**Why Gem**: A rendering bug that makes the brand mark literally invisible in common contexts.
**Scoring**: Reach[3]/Impact[3]/Effort[3] -> **[MUST DO]**

---

### Gem 4. Remove Hardcoded width/height from v1 SVGs
**What**: Remove `width="600" height="150"` (and similar) from logo-framework.svg, logo-network.svg, isotipo.svg, banner-horizontal.svg. Keep only `viewBox`.
**Impact**: SVGs become responsive/fluid. CSS can control sizing.
**Effort**: 20 minutes.
**Why Gem**: Hardcoded dimensions prevent CSS-based responsive scaling.
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[STRONG]**

---

### Gem 5. Add title + desc to All Logos and Graficos
**What**: Add `<title>MAIS+ Framework Logo</title><desc>Logo of the MAIS+ Framework showing the 7-cell isotipo and wordmark</desc>` (and equivalents) to all 12 logo + graficos files that currently have zero a11y.
**Impact**: Screen readers can announce what these images are. Currently: silence.
**Effort**: 1 hour.
**Why Gem**: Zero -> basic a11y for the most visible brand assets.
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[STRONG]**

---

### Gem 6. Add 4 Missing Color Icon Variants
**What**: Create `color/` versions of soul.svg, email.svg, clock.svg, command.svg (currently mono-only). Follow existing pattern: embed CSS vars + isotipo mini-mark.
**Impact**: Icon system completeness: 20/24 -> 24/24 color variants. Sprite can include all 24.
**Effort**: 2 hours.
**Why Gem**: Closes a visible gap in the icon system.
**Scoring**: Reach[1]/Impact[1]/Effort[3] -> **[INTERESTING]**

---

### Gem 7. Unify Color Palette in Sprite CSS Variables
**What**: Change sprite CSS vars from `--mais-blue: #0078C0` to `--mais-blue: #1E90FF` (product_ui canonical). Same for green: `#48B048` -> `#32CD32`.
**Impact**: Sprite icons match the brandbook. Currently they use a third, undocumented palette.
**Effort**: 30 minutes (edit sprite + 16 color icon `:root` blocks).
**Why Gem**: One find-and-replace aligns the best-quality asset group with the brandbook.
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[STRONG]**

---

### Gem 8. Create ASSETS.md Quick Reference
**What**: A single markdown file in assetsGraficos/ listing: directory structure, file naming convention, which logo to use where (dark bg -> `*_dark.svg`, light bg -> `*_light.svg`), icon usage pattern (`<use href="sprite.svg#mais-shield">`).
**Impact**: Eliminates guesswork for new consumers. Currently zero documentation.
**Effort**: 1 hour.
**Why Gem**: Documentation cost is trivial; confusion cost is ongoing.
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[STRONG]**

---

### Gem 9. Delete or Archive 7 Orphaned imgMarca JPEGs
**What**: The 7 JPEG brand images (MAISblanco.jpeg, MAISNETWORK.jpeg, etc.) have zero references anywhere in the codebase. Archive to `.claude/Framework/archive/` or delete.
**Impact**: Cleaner repository. Less confusion about which assets are canonical (SVG is canonical; JPEG is legacy).
**Effort**: 15 minutes.
**Why Gem**: Dead files removed. Aligns with Root Garbage Prevention rule.
**Scoring**: Reach[1]/Impact[1]/Effort[3] -> **[INTERESTING]**

---

### Gem 10. Add soul.svg Isotipo Mini-Mark
**What**: The mono/soul.svg icon is the only icon that breaks the isotipo mini-mark pattern. Add the mini-mark to match all other 32 icons.
**Impact**: Visual consistency across the entire icon set.
**Effort**: 30 minutes.
**Why Gem**: One icon breaks the system's visual language. Quick fix restores coherence.
**Scoring**: Reach[1]/Impact[1]/Effort[3] -> **[INTERESTING]**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-4) - Quick Wins
1. **Gem 3 [MUST DO]** -- Fix white isotipo cells. Invisible brand mark on white bg. 30min.
2. **Gem 7 [STRONG]** -- Unify sprite/icon CSS vars to product_ui tokens. 30min.
3. **Gem 1 [STRONG]** -- Fix broken aria-labelledby on 33 icons. 2h.
4. **Gem 2 [STRONG]** -- Add prefers-reduced-motion to loader. 15min.
5. **Gem 5 [STRONG]** -- Add title+desc to logos/graficos. 1h.
6. **Gem 4 [STRONG]** -- Remove hardcoded width/height from v1 SVGs. 20min.
7. **MR1 [STRONG]** -- Full P0 brand violation fix across all 70 files. 2-3 days.

### Do Next (Weeks 5-12) - Strategic Bets
1. **GC1 [MUST DO]** -- Brand Token Pipeline. Eliminates color drift forever. 1 week.
2. **GC4 [MUST DO]** -- Brand Compliance CI Gate. Prevents regression. 2-3 days.
3. **GC2 [MUST DO]** -- Component Icon Library. Makes icons consumable. 1 week.
4. **MR3 [STRONG]** -- Full WCAG remediation. 1 day.

### Explore (Months 3-6) - High-Risk High-Reward
1. **GC3 [MUST DO]** -- Automated Asset Sync + Optimization Pipeline. Full multi-format export. Risk: rasterization complexity. 3-5 days.
2. **MR4 [STRONG]** -- Dark-mode icon system. Risk: browser support for SVG media queries varies. 2 days.

### Backlog - Future Consideration
1. **MR5** -- Orphan cleanup. Trigger: before next major release or repo size concern.
2. **MR6** -- WebOS symlink/Vite alias. Trigger: when second consumer surface appears.
3. **Gem 6** -- Missing 4 color icons. Trigger: when icon library (GC2) is built.
4. **Gem 9** -- Archive orphaned JPEGs. Trigger: during MR5 cleanup.
5. **Gem 10** -- soul.svg mini-mark. Trigger: during icon library build.

---

## MAIS+ Strategic Questions

### Answered This Session
- **Q**: How many assets are actively consumed? **A**: ~3 at runtime (monitor, WebOS), ~12 in README. 71% orphaned. Evidence: full grep audit of codebase.
- **Q**: Are assets brand-compliant? **A**: 0% fully compliant. 3 competing color palettes. 100% of text uses forbidden fonts.
- **Q**: Is there an asset pipeline? **A**: No. Zero build tools, zero optimization, zero sync. Manual copies confirmed divergent (favicon).

### Need Validation
- **Q**: Should v1 logos (Arial, amateur) be retired in favor of v2 (Inter, mixed)? **Validation**: Design review with stakeholder to designate canonical logo set.
- **Q**: Should the isotipo mini-mark hide below 16px icon size? **Validation**: Visual test at 12/14/16/18/20/24px to find threshold.
- **Q**: Are the 6 videos still needed or legacy? **Validation**: Check if any planned surface (marketing site, onboarding) will use them.

### Blockers
- **Q**: Which font should replace Arial/Inter in SVG logos? Convert to paths (static) or embed web font (dynamic)? **Stakeholders**: Design lead / brand owner.
- **Q**: Should orphaned assets be archived or deleted? **Stakeholders**: Product owner / framework maintainer.

---

## Next Steps - MAIS+ Action Plan

- [ ] **Build**: Execute Gems 3, 7, 1, 2, 5, 4 in order (all quick wins, ~4h total)
- [ ] **Decide**: Designate canonical logo set (v1 retire vs v2 fix) with stakeholder
- [ ] **Build**: MR1 -- Full P0 remediation (colors + fonts + white cells)
- [ ] **Research**: Evaluate tokens.json schema (Style Dictionary vs custom) for GC1
- [ ] **Validate**: Test isotipo mini-mark at 12-24px sizes for GC2 threshold

---

## MAIS+ Session Metadata
**Analyst**: M.A.R.V.I.S (MAIS+ Framework Agent)
**Date**: 2026-03-04
**Session ID**: session-1
**Output Path**: .claude/docs/ai/assetsGraficos/10x/session-1.md
**MAIS+ Version**: v3.0

---

*Powered by MAIS+ Framework - Strategic Product Thinking*
