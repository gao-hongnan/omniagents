# Choose rules for a web project

Follow the project's stated accessibility target. If none exists, recommend
[WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) as a baseline and label it as
proposed. The criteria below are a subset of the checks for that level.
A design system's conventions become project rules only when the project adopts
them.

## 1. Spacing and whitespace

[IBM Carbon spacing](https://www.carbondesignsystem.com/building-blocks/foundations/spacing/overview)
uses a limited scale for component padding and layout gaps. Find the project's
scale in its theme, utilities or CSS variables. Map each recurring gap to one
existing step. Check computed padding and gaps on adjacent instances, including
wrapped rows. If there is no scale, propose a small set based on repeated values.

## 2. Alignment and hierarchy

[Microsoft Fluent layout](https://fluent2.microsoft.design/layout) uses
proximity to show relationships. Align headings, labels and content to common
edges or baselines. Put related actions closer together than separate groups.
Try spacing before adding a divider. Check whether the primary action and its
scope remain clear when labels wrap.

For example, if the project uses `--space-2` (8px) and `--space-4` (16px), try
8px between text formatting controls and 16px before the export group. Check the
rendered distances. Adjacent margins and container gaps can add up.

## 3. Responsive layout

[Google's window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)
suggest adapting to available space. Use the web app's actual container or
viewport breakpoints. Choose when to wrap, stack or move secondary actions
based on where the task stops fitting. Keep reading and keyboard order logical.

[Ant Design Grid](https://ant.design/components/grid/) uses 24 spans per row.
A main pane and sidebar might use 16 and 8 spans, then each take 24 when
stacked. The same proportions fit 8 and 4 on a project's 12-column grid. Keep
a working grid or flex layout. Avoid importing native dp values as CSS pixels.

For [WCAG 1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html),
check vertically scrolling content at 320 CSS px wide without losing content
or functionality or requiring horizontal scrolling. For horizontal reading
flows, check 256 CSS px of height. Isolate any genuinely two-dimensional
region, such as a data table, so the surrounding page can still reflow.

## 4. Buttons and pointer targets

[Apple's button guidance](https://developer.apple.com/design/human-interface-guidelines/buttons)
uses a 44 × 44 pt hit region as a general recommendation. Platform points,
Android dp and CSS pixels are distinct. A team might choose 44 × 44 CSS px for
frequent touch actions. Grow the interactive element with padding or minimum
dimensions while keeping the glyph legible and neighboring hit regions separate.

For [WCAG 2.5.8 Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html),
the active area must contain an axis-aligned 24 × 24 CSS px square unless an
exception applies. A bounding box alone can mislead for clipped or round shapes.
For the spacing exception, center a 24 CSS px diameter circle on each undersized
target's bounding box. It must intersect neither another target nor another such
circle. Other exceptions cover equivalent controls, inline targets, unmodified
user-agent sizing and essential presentation. Record which exception applies
and why. A fully clickable 28px square already meets the AA size criterion.

## 5. Color and readability

[WCAG 1.4.3 Contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
requires at least 4.5:1 for ordinary text and 3:1 for large text (at least 18pt
regular or 14pt bold, about 24 or 18.67 CSS px respectively). Check helper text,
placeholders, errors and secondary labels in each supported theme. Logos and
incidental text, including text in inactive controls, have exceptions.

Compare the unrounded ratio. On white, `#777` yields about 4.478:1 and fails for
ordinary text. Check actual backgrounds, including opacity, overlays and the
lowest-contrast part of an image or gradient behind the text.

[WCAG 1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
generally requires 3:1 against adjacent colors for visual information needed to
identify an active control, its state or a meaningful graphic. Decorative borders
need no blanket threshold. Pair color with a label, shape or icon for status.

## 6. Components and tokens

[Atlassian spacing tokens](https://atlassian.design/foundations/spacing/) show
how named values keep components consistent. Trace a rendered value back to the
shared variant, utility or theme definition. Reuse the project's naming and
scale. A vendor's token suffix may mean something different locally.

Check default, hover, focus, pressed, error and disabled states where relevant.
Prefer an existing semantic variant over a page-specific override. Before
changing a shared token, inspect its consumers and test another affected view.
Keep a local fix local if other consumers need the existing value.
