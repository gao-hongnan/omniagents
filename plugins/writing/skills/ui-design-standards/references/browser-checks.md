# Verify a page change

Use the project's browser tests or an available browser. Start the app with its
documented command, use safe test data and wait for the intended view, fonts and
content to settle. Avoid capturing secrets or personal information.

## Exercise the affected task

1. Record the route, state, theme and browser. Capture a baseline for defects
   before editing when possible. Use the same data for comparison.
2. Check a narrow phone, tablet and desktop. Useful starting sizes in CSS pixels
   are 390 × 844, 768 × 1024 and 1440 × 900. Include 320px for reflow. Resize
   just below, at and above each changed breakpoint. For container queries,
   vary the container itself. Test a live resize for lost input or selection.
3. Inspect screenshots and the rendered page. Compare aligned edges, group
   gaps, wrapping, and which action stands out. Test long labels and relevant
   loading, empty, error and populated states. Check text at 200% zoom. Inspect
   clipping even when document width fits. Hiding overflow can conceal controls.
4. Complete the main task with a keyboard. Check accessible names, focus order,
   visible focus, sticky overlays, and dismissal and focus return for dialogs.
   On touch layouts, verify the interactive area around the glyph with safe
   pointer actions or hit testing. Check adjacent controls for overlap.
5. Measure the affected rules from [the design references](design-rules.md).
   Compare actual computed gaps and control dimensions with project tokens.
   Check rendered foreground and background pairs across relevant states.
6. When editing, fix failures within scope and repeat the failing case and the
   other affected widths. Run the project's relevant tests. For a review, give
   the smallest reproducible case and recommended change.

## Optional helpers

Set `SKILL_DIR` to the absolute directory containing this skill's `SKILL.md`.
Run [capture.cjs](../scripts/capture.cjs) from an app package with Node.js 20+
and Playwright or `@playwright/test`. It uses Playwright's Chromium by default.
Set `CHROME_PATH` to a local Chrome executable if needed.

```bash
evidence=$(mktemp -d)
node "$SKILL_DIR/scripts/capture.cjs" http://localhost:3000/settings \
    "$evidence/before" --ready 'main form' --inspect '.actions' --inspect 'button'
```

Substitute the actual URL, one visible readiness selector and relevant CSS
selectors. Use a new directory for each run, such as `"$evidence/after"`.
The default sizes are 320 × 800 and the three example sizes above. Repeating
`--size 767x900 --size 768x900 --size 769x900` replaces the defaults.

Read each PNG and `measurements.json`. Compare `scrollWidth` with `clientWidth`
for page overflow. Each selector returns layout boxes and computed styles in
document order. An empty array means no matching box was measured. A box does
not prove clickability. The helper captures an initial viewport in a fresh
browser context at each size. Use interactive browser tools for signed-in
sessions, touch behavior, scrolling, zoom and state transitions.

For two known opaque sRGB colors, [contrast.cjs](../scripts/contrast.cjs)
calculates the WCAG ratio and both AA text thresholds without dependencies
beyond Node.js.

```bash
node "$SKILL_DIR/scripts/contrast.cjs" '#777' '#fff'
```

A computed transparent background needs the underlying surface. Resolve actual
composited colors or use a browser contrast inspector. Record uncertain pairs
as unverified. Avoid sampling anti-aliased glyph edges.

## Report evidence

Link the screenshots by route, state and viewport. For each issue give the
element, applicable rule, measured value, change and retest result. Distinguish
browser observations from source inspection and calculated ratios.

An example finding for a narrow screen might read as follows.

> At 320 × 800 the 392px page hid the pin action. Removing the list's fixed
> minimum width reduced the page to 320px. Keyboard and pointer activation
> both worked after the fix.

If browser access, authentication or data blocks a check, run available static
checks and name the missing evidence. Never invent screenshots or measurements,
or claim full WCAG conformance from a sample.
