---
name: "modern-html"
description: "Use for any HTML page, deck, diagram or microsite so it looks cinematic and modern, with meaningful particle scenes, scroll choreography, light and dark themes, in one sandbox-safe file."
---

# Modern HTML

Every HTML deliverable should feel like a launch page from a top design studio. That means cinematic depth, deliberate motion, crisp type, and one signature visual that carries meaning rather than decorating. It must also be **one self-contained file** that works offline, inside Claude's sandboxed preview, on a phone, with reduced motion, and without WebGL. This skill gives the method and a tested kit for building that way.

## Scope and defaults
- **Use it for** any HTML page, presentation, interactive diagram, explainer, landing page, report or microsite, unless the user asks for something plain.
- **Two archetypes.** A *scrolling page* suits docs, playbooks, explainers and landing pages. A *deck* shows one slide per screen and suits keynotes, pitches and talks.
- **Themes.** Ship light and dark with a toggle (button and the `T` key), and remember the choice. Default to **light** for documents people read at work, and to **dark** for keynote decks and showpieces. A user's stated preference overrides this; set the default in the boot script.
- **Content comes first.** Never invent facts to fill a layout. If the user approved the copy, keep it word for word. If facts may have changed recently, research them and cite them on a sources slide or section.

## Workflow
1. **Lock the content.** Confirm exact wording, numbers and sources before building.
2. **Plan the scenes.** For each section or slide, choose one particle formation and say why it fits: a process becomes a constellation of its real steps, two modes become two overlapping spheres, and live traffic becomes a river. Choose 3–5 semantic accent colours named for what they mean on this page, such as `--ref`, `--free` or `--err`. Use each colour for the same thing everywhere: text, chips, SVG strokes, particles and aura.
3. **Build in parts.** Write the head (boot script and CSS), the body and the script as separate files, assemble them with a small script, and run `node --check` on the JS. Keep the parts so later edits are surgical. Back up the previous version before a redesign.
4. **QA with the harness** (see below). Cover light and dark at 1440×900, a phone at 390×844, reduced motion, no WebGL and the sandboxed-preview wrapper. Read the contact sheets, crop anything doubtful at full resolution, and fix until there are zero console errors.
5. **Deliver** the single `.html` file. Mention the keyboard shortcuts in one line.

## Design language
- **Type.** Use system stacks only; no web fonts. The hero `h1.mega` is weight 820 with line-height .92 and tracking −0.05em. Its first line is ink and its second line is `.grad-split`, with letters rising in through rotateX and blur. `h2.title` has one `<em>` phrase in the accent colour. Kickers are uppercase mono with .28em tracking and a 40px rule. Ledes use `--ink2`; supporting text uses `--muted`.
- **Colour.** Use tokens only. Derive tints with `color-mix(in srgb, var(--k) 9%, transparent)`. Write components with `rgba(var(--fg-rgb), a)` for overlays and `rgba(var(--sf-rgb), a)` for surfaces, so one rule serves both themes.
- **Depth.** Stack the layers as aura (three radial washes that cross-fade per scene via registered `@property` colours), particle canvas, vignette, grain, cursor glow, then content. Panels are glass: a backdrop blur plus a gradient hairline border drawn with a mask. Shadows are long and soft.
- **Motion vocabulary.**
  - Elements reveal on scroll with `data-a="up|left|right|scale"` and a `--d` delay in ms.
  - Headlines split into letters; h2 and h3 split into words.
  - Cards stagger in about 120ms apart and respond with tilt and a spotlight.
  - A gliding pill marks the active nav link or segmented button, and a progress bar tracks scroll.
  - Counters run on entry.
  - SVG strokes draw in, using a dasharray set from `getTotalLength()`. Packets travel along paths with SMIL `animateMotion`, loops use marching dashes, and the focused node pulses with a ring.
  - Easing: `--ease` (expo out) for entrances, `--spring` for pops, `--ease2` for draws. Most motion lasts 0.7–1.2s and never blocks reading.
- **Signature visual.** A WebGL particle field shows one formation per section or slide, depicting that idea in the page's semantic colours. Moving between scenes flies the particles from one shape to the next with a sweep stagger, and the pointer gently pushes them aside.
- **Extras for long pages.**
  - A ⌘K command palette over sections, steps and terms.
  - A present mode with scroll-snap, arrow keys, a HUD and guarded fullscreen.
  - `.term[data-def]` tooltips and an auto-built glossary.
  - For a process, an interactive diagram with a guided tour: play and pause, step dots and captions.
- **Decks** also get a HUD (prev and next, a progress bar, a counter and the theme button) and a flash on each slide change. Navigation covers keys, wheel and swipe. Each slide has `ENTER` and `LEAVE` hooks for its charts or loops, and an `aria-live` announcement.

## Hard rules (each one cost a real bug)
1. **One file, no network.** No CDNs, web fonts or remote images. Draw everything with HTML, SVG, canvas or WebGL.
2. **Claude's preview is a sandboxed, cross-origin `srcdoc` iframe.**
   - `history.replaceState` throws, so wrap it.
   - `localStorage` throws, so wrap it.
   - A `#fragment` link navigates the iframe away, so intercept every `a[href^="#"]` and scroll instead.
   - Fullscreen is blocked, so check `document.fullscreenEnabled` and hide the control.
   - **IntersectionObserver ignores `rootMargin`.** Decide which section is centred with `getBoundingClientRect` on scroll. Plain reveal thresholds are fine.
   - Never use `alert`, `confirm` or `prompt`.
3. **Set two things before first paint:** `html.motion` (only when reduced motion is off) and `data-theme`. Put reveal-hiding CSS under `html.motion` so content stays visible without JS.
4. **Reduced motion** means still particles, no auto-play and no reveals, with counters showing their final values.
5. **WebGL.**
   - Never share a uniform between the vertex and fragment shaders, because a precision mismatch fails the link. Use one per stage (`u_haloV`, `u_haloF`).
   - On any failure, fall back to a 2D canvas *on a fresh canvas element*. A canvas that already has a WebGL context returns null for 2D.
6. **Never put particles behind body text.**
   - Meaningful formations go in an empty `.emblem[data-emblem]` box beside the text, and the engine scales the formation to fit the box and follows it on scroll. On phones the emblem stacks above the heading.
   - Ambient scenes (stars, waves) sit behind glass panels, whose blur keeps text crisp.
7. **Blending.** Use additive glow only on dark. On light, use normal alpha with the ink mapping, because additive particles on white are invisible.
8. **Animate transform and opacity.** Never transition `filter: blur()` on big containers holding SVG text; Chrome leaves stale tiles and clipped glyphs.
9. **Overrides.** A rule like `html[data-theme=light] .x` outranks `.x:hover`, so re-declare the hover state in the override. Better, write components with the `rgb` variables so no override is needed.
10. **Sticky nav.** Use `scroll-padding-top` only. Adding `scroll-margin-top` too doubles the offset.
11. **Hero edge.** Content at the very bottom of the first screen may never cross a reveal threshold, so animate it with CSS animations instead.
12. **Collapsing rows.** For `grid-template-rows: 0fr` collapses, put the padding on an element inside an `overflow:hidden; min-height:0` wrapper, or the row stays open.
13. **SVG built in JS.**
    - Set `fill` and `stroke` as inline style when classes also set them.
    - Give glow filters a large region (`x="-400%" width="900%"` for small marks) or the glow clips to a square.
    - Measure responsive width with `parentNode.clientWidth`, because transforms distort `getBoundingClientRect`.
14. **Gradient headlines.** `.grad-split` needs `position:relative`. Repaint with `paintGrad()` after `document.fonts.ready` and on resize.
15. **Phones.**
    - Wide diagrams go in a horizontal scroller with a "swipe" hint.
    - Keep text at 12px or larger, check for horizontal overflow, and remove tilt and cursor glow on coarse pointers.
16. **Budget.** Use 15k particles on desktop, 7k on phones or coarse pointers and 5.2k with reduced motion. Skip the halo pass on small screens, cap DPR at 1.75 (1.5 on small screens), and pause while `document.hidden`.

## Scene attributes
These go on any `[data-scene]` section or any `.slide`.

| attribute | meaning |
|---|---|
| `data-shape` | formation name in `FORM` |
| `data-cam` | camera distance, usually 600–720 |
| `data-tilt` | camera tilt in degrees |
| `data-spin` | continuous rotation in rad/s; `0` holds the shape front-on |
| `data-sway` | gentle side-to-side rotation in rad, used with `spin="0"` |
| `data-alpha` | opacity from 0 to 1; use .5–.7 for backgrounds |
| `data-ox`, `data-oy` | offset when there is no emblem (desktop only) |
| `data-burst` | explosion impulse on entry: `0` for the first scene, 5–11 for drama |
| `data-stagger` | `sweep` (default), `radial` or `random` |

A `[data-emblem]` box inside the scene element anchors the formation, which then needs `ext`.

## Writing formations
- `gen(n, r, a, c)` writes `n` positions into `a` and colours into `c`. Positions are model units, roughly ±300 wide and ±200 tall. Colours use dark-theme brightness: 0.15 is faint, 0.5 normal and 1 bright. Reserve about 10% as `dust()`, and use the seeded `r()`, never `Math.random`.
- `anim(F, t)` moves `F.tgt` each frame; springs pull particles along. When a flow wraps around, call `jump(F, j)` so particles don't streak backwards. To fade particles, write `F.col` and set `F.colDirty = true`.
- `ext: [halfWidth, halfHeight, centreY]` must include rotation and sway, so the shape fits its emblem.
- For any process or diagram, use `flowForm(nodes, edges)` with the diagram's real nodes.
- More ideas:
  - an orb for a hero
  - two overlapping spheres for two modes and what they share
  - stacked sheets for the layers of a spec
  - stairs with a climbing marker for iteration
  - a noise band with wiggling runs for measurement
  - a river throwing sparks for live traffic
  - a torus for an operating loop
  - a 3D grid with one lit cell for one entry in a matrix
  - two pages with alignment links for document pairs
  - status rows glowing behind a table
  - tumbling shards for risks
  - a star field for a glossary or sources

## Build with the reference kit

Copy [the assets directory](assets/) to a working directory. Edit [page.html](assets/page.html) or [deck.html](assets/deck.html) with the approved content. Both templates expose the field to the QA harness.

- Choose theme tokens and layout in [base.css](assets/base.css). Decks also load [deck.css](assets/deck.css).
- Set the theme before first paint in [boot.html](assets/boot.html). The builder selects the dark default for decks.
- Define page-specific formations in [process.js](assets/process.js), using the helpers in [forms.js](assets/forms.js). Replace the example nodes and edges with the actual process.
- [core.js](assets/core.js) handles counters, reveals and sandbox guards. [field.js](assets/field.js) renders the formations. [ui.js](assets/ui.js) handles the shared controls.
- For scroll navigation, edit [page.js](assets/page.js). For decks, register slide callbacks in [deck.js](assets/deck.js) before the initial `go(startAt)` call.

Run the [builder](scripts/build.py) from the skill directory, pointing it at your edited copy of the assets.

```sh
python3 scripts/build.py page ./working-assets ./page.html
python3 scripts/build.py deck ./working-assets ./deck.html
```

## QA harness

Install Python Playwright and Pillow. Install Chromium with `python3 -m playwright install chromium`, or set `CHROME_PATH` to an installed Chrome executable. Run the [QA harness](scripts/qa.py) against the assembled file and inspect the contact sheets and sandbox screenshot in the output directory.

```sh
python3 scripts/qa.py page.html --targets top,one,two --out qa-page
python3 scripts/qa.py deck.html --slides 2 --out qa-deck
```

Use the actual section IDs or slide count for the deliverable.

Before delivering, check that:
- there are no console errors in any mode, and no horizontal overflow on the phone
- every formation sits in its emblem without touching text, in both themes
- reveals have finished, counters show their final values, and gradient headlines are intact
- particles read as ink on light and as glow on dark, without blowing out
- in the sandbox, links scroll, the theme toggles and nothing navigates away
