# DESIGN.md — sonjin1128.github.io (v2)

> Design blueprint for **Sungjin Bae, Ph.D.** — Rehabilitation Robotics & Neurorehabilitation.
> Aesthetic direction: **Minimal Company × reMarkable × Analogue Pocket × basement.studio** — matte grayscale + Signal Orange (`#FF4F17`) single accent + Human/Machine dual interface.

## 1. Color Tokens (`styles/main.css`)

- `--bg`: `#F4F3EF` (matte warm stone paper)
- `--bg-elevated`: `#ECEAE4` (interactive quick-index rail)
- `--surface`: `#FAF9F6` (research modules, cards, pills)
- `--line`: `#DDDAD2` (crisp 1px architectural hairlines)
- `--ink`: `#151514` (carbon primary ink)
- `--accent`: `#FF4F17` (Signal Orange — single accent for active cues, PI roles, interactive highlights)
- `--dark-bg`: `#121211` (tactile outro & Machine Mode carbon surface)

Theme presets (`warm-editorial`, `precision-dark`) are pre-wired via `[data-theme="..."]` in `styles/main.css`.

## 2. Single Source of Truth (`data/profile.js`)

All academic content (bio, 4 Contributions to Science, 11 verified Publications & Patents with BibTeX, 6 Reconciled Research Grants, Education, Appointments, Honors, Methods) lives in **`data/profile.js`** and renders both **Human Mode** and **Machine Mode** with zero build step required.
