---
name: Daymark
description: A calmer place to plan your day, habits, and focus.
colors:
  primary: "#465bb8"
  primary-strong: "#30459f"
  primary-soft: "#e8ebfb"
  background: "#f5f6fa"
  surface: "#ffffff"
  surface-tonal: "#f0f1f7"
  text: "#202334"
  muted: "#70758b"
  border: "#e7e8ef"
typography:
  display:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "29px"
    fontWeight: 800
    letterSpacing: "-1.15px"
  body:
    fontFamily: "DM Sans, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
rounded:
  sm: "11px"
  md: "13px"
  lg: "20px"
spacing:
  sm: "8px"
  md: "15px"
  lg: "23px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    height: "39px"
  task-panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "18px"
---

# Design System: Daymark

## Overview

Material You is the confirmed visual reference: tonal surfaces, rounded geometry, personal accent colors, and a clean, calm workspace. This is an operating interface, so visual softness supports scanning and quick task actions. Desktop keeps navigation visible beside the task workspace; narrow screens move navigation to a bottom bar and reveal the side menu on demand.

**Key Characteristics:**

- Blue is the default accent, with plum, green, and dark theme variants.
- Task rows use compact metadata and quiet separators.
- Rounded controls, modest borders, and soft elevation establish hierarchy.

## Colors

The default palette uses a medium blue accent against cool, lightly tinted neutrals. Theme variants override the accent and dark surfaces.

### Primary
- **Daymark blue** (#465bb8): Primary actions, current navigation, active progress, and selected controls.
- **Deep blue** (#30459f): High contrast hover and active emphasis.
- **Blue tonal surface** (#e8ebfb): Selected navigation and active modes.

### Neutral
- **Cool background** (#f5f6fa): Main application canvas.
- **White surface** (#ffffff): Task panels and dialogs.
- **Lavender gray surface** (#f0f1f7): Sidebar and low elevation grouping.
- **Ink** (#202334): Main text.
- **Muted ink** (#70758b): Secondary copy and helper labels.
- **Quiet line** (#e7e8ef): Dividers and panel outlines.

## Typography

**Display Font:** Manrope (system sans-serif fallback)
**Body Font:** DM Sans (system sans-serif fallback)

**Character:** Manrope supplies compact, confident headings. DM Sans carries task content and small interface labels with a neutral reading rhythm.

### Hierarchy
- **Display** (800, 29px, tight tracking): Main page heading.
- **Title** (700, 12–16px): Panel titles and dialog headings.
- **Body** (400–600, 11–12px): Task names, details, and explanatory copy.
- **Label** (600–700, 9–11px): Metadata, controls, and section labels.

## Layout

Desktop uses a fixed 248px navigation column and a flexible content region with a 1230px maximum reading width. The day view pairs the task list with a compact summary column. At 820px, navigation becomes a slide-out menu and a five-item bottom bar appears; at 560px, summary content stacks and the calendar becomes a dot-first compact month grid.

## Elevation & Depth

Hierarchy is mainly tonal: white panels sit on cool gray, with a fine border. A soft offset shadow is reserved for dialogs, the phone widget preview, and the mobile navigation drawer.

## Shapes

Buttons and fields use 11–13px corners. Major panels use a 20px radius. Checkbox controls are compact rounded squares; selection uses a tonal fill rather than a strong outline.

## Components

- Primary actions use the accent fill with white text.
- Task rows use a small completion control, a flexible title/metadata block, and trailing date/priority information.
- Navigation selection uses a soft accent surface and stronger accent text.
- Calendar events use tonal category fills and compact labels.
- Focus controls use a large tabular timer with small mode selectors.

## Do's and Don'ts

- Keep task actions easy to scan and tap at phone width.
- Use accent color for active state and action, not as decoration across every row.
- Preserve visible focus rings and readable secondary text.
- Avoid adding dense gradients or heavy borders that compete with task content.
