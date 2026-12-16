---
name: "CareerNest Design System"
description: "A minimal, practical, and highly usable light-mode design system for CareerNest, an independently developed AI-based job recommendation portal."
---

## Overview

CareerNest is a college-level Computer Science project designed as a practical, independently developed job recommendation portal. The interface prioritizes clarity, fast scanning, and realistic utility over flashy visuals—resembling a thoughtful student-built web application powered by React, Python Flask, and SQLite.

The visual language is **Minimal & Practical**: crisp white surfaces (`#FFFFFF`) layered over subtle light grey backgrounds (`#F7F8FA`), anchored by **Deep Navy (`#17243A`)** for primary elements and **Muted Teal (`#268C83`)** for highlights, match scores, and interactive accents.

### Do's and Don'ts
- **Do** use generous whitespace, subtle 1px borders (`#E2E6EC`), and small rounded corners (`6px`–`8px`).
- **Do** keep typography compact, readable, and aligned with `tabular-nums` for match percentages, salaries, and counts.
- **Don't** use excessive gradients, glassmorphism (`backdrop-blur`), neon colors, oversized typography, or unnecessary animations.
- **Don't** add decorative badges or marketing fluff; every element must serve a clear functional purpose.

## Colors

The palette is strictly light-mode, pairing a clean white card surface with a subtle light-grey workspace background. Deep Navy (`#17243A`) provides authoritative contrast for primary buttons, active states, and headings, while Muted Teal (`#268C83`) highlights match percentages, progress bars, and key interactive cues.

- **Primary (`#17243A`)**: Deep navy for primary CTAs, active navigation indicators, and primary headings.
- **Muted Teal (`#268C83`)**: Signature highlight color for match indicators, progress bars, and accent icons. For small text on white or light grey surfaces, use `teal-text` (`#1A6B64`) to guarantee WCAG AA contrast.
- **Surfaces**: Pure white (`#FFFFFF`) for cards, sidebar, and top bar; subtle light grey (`#F7F8FA`) for the main dashboard canvas.

```yaml
colors:
  primary: "#17243A"
  on-primary: "#FFFFFF"
  primary-hover: "#243147"
  muted-teal: "#268C83"
  on-muted-teal: "#0D1521"
  teal-text: "#1A6B64"
  teal-tint: "#EBF6F5"
  on-teal-tint: "#14554F"
  surface: "#FFFFFF"
  on-surface: "#17243A"
  surface-subtle: "#F7F8FA"
  on-surface-subtle: "#17243A"
  surface-muted: "#EEF1F5"
  on-surface-muted: "#4B5565"
  outline: "#E2E6EC"
  outline-strong: "#CBD2DC"
  success: "#1E7E5A"
  on-success: "#FFFFFF"
  success-tint: "#EAF7F1"
  on-success-tint: "#145C41"
  warning-tint: "#FEF6E7"
  on-warning-tint: "#8A5300"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
```

## Typography

**Inter** is used across all headings, body copy, labels, and numeric metrics for clean legibility and compact density. **Source Code Pro** is available for monospace technical tags if needed. All numeric figures—match percentages, salaries, and counts—use `tabular-nums`.

```yaml
typography:
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  headline-sm:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  metric-lg:
    fontFamily: "Inter"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.5px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop-first application shell with a fixed `240px` left sidebar, a `64px` top navigation bar, and a fluid main content area (`max-w-[1280px]`) on a `4px`/`8px` spacing grid. On smaller viewports, multi-column dashboard grids stack cleanly into a single column and the sidebar collapses behind a menu toggle.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Visual hierarchy relies on **tonal surface separation and low-contrast 1px outlines** (`#E2E6EC`) rather than heavy drop shadows. White cards sit cleanly on the `#F7F8FA` workspace background with at most a subtle border-color shift on hover.

## Shapes

Small, practical rounded corners keep the UI crisp and structured without feeling overly soft or playful.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 10px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are subtle, fast, and strictly functional—hover states on buttons, links, and cards resolve in `120ms` using `ease-out`. Nothing loops or animates unnecessarily.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone**: Direct, helpful, and student-friendly—clear labels without corporate buzzwords or hype.
- **Capitalisation**: Sentence case for headings, buttons, and labels ("Recommended for you", "View details", "Good morning, Alex").
- **Terminology**: Use consistent job-portal terms: "Match", "Applied", "Saved", "Top Skills", "Profile Completion".
- **Numbers & Currency**: Use Indian Rupee formatting (`₹15,000–₹25,000/month`) and percentages (`92% match`) consistently with `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
