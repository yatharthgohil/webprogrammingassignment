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
  step-surface: "#f1f1f4"
  step-hover: "#e7e7eb"
  dirty-indicator: "#a76b24"
  input-hover: "#b8b8bd"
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
  watch-name:
    fontFamily: '"Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "clamp(26px, 2.4vw, 36px)"
    fontWeight: 650
    letterSpacing: "-0.035em"
  control:
    fontSize: "13px"
  small:
    fontSize: "12px"
  caption:
    fontSize: "11px"
  fine:
    fontSize: "10px"
rounded:
  field: "9px"
  choice: "12px"
  thumbnail: "16px"
  dialog: "18px"
  panel: "20px"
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

Large headings use tight tracking and strong weight. Body and control text remain compact and readable. Display is the landing headline; headline is the collection heading; title is the inspector heading. Stage titles use a responsive size (`clamp(26px, 2.4vw, 36px)`) and title weight. Supporting control copy uses smaller sizes (12?13px); numeric dimensions use tabular figures.

## Layout

The desktop studio has one 64px header over a broad stage and an inset inspector. The inspector's grid track is 400px, 360px at 1280px and below, and 432px from 1700px; its outer margin keeps the panel separate from the canvas. The six assembly steps live in a compact 3?2 labeled group inside the panel. Only the inspector body scrolls; Next and review actions remain visible below it.

At 760px and below the stage is 560px tall and the inspector follows in document flow, with its own bounded scroll area. The landing keeps its open two-column composition and stacks on narrow screens. Collection items retain an auto-filling grid with a 280px minimum column and 32px gaps.

Keep tight groups inside each control and generous separation between decisions. Avoid adding another full-width toolbar or repeating the configuration in a footer.

## Elevation & Depth

Tonal surfaces and borders provide everyday structure. Shadows are restrained and functional: the camera dock floats above the stage; a selected framing segment gains a slight lift. Dialogs and transient notices receive stronger ambient shadows. Exact shadow and motion values are recorded in the sidecar.

## Shapes

Buttons are pill-shaped; fields and chips are softly rectangular; choice cards use more open rounded corners. Swatches are circular; assembly navigation uses compact rounded segments. Collection thumbnails have rounded surfaces without enclosing their titles and actions in a decorative card. Selected options combine a dark boundary with an inset outline.

## Components

### Buttons

Primary actions use charcoal and white; quiet actions use the cool surface. Standard buttons have a 44px minimum height. Header Save is compact (36px); small collection actions are 36px. Pressed feedback scales enabled buttons to 0.98. Disabled controls reduce opacity to 0.45. Keyboard focus is a blue outline (3px) with separation (4px).

### Choices and swatches

Choice cards hold a label and optional description. Chips handle short inline choices; silhouettes preview case or strap form. Selected states use `aria-pressed`, a charcoal border and inset outline, and the selected fill. Swatches use a white inner boundary, a thin outer outline, and a stronger charcoal selected outline.

### Inputs / Fields

The watch title in the stage corner is the single naming field. A pencil and hover underline make editing discoverable; a blue underline indicates focus. Enter finishes editing and Escape restores the value from focus. Long names scroll horizontally within a bounded field. Review does not repeat the name input. Dimension sliders pair the current value with the label and show endpoint values below.

### Navigation

All six assembly steps remain directly revisitable in the inspector. A 3?2 group uses short visible labels and full accessible names. The active step sits on a white segment with darker text; no extra horizontal navigation bar is added.

### Watch stage and camera dock

Hands hold a fixed 10:10 pose, with the seconds hand at 30 seconds, in the 3D model and saved thumbnails. Front is upright; three-quarter uses an oblique camera without permanently rotating the model. Clicking a preset again resets a manually dragged view. Detail is the default framing and enlarges the case and dial. Full watch reveals the strap. A lower-left dock, clear of the watch center, provides three-quarter, front, side, back, and fullscreen controls. The framing switch sits at the stage's upper right. The drag/zoom hint sits directly above the dock on an opaque stage-colored surface. Neither the hint nor dock is centered across the watch. Fullscreen preserves the camera controls and exposes a Close action.

Selection transitions take 160ms; inspector entry takes 240ms; camera movement takes 620ms. Reduced-motion preferences disable authored CSS transitions/animations and camera tweening.

## Do's and Don'ts

### Do:
- **Do** keep the watch visually dominant and the UI palette neutral.
- **Do** use explicit selected outlines, semantic state, and visible keyboard focus.
- **Do** preserve Detail and Full watch framing, camera controls, and reduced-motion behavior.

### Don't:
- **Don't** introduce green accents or cream surfaces as a brand identity.
- **Don't** introduce decorative cards, eyebrow labels, or watch manufacturer branding.
- **Don't** use motion that competes with inspecting or editing the watch.
