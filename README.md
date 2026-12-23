# FolioTeX

**FolioTeX** is a local-first, responsive drag-and-drop CV and resume builder that stores your entire document as a single JSON model and generates clean, properly escaped LaTeX code and PDF previews in real time.

---

## Features

### Document Types & One-Page Rule
- Choose between **Resume** (strictly one US Letter or A4 page) and **Scientist / Academic CV** (multi-page allowed) when you start, or switch anytime inside the editor without losing content.
- **One-Page Rule (resumes only):** Checks the page count of the compiled PDF (or live vector preview when Tectonic is unavailable). If a resume spills past one page, FolioTeX warns you, suggests sections to hide or shorten, and offers **Fit to page**, which tightens spacing and margins before adjusting font size — **never dropping below 10pt** and **never deleting content**.

### Drag-and-Drop Editor
- **Desktop:** Three-panel layout — available sections and style controls on the left, interactive CV structure in the middle, and tabbed **PDF preview / LaTeX code** on the right.
- **Mobile:** Clean tabbed view switching between sections, editor, and preview/code.
- **14 Core Sections:** Personal details, Summary, Experience, Education, Projects, Skills, Certifications, Awards, Languages, Volunteering, Interests, Custom section, plus shared Publications and References.
- **16 Scientist / Academic Sections:** Research Interests, Research Experience, Publications, Preprints, Patents, Conference Talks, Posters, Grants and Funding, Fellowships, Teaching, Mentoring, Peer Review and Service, Lab Techniques, Software and Datasets, Memberships, and References.
- Drag to add sections, reorder sections, move sections between columns (on two-column templates), and reorder entries or bullet points inside any section.
- Click any section to edit fields inline; use **Add** menus for entries, bullets, dates, links, or locations, plus duplicate, hide/show, and delete controls.

### Live LaTeX, Compilation & Exports
- Single JSON source of truth powers the editor, live sheet preview, vector PDF generator, and LaTeX output.
- Automatic escaping of LaTeX special characters (`& % $ # _ { } ~ ^ \`).
- Each of the 24 templates has its own LaTeX generator function and preserves your content when switching templates.
- Server-side **Tectonic** compilation with untrusted mode enabled (`--untrusted`), shell escape disabled, a 15-second timeout, concurrency limit, and debounced rebuilds after typing.
- When Tectonic is not installed on the host, the app seamlessly provides live paginated sheet previews and instant vector PDF downloads via `pdf-lib`.
- Export buttons: **Copy code**, **Download `.tex` ZIP** (includes `main.tex`, companion `.cls` file, `references.bib` when publications exist, license notice, and README), **Download PDF**, and **Open in Overleaf**.

### Publications & BibTeX
- Import publications from **BibTeX** (paste or upload `.bib`), **DOI** (Crossref public REST API proxy), or **ORCID** (ORCID v3.0 public API proxy).
- Automatically groups by publication type, sorts newest-first by year, and highlights your name (bold + underline in both preview and LaTeX).
- Generates and bundles `references.bib` alongside `main.tex` when publications are present.

### Sample Data & Quality-of-Life Extras
- **8 Fictional Scientist Samples:** PhD Student (*Nadia Okafor*), Postdoc (*Dr. Mateo Alvarez*), Faculty Member (*Prof. Hannah Lindqvist*), and Industry Scientist (*Dr. Arjun Subramanian*) — each available as both a multi-page Academic CV and a one-page Resume (no upstream author personal data is ever used).
- Autosave to `localStorage`, undo/redo history, JSON import/export, font family / accent color / page size / spacing / margin controls, and light/dark mode.

---

## Templates & Licenses

All metadata, source URLs, author credits, licenses, LaTeX engines, and ATS risk flags are recorded in [`templates.json`](./templates.json). Modified LPPL classes are emitted under renamed `folio-*.cls` filenames in accordance with LPPL v1.3c guidelines. Two-column templates are clearly labeled as **higher ATS risk**.

### Accepted Templates (24)

| Template | Family | Author | License | Engine | Layout | ATS Risk |
| --- | --- | --- | --- | --- | --- | --- |
| Jake's Resume | jakes | Jake Gutierrez (based on Sourabh Bajaj) | MIT | pdfLaTeX | One-column | Low |
| sb2nov Resume | sb2nov | Sourabh Bajaj | MIT | pdfLaTeX | One-column | Low |
| latexcv Classic | latexcv | Jan Küster | MIT | pdfLaTeX | One-column | Low |
| latexcv Modern | latexcv | Jan Küster | MIT | pdfLaTeX | One-column | Low |
| latexcv Two-Column | latexcv | Jan Küster | MIT | pdfLaTeX | Two-column | **Higher** |
| latexcv Sidebar | latexcv | Jan Küster | MIT | pdfLaTeX | Two-column | **Higher** |
| Deedy Resume | deedy | Debarghya "Deedy" Das | Apache-2.0 | XeLaTeX | Two-column | **Higher** |
| Awesome-CV | awesome | Claud D. Park (Byungjin Park) | LPPL-1.3c | XeLaTeX | One-column | Low |
| moderncv — Casual | moderncv | Xavier Danaux & moderncv team | LPPL-1.3c | XeLaTeX | One-column | Low |
| moderncv — Classic | moderncv | Xavier Danaux & moderncv team | LPPL-1.3c | XeLaTeX | One-column | Low |
| moderncv — Oldstyle | moderncv | Xavier Danaux & moderncv team | LPPL-1.3c | XeLaTeX | One-column | Low |
| moderncv — Banking | moderncv | Xavier Danaux & moderncv team | LPPL-1.3c | XeLaTeX | One-column | Low |
| moderncv — Fancy | moderncv | Xavier Danaux & moderncv team | LPPL-1.3c | XeLaTeX | One-column | Low |
| moderncv — Academic Order | moderncv | Xavier Danaux & moderncv team | LPPL-1.3c | XeLaTeX | One-column | Low |
| AltaCV | altacv | LianTze Lim | LPPL-1.3c | XeLaTeX | Two-column | **Higher** |
| AltaCV — Academic Order | altacv | LianTze Lim | LPPL-1.3c | XeLaTeX | Two-column | **Higher** |
| YAAC Another Awesome CV | yaac | Christophe Roger | CC BY-SA 4.0 | LuaLaTeX | One-column | Low |
| Twenty Seconds CV | twentyseconds | Carmine Spagnuolo | MIT | pdfLaTeX | Two-column | **Higher** |
| LimeCV | limecv | Olivier Pieters | LPPL-1.3c | XeLaTeX | Two-column | **Higher** |
| AutoCV | autocv | Jitin Nair | MIT | pdfLaTeX | One-column | Low |
| Awesome-PhD-CV (Academic CV) | awesome-phd | Hyungtae Lim (based on Claud D. Park) | CC BY-SA 4.0 | XeLaTeX | One-column | Low |
| Awesome-PhD-CV (1-Page Resume) | awesome-phd | Hyungtae Lim (based on Claud D. Park) | CC BY-SA 4.0 | XeLaTeX | One-column | Low |
| academic-cv-template | academic-sangmin | Sangmin Lee (based on Claud D. Park) | CC BY-SA 4.0 | XeLaTeX | One-column | Low |
| Academic CV (hanyixu) | academic-hanyixu | Hanyi Xu | MIT | pdfLaTeX | One-column | Low |

### Rejected Templates (7)

Templates with restrictive NonCommercial clauses, missing licenses, unverifiable repositories, or unsuitable sample assets were excluded:

- **Developer CV** (Stijn Dejongh) — `CC BY-NC-SA 3.0` restricts web-app redistribution.
- **Medium Length Professional CV** (Trey Hunner) — `CC BY-NC-SA 3.0` restricts web-app redistribution.
- **Plasmati Graduate CV** (Alessandro Plasmati) — `CC BY-NC-SA 3.0` restricts web-app redistribution.
- **Simple Hipster CV** (Sarah Lang) — Graphical progress bars/badges and tightly coupled assets pose high ATS failure risk.
- **sboehler/resume** — No explicit open-source license file found.
- **Awesome-CV Sample Files (`examples/*`)** — Licensed separately (`CC BY-SA 4.0`) from `awesome-cv.cls` (`LPPL-1.3c`) and contain the author's personal details. Replaced with original sample data.
- **Research CV (`mahadevxo/cv-template`)** — Repository/LICENSE could not be publicly verified at build time (404 / not indexed).

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, `@dnd-kit`, Zustand, `lucide-react`, `jszip`, `pdf-lib`, `zod`
- **Backend:** Node.js, Express (`server.ts`), optional Tectonic CLI for LaTeX-to-PDF compilation
- **Build & Tooling:** Vite 8, `tsx`, `esbuild`, `node:test`

---

## Getting Started

### Prerequisites
- Node.js 20+ recommended
- *(Optional)* [Tectonic](https://tectonic-typesetting.github.io/) installed on `PATH` (or configured via `TECTONIC_PATH`) to enable server-side LaTeX PDF compilation.

### Install & Run in Development

```bash
npm install
npm run dev
```

The server listens on `http://localhost:3000` (override with `PORT`).

### Production Build & Start

```bash
npm run build
npm start
```

### Type Checking & Unit Tests

```bash
npm run lint
npx tsx --test src/utils/latexEscape.test.ts src/latex/generators.test.ts src/utils/cvHelpers.test.ts src/utils/publications.test.ts
```

### Environment Variables

See `.env.example` for optional configuration:
- `PORT` — HTTP port (defaults to `3000`).
- `TECTONIC_PATH` — Optional custom path to the `tectonic` binary.

---

## Backend API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/compile/status` | Reports whether Tectonic is installed, shell-escape setting (`false`), and timeout (`15000ms`). |
| `POST` | `/api/compile` | Compiles `mainTex` and safe auxiliary files (`.tex`, `.cls`, `.sty`) inside an isolated temp directory using `tectonic -X compile --untrusted --keep-logs main.tex`. Returns `application/pdf` with an `X-PDF-Page-Count` header. |
| `GET` | `/api/publications/doi?doi=...` | Looks up publication metadata from Crossref (`https://api.crossref.org/works/...`) with strict DOI regex validation and an 8s timeout. |
| `GET` | `/api/publications/orcid?orcid=...` | Fetches works from the public ORCID v3.0 API (`https://pub.orcid.org/v3.0/.../works`) with strict ORCID regex validation and an 8s timeout. |

All endpoints enforce per-IP rate limiting (30 requests/minute), input validation, and fixed HTTPS upstream origins to prevent SSRF.

---

## Project Structure

```text
├── server.ts            # Express server, Tectonic compile sandbox, DOI & ORCID proxies
├── templates.json       # Verified template catalog, licenses, engines, and rejected list
├── package.json         # Scripts and dependencies
├── src/
│   ├── App.tsx          # App shell, document type chooser, editor & modals
│   ├── components/      # Gallery, 3-panel editor, drag-and-drop canvas, preview, modals
│   ├── data/            # Template helpers, section catalog, 8 fictional scientist samples
│   ├── latex/           # Per-template LaTeX generators, .cls files, generator tests
│   ├── store/           # Zustand store (undo/redo, autosave, Fit-to-Page, publications)
│   ├── types/           # TypeScript types for CV documents, templates, and publications
│   └── utils/           # LaTeX escaping, BibTeX parser, PDF export, ZIP/Overleaf exports
```

---

## License Notes

- Each template retains its upstream license and attribution notice (MIT, Apache-2.0, LPPL-1.3c, or CC BY-SA 4.0) inside `templates.json`, the in-app licenses modal, and exported ZIP bundles.
- Companion classes derived from `CC BY-SA 4.0` templates (`folio-yaac.cls`, `folio-awesome-phd.cls`, `folio-academic-sangmin.cls`) carry ShareAlike terms; your own CV content remains exclusively yours.
