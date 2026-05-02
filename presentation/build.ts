// build.ts — assemble index.html from slides/*.md + diagrams/*.svg
//
// Layout v3:
//   - single 44px topbar with brand + horizontal TOC pills + kbd hints
//   - no left rail, no separate slide header
//   - each slide: full-viewport grid, diagram left (white bg), copy right (scrollable)
//   - title + subtitle fold into the copy panel as its first heading
//   - scroll-snap between slides; ← → switch slides; ↑ ↓ scroll copy first then jump
//
// Run:   deno run --allow-read --allow-write build.ts

import { walk } from "https://deno.land/std@0.224.0/fs/walk.ts";
import { parse as parseYaml } from "https://deno.land/std@0.224.0/yaml/parse.ts";
import { marked } from "https://esm.sh/marked@12.0.2";

const here = new URL(".", import.meta.url).pathname;

interface Slide {
  n: string;
  title: string;
  subtitle: string;
  kicker: string;
  abbrev: string;
  bodyHtml: string;
  svg: string;
}

function splitFrontmatter(src: string): { meta: Record<string, string>; body: string } {
  if (!src.startsWith("---")) return { meta: {}, body: src };
  const end = src.indexOf("\n---", 3);
  if (end < 0) return { meta: {}, body: src };
  const yaml = src.slice(3, end).trim();
  const body = src.slice(end + 4).replace(/^\s*\n/, "");
  const meta = parseYaml(yaml) as Record<string, string>;
  return { meta, body };
}

function abbreviate(title: string): string {
  const firstWord = title.split(/[\s—\-:·]+/)[0] ?? "";
  return firstWord.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "—";
}

async function loadSlides(): Promise<Slide[]> {
  const slides: Slide[] = [];
  for await (const entry of walk(`${here}/slides`, { exts: [".md"] })) {
    const n = entry.name.match(/^(\d+[a-z]*)-/)?.[1] ?? "00";
    const src = await Deno.readTextFile(entry.path);
    const { meta, body } = splitFrontmatter(src);
    const bodyHtml = marked.parse(body) as string;
    const svgPath = `${here}/diagrams/${entry.name.replace(/\.md$/, ".svg")}`;
    const svg = await Deno.readTextFile(svgPath).catch(() => "");
    const title = meta.title ?? entry.name;
    slides.push({
      n,
      title,
      subtitle: meta.subtitle ?? "",
      kicker: meta.kicker ?? "",
      abbrev: abbreviate(title),
      bodyHtml,
      svg,
    });
  }
  return slides.sort((a, b) => a.n.localeCompare(b.n));
}

const slides = await loadSlides();

// Customize: return the section a given slide belongs to.
// Default: one flat section. For larger decks, split by number range, e.g.:
//   const num = parseInt(n, 10);
//   if (num <= 20) return { key: "intro", label: "Introduction", order: 0 };
//   if (num <= 40) return { key: "core", label: "Core Architecture", order: 1 };
//   return { key: "detail", label: "Details", order: 2 };
function sectionOf(n: string): { key: string; label: string; order: number } {
  const num = parseInt(n, 10);
  if (num <= 6) return { key: "foundation", label: "Foundation", order: 0 };
  if (num <= 13) return { key: "product", label: "Product & Business", order: 1 };
  if (num <= 28) return { key: "categories", label: "Categories", order: 2 };
  return { key: "next", label: "Next Steps", order: 3 };
}

const sectionGroups: { key: string; label: string; slides: Slide[] }[] = [];
for (const s of slides) {
  const sec = sectionOf(s.n);
  let group = sectionGroups.find((g) => g.key === sec.key);
  if (!group) {
    group = { key: sec.key, label: sec.label, slides: [] };
    sectionGroups.push(group);
  }
  group.slides.push(s);
}
sectionGroups.sort((a, b) => sectionOf(a.slides[0].n).order - sectionOf(b.slides[0].n).order);

const nav = sectionGroups
  .map(
    (g) => `
  <div class="section" data-key="${g.key}">
    <button class="section-header" type="button" aria-expanded="true">
      <span class="section-chevron">▾</span>
      <span class="section-label">${g.label}</span>
      <span class="section-count">${g.slides.length}</span>
    </button>
    <div class="section-items">
      ${g.slides
        .map(
          (s) =>
            `<a href="#slide-${s.n}" class="item" title="${s.title}" data-n="${s.n}"><span class="num">${s.n}</span><span class="ttl">${s.title}</span></a>`,
        )
        .join("")}
    </div>
  </div>`,
  )
  .join("");

const sections = slides
  .map(
    (s) => `
<section id="slide-${s.n}" class="slide">
  <div class="diagram-col">
    <div class="diagram-caption">
      <h1 class="d-title">${s.title}</h1>
      <p class="d-sub">${s.subtitle}</p>
    </div>
    <figure class="diagram">${s.svg}</figure>
  </div>
  <div class="resizer" role="separator" aria-orientation="vertical" aria-label="Resize diagram and text panels" tabindex="0"></div>
  <div class="copy">${s.bodyHtml}</div>
</section>`,
  )
  .join("\n");

const slideMeta = JSON.stringify(
  slides.map((s) => ({ k: s.kicker })),
);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Architecture presentation</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<style>
  :root {
    --bg: #ffffff;
    --bg-soft: #f8fafc;
    --text: #0f172a;
    --text-body: #1e293b;
    --muted: #475569;
    --dim: #64748b;
    --border: #e2e8f0;
    --border-strong: #cbd5e1;
    --cyan: #0891b2;
    --emerald: #059669;
    --violet: #7c3aed;
    --amber: #d97706;
    --rose: #e11d48;
    --orange: #ea580c;
    --topbar-h: 32px;
    --sidebar-w-expanded: 248px;
    --sidebar-w-collapsed: 56px;
    --sidebar-w: var(--sidebar-w-expanded);
    --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
    --sans: 'Inter', system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
  }
  body.sidebar-collapsed { --sidebar-w: var(--sidebar-w-collapsed); }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: 100%;
    background: var(--bg); color: var(--text-body);
    font-family: var(--sans); line-height: 1.55;
    -webkit-font-smoothing: antialiased;
    overflow: hidden;
  }

  /* sidebar — outer just clips; .sidebar-inner has FIXED 248px width so none of the 138
     items re-layout during the width animation. Only the outer width var animates.
     Performance: ~60fps on large decks because zero reflow inside the sidebar. */
  .sidebar {
    position: fixed; top: 0; left: 0; bottom: 0;
    width: var(--sidebar-w);
    background: #fafbfc;
    border-right: 1px solid var(--border);
    z-index: 70;
    transition: width .2s cubic-bezier(0.4, 0, 0.2, 1);
    will-change: width;
    overflow: hidden;
    contain: strict;
  }
  .sidebar-inner {
    width: var(--sidebar-w-expanded);
    height: 100%;
    display: flex; flex-direction: column;
    /* NEVER re-layouts — inner width is fixed */
  }
  .sidebar-head {
    display: flex; align-items: center; gap: 8px;
    height: 40px; padding: 0 12px 0 16px;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }
  .sidebar .brand {
    flex: 1; min-width: 0;
    font-family: var(--mono); font-weight: 700; font-size: 13px;
    color: var(--emerald); letter-spacing: 0.01em;
    white-space: nowrap; overflow: hidden;
    opacity: 1;
    transition: opacity .12s ease;
  }
  body.sidebar-collapsed .sidebar .brand { opacity: 0; pointer-events: none; }
  .sidebar-toggle {
    flex-shrink: 0;
    width: 24px; height: 24px; border: 1px solid var(--border);
    background: #ffffff; color: var(--muted);
    border-radius: 4px; cursor: pointer;
    font-family: var(--mono); font-size: 14px; line-height: 1;
    display: inline-flex; align-items: center; justify-content: center;
    transition: background .12s ease;
  }
  .sidebar-toggle:hover { background: var(--bg-soft); color: var(--text); }

  .sections {
    flex: 1;
    overflow-y: auto; overflow-x: hidden;
    padding: 6px 0 12px;
    scrollbar-width: thin;
    scrollbar-color: var(--border-strong) transparent;
  }
  .sections::-webkit-scrollbar { width: 6px; }
  .sections::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 3px; }

  .section { margin: 0; }
  .section-header {
    display: flex; align-items: center; gap: 6px;
    padding: 6px 12px 6px 20px;
    background: transparent; border: none; cursor: pointer;
    color: var(--muted); font-family: var(--mono); font-size: 10.5px;
    text-transform: uppercase; letter-spacing: 0.08em; font-weight: 600;
    text-align: left; white-space: nowrap;
    overflow: hidden;
    opacity: 1;
    transition: opacity .12s ease;
  }
  body.sidebar-collapsed .section-header { opacity: 0; pointer-events: none; }
  .section-header:hover { background: var(--bg-soft); color: var(--text); }
  .section-chevron {
    font-size: 9px; width: 10px; flex-shrink: 0;
    transition: transform .14s ease;
    color: var(--dim);
  }
  .section.collapsed .section-chevron { transform: rotate(-90deg); }
  .section-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .section-count {
    font-family: var(--mono); font-size: 10px; color: var(--dim);
    background: var(--bg-soft); border: 1px solid var(--border);
    padding: 1px 5px; border-radius: 10px; font-weight: 500;
    flex-shrink: 0;
  }

  .section-items {
    display: flex; flex-direction: column;
    max-height: 4000px;
    overflow: hidden;
    transition: max-height .2s ease;
  }
  .section.collapsed .section-items { max-height: 0; }

  /* item: num column = EXACTLY collapsed width (56px), so clipping cleanly shows just the number */
  .item {
    display: flex; align-items: center;
    padding: 2px 0; min-height: 22px;
    text-decoration: none; color: var(--muted);
    contain: layout;
  }
  .item .num {
    width: var(--sidebar-w-collapsed); flex-shrink: 0;
    text-align: center;
    font-family: var(--mono); font-weight: 600; font-size: 10.5px;
    letter-spacing: 0.03em; color: var(--dim);
  }
  .item .ttl {
    flex: 1 1 auto; min-width: 0;
    padding-right: 12px;
    font-family: var(--sans); font-weight: 400; font-size: 11.5px;
    color: var(--text-body);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .item:hover { background: var(--bg-soft); }
  .item:hover .num, .item:hover .ttl { color: var(--text); }
  .item.active { background: var(--text); }
  .item.active .num, .item.active .ttl { color: #ffffff; }

  /* topbar — horizontal header aligned with sidebar-head; shows active slide kicker/title/subtitle */
  .topbar {
    position: fixed; top: 0; left: var(--sidebar-w); right: 0;
    height: 40px; padding: 0 16px;
    display: flex; align-items: center; gap: 12px;
    background: #fafbfc;
    border-bottom: 1px solid var(--border);
    z-index: 60;
    transition: left .16s cubic-bezier(0.4, 0, 0.2, 1);
    will-change: left;
    overflow: hidden;
  }
  .t-kicker {
    font-family: var(--mono); font-size: 11px;
    color: var(--amber);
    letter-spacing: 0.14em; text-transform: uppercase; font-weight: 700;
    flex-shrink: 0;
  }

  /* progress bar — sits immediately below the topbar */
  .progress {
    position: fixed; top: 40px; left: var(--sidebar-w); right: 0;
    height: 2px; background: transparent; z-index: 55;
    transition: left .16s cubic-bezier(0.4, 0, 0.2, 1);
    will-change: left;
  }

  /* legend lives at the right side of the topbar — toggle buttons + kbd hints */
  .legend {
    margin-left: auto;
    display: flex; align-items: center; gap: 6px;
    font-family: var(--mono); font-size: 10px;
    color: var(--dim);
    flex-shrink: 0;
  }
  .legend-btn {
    display: inline-flex; align-items: center; justify-content: center;
    width: 22px; height: 22px;
    border: 1px solid var(--border); background: #ffffff; color: var(--muted);
    border-radius: 4px; cursor: pointer;
    font-family: var(--mono); font-size: 13px; font-weight: 700;
    line-height: 1; padding: 0;
    transition: background .12s ease, color .12s ease;
  }
  .legend-btn:hover { background: var(--bg-soft); color: var(--text); }
  .legend-btn.active { background: var(--text); color: #ffffff; border-color: var(--text); }
  .legend-hint { display: inline-flex; gap: 2px; align-items: center; white-space: nowrap; }
  .legend kbd {
    border: 1px solid var(--border-strong); border-radius: 3px;
    padding: 0 3px; background: var(--bg-soft); color: var(--muted);
    font-size: 10px; font-family: inherit;
  }
  .progress .bar {
    height: 100%; width: 0%;
    background: linear-gradient(90deg, var(--cyan), var(--violet));
    transition: width .18s ease;
  }

  /* main — snap per slide; starts below the 40px topbar + 2px progress bar */
  main {
    position: fixed; top: 42px; left: var(--sidebar-w); right: 0; bottom: 0;
    overflow-y: scroll;
    scroll-snap-type: y mandatory;
    scroll-behavior: smooth;
    transition: left .16s cubic-bezier(0.4, 0, 0.2, 1);
    will-change: left;
  }

  section.slide {
    height: 100%;
    scroll-snap-align: start;
    scroll-snap-stop: always;
    padding: 10px 10px 12px 10px;
    display: grid;
    grid-template-columns: minmax(0, var(--split-left, 78fr)) 8px minmax(220px, var(--split-right, 22fr));
    contain: layout style paint;
    content-visibility: auto;
    contain-intrinsic-size: 100vw 100vh;
  }

  /* copy panel collapse: the resizer becomes the only visible separator */
  body.copy-collapsed section.slide {
    grid-template-columns: 1fr 0 0;
  }
  body.copy-collapsed .resizer,
  body.copy-collapsed .copy { display: none; }
  .resizer {
    cursor: col-resize;
    position: relative;
    background: transparent;
    transition: background 0.12s ease;
    -webkit-user-select: none; user-select: none;
    touch-action: none;
  }
  .resizer::before {
    content: ""; position: absolute;
    left: 50%; top: 8%; bottom: 8%;
    transform: translateX(-50%);
    width: 1px;
    background: var(--border);
    border-radius: 1px;
    transition: background 0.12s ease, top 0.12s ease, bottom 0.12s ease;
  }
  .resizer:hover::before { background: var(--border-strong); }
  .resizer.dragging::before { background: var(--cyan); top: 4%; bottom: 4%; }
  body.resizing { cursor: col-resize; -webkit-user-select: none; user-select: none; }
  body.resizing figure.diagram, body.resizing .copy { pointer-events: none; }

  /* diagram-col wraps figure + caption so title/subtitle live at the bottom of the diagram panel */
  .diagram-col {
    display: flex; flex-direction: column;
    min-width: 0; min-height: 0;
  }
  figure.diagram {
    margin: 0;
    background: #ffffff;
    border: none;
    border-radius: 0;
    padding: 0;
    overflow: hidden;
    display: flex; align-items: center; justify-content: center;
    flex: 1 1 auto;
    min-height: 0;
  }
  figure.diagram svg {
    display: block; width: 100%; height: 100%;
    max-height: 100%; max-width: 100%;
  }
  .diagram-caption {
    flex: 0 0 auto;
    padding: 20px 24px 18px 24px;
    display: flex; flex-direction: column; gap: 6px;
  }
  .d-title {
    margin: 0;
    font-family: var(--sans);
    font-size: 28px;
    font-weight: 700;
    color: var(--text);
    letter-spacing: -0.014em;
    line-height: 1.18;
  }
  .d-sub {
    margin: 0;
    font-family: var(--sans);
    font-size: 16px;
    color: var(--muted);
    line-height: 1.4;
  }

  .copy {
    overflow-y: auto;
    padding-left: 14px;
    padding-right: 14px;
    font-size: 13.5px;
    scrollbar-width: thin;
    scrollbar-color: var(--border-strong) transparent;
  }
  .copy::-webkit-scrollbar { width: 6px; }
  .copy::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 3px; }
  .copy::-webkit-scrollbar-track { background: transparent; }

  .copy h2 {
    font-size: 14.5px; color: var(--text); margin: 12px 0 5px;
    border-bottom: 1px solid var(--border); padding-bottom: 3px;
    font-weight: 700; letter-spacing: -0.005em;
  }
  .copy h3 {
    font-size: 12.5px; color: var(--cyan); margin: 12px 0 4px;
    font-family: var(--mono); font-weight: 600;
  }
  .copy p { color: var(--text-body); margin: 7px 0; }
  .copy ul, .copy ol { padding-left: 20px; margin: 5px 0; }
  .copy li { margin: 4px 0; color: var(--text-body); }
  .copy li strong { color: var(--cyan); font-weight: 600; }
  .copy strong { color: var(--text); font-weight: 600; }
  .copy em { color: var(--muted); font-style: normal; }
  .copy code {
    font-family: var(--mono); font-size: 11.5px;
    background: #ecfeff; color: var(--cyan);
    padding: 1px 5px; border-radius: 3px; border: 1px solid #cffafe;
  }
  .copy pre {
    background: var(--bg-soft); border: 1px solid var(--border); border-radius: 6px;
    padding: 10px 12px; overflow-x: auto; font-size: 11.5px;
  }
  .copy pre code { background: none; border: none; color: var(--text-body); padding: 0; font-size: 11.5px; }
  .copy table {
    font-size: 12px; border-collapse: collapse; margin: 8px 0;
    width: 100%;
  }
  .copy th, .copy td {
    border: 1px solid var(--border); padding: 4px 8px;
    text-align: left; vertical-align: top;
  }
  .copy th { background: var(--bg-soft); font-weight: 600; color: var(--text); }
  .copy table code { font-size: 11px; }

  @media (max-width: 960px) {
    .item .num { font-size: 10px; }
    section.slide { grid-template-columns: 1fr; grid-template-rows: 45vh 1fr; }
  }
</style>
</head>
<body>
<aside class="sidebar" id="sidebar">
  <div class="sidebar-inner">
    <div class="sidebar-head">
      <button class="sidebar-toggle" id="sidebar-toggle" type="button" aria-label="Toggle sidebar" title="Collapse / expand sidebar ([)">‹</button>
      <div class="brand">Architecture</div>
    </div>
    <nav class="sections" id="sections">${nav}</nav>
  </div>
</aside>
<header class="topbar" id="topbar">
  <span class="t-kicker" id="t-kicker"></span>
  <div class="legend" id="legend">
    <button class="legend-btn" id="legend-sidebar" type="button" title="Toggle sidebar ([)">[</button>
    <button class="legend-btn" id="legend-copy" type="button" title="Toggle copy panel (])">]</button>
    <span class="legend-hint"><kbd>←</kbd><kbd>→</kbd></span>
    <span class="legend-hint"><kbd>↑</kbd><kbd>↓</kbd></span>
  </div>
</header>
<div class="progress"><div class="bar" id="progress-bar"></div></div>

<main id="main">${sections}</main>

<script>
  const mainEl = document.getElementById('main');
  const tabs = Array.from(document.querySelectorAll('.item'));
  const slides = Array.from(document.querySelectorAll('section.slide'));
  const bar = document.getElementById('progress-bar');
  const tKicker = document.getElementById('t-kicker');
  const slideMeta = ${slideMeta};

  // --- sidebar + copy-panel collapse (both persisted) -------------------
  const sidebar = document.getElementById('sidebar');
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const legendSidebar = document.getElementById('legend-sidebar');
  const legendCopy = document.getElementById('legend-copy');
  const SIDEBAR_KEY = 'ar-sidebar-collapsed';
  const COPY_KEY = 'ar-copy-collapsed';
  const SECTION_KEY = 'ar-section-collapsed';

  function applySidebarState(collapsed) {
    document.body.classList.toggle('sidebar-collapsed', collapsed);
    if (sidebarToggle) sidebarToggle.textContent = collapsed ? '›' : '‹';
    if (legendSidebar) legendSidebar.classList.toggle('active', collapsed);
    localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0');
  }
  function applyCopyState(collapsed) {
    document.body.classList.toggle('copy-collapsed', collapsed);
    if (legendCopy) legendCopy.classList.toggle('active', collapsed);
    localStorage.setItem(COPY_KEY, collapsed ? '1' : '0');
  }
  function toggleSidebar() { applySidebarState(!document.body.classList.contains('sidebar-collapsed')); }
  function toggleCopy() { applyCopyState(!document.body.classList.contains('copy-collapsed')); }

  applySidebarState(localStorage.getItem(SIDEBAR_KEY) === '1');
  applyCopyState(localStorage.getItem(COPY_KEY) === '1');
  sidebarToggle?.addEventListener('click', toggleSidebar);
  legendSidebar?.addEventListener('click', toggleSidebar);
  legendCopy?.addEventListener('click', toggleCopy);

  // per-section collapse state
  const sectionEls = Array.from(document.querySelectorAll('.section'));
  const collapsedSet = new Set(JSON.parse(localStorage.getItem(SECTION_KEY) || '[]'));
  sectionEls.forEach((sec) => {
    const key = sec.dataset.key;
    if (collapsedSet.has(key)) sec.classList.add('collapsed');
    const header = sec.querySelector('.section-header');
    header?.addEventListener('click', () => {
      sec.classList.toggle('collapsed');
      if (sec.classList.contains('collapsed')) collapsedSet.add(key);
      else collapsedSet.delete(key);
      localStorage.setItem(SECTION_KEY, JSON.stringify(Array.from(collapsedSet)));
    });
  });
  // ----------------------------------------------------------------------

  // --- draggable column divider -----------------------------------------
  const DEFAULT_SPLIT = 78; // percent of horizontal space for the diagram
  const MIN_LEFT = 30;
  const MAX_LEFT = 88;

  function applySplit(leftPct) {
    const left = Math.max(MIN_LEFT, Math.min(MAX_LEFT, leftPct));
    const right = 100 - left;
    document.documentElement.style.setProperty('--split-left', left + 'fr');
    document.documentElement.style.setProperty('--split-right', right + 'fr');
  }

  const saved = parseFloat(localStorage.getItem('slide-split') || '');
  applySplit(Number.isFinite(saved) ? saved : DEFAULT_SPLIT);

  let dragState = null;
  function startDrag(ev, handle) {
    const section = handle.closest('section.slide');
    if (!section) return;
    dragState = { section, handle };
    handle.classList.add('dragging');
    document.body.classList.add('resizing');
    ev.preventDefault();
  }
  function moveDrag(ev) {
    if (!dragState) return;
    const rect = dragState.section.getBoundingClientRect();
    const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    applySplit(pct);
  }
  function endDrag() {
    if (!dragState) return;
    dragState.handle.classList.remove('dragging');
    document.body.classList.remove('resizing');
    const cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--split-left')) || DEFAULT_SPLIT;
    localStorage.setItem('slide-split', String(cur));
    dragState = null;
  }
  document.addEventListener('mousedown', (ev) => {
    if (ev.target.classList?.contains('resizer')) startDrag(ev, ev.target);
  });
  document.addEventListener('mousemove', moveDrag);
  document.addEventListener('mouseup', endDrag);
  document.addEventListener('touchstart', (ev) => {
    if (ev.target.classList?.contains('resizer')) startDrag(ev, ev.target);
  }, { passive: false });
  document.addEventListener('touchmove', moveDrag, { passive: false });
  document.addEventListener('touchend', endDrag);

  // double-click resets to default
  document.addEventListener('dblclick', (ev) => {
    if (ev.target.classList?.contains('resizer')) {
      applySplit(DEFAULT_SPLIT);
      localStorage.setItem('slide-split', String(DEFAULT_SPLIT));
    }
  });
  // ----------------------------------------------------------------------

  function activeIndex() {
    const y = mainEl.scrollTop + 10;
    for (let i = slides.length - 1; i >= 0; i--) {
      if (slides[i].offsetTop <= y) return i;
    }
    return 0;
  }

  function onScroll() {
    const max = mainEl.scrollHeight - mainEl.clientHeight;
    const pct = max > 0 ? (mainEl.scrollTop / max) * 100 : 0;
    bar.style.width = Math.min(100, pct) + '%';
    const i = activeIndex();
    tabs.forEach((a, j) => a.classList.toggle('active', j === i));
    const m = slideMeta[i];
    if (m && tKicker) tKicker.textContent = m.k || '';
    const activeTab = tabs[i];
    if (activeTab) {
      // auto-expand the section that contains the active slide
      const parentSection = activeTab.closest('.section');
      if (parentSection && parentSection.classList.contains('collapsed')) {
        parentSection.classList.remove('collapsed');
      }
      // keep active item in view inside the sidebar
      activeTab.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }
  mainEl.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function goto(idx) {
    const clamped = Math.max(0, Math.min(slides.length - 1, idx));
    slides[clamped].scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    // if the resizer itself is focused, ← / → nudge the split instead of navigating
    if (document.activeElement?.classList?.contains('resizer')) {
      const cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--split-left')) || DEFAULT_SPLIT;
      if (e.key === 'ArrowLeft')  { e.preventDefault(); applySplit(cur - 2); localStorage.setItem('slide-split', String(Math.max(MIN_LEFT, cur - 2))); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); applySplit(cur + 2); localStorage.setItem('slide-split', String(Math.min(MAX_LEFT, cur + 2))); return; }
    }

    const copy = slides[activeIndex()].querySelector('.copy');
    const canScrollDown = copy && copy.scrollTop + copy.clientHeight < copy.scrollHeight - 4;
    const canScrollUp = copy && copy.scrollTop > 4;
    switch (e.key) {
      case 'ArrowRight':
      case 'PageDown':
        e.preventDefault(); goto(activeIndex() + 1); break;
      case 'ArrowLeft':
      case 'PageUp':
        e.preventDefault(); goto(activeIndex() - 1); break;
      case 'ArrowDown':
        e.preventDefault();
        if (canScrollDown) copy.scrollBy({ top: copy.clientHeight * 0.85, behavior: 'smooth' });
        else goto(activeIndex() + 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (canScrollUp) copy.scrollBy({ top: -copy.clientHeight * 0.85, behavior: 'smooth' });
        else goto(activeIndex() - 1);
        break;
      case 'j':
        e.preventDefault(); goto(activeIndex() + 1); break;
      case 'k':
        e.preventDefault(); goto(activeIndex() - 1); break;
      case '[':
        e.preventDefault();
        toggleSidebar();
        break;
      case ']':
        e.preventDefault();
        toggleCopy();
        break;
      case 'Home':
        e.preventDefault(); goto(0); break;
      case 'End':
        e.preventDefault(); goto(slides.length - 1); break;
    }
  });
</script>
</body>
</html>
`;

await Deno.writeTextFile(`${here}/index.html`, html);
console.log(`wrote ${here}index.html (${slides.length} slides, ${(html.length / 1024).toFixed(1)} KB)`);
