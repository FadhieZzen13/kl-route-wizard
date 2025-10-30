# LLM Interaction Log

This document summarizes the key LLM-driven interactions we used while developing the A\* Pathfinding web app. It focuses on the prompt, the assistant's guidance, the concrete actions we took, the files changed, and the bugs we fixed. Use this as an appendix for the 7-minute presentation.

---

## Summary

We used an LLM iteratively to diagnose layout issues, adjust responsive behavior, manage deployment, and refine UI/UX. Each interaction below is presented as: Prompt → Assistant response → Action taken → Files edited / fixes.

---

## 1) Diagnose mobile layout overlap

- Prompt (paraphrased):
  "On mobile the sidebar overlaps the map. Inspect the React + Tailwind + Leaflet layout and tell me likely causes and which files to check."

- Assistant guidance:

  - Check `src/pages/Index.tsx`, `src/components/MapDisplay.tsx` for hardcoded heights (e.g., `minHeight`, `h-screen`, `calc(100vh - ...)`).
  - Leaflet maps need `invalidateSize()` after layout changes.

- Action taken:

  - Removed hardcoded `minHeight` in `MapDisplay` and ensured map container uses flexible sizing.
  - Ensure `invalidateSize()` is called after layout changes (already present; kept).

- Files edited / notes:

  - `src/components/MapDisplay.tsx` — removed/avoided hardcoded map min-height and preserved `invalidateSize()` usage.

- Result: Local layout stacks map & controls correctly on mobile.

---

## 2) Production not reflecting local changes (Vercel)

- Prompt (paraphrased):
  "Production on Vercel still shows the old layout after pushing — how do I confirm and force a redeploy?"

- Assistant guidance:

  - Check Vercel dashboard and logs; ensure correct branch/commit. If needed, trigger a manual deploy with the Vercel CLI.

- Action taken:

  - Triggered a manual deploy via `vercel --prod` to force a fresh production build.

- Files / commands referenced:

  - Used Vercel CLI to redeploy. (No source file change required.)

- Result: Production URL updated with latest changes.

---

## 3) Make "Simulate Road Closures" mobile-only

- Prompt (paraphrased):
  "Make the 'Simulate Road Closures' card appear only on mobile, not on desktop/tablet."

- Assistant guidance:

  - Detect small viewports with a component-level flag (we used `isMobileView` derived from window width).
  - Render closures UI conditionally: `if (isMobileView) show the card`.

- Action taken:

  - Updated `controls` JSX in `src/pages/Index.tsx` to render the closures card only when `isMobileView === true`.
  - Removed the duplicate closures card that was rendered under the map on desktop.

- Files edited:

  - `src/pages/Index.tsx` — conditional rendering and removal of desktop duplicate.

- Result: Closures UI visible only on mobile views.

---

## 4) Remove floating mobile menu and fix overflow

- Prompt (paraphrased):
  "Remove the floating menu buttons (bottom-left toggle and bottom-right quick-find) and remove page overflow while keeping scrolling functioning."

- Assistant guidance:

  - Remove the mobile-only floating buttons block from `Index.tsx`.
  - Replace hard `h-screen`/`calc(100vh - X)` layout with `min-h-screen` + flex layout to avoid cumulative height overflow.
  - Add `pb-` padding on main area if footer will be fixed.

- Actions taken:

  - Deleted the mobile floating buttons block from `src/pages/Index.tsx`.
  - Switch layout to `min-h-screen` and `flex` with `main` using `flex-1` so header doesn't cause overflow.
  - Added a `.hide-scrollbar` utility and later a global rule in `src/index.css` to hide visual scrollbars while preserving scroll behavior.

- Files edited:

  - `src/pages/Index.tsx` — removed mobile floating buttons, changed layout to flex.
  - `src/index.css` — added / extended `.hide-scrollbar` and global scrollbar hiding rules.

- Notes: Hiding native scrollbars affects discoverability/accessibility. We documented this tradeoff in the development notes.

---

## 5) Default to dark mode on load

- Prompt (paraphrased):
  "Make the site load in dark mode by default (no user toggle required)."

- Assistant guidance:

  - Add a small runtime effect that adds `dark` class on `document.documentElement` on mount.

- Action taken:

  - Added a `useEffect` in `src/pages/Index.tsx` that runs on mount and calls `document.documentElement.classList.add('dark')`.

- Files edited:

  - `src/pages/Index.tsx` — added theme-set effect.

- Result: Site loads in dark mode by default.

---

## 6) Footer visibility

- Prompt (paraphrased):
  "Footer is being covered by content — make sure footer remains visible and not obscured by page content."

- Assistant guidance:

  - Two options: (A) fixed footer + bottom padding on main, or (B) make main the scrollable region and keep footer static. Option (A) is fastest.

- Action taken:

  - Implemented a fixed footer: `position: fixed; bottom: 0; left: 0; right: 0;` and added `pb-16` to `<main>` to avoid content being hidden below the footer.

- Files edited:

  - `src/pages/Index.tsx` — footer made fixed and `main` gained bottom padding.

- Result: Footer visible at all times and content does not get hidden.

---

## 7) Map visual size (desktop zoom-out)

- Prompt (paraphrased):
  "Map looks too large on desktop — make it appear smaller (zoomed-out look) on large screens while preserving mobile sizes."

- Assistant guidance:

  - Constrain the map container on large screens using responsive classes like `lg:w-[80%]` and reduce `lg:h-[...]` to visually scale down the map.

- Action taken:

  - Updated the map container classes in `src/pages/Index.tsx` to use `lg:w-[80%] lg:mx-auto` and a slightly smaller `lg:h-[320px]` while preserving mobile heights.

- Files edited:

  - `src/pages/Index.tsx` — map container sizing updated for `lg:` breakpoints.

- Result: The map appears less dominating on desktop/tablet view.

---

## A\* algorithm & route enrichment (technical note)

- Implementation: `src/lib/aStarAlgorithm.ts` contains the A\* search using Haversine heuristic, plus a `reconstructPathWithSegments` helper that collects segment distances and optional edge geometry.
- Hook: `src/hooks/useRouteFinder.tsx` runs A\* on the graph produced by `useGraphLoader`, stitches per-edge geometry where available to produce a detailed coordinate polyline, and computes distance/time estimates.

---

## Important bugs & fixes (concise)

- Map overlap on small screens — fixed by removing hardcoded map heights and relying on flexible layout + `invalidateSize()`.
- Production out-of-sync — fixed by forcing a Vercel manual redeploy.
- Duplicate closures card — removed the extra desktop rendering; closures are mobile-only.
- Footer hidden by content — resolved via fixed footer + main bottom padding.
- Visual scrollbar present — created `.hide-scrollbar` and global rules (with accessibility note).

---

## Files edited (high level)

- `src/pages/Index.tsx`
- `src/components/MapDisplay.tsx`
- `src/index.css`
- `src/lib/aStarAlgorithm.ts` (algorithm already present; used for discussion and testing)
- `src/hooks/useRouteFinder.tsx`

---

## How to present this slide (60–90s)

- Slide title: "LLM Interaction Log — prompts, guidance, bugs & fixes".
- Use 3 rows for the most impactful iterations: mobile layout fix; closures-card & floating menu; production redeploy.
- Include a final line: "Full log + diffs: `docs/llm-log.md` in repo".

---

If you want, I can now:

- Add a short `presentation/slides.md` with a 7-minute script and slide content, or
- Convert this `docs/llm-log.md` into a PDF-ready slide text block.

Which do you prefer next?
