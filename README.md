# MockTest

![Static Site](https://img.shields.io/badge/site-static-00d2ff?style=for-the-badge)
![Vanilla JS](https://img.shields.io/badge/vanilla-js-00a8ff?style=for-the-badge)
![GitHub Pages](https://img.shields.io/badge/deploy-github%20pages-0f0c29?style=for-the-badge)

Premium mock tests, zero frameworks. Add CSVs, push, and your site auto-updates and redeploys.

## Contents

- [Overview](#overview)
- [Architecture (Arrow Flow)](#architecture-arrow-flow)
- [Project Structure](#project-structure)
- [CSV Contract](#csv-contract)
- [Local Development](#local-development)
- [Deployment](#deployment)
- [Customization](#customization)
- [Troubleshooting](#troubleshooting)

## Overview

- Pure HTML, CSS, and vanilla JavaScript
- Auto-generated `subjects.json` manifest on every push
- Robust CSV parsing with strict validation and safe fallbacks
- Glassmorphism UI with responsive layouts
- GitHub Pages deployment via a single workflow

## Architecture (Arrow Flow)

**Data pipeline**

```
subjects/*.csv -> generate-manifest.js -> subjects.json -> script.js -> UI
```

**CI/CD pipeline**

```
git push -> GitHub Actions -> generate-manifest.js -> commit subjects.json -> gh-pages deploy
```

**User flow**

```
Subjects -> Quizzes -> Test -> Results -> Retake
```

## Project Structure

```
/
|-- index.html                # Single-page application shell
|-- style.css                 # All styles (glassmorphism theme)
|-- script.js                 # Core quiz logic and data fetching
|-- subjects.json             # Auto-generated manifest (do NOT edit manually)
|-- .github/
|   `-- workflows/
|       `-- deploy.yml        # CI/CD to rebuild manifest + deploy to Pages
|-- generate-manifest.js      # Node.js script that scans folders and writes subjects.json
`-- subjects/                 # All subject folders (user adds/removes these)
    |-- Mathematics/
    |   |-- algebra.csv
    |   `-- calculus.csv
    |-- Science/
    |   |-- physics.csv
    |   `-- chemistry.csv
    `-- ...
```

## CSV Contract

Every CSV inside `subjects/*/` must follow this exact header:

```
question,option_a,option_b,option_c,option_d,correct_answer,explanation
```

Rules:

- `correct_answer` is A, B, C, or D.
- `explanation` is optional (leave empty if none).
- Double-quote fields that contain commas.
- No extra whitespace around commas.

Example:

```csv
question,option_a,option_b,option_c,option_d,correct_answer,explanation
"What is 2+2?","3","4","5","6",B,"Basic addition"
"Solve x+5=10. x=?","3","4","5","6",C,""
```

Validation behavior:

- Empty CSV: skipped with a console warning.
- Missing columns: row skipped.
- Invalid `correct_answer`: row skipped.

## Local Development

Run a simple static server:

```bash
python -m http.server 5500
```

Open:

```
http://localhost:5500
```

## Deployment

Workflow file:

```
.github/workflows/deploy.yml
```

On each push to `main` or `master` (when `subjects/**` changes):

- Generates `subjects.json`
- Commits it back to the repo with `[skip ci]`
- Deploys everything to `gh-pages`

In GitHub settings, set **Pages source** to `gh-pages`.

## Customization

- Theme colors live in `style.css` under `:root`.
- Copy and headings are in `index.html` and `script.js`.
- Add or remove CSV files inside `subjects/` and push.

## Troubleshooting

- Blank subjects screen: confirm `subjects.json` exists and is valid JSON.
- Quiz not loading: ensure the CSV is under the correct subject folder.
- No questions shown: verify CSV header and `correct_answer` values.

## Notes

- Do not edit `subjects.json` manually. It is auto-generated.
- All logic is in `script.js` using vanilla JS only.
- CSV parsing is done client-side with a robust parser.
