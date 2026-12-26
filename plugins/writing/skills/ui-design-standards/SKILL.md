---
name: ui-design-standards
description: Use when building or reviewing web UI or DESIGN.md.
---

# UI design standards

Start with the product's visual language. Turn each decision into something a
future contributor can inspect in the code or measure in a browser.

## Before touching a page

Read the applicable agent instructions and any existing `DESIGN.md`. Find the
app's framework, styles, theme tokens, shared components, breakpoints and tests.
Compare the affected view with a representative sibling. Identify the primary
task, content order and states that must survive a layout change.

- **Set up or refresh project standards** when the user wants reusable guidance
  or recurring checks. Follow the setup below.
- **Build or fix** within the existing system. If the project has no guide,
  infer conventions from the code and state assumptions. Keep permanent
  documentation changes within the requested scope.
- **Review only** when asked for an audit. Report reproducible findings and
  suggested fixes without editing project files.

## Set up the project once

Read [the seven design references](references/design-rules.md) and consult the
linked originals. If a source is unavailable, identify the gap.
Merge applicable guidance into the app's `DESIGN.md`. Preserve prior decisions,
link existing documentation and avoid duplicating rules on a second run.

Cover spacing, alignment and hierarchy, responsive layout, control targets,
readability, and component and token reuse. For each rule, give its scope, source
or code path, and a concrete check. Separate three kinds of rules.

- **Required** — Applicable accessibility criteria and explicit requirements.
  Name the target level and any justified exceptions.
- **Project rules** — Adopted tokens, components and layout conventions. Cite
  actual identifiers. Distinguish proposed defaults from existing decisions.
- **Recommendations** — Explain when the advice helps and when to skip it.

Requirements take precedence over conflicting defaults. Prefer local conventions
over vendor advice. Surface unresolved conflicts instead of silently relaxing a
requirement. End the guide with the app's startup command, representative
routes, viewport sizes, interactions and evidence to collect. Make the checks
usable by an agent without this skill installed.

Add one relative link in the applicable project instruction file. Follow existing
conventions such as `AGENTS.md`, `CLAUDE.md` or `GEMINI.md`. If none exists, use
the current agent's convention. Preserve unrelated instructions. Adapt this
example and verify the link resolves.

```markdown
Before creating or changing a page, component or shared style, read
[DESIGN.md](./DESIGN.md). Afterward, run its browser checks, fix in-scope issues
and retest. Report measurements, screenshots and any unverified states.
```

## Verify the result

For UI work, apply the [design checks](references/design-rules.md) and run
[the browser workflow](references/browser-checks.md) on affected routes and
shared consumers. For setup alone, validate the guide against a representative
view where available and report existing defects separately. Keep per-run
evidence out of the standing rules.
