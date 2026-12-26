# Design: the admin (/fixer)

A short description of the admin's look, so changes stay consistent with it.
Tokens live in `app/fixer/globals.css`; this file only explains them. When the
two disagree, `globals.css` wins and this file gets fixed.

The landing page (`/`, `app/(site)/`) is the owner's own design and is not
described or governed here: leave its look as it is.

## Character

A developer terminal, kept quiet: near-black (or white) surfaces, monospace
headings, two accent colours, thin rules and corner brackets. Content carries
the page; decoration stays at the edges.

## Colour

Raw values are CSS variables per theme (`:root` = light, `.dark` = dark), mapped
to Tailwind names under `@theme inline`. Components use only these names, never
hex codes or `gray-*` shades:

| Token | Use |
| --- | --- |
| `surface` / `raised` | Page ground / slightly lifted panels (contact band, cards) |
| `ink` / `muted` | Main text / secondary text |
| `line` / `line-strong` | Hairline rules and card borders / form control borders |
| `accent` (cyan) | Primary accent: section numbers, links, primary button, focus ring |
| `accent-2` (rose) | Secondary accent: tags, secondary outline button, lower brackets |
| `danger` / `success` / `warning` | Admin save states and errors only |
| `scrim` | Translucent header background |

Light values are the 700 shades (AA on white); dark values are the 400 shades.
Add a new colour as a token in `globals.css` first, then use its name.

## Type

- **JetBrains Mono** (`font-mono`) for every heading (`h1`–`h5` are mono by a
  global rule), section numbers and buttons.
- **Space Grotesk** (`font-sans`) for body text.
- Section headings read like code: `01. About`, the number in the accent colour,
  preceded by a short accent rule.

## Shapes and details

- Cards are square, `border-line`, turning `accent/50` on hover. Tags (`Chip`)
  have one rounded corner pair (`rounded-tl-sm rounded-br-sm`).
- Buttons: `.btn-primary` (solid cyan, black text) and `.btn-secondary-outline`
  (rose outline) in `app/fixer/globals.css`.

## Layout

- One breakpoint: `lg` (1024px). 820x1180 (iPad portrait) is mobile.

## Motion

Small and optional: skeleton pulses and colour transitions. Everything respects
`prefers-reduced-motion`.

## Rules

- No eyebrow or kicker labels above headings.
- No glows: no `text-shadow` or coloured `box-shadow` halos, no gradient washes.
- Confirmations (delete, discard changes) open in a modal, never inline.
- Extra notes about a field go behind an "i" button beside its label, never as
  text under the field.
- Every interactive element has the accent focus ring.
