---
name: "Yatharth's Watch Studio"
description: "A clean, bold workspace for creating and inspecting personal watch concepts."
colors:
  ink: "#1d1d1f"
  muted: "#6e6e73"
  line: "#e5e5e8"
  surface: "#f5f5f7"
  panel: "#fff"
  focus: "#0071e3"
  control-border: "#d2d2d7"
  selected-surface: "#fafafa"
  primary-hover: "#363639"
  quiet-hover: "#eaeaec"
  danger: "#b42318"
  danger-surface: "#fff1f0"
typography:
  display:
    fontFamily: '"Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "clamp(52px, 5.7vw, 88px)"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.04em"
  headline:
    fontFamily: '"Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "48px"
    fontWeight: 650
    letterSpacing: "-0.035em"
  title:
    fontFamily: '"Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "28px"
    fontWeight: 650
    lineHeight: 1.15
    letterSpacing: "-0.035em"
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontSize: "14px"
    fontWeight: 600
rounded:
  field: "9px"
  choice: "12px"
  thumbnail: "16px"
  dialog: "18px"
  button: "24px"
spacing:
  compact: "8px"
  small: "12px"
  medium: "16px"
  large: "24px"
  section: "28px"
  panel: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.panel}"
    rounded: "{rounded.button}"
    padding: "11px 22px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-quiet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "11px 22px"
  choice-card:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.choice}"
    padding: "18px 42px 18px 18px"
  choice-selected:
    backgroundColor: "{colors.selected-surface}"
    textColor: "{colors.ink}"
  choice-chip:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.field}"
    padding: "10px 14px"
  text-input:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.field}"
    padding: "12px 14px"
---

# Design System: Yatharth's Watch Studio

## Overview

**Creative North Star: "Strong, bold, clean Apple-like tool UI"**

Strong, bold, clean Apple-like tool UI, with the clarity of Notion and Cursor. White and cool gray keep the workspace quiet; charcoal carries hierarchy and action. The watch supplies the expressive color.

The system pairs Geist headings with native system sans body typography, generous stage space, clear selection outlines, and restrained motion. Green accents, cream surfaces, decorative cards, and eyebrow labels are excluded by the confirmed brief.

**Key Characteristics:**
- Neutral tool surfaces and bold hierarchy.
- Large, directly manipulable watch presentation.
- Rounded controls with explicit selection and keyboard focus.
- Smooth transitions that respect reduced motion.

## Colors

A restrained neutral palette lets dial, case, and strap materials carry color. Frontmatter values are normative; CSS custom properties in `client/styles.css` are the implementation source.

### Primary

- **Charcoal Ink:** primary actions, headings, selected controls, and range inputs.
- **Focus Blue:** keyboard outlines and text carets; a functional signal rather than a brand accent.

### Neutral

- **White Panel:** page, inspector, dialog, and control surfaces.
- **Cool Gray Surface:** watch stage, quiet buttons, and collection thumbnails.
- **Muted Gray:** supporting copy and metadata.
- **Divider Gray / Control Border:** structural separators and selectable boundaries.
- **Selected Surface:** a subtle selected-control fill, paired with the charcoal outline.

Danger colors are reserved for destructive actions and error feedback.

**The Watch Color Rule.** Keep interface color neutral so material choices remain the visual focus.

## Typography

**Display Font:** self-hosted Geist variable (100?900), with the system sans fallback stack. Headings and brand text use Geist; the font loads with swap behavior.

**Body Font:** the native system sans stack in frontmatter. Controls and supporting text retain the platform-native tool-interface character.

Large headings use tight tracking and strong weight. Body and control text remain compact and readable. Display is the landing headline; headline is the collection heading; title is the inspector heading. Stage titles use a responsive size (`clamp(24px, 2.2vw, 36px)`) and title weight. Supporting control copy uses smaller sizes (12?13px); numeric dimensions use tabular figures.

## Layout

The desktop studio fills the viewport, with a document bar, horizontal numbered assembly navigation, a broad stage, and a scrolling inspector. The implemented base inspector is 380px; it becomes 340px at 1280px and below and 420px from 1700px. Base rows are 72px, 76px, flexible stage, and 40px footer. The stage remains the largest region.

At 760px and below, the header wraps, assembly navigation scrolls horizontally, the stage is 560px tall, and the inspector follows in document flow. At 1050px and below, header and step spacing compress. The landing uses an open two-column copy/watch composition, then stacks on narrow screens. Collection items use an auto-filling grid with a 280px minimum column and 32px gaps.

Use compact spacing within controls and broader section spacing between control groups. Panels are separated by fine rules rather than decorative containers.

## Elevation & Depth

Tonal surfaces and borders provide everyday structure. Shadows are restrained and functional: the camera dock floats above the stage; a selected framing segment gains a slight lift. Dialogs and transient notices receive stronger ambient shadows. Exact shadow and motion values are recorded in the sidecar.

## Shapes

Buttons are pill-shaped; fields and chips are softly rectangular; choice cards use more open rounded corners. Swatches and assembly numbers are circular. Collection thumbnails have rounded surfaces without enclosing their titles and actions in a decorative card. Selected options combine a dark boundary with an inset outline.

## Components

### Buttons

Primary actions use charcoal and white; quiet actions use the cool surface. Standard buttons have a 44px minimum height. Header Save is compact (38px); small collection actions are 36px. Pressed feedback scales enabled buttons to 0.98. Disabled controls reduce opacity to 0.45. Keyboard focus is a blue outline (3px) with separation (4px).

### Choices and swatches

Choice cards hold a label and optional description. Chips handle short inline choices; silhouettes preview case or strap form. Selected states use `aria-pressed`, a charcoal border and inset outline, and the selected fill. Swatches use a white inner boundary, a thin outer outline, and a stronger charcoal selected outline.

### Inputs / Fields

The naming field in the document bar is quiet at rest and reveals its surface on hover or focus. Full text fields use a thin control border and field radius. Dimension sliders pair the current value with the label and show endpoint values below.

### Navigation

All six assembly steps remain revisitable. Active state combines a charcoal number circle, darker text, and an underline. On narrow screens, numbers disappear while labels remain horizontally scrollable.

### Watch stage and camera dock

Detail is the default framing and enlarges the case and dial. Full watch reveals the strap. A centered floating dock provides three-quarter, front, side, back, and fullscreen controls. The framing switch sits at the stage's upper right. The drag/zoom hint has an opaque cool-gray surface, compact padding (6px 12px), and rounded corners (16px) so dark straps cannot obscure its text. Fullscreen preserves the camera controls and exposes a Close action.

Selection transitions take 160ms; inspector entry takes 240ms; camera movement takes 620ms. The assembly underline currently takes 300ms. Reduced-motion preferences disable authored CSS transitions/animations and camera tweening.

## Do's and Don'ts

### Do:
- **Do** keep the watch visually dominant and the UI palette neutral.
- **Do** use explicit selected outlines, semantic state, and visible keyboard focus.
- **Do** preserve Detail and Full watch framing, camera controls, and reduced-motion behavior.

### Don't:
- **Don't** introduce green accents or cream surfaces as a brand identity.
- **Don't** introduce decorative cards, eyebrow labels, or watch manufacturer branding.
- **Don't** use motion that competes with inspecting or editing the watch.
