# AI CHESS MASTER

**Learn Every Move. Master Every Game.**

AI Chess Master is a complete, offline-ready Personal AI Chess Academy built with React, TypeScript, Vite, Tailwind CSS, `chess.js`, Stockfish 19 WebAssembly, Recharts, and IndexedDB.

Every move is a lesson. Every mistake is an opportunity to improve.

---

## Core Features

- **10 Complete Application Sections**: Dashboard, Play Chess, Learn Chess, AI Chess Coach, Chess Puzzles, Daily Challenges, Game Analysis, My Progress, Achievements, and Settings.
- **Real Chess Rules (`chess.js`)**: Full legal movement for all 6 pieces, capturing, check, checkmate, stalemate, castling, en passant, pawn promotion, draw conditions, undo in learning modes, flip orientation, legal-move indicators, last-move highlight, and move history.
- **Stockfish 19 Lite Single-Threaded WebAssembly Engine**: Runs inside a dedicated Web Worker (`public/engine/stockfish-19-lite-single.js` + `.wasm`) with adjustable strength (1–20), presets (Beginner Coach, Club Player, Strong Master), clear evaluation bar + plain-English explanation, GPL-3.0 notice, retry banner on error, and a local TypeScript alpha-beta fallback evaluator.
- **Personal AI Chess Coach**:
  - 7-tier deterministic move classification: Brilliant, Best, Excellent, Good, Inaccuracy, Mistake, Blunder.
  - 7-part structured explanation after every move: What happened, Verdict, Why, Threat created, Threat missed, Better alternative, and Lesson to learn.
  - 3 teaching levels: Beginner (5-year-old friendly), Intermediate, and Advanced.
  - 3 coaching modes: **A. Guide Me** (progressive 3-stage Socratic hints), **B. Learn Mode**, and **C. Challenge Mode**.
- **7-Phase Chess Learning Academy**: 24 interactive lessons from Absolute Beginner (board, orientation, pieces) through Piece Mastery, Special Rules, Beginner Strategy, Intermediate Tactics, Advanced Strategy, and Master Concepts — each with visual board demo, hands-on board exercise, quiz, XP, and mastery unlocking.
- **Adaptive Learning Intelligence & Spaced Repetition**: Tracks real performance locally in IndexedDB, detects recurring mistake patterns (such as Queen Safety, Hanging Pieces, King Safety), recommends targeted lessons, and schedules SM-2 spaced repetition drills.
- **Chess Puzzle Arena & Survival Challenge**: 21 verified tactical and endgame puzzles across all 10 categories (Mate in 1/2/3, Best Move, Knight Fork, Pin, Skewer, Tactical Defence, Winning Material, Endgame) with adaptive Elo difficulty and 3-life Survival Mode.
- **Analytics & Weekly Improvement Report**: Real accuracy, ACPL, W/L/D, blunders/mistakes per game, Recharts Daily/Weekly/Monthly progress charts, 6-axis Skill Radar, and data-driven weekly recommendations.
- **100% Local Privacy**: IndexedDB + LocalStorage persistence with JSON backup export and restore.
- **PWA & Automated Deployment**: Installable Progressive Web App with Service Worker caching, `version.json` update checking, and GitHub Actions CI/CD workflow.

---

## Prerequisites

Install **Node.js LTS (v20 or v22)** from [https://nodejs.org](https://nodejs.org).

Verify installation in PowerShell or Command Prompt:

```bash
node -v
npm -v
```

---

## Local Setup & Running the App

1. Open PowerShell in the project folder:
   ```bash
   cd F:\AI-CHESS-MASTER
   ```
2. Install dependencies (already installed if `node_modules` exists):
   ```bash
   npm install
   ```
3. Start the local development server:
   ```bash
   npm run dev
   ```
4. Open Google Chrome and visit the URL printed in the terminal (usually `http://localhost:5173`).

---

## Testing & Production Build

```bash
# Run all automated unit & UI tests (Vitest + React Testing Library)
npm test

# Type-check and build production bundle into /dist
npm run build

# Preview the production build locally
npm run preview
```

---

## Installing as an App (PWA in Chrome)

1. Run the app (either via `npm run preview` on `http://localhost:4173` or after deploying to GitHub Pages).
2. Open it in **Google Chrome**.
3. Click the **Install App** icon in the right side of the Chrome address bar (or Chrome Menu -> *Save and Share* -> *Install AI Chess Master*).
4. The app will appear as a standalone desktop/mobile app and continue working offline.

---

## Free Deployment to GitHub Pages

1. Create a free repository on [GitHub](https://github.com/new) named `AI-CHESS-MASTER`.
2. Push this folder to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial release of AI Chess Master v1.0.0"
   git branch -M main
   git remote add origin https://github.com/<YOUR-USERNAME>/AI-CHESS-MASTER.git
   git push -u origin main
   ```
3. In your GitHub repository, open **Settings -> Pages -> Build and deployment**, and set **Source** to **GitHub Actions**.
4. The included `.github/workflows/deploy.yml` workflow will automatically run `npm test`, build `dist/`, and publish your live app at `https://<YOUR-USERNAME>.github.io/AI-CHESS-MASTER/`.

---

## How to Publish Future Updates

1. Make your code changes and update the version number in `package.json`, `public/version.json`, and `CACHE_VERSION` in `public/sw.js`.
2. Run `npm test` and `npm run build` locally to confirm everything passes.
3. Commit and push to `main`. GitHub Actions will automatically test and deploy the new version.
4. Existing users will see the **"Update Now"** banner inside the app once the new Service Worker finishes installing.

---

## Licenses

See [LICENSES.md](./LICENSES.md) for open-source notices, including Stockfish (GNU GPL v3.0).
