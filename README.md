# FDE Readables — Offline HTML/CSS/JS Edition

A zero-dependency, 100% offline-ready technical handbook covering all **10 Modules** of the Forward Deployed Engineer (FDE) curriculum.

## Running Offline

No Node.js, npm, build tools, or internet connection are required:

1. **Direct file open:** Double-click `index.html` to open it directly in any modern browser (`file://`).
2. **Optional local static server:**
   ```bash
   python -m http.server 8000
   ```
   Then visit `http://localhost:8000`.

## Structure

- `index.html` — Single HTML5 entry point (classic deferred scripts; no external CDNs)
- `css/styles.css` — Standalone light/dark CSS with prose typography, tables, and SVG diagram themes
- `js/diagrams.js` — 10 inline SVG architecture diagrams (Modules 1–10)
- `js/markdown.js` — Markdown parser, interactive checklists, and syntax highlighter
- `js/modules-part1.js`, `js/modules-part2.js`, `js/modules-part3.js` — Full detailed content for Modules 1–10
- `js/curriculum.js` — Module metadata, reading-time estimation, and full `.md` export builder
- `js/app.js` — Hash routing, full-text search (`/` or `Ctrl/Cmd+K`), TOC scrollspy, progress tracking, and theme toggle
- `assets/images/` — Editorial illustrations for each chapter

## Module Layout

Each of the 10 modules ends with a **Field Notes, Pitfalls & Quick Reference** section (field notes, common pitfalls, interview tips, production checks, and a compact reference table), followed by the module's Readiness Checklist.
