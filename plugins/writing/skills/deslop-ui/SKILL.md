---
name: deslop-ui
description: Use when removing AI slop from UI layouts and copy.
---

# Deslop UI

Inspired by [Grant Evans's deslop-ui](https://github.com/gwevans/skills/blob/main/skills/deslop-ui/SKILL.md).
This independently written Omniagents skill draws on the
[upstream revision reviewed](https://github.com/gwevans/skills/blob/bccaa78faec6bbc4ea8eb2b726323bed6b570739/skills/deslop-ui/SKILL.md).

Identify the decision someone came here to make. Give that task the clearest
path through the screen. Follow the project's design rules, shared components
and accessibility requirements. For a review, give findings without editing.
For a build or cleanup, apply the changes in scope.

## Start with the first screen

Look at the actual page at laptop and phone widths. Find the first useful
piece of content, the action it supports and anything competing with it.
For a substantial redesign, compare a few different arrangements of the
content before polishing details.

Ask what each element lets someone decide, do or recover from.

- Cut repeated titles, preambles, decorative numbering and filler subtitles.
  Remove fabricated figures. Keep evidence that affects a choice.
- Give fields a visible label. Keep required formats, consequences, errors
  and disclosures where people need them. Move optional detail behind a
  keyboard-accessible disclosure. Name actions precisely, such as “Send invoice”.
- Use type, alignment and spacing to group related content. Flatten redundant
  panels and remove ornamental dividers, glow, gradients and generic symbols.
  Preserve intentional brand elements. Reserve badges for meaningful exceptions.
- Reuse the page container and component variants. Put spacing on the group.
  Check sibling controls for consistent size and alignment. Keep a clear
  primary action and place contextual actions beside the item they affect.

## Check what happens next

- Make actions discoverable before hover. A row with one destination can have
  a generous link target. Keep independent links, menus and buttons separately
  operable. Avoid nested interactive controls and stacked dialogs.
- Distinguish loading, failure, no data and no matches. Reserve the final
  layout while loading. Offer the relevant next step, such as retrying a
  request or clearing a filter. Preserve useful locked-feature explanations.
- Keep shareable, non-sensitive filters and tabs in the URL. Test reload and
  Back. Summarize long lists with a way to reach every item.
- Keep chart labels, units, gaps and lone observations legible. Avoid invented
  trends. Use the product's icons and body type for ordinary controls.

## Example

An invoice page opens with a welcome banner, a total repeated above the table
and a badge on every row. Start with “Invoices” and “Create invoice”. Keep the
total if it explains the current filter. Render routine statuses as text and
emphasize overdue invoices. Keep payment and download actions distinct.

## Verify the cleanup

Walk through the task with keyboard and touch. Check narrow layouts, long
labels, focus, hover and selection for clipping or movement. Recheck shared
consumers. Remove code made obsolete by the change after checking other uses.
Report what changed, what stayed for a reason and what you actually tested.
