---
name: Daymark
description: A calmer place to plan your day, habits, and focus.
colors:
  primary: "#465bb8"
  primary-strong: "#30459f"
  primary-soft: "#e8ebfb"
  plum: "#8653a8"
  green: "#39745f"
  amber: "#975923"
  background: "#f5f6fa"
  surface: "#ffffff"
  surface-tonal: "#f0f1f7"
  text: "#202334"
  muted: "#70758b"
  border: "#e7e8ef"
  glass: "rgba(255, 255, 255, 0.74)"
  glass-dark: "rgba(21, 24, 34, 0.68)"
  glass-edge: "rgba(255, 255, 255, 0.72)"
typography:
  display:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "31px"
    fontWeight: 600
    letterSpacing: "-.55px"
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

Daymark pairs Material You tonal warmth with an Obsidian-inspired **Liquid Glass** layer (`--glass`, `--glass-edge`, subtle specular top rims, and an ambient two-radial background canvas). Editorial serif headings (`Newsreader`) add warmth and distinction; dark appearance uses deep translucent surfaces and soft blur. This is an operating interface, so visual character supports scanning and quick task actions. Desktop keeps the slim icon rail, task organizer, main list, and detail inspector side by side; narrow screens move navigation into a floating Liquid Glass bottom pill beside the quick-add FAB.

**Key Characteristics:**

- **Brand Logo (Option C — Horizon Sun + Check):** A clean 192×192 vector mark with zero rays (`icon.svg`, `assets/lawnicons/daymark.svg`, and Android `<adaptive-icon>` with `<monochrome>`), plus 4 selectable in-app icon styles (`filled`, `midnight`, `light`, `outline`).
- **Ambient Background Canvas:** `.ambient-canvas` renders two soft drifting radial gradients controlled by `--ambient-1`, `--ambient-2`, and `--ambient-op`, customizable across 7 presets (`adaptive`, `mesh`, `dawn`, `nebula`, `sage`, `flat`, `custom`) with dual custom color pickers and a glow intensity slider.
- **Customizable Focus Timer Orbs:** Four selectable timer styles (`lens` Liquid Glass Lens + comet hairline, `orb` Borderless Glass Orb, `dial` 60-tick Precision Dial, and `liquid` Liquid Fill Vessel).
- **Countdown Backgrounds:** Built-in SVG artwork presets (`celebration`, `horizon`, `midnight`, `aurora`, `ember`, `none`) with automatic keyword matching (`auto`) plus optional user photo upload.
- **Liquid Glass Hero Type & Motion:** Subtle hero gradient treatment (`.hero-glass-text`) is reserved for `.page-title` and active `.timer` readouts, while task bodies stay high-contrast solid ink. Navigation transitions apply a brief 220ms `blur-enter` reveal (`prefers-reduced-motion` clears all blur filters).
- **Live Focus Capsule:** When a timer is active or paused outside the Focus view, a compact frosted pill stays pinned at the top of the workspace with a quick Pause/Resume toggle and jump-back action.

## Colors

The default palette uses a medium blue accent against cool, lightly tinted neutrals. Accent and appearance are separate settings; the dark option deepens surfaces while keeping the selected accent.

### Primary
- **Daymark blue** (#465bb8): Primary actions, current navigation, active progress, and selected controls.
- **Deep blue** (#30459f): High contrast hover and active emphasis.
- **Blue tonal surface** (#e8ebfb): Selected navigation and active modes.
- **Plum** (#8653a8), **green** (#39745f), and **amber** (#975923): Alternate accent choices, with deeper variants for stronger contrast.

### Neutral
- **Cool background** (#f5f6fa): Main application canvas.
- **White surface** (#ffffff): Task panels and dialogs.
- **Lavender gray surface** (#f0f1f7): Sidebar and low elevation grouping.
- **Ink** (#202334): Main text.
- **Muted ink** (#70758b): Secondary copy and helper labels.
- **Quiet line** (#e7e8ef): Dividers and panel outlines.

## Typography

**Display Font:** Newsreader (Georgia, serif fallback)
**Body Font:** DM Sans (system sans-serif fallback)

**Character:** Newsreader gives page headings a quiet editorial character. DM Sans carries task content and small interface labels with a neutral reading rhythm.

### Hierarchy
- **Display** (600, 31px, slightly tight tracking): Main page heading.
- **Title** (700, 12–16px): Panel titles and dialog headings.
- **Body** (400–600, 11–12px): Task names, details, and explanatory copy.
- **Label** (600–700, 9–11px): Metadata, controls, and section labels.

## Layout

Desktop uses a fixed 248px navigation column and a flexible content region with a 1390px maximum working width. The day view pairs the task list with a compact summary column. At 820px, navigation becomes a slide-out menu and a five-item bottom bar appears; at 560px, summary content stacks and the calendar becomes a dot-first compact month grid. The Eisenhower matrix stays a two-by-two layout on phones, so the four decisions can be scanned together, with each quadrant tall enough to read and tap comfortably.

## Elevation & Depth

Hierarchy is mainly tonal: light panels sit on cool gray and dark panels use deep translucent surfaces with a fine border. A soft offset shadow is reserved for dialogs, the phone widget preview, and the mobile navigation drawer. Dark top bars, dialogs, and mobile navigation use blur only over translucent surfaces.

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
