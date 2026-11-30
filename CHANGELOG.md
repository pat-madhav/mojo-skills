# Changelog

## 1.5.1

- interactive-html-doc: fixed the offline fallback's style order. When the built-in copy of `doc.css` took over, it was added after the page's own styles, so it could override page-specific rules (for example a page's own colour tokens) and an offline page could look different from the same page online. The copy now goes where the CDN stylesheet would have been, so page styles win in both cases. Only the loader in `template.html` changed; pages made from 1.5.0 can take the new loader block from this release's template.
- review-pane: no changes; rvx.js reports 1.5.1 because every file in the package shares one version.

## 1.5.0

- interactive-html-doc: two loading modes, both with an offline fallback.
  - **Pinned** (default, for any doc that is shared or published): loads `doc.css` and `doc.js` from jsDelivr at the exact release, with Subresource Integrity hashes and `crossorigin`.
  - **Living** (opt-in, for the author's own working docs): loads `@1`, no integrity check.
  - Every page carries a built-in copy of `doc.css` (in a `<template>`) and `doc.js` (in a non-running script block). If a CDN file fails to load, is blocked or fails its integrity check, the page injects the copy and keeps working offline.
  - Footer badge on every doc: `interactive-html-doc <version> · pinned|living · online|offline copy`.
  - `template.html` is pinned by default; one line (`DOC_MODE`) switches it to living. The old "offline copy" step in SKILL.md is replaced by this.
- `doc.js` reports its version (`window.docjs.version`) and runs only once if both the CDN file and the built-in copy load.
- `npm run build` writes the loader and the built-in copy into `template.html`; the release check verifies the template, the SRI hashes and `doc.js`'s version.
- Tests: pinned and living online, CDN blocked, integrity mismatch, badge text, in light, dark and 390px phone.
- review-pane: no changes; rvx.js reports 1.5.0 because every file in the package shares one version.

## 1.4.0

- interactive-html-doc: diagram panels. Every diagram sits in a `.dpanel` at the content column's width, scaled to fit, height capped at about 60vh, legend strip below. An always-visible, accent-tinted Expand button at the top right opens the panel as a full-viewport overlay (24px gutters, page dimmed, scroll locked) where the drawing scales to fit width and height and hover cards, trace, drawers and notes still work. Collapse, Esc or a click on the dimmed page closes it, and focus returns to the button. The panel glides between states, with no motion under reduced motion. On phones Expand opens full screen with sideways scroll. This replaces the earlier full-width, min-width-scroller rule for wide figures.
- interactive-html-doc: optional decision dashboard module for pages where the reader must decide from status: a KPI strip of 3–5 measures, one primary chart, up to two supporting charts, one table capped at 5–7 rows with View all. Every chart has a one-line takeaway, hover values, a Real/Sample badge, axes checked against the data and a visually hidden data table. Status is never colour alone; no glow or gradients; the decision fits one 1440px screen.
- doc.css and doc.js add the panel overlay, a shared hover card (`[data-tip]`, arrow-key stepping with `data-tipnav`), capped tables (`table[data-rows]`), the dashboard styles and the chart series tokens `--s1` and `--s2`.
- template.html adds a sample diagram panel and a sample dashboard on fake data.
- The release check covers both: Expand and Collapse, Esc, focus return, light, dark, 390px phone and reduced motion.
- review-pane: no changes; rvx.js reports 1.4.0 because every file in the package shares one version.

## 1.3.1

- interactive-html-doc: SKILL.md no longer refers to internal drafts or reports; the diagram-design references point to its repository.
- review-pane: no changes; rvx.js reports 1.3.1 because every file in the package shares one version.

## 1.3.0

- New skill: interactive-html-doc. Long-form HTML documents (reviews, reports, plans) with a sticky section bar, collapsible sections and cards, bulk toggles, and grouped flowcharts or timeline swimlanes.
  - Its CSS and script ship as `skills/interactive-html-doc/doc.css` and `doc.js`, loaded from jsDelivr by `template.html`. The skill also covers an offline copy that inlines both files.
  - Design rules for clear section hierarchy and for emojis as signposts.
  - The release check also loads the template in a headless browser (light, dark and 390px phone width).
- review-pane: no changes; rvx.js reports 1.3.0 because every file in the package shares one version.

## review-pane 1.2.0

- Drag anywhere: the summary pill now goes to within 6px of any screen edge, including over a sticky header. Only the top row and the pill have to stay on screen; the details card no longer limits where the pane can go.
- A pane the reviewer has placed stays put. It no longer glides aside by itself; double-click the pill to let it follow the changes again.
- The details card opens above the pill when there is no room below.
- The connecting line is a smooth curve in the pane's blue, violet and pink, and starts from the edge of the details card when the card is open.
- Click the pill to go back to the change after scrolling away. While the change is off screen the pill shows a "Go back to the change" tag.
- An ask with nothing to point at shows a "Nothing to highlight" tag and a line in the details card.
- Fixed: the details card's shadow was cut off in a straight line, leaving a square haze around the card.
- Removed the browser tooltip on the pill, which covered the details card. The hint is now an `aria-description`.

## review-pane 1.1.0

- The pane gets out of the way: when it or its details card covers the highlighted change, it glides to the nearest clear space. The line to the change stays attached during the glide. If the pane slides out from under the pointer while showing details, the details stay open until the pointer heads away.
- Layout: the ‹ n/N › arrows, Save copy and the list sit on the left; the ✓ and ✕ tiles sit on the right.
- Colours: ✓ rests light green and turns dark green when chosen; ✕ rests light red and turns dark red with a red glow when chosen. Both look the same in light and dark themes (override with `--rvx-yes*` and `--rvx-nay*`).
- `window.rvx.version` reports the loaded version.

## review-pane 1.0.0

- First release: approve/reject tiles, draggable summary pill with a details card, highlight and connecting line, list of asks with Copy feedback, Save copy with marks, keyboard `[` and `]`.
