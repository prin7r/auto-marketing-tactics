# starter scaffold

Copy this directory to kick off a new presentation without writing any boilerplate:

```bash
cp -R skills/architecture-report/templates/starter docs/presentations/<topic>
cd docs/presentations/<topic>
deno run --allow-read --allow-write build.ts
open index.html
```

Two neutral slides are pre-populated as skeletons:
- `slides/01-overview.md` + `diagrams/01-overview.svg` — three-component layout + supporting layer
- `slides/02-flow.md` + `diagrams/02-flow.svg` — user → gateway → handler + store + reply path

Both demonstrate the canonical patterns:
- Frontmatter with `title` / `subtitle` / `kicker`
- Optional `> **Derived from:** …` line (useful for coherent decks)
- Body with `##` section headings
- `**Links:**` footer naming prior/next/deps slides
- SVG footer at `y=(h-22)` and interconnection footer at `y=(h-8)`

Swap the text and box labels to match your subject; don't invent new colors (see
`references/design-system.md` for the locked palette).

Add more slides by creating `slides/NN-name.md` + `diagrams/NN-name.svg` pairs.
The build script auto-picks them up sorted by number.

## Sections in the sidebar

By default the sidebar shows a single "Slides" section. Customize `sectionOf()`
at the top of `build.ts` to group slides into named sections. Example for a
medium deck:

```ts
function sectionOf(n: string) {
  const num = parseInt(n, 10);
  if (num <= 10) return { key: "intro", label: "Introduction", order: 0 };
  if (num <= 30) return { key: "core", label: "Core Architecture", order: 1 };
  return { key: "detail", label: "Details", order: 2 };
}
```

## Keyboard navigation

- `←` / `→` — jump slide
- `↑` / `↓` — scroll copy panel, then jump at edges
- `j` / `k` — jump slide
- `Home` / `End` — first / last
- `[` — toggle sidebar collapse

Sidebar + per-section collapsed state are persisted in `localStorage`.
