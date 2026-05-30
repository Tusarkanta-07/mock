# MockTest

A premium, production-ready mock-test website built with pure HTML, CSS, and vanilla JavaScript. It auto-updates when new subject folders or CSV files are pushed and deploys to GitHub Pages.

## Highlights

- Zero frameworks, zero build tools
- Auto-generated `subjects.json` manifest on every push
- Robust CSV parsing with validation and edge-case handling
- Premium glassmorphism UI with responsive layouts
- GitHub Pages deployment with a single workflow

## Project Structure

```
/
├── index.html                # Single-page application shell
├── style.css                 # All styles (glassmorphism theme)
├── script.js                 # Core quiz logic and data fetching
├── subjects.json             # Auto-generated manifest (do NOT edit manually)
├── .github/
│   └── workflows/
│       └── deploy.yml        # CI/CD to rebuild manifest + deploy to Pages
├── generate-manifest.js      # Node.js script that scans folders and writes subjects.json
└── subjects/                 # All subject folders (user adds/removes these)
    ├── Mathematics/
    │   ├── algebra.csv
    │   └── calculus.csv
    ├── Science/
    │   ├── physics.csv
    │   └── chemistry.csv
    └── ...
```

## How It Works

1. **You add or edit CSV files** inside `subjects/<SubjectName>/`.
2. **GitHub Actions runs** `node generate-manifest.js` on push to `main` or `master`.
3. The script scans `subjects/` and writes `subjects.json`.
4. The workflow commits the updated manifest and **deploys to GitHub Pages**.

## CSV Format (Required)

Every CSV inside `subjects/*/` must follow this exact structure:

- Header row:
  ```
  question,option_a,option_b,option_c,option_d,correct_answer,explanation
  ```
- `correct_answer` is a single uppercase letter: A, B, C, or D.
- `explanation` is optional (leave empty if none).
- Double-quote fields that contain commas.
- No extra whitespace around commas.

Example:

```csv
question,option_a,option_b,option_c,option_d,correct_answer,explanation
"What is 2+2?","3","4","5","6",B,"Basic addition"
"Solve x+5=10. x=?","3","4","5","6",C,""
```

### Edge Cases Handled

- Empty CSV file: skipped with a console warning.
- Missing columns: row skipped.
- Invalid `correct_answer`: row skipped.

## App Flow

- **Subjects Screen**: shows all subjects from `subjects.json`.
- **Quizzes Screen**: shows quizzes for the selected subject.
- **Test Screen**: one question at a time with progress bar.
- **Results Summary**: score + expandable review list with explanations.

## Local Development

This is a static site. Run any simple HTTP server:

```bash
python -m http.server 5500
```

Then open:

```
http://localhost:5500
```

## GitHub Pages Deployment

The workflow file is at:

```
.github/workflows/deploy.yml
```

On each push to `main` or `master` (when `subjects/**` changes):

- Generates `subjects.json`
- Commits it back to the repo with `[skip ci]`
- Deploys everything to the `gh-pages` branch

In GitHub settings, set **Pages source** to `gh-pages`.

## Customization

- **Theme**: update colors in `style.css` under `:root`.
- **Copy and headings**: edit text in `index.html` and `script.js`.
- **Question data**: add or remove CSV files in `subjects/`.

## Notes

- Do not edit `subjects.json` manually. It is auto-generated.
- All logic is in `script.js` using vanilla JS only.
- CSV parsing is done client-side with a robust parser.
