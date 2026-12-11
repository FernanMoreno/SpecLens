---
name: SpecLens
description: Understand software intent through its specifications.
colors:
  primary: "#3d73a8"
  primary-deep: "#23577d"
  caution: "#a76d2d"
  neutral-bg: "#f3f6f7"
  neutral-surface: "#ffffff"
  neutral-ink: "#1e3442"
  neutral-muted: "#526977"
  neutral-border: "#dce5e9"
  sidebar: "#192d39"
  sidebar-active: "#2a4b60"
  dark-canvas: "#142630"
  dark-surface: "#1c303b"
  dark-ink: "#e2ebef"
  dark-accent: "#89b4d8"
  dark-border: "#344a56"
typography:
  display:
    fontFamily: "Manrope, DM Sans, Segoe UI, sans-serif"
    fontSize: "clamp(31px, 2.35vw, 40px)"
    fontWeight: 680
    lineHeight: 1.16
    letterSpacing: "-0.028em"
  title:
    fontFamily: "Manrope, DM Sans, Segoe UI, sans-serif"
    fontSize: "20px"
    fontWeight: 650
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  body:
    fontFamily: "DM Sans, Segoe UI, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  reading:
    fontFamily: "DM Sans, Segoe UI, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.74
  label:
    fontFamily: "DM Sans, Segoe UI, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.4
  code:
    fontFamily: "ui-monospace, SFMono-Regular, Consolas, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  card: "13px"
  metric: "12px"
  control: "9px"
  index: "10px"
  workflow: "7px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    padding: "0 15px"
    height: "42px"
    typography: "{typography.label}"
  button-quiet:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-ink}"
    rounded: "{rounded.control}"
    padding: "0 13px"
    height: "40px"
    typography: "{typography.label}"
  search-field:
    backgroundColor: "{colors.neutral-bg}"
    textColor: "{colors.neutral-ink}"
    rounded: "{rounded.control}"
    padding: "0 10px"
    height: "40px"
    typography: "{typography.label}"
  select-field:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-ink}"
    rounded: "10px"
    padding: "0 42px 0 13px"
    height: "44px"
    typography: "15px, weight 500"
  active-navigation:
    backgroundColor: "{colors.sidebar-active}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    padding: "0 10px"
    height: "41px"
    typography: "{typography.label}"
  overview-stat:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-ink}"
    rounded: "{rounded.metric}"
    padding: "14px 16px 12px"
  feature-index-row:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-ink}"
    rounded: "{rounded.index}"
    padding: "10px 12px"
    height: "69px"
---

# Design System: SpecLens

## Overview

**Creative North Star: "Engineering Field Guide"**

SpecLens is a local reading workspace for software specifications. The interface should feel like a precise reference guide: familiar controls, cool mineral surfaces, deep blue ink, and source locations close to the statements they support. Its character comes from clear hierarchy and dependable evidence, not simulated paper or instrument decoration.

A reviewer should be able to scan the project's shape, open the relevant artifact, understand its requirements and stories, and follow explicit references back to their source. Long artifact collections use compact summaries so the reader chooses when to open detail. Editing stays beside the artifact being read and writes to the original project file.

**Key Characteristics:**
- Cool, blue-tinted canvas with clear white reading surfaces.
- Blue marks navigation, actions, links, and measured progress.
- Warm amber is reserved for source provenance or caution.
- Source paths and line numbers stay near the evidence they identify.
- Dense indexes expose names and states first, then expand detail on demand.

## Brand mark

The sidebar wordmark pairs the SpecLens name with a compact seed-and-lens symbol. Its seed shape nods to spec-driven development; the focused center and mint handle make the mark specific to SpecLens. Reuse `speclens-mark.svg` for the sidebar, favicon, documentation, and repository preview. Keep the cool blue palette and clear wordmark.

## Colors

The palette is cool and mineral. Blue carries navigation and action; neutrals keep long source text legible. The dark theme shifts the same relationships to blue-black surfaces and pale blue text.

### Primary
- **Field Guide Blue**: The primary action, active location, links, progress marks, and keyboard focus use the blue accent.
- **Deep Field Blue**: Use for emphasis and hover states that need more weight than the primary accent.

### Secondary
- **Source Amber**: Use only for provenance, cautions, and progress states that require special attention.

### Neutral
- **Mineral Canvas**: The light page background separates the reading surface from the project rail.
- **Paper Surface**: Cards, inputs, and source panels use the clear white surface.
- **Deep Blue Ink**: Main headings and body text use the darkest blue-neutral.
- **Slate Text**: Supporting copy and metadata use the muted blue-neutral; keep its contrast against the canvas.
- **Quiet Border**: Dividers and control outlines separate content without competing with it.
- **Project Rail**: The persistent navigation uses a deep blue surface, with a brighter blue active row.
- **Dark Mineral Canvas and Surface**: Dark mode uses blue-black surfaces with pale blue ink and borders.

**The Provenance Rule.** Amber identifies source origin or caution. It does not decorate unrelated actions or headings.

## Typography

**Display Font:** Manrope, followed by DM Sans and Segoe UI.
**Body Font:** DM Sans, followed by Segoe UI.
**Label/Mono Font:** DM Sans for interface labels; a system monospace stack for paths, IDs, and code.

**Character:** Manrope gives project titles a compact, sturdy shape. DM Sans carries navigation and reading copy with open forms and an even rhythm.

### Hierarchy
- **Display:** The responsive display token is reserved for the page title.
- **Title:** Manrope provides the hierarchy for section titles and artifact names.
- **Body:** Interface copy uses the body token; long Markdown source uses the more generous reading token.
- **Label:** Labels and compact metadata stay distinct from body copy without becoming the primary reading text.
- **Code:** Monospace is limited to authored identifiers, file paths, line numbers, and code examples.

**The Reading Measure Rule.** Keep authored prose near 72 characters per line where the viewport allows; use a single readable column on small screens.

## Layout

The desktop shell pairs a project rail with a shallow top bar. The rail width scales with the viewport, while page content uses a capped reading area and responsive side padding. Feature and artifact indexes use compact rows; two-column lists collapse to one column on narrow screens. Overview metrics use four columns on desktop and two on mobile. Long workflows and source collections use native disclosures with status, title, and identity visible before expansion.

Feature readers keep the Markdown near a 72-character measure and place the table of contents beside it only when space allows. Mobile navigation becomes a horizontal strip with a “More” affordance for sections outside the visible width. Tables preserve readable minimum widths within their own horizontal scroll containers rather than widening the page.

**The Summary-First Rule.** Keep IDs, titles, counts, and evidence states visible in collection views. Expand long source details only when a reader asks for them.

## Elevation & Depth

The interface uses a restrained hybrid: thin borders define reading groups, while a faint ambient shadow separates white cards from the mineral canvas. Active, hover, and focus states use border, background, or a short movement instead of dramatic elevation.

### Shadow Vocabulary
- **Quiet Surface:** A low-opacity, short ambient shadow for overview metrics and feature index rows.
- **Raised Hover:** A slightly stronger shadow and one-pixel lift for actionable index rows.

## Shapes

Cards and reading panels use gently curved corners; controls are smaller and consistent. Compact status chips are fully rounded. Keep full outlines instead of decorative one-sided rules, and let the project rail retain its fixed silhouette.

## Components

### Buttons
- **Primary:** Solid blue for a save or other primary action. Keep its label action-oriented.
- **Quiet:** White surface with a clear outline for secondary actions such as Cancel, Edit, or Open project.
- **Hover / Focus:** Use a visible color shift and a high-contrast focus outline; retain the short press response.

### Chips
- **Style:** Quiet neutral surface and border for counts, source status, and priority.
- **State:** Blue marks the selected navigation location. Amber is reserved for provenance and caution.

### Cards / Containers
- **Overview metrics:** Separate the four project totals into compact cards; give the task total a measured completion bar only when a task denominator exists.
- **Feature index:** Keep the feature ID, title, document count, completion value, and open affordance on one compact row.
- **Workflow:** Native disclosures show stage number, title, and evidence state before opening descriptions and source actions.
- **Source reader:** Highlight the exact requested line while preserving the original document order.
- **Requirement definitions:** Align each authored ID in a stable narrow column beside its description; preserve the wording and source line.

### Inputs / Fields
- **Search:** A calm canvas-colored field with a clear border and a distinct focus ring.
- **Select:** Use one 44px control with 15px text, a custom chevron, and the same surface, border, radius, hover, and focus treatment across every filter. Let the control fill its filter group on small screens.
- **Source editor:** Keep the source text and live preview together. Save and Cancel stay visible with the current save state.

### Navigation
- **Desktop:** A persistent project rail groups destinations by work stage and keeps the selected section unmistakable.
- **Mobile:** Use a horizontally scrollable rail with a visible control to reach further destinations.

### Source Evidence
Source buttons include the authored path and line. The action opens the source reader at that location; edit controls stay beside the artifact that owns the file.

## Do's and Don'ts

### Do:
- **Do** keep source paths and line numbers next to the claim or relationship they support.
- **Do** preserve the authored wording and use explicit IDs for traceability.
- **Do** show workflow states only when the project stores evidence for them.
- **Do** use compact summaries when a page contains many features, stories, tasks, checks, contracts, or workflow stages.
- **Do** make headings and body copy readable before adding supporting labels.

### Don't:
- **Don't** infer a relationship from similar wording or nearby documents.
- **Don't** state that a Spec Kit command ran unless the project records that result.
- **Don't** use amber for unrelated decoration or generic emphasis.
- **Don't** repeat the same source action at multiple levels of one artifact.
- **Don't** turn the project index into a wall of full-size cards.
