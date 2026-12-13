# Design - Hanterill website (web profile of Spec Grammar)

**The design contract for this site is the desktop app's
[`DESIGN.md`](https://github.com/NicolasKheirallah/hanterill-app/blob/master/DESIGN.md),
"Spec Grammar".** The owner set this on 2026-12-13. Read that file top to
bottom before any UI work. This file holds only what the web needs on top of
it: the token mapping onto this codebase, the web extensions, and the page and
component patterns the redesign added. Where this file and the app contract
disagree, the app contract wins, unless the entry here is listed under **Web
extensions**.

The previous contract (2026-09 instrument panel, Fluent 2 colour) is retired.
Its history is in git; its review is in `docs/review/`. Decisions referenced
as D-nnn are in `docs/review/decision-log.md`.

Precedence, highest first: the owner's own words, the app's `DESIGN.md`, this
profile, `docs/review/creative-direction.md`, the prototypes in
`design/redesign/`, existing code.

## Carried from the app contract (summary, not a restatement)

- One palette, Monochrome, System / Light / Dark (System is the default,
  D-010). Ink selects, live amber waits, fault / warning / OK always travel
  with a word.
- Instrument Sans for everything; IBM Plex Mono only for plate-like values
  (VIN, DTC codes, DIDs, addresses, file names, checksums, module numbers,
  release formats). No uppercase mono labels.
- Regular weight (400) for displays, figures, headings and body; Medium (500)
  only for nav labels, button labels, status words and text below 12px.
  Headings are never bold.
- Nothing rounds, casts a shadow or uses a gradient, except a legend that
  encodes a value (cell-voltage ramp).
- Figure over muted label; hairline rows; a chosen place is marked by a 2px
  underline the width of its label.
- Brand boundary: no maker wordmark, badge, typeface or identity colour.

## Token mapping (`src/app/globals.css`)

Existing token names are kept so every consumer migrates at once; their values
come from the app's **Surfaces and palette** table.

| Site token | App role | Light | Dark |
| --- | --- | --- | --- |
| `--bg-primary`, `--surface`, `--surface-raised`, `--canvas` | Canvas | `#FFFFFF` | `#171717` |
| `--bg-secondary`, `--studio`, `--accent-tint` | Studio | `#EFEFEF` | `#242424` |
| `--text-primary`, `--text-secondary`, `--accent`, `--ink` | Ink | `#000000` | `#FFFFFF` |
| `--text-muted`, `--muted`, `--status-info` | Muted | `#666666` | `#A6A6A6` |
| `--line`, `--hair` | Hairline | `rgba(0,0,0,.12)` | `rgba(255,255,255,.14)` |
| `--line-strong`, `--hair-strong` | Hairline strong | `rgba(0,0,0,.24)` | `rgba(255,255,255,.28)` |
| `--control-edge` | Control edge | `#767676` | `#858585` |
| `--accent-fg` | Text on ink | `#FFFFFF` | `#171717` |
| `--live` / `--live-on` | Live | `#B5770F` / `#000000` | `#E8A93A` / `#000000` |
| `--status-error` | Fault | `#B3261E` | `#FF7A6E` |
| `--status-warning` | Warning | `#8A5A00` | `#E8B44A` |
| `--status-ok` | OK | `#1E6B3C` | `#63C68A` |
| `--cell-neutral` | Cell with no deviation | `#D4D4D4` | `#3D3D3D` |

Geometry: every `--radius-*` is `0`; `--underline: 2px`; `--edge: 2px`
(4px under `prefers-contrast: more`); `--control-height: 44px`;
`--header-height: 64px`; `--page-max: 1160px`; gutters 32px (20px below
1280). Motion tokens: 110ms fast, 240ms standard, 260ms panel, easing
`cubic-bezier(.2,.7,.2,1)`, mirrored in `src/lib/motion.ts`; springs are below.

Type ramp (`--text-*`): small 12.5, label 13.5, body 15, prose 17 (web long
form), section heading 26, page title 40, figure 64, strip figure 28; tracking
-0.036em display, -0.019em text.

Canvas, charts and the OG card cannot read CSS custom properties; they use
these anchors: canvas `#FFFFFF` / `#171717`, ink `#000000` / `#FFFFFF`, muted
`#666666` / `#A6A6A6`, live `#B5770F` / `#E8A93A`.

### Redesign scope and local aliases

Redesigned pages are scoped so their rules reach nothing else:

- `.hx` is the root of every redesigned page (`src/components/home/landing.css`).
  It holds the shared base: `.wrap`, sections, `.sec-head`, type, `.btn`,
  `.sq`, `.notice`, `.choice`, `.kv`, `.rv`.
- Feature pages add a page class on the same root (`.hx.bh` for Battery
  health) and prefix every feature rule (`bh-`), in a file beside the
  component (`src/components/battery/battery-page.css`). Next feature pages
  follow the same pattern with their own prefix.
- `.hx` adds aliases, no new colours: `--fault/--warn/--ok` →
  `--status-error/-warning/-ok`; `--ctl` 44px; `--fast` 110ms, `--std` 240ms,
  `--ease`; `--mono`; `--track`. `--ramp-lo/--ramp-hi` set the cell legend
  ramp (oklab canvas → ink: 16-80% dark, 14-100% light). `--spring`: Motion.

## Web extensions (approved with the 2026-12-13 direction)

- **A1 · Display tier.** Redesigned pages use a display `h1`
  (`clamp(44px, 6.2vw, 88px)` on the homepage, `clamp(44px, 6vw, 84px)` on
  feature pages; line-height .98, tracking -0.045em, regular, max ~12-13ch)
  and section `h2.sec` at `clamp(30px, 3.6vw, 44px)`, line-height 1.08.
  One hero figure per page may go larger (homepage "108",
  `clamp(96px, 14vw, 184px)`; Battery health SoH, `clamp(80px, 11vw, 148px)`).
  Pages not yet redesigned keep the app's 40px page title. Between the app
  ramp and the display tier, redesigned pages also use 20, 22 and 28px for
  sub-heads and list figures, and 18px for a lede; nothing smaller than 12px.
- **A2 · Motion budget.** The app is Motion 2. Redesigned pages may run:
  one reveal per block on entering view, one "read" per instrument (en dash →
  amber "Reading…" → value, once), the cable seat, and direct manipulation
  (drag, throw, zoom) on the rig, cell map and screens. Nothing moves on its
  own past five seconds without a pause control; nothing withholds content
  until an animation runs.
- **A3 · Homepage status line.** The app's footer status bar, on the homepage
  only, narrating the sample session (link mark and word, sample car, session
  clock, "Sample data · Writes ask first"). D-006: shown at every width;
  below 640px only the link state and "Writes ask first" remain, in one 40px
  row. `aria-hidden`; the hero announces.
  No bottom tab bar on the web.
- **A4 · Composition.** 12 columns on the 1160px page. Marketing sections use
  one of three compositions (statement, instrument, ledger); two adjacent
  sections never share one.
- **A5 · Page transitions.** Cross-document View Transitions, cross-fade only,
  progressive enhancement, skipped under reduced motion. Allowed, not
  currently shipped. The theme switch cross-fades colour only
  (`data-theme-switching`, ~260ms).

## Motion (`src/lib/spring.ts`)

- **Springs, Apple terms.** `new Spring(x, { response, damping })`:
  `response` is roughly seconds to settle, `damping` 1 is critically damped.
  Substepped at 240Hz. Use `damping: 1` for ordinary UI. Go below 1 only when
  the user's own gesture carried momentum (a throw or flick, e.g. 0.86 on a
  screen-strip release, 0.72 on the cable plug).
- **One ticker.** All JS motion runs through `run(ticker)` / `stop(ticker)`:
  one shared `requestAnimationFrame` loop, `dt` capped at 50ms, which stops
  when no ticker has anything left to move. No per-component rAF loops.
- **Interruptible.** A spring starts from its current value and velocity; set
  a new target, never restart from a keyframe. Grabbing something mid-flight
  stops its ticker and hands over 1:1.
- **Velocity handoff.** Release velocity comes from the last ~6 pointer
  samples and goes into the spring (`x.v = vx`).
- **Momentum projection.** Where a throw lands:
  `project(v, d = 0.998) = (v / 1000) * d / (1 - d)`, then snap to the
  nearest stop (the screen strip scales it by 0.35 and moves at most two
  screens per throw).
- **Rubber-banding.** Past an edge, offset `o` over dimension `D` follows
  `o * D * 0.55 / (D + 0.55 * |o|)`; the spring brings it back on release.
- **Gestures.** 10px of slack decides drag versus page scroll
  (`touch-action: pan-y`); a sideways trackpad swipe moves 1:1 and settles
  120ms after the wheel events stop.
- **CSS shares the physics.** `LandingFx` samples a spring (response .55,
  damping .78) into a `linear()` curve and sets `--spring` and `--spring-dur`
  on `.hx`. CSS uses it only for small affordances: arrows nudging on hover,
  the FAQ plus/minus, the privacy wire, bar growth, reveal rise. Without
  `linear()` support it falls back to `--ease`.
- **Reveals.** `.rv` rises 18px and fades in once, when it enters view
  (IntersectionObserver, -8% bottom margin), staggered by `--i` × 60ms.
  `.rv` is visible until script sets `data-fx` on `.hx`, so no-script shows
  everything. Count-ups (`data-count`) run on a critically damped spring.
- **Reduced motion.** Reveals become a 180ms opacity fade with no rise; springs
  snap (`snap()`) to their target; count-ups print the final value; the cable
  seats without animation; pulses stop. Disclosures open to `auto` height
  directly.

## Page anatomy

- **Sections.** `section` has 112px vertical padding (96px on feature pages,
  80/72px below 900px) and a 1px `--hair` top border; the hero has none.
- **Section head.** `.sec-head`: two equal columns, `h2.sec` left, `.lede`
  right (18px, muted, ≤58ch), bottom-aligned, 56px below (48px on feature
  pages); one column below 900px.
- **Ledger tops.** A list or instrument that starts a block gets a 1px ink top
  rule (`.bench`, `.chain`, `.vlist`, `.dl`, `.faq`, `bh-` lists); rows below
  it use `--hair`.
- **Homepage.** Hero (display `h1` left; lede, primary + secondary button and
  a meta line of square-bulleted facts right), then the bench: the cable rig
  beside the readout (figure pair, five-step progress, kv rows). Then
  hardware, battery, app screens, vehicles, safety, privacy, download, FAQ.
- **Feature pages** (template from `design/redesign/battery-health.html`):
  breadcrumb → hero (display `h1` + lede, tagline facts) → the instrument
  (one large reading with its provenance) → what it reads (numbered two-column
  ledger linking to docs) → deep views (cell map, capacity, checks, layouts:
  as the feature needs) → screens → next (other features, one "go" link,
  docs link).
- **Docs and legal** use a long-document column (`--measure: 68ch`, prose
  17/1.55).

## Components

- **Buttons.** `.btn`: 44px high, 1px ink border, Medium label; `.primary`
  ink fill, `.secondary` transparent with studio hover; `:active` scales to
  .97. `.sq` is the 44 × 44 square icon button (.94 on press). Disabled:
  hairline-strong border, muted text. No hover lift, no shadow.
- **Choice rows.** `.choice`: text buttons (40px, Medium, muted; chosen ink,
  `aria-pressed`) over a hairline. One `.ul` 2px ink underline glides to the
  chosen label's position and width on springs.
- **KV rows.** `.kv`: muted key left, value right in tabular figures, 12px
  vertical padding, hairline between rows and above the first.
- **Figures.** `.fig`: value (64px, tabular) over a muted `.label`; units in a
  `small` at half size. Empty and stale figures turn muted.
- **Progress steps.** Five 2px bars: done ink, current live (pulsing), failed
  fault, pending hairline-strong.
- **Notices.** `.notice`: studio fill, 2px left edge bar (muted, fault or
  warning) and a Medium tag word. A hard warning uses the same 2px fault bar
  beside the text (`.hv`).
- **Status marks.** A square (8-9px) in the status colour beside a Medium
  word; "in progress" is an outlined warning square. Never colour alone.
- **Writes: hold to confirm.** A write button opens a confirm panel (height
  spring); committing takes a 1.1s hold on an ink button that fills with live
  amber left to right. Releasing early springs the fill back. Cancel is a
  secondary button. Keyboard and touch both work.
- **Cell map.** Modules of 2 × 2 square cells in a 9-column grid (3 below
  640px), module number in mono above a hairline-strong rule. Fill follows the
  ramp legend; extremes get a 2px ink outline, the selection a 2px live
  outline. Arrow keys move the selection; a readout beside the map shows the
  selected cell.
- **Screens carousel.** One screen at a time (≤880px wide), the neighbours
  scaled to .94 and dimmed; drag, throw, trackpad or arrow keys; Home/End;
  progress ticks that fill continuously; `.sq` previous / next and a count.
  A click opens the full-size view from the card's own position.
- **Full-size view.** Canvas backdrop; arrows or a sideways swipe page
  through; a click zooms to the capture's own pixels with the point under the
  pointer kept in place; pan resists past the edges; a downward throw closes.
  Bars are translucent (86%, 16px blur) only while zoomed.
- **Download list.** `.dl`: one row per OS (26px name, release formats in
  mono, arrow), hairline rows under an ink rule; the detected OS carries an OK
  word. Hover fills studio and nudges the arrow.
- **FAQ.** `details` rows under an ink rule; the plus turns to minus; the
  answer opens on a height spring.

## Content rules

- **Samples are labelled.** Every number is a real measurement or a labelled
  sample ("sample data, not a vehicle reading"). Sample sets live in
  `src/lib/demo-data.ts`, `scan-sim.ts`, `sample-session.ts`; nothing on the
  page invents a figure outside them.
- **Earlier-version captures.** Until the recapture (D-005), app captures
  carry a visible note that they come from an earlier version of the app
  (`data-capture-note`; `check-budget` requires it).
- **Wording.** Literal, owner words first, verb-first commands, no marketing
  adjectives. No em dash in UI strings; en dash `–` for a missing value.
- **Licence.** Never "open source" or "source-available". The licence is
  CC BY-NC-ND 4.0; say "free for private use" (D-008).
- **Swedish.** Workshop terminology follows the app (styrenhet, felkod, frysta
  ramdata, vilström; fordon over bil). `scripts/gates/check-sv-terms.mjs`
  enforces it with `src/lib/sv-terms.json`.

## Web shell

- **Header:** the "Hanterill" wordmark in regular 22px, then five text tabs,
  **Features · Vehicles · Docs · Changelog · Download**, the active one ink
  with a 2px ink underline resting on the header rule; then ⌘K search, the
  language choice and Appearance (System / Light / Dark) as text buttons. Below
  1024px the tabs fold behind a "Menu" text button. Every other route is in
  the footer index and ⌘K.
- **Footer:** one closing line, the route index in four plain columns, the
  independence disclaimer in muted small print. No mono meta plate.

## Accessibility (unchanged floor)

WCAG 2.2 AA in both appearances; 44px targets (carousel ticks are 24px high
with the `.sq` buttons as the full-size alternative); visible 2px ink focus
ring with 2px offset, never animated; one `h1`; skip link; pause control on
anything that moves on its own past five seconds; `prefers-reduced-motion`,
`prefers-contrast: more`, `prefers-reduced-transparency` and `forced-colors`
are all honoured.
