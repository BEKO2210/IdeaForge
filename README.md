# BelKI IdeaForge — Lead Magnet Edition

A premium micro-app idea generator that creates structured, buildable ideas in 10 seconds. No backend. Offline-first. PWA installable.

## Features

- **Instant idea generation** from a combinational engine (10 categories × 8 target groups × 4 platforms × 3 effort levels × 3 tones)
- **Structured output**: app name, problem statement, target users, MVP features, monetization, tech stack, folder structure, and a ready-to-copy build prompt
- **Surprise Me** button for random inspiration
- **Shareable URLs** — every idea has a deterministic link that reconstructs the same result
- **Favorites** — save, browse, and manage ideas in localStorage
- **Dark/Light mode** — persisted in localStorage
- **PWA** — installable on mobile/desktop, works offline with service workers
- **Lead magnet CTA** — copy-to-clipboard email + feedback flow (no backend needed)
- **API-ready** — flip a config flag to enable external API enrichment
- **Zero dependencies** — vanilla HTML, CSS, and JavaScript

## Quick Start

1. Clone the repository
2. Open `index.html` in a browser, or serve with any static server:
   ```bash
   npx serve .
   ```
3. That's it. No build step required.

## GitHub Pages Deployment

1. Push this repo to GitHub
2. Go to **Settings → Pages**
3. Under "Source", select the branch (e.g. `main`) and root `/`
4. Click **Save**
5. Your app will be live at `https://<username>.github.io/<repo-name>/`

The PWA manifest and service worker are configured with relative paths, so they work in subdirectories.

## How Sharing Links Work

Every generated idea produces a URL like:

```
?cat=time&tg=parents&pf=pwa&eff=low&tone=premium&seed=12345
```

- `cat` — Problem category ID
- `tg` — Target group ID
- `pf` — Platform ID
- `eff` — Effort level ID
- `tone` — Tone ID
- `seed` — Random seed for deterministic generation

When someone opens this URL, the app auto-generates the exact same idea. The seed drives a deterministic PRNG (mulberry32) so that all random selections (name, features, monetization) are reproduced identically.

## How to Extend `/data/ideas.json`

The idea engine is entirely data-driven. To add new content:

### Add a new problem category:
```json
{
  "id": "your-id",
  "label": "Your Label",
  "painPoints": ["pain 1", "pain 2"],
  "verbs": ["verb1", "verb2"]
}
```
Then add a matching entry in `featurePools` and `nameFragments.categoryHints`.

### Add a new target group:
```json
{
  "id": "your-id",
  "label": "Your Label",
  "constraints": ["constraint 1"],
  "goals": ["goal 1", "goal 2"]
}
```

### Add features:
Add items to the `core` and `extended` arrays under any category in `featurePools`.

## How to Enable API Enrichment (v2)

1. Open `js/config.js`
2. Set:
   ```js
   API_ENABLED: true,
   API_ENDPOINT: "https://your-api.example.com/enrich",
   API_KEY: "your-key-here"
   ```
3. The engine will POST the locally-generated idea to your endpoint and merge the response. The API can add fields like `aiSuggestions`, `competitorAnalysis`, etc.
4. If the API fails, the app falls back to local data gracefully.

## Project Structure

```
/index.html          — Main HTML (single page)
/css/style.css       — All styles (dark/light themes, responsive)
/js/config.js        — Configuration (API toggle, constants)
/js/storage.js       — localStorage wrapper (favorites, theme, email)
/js/engine.js        — Idea generation engine (combinational + seeded PRNG)
/js/ui.js            — UI rendering, events, micro-interactions
/js/app.js           — Entry point, service worker registration
/data/ideas.json     — All idea data (categories, features, names, etc.)
/manifest.json       — PWA manifest
/service-worker.js   — Offline caching (cache-first app shell)
/favicon.svg         — Favicon (SVG)
/icons/icon.svg      — App icon (SVG, scalable)
/icons/icon-192.png  — App icon 192×192
/icons/icon-512.png  — App icon 512×512
```

## Roadmap

- **v1.0** (current) — Local generation, PWA, favorites, sharing
- **v2.0** — API enrichment with AI-powered suggestions
- **v2.1** — Export ideas as Markdown / PDF
- **v3.0** — Template marketplace: browse and fork community-submitted ideas
- **v3.1** — User accounts with cloud sync (optional)
- **v4.0** — AI build assistant integration (generate starter repos from ideas)

## License

MIT — see [LICENSE](LICENSE)
