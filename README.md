# Ryan Amir — Portfolio

Personal site for Ryan Amir, DevOps Engineer at Davidson Kempner. Live at [ryanamir.online](https://ryanamir.online/).

## Project walkthroughs

The [recovery study](projects/platform-control-room/), [inference comparison](projects/inferenceops/) and [cost review](projects/cloudpulse/) pair static case studies with small JSON previews. The homepage requests a preview only after activation. Keep the measurements in each case study and its steps file consistent.

Run the [browser checks](.github/workflows/portfolio.yml) to exercise keyboard navigation, filter restoration, unavailable previews, mobile widths and a mocked contact submission. Production uses Vercel. The Netlify configuration and functions remain available for compatibility.

## Stack

- Static HTML / CSS / vanilla JS (`index.html`, `portfolio.css`, `portfolio.js`)
- Fonts: Manrope, Instrument Serif and JetBrains Mono (Google Fonts)
- Contact form: Formspree
- Optional agent chat: Netlify Function → Groq (`netlify/functions/agent.js`)
- Dev-only Tweaks panel: React + Babel, loaded only with `?tweaks=1`
- **CloudPulse Architecture Lab:** Vite + React + React Flow (`lab-app/`) → publish to `/lab/cloudpulse/` (built on Netlify)

## Homepage animation

The sunset uses CSS transforms and two SVGs in `images/`. Mouse movement shifts the sky and ridgeline. Touch screens use the same slow animation without requiring a gesture. The scene pauses offscreen, respects reduced motion and remembers the visitor’s pause setting when local storage is available.

## Structure

```
├── index.html                 # Eight projects, Rutgers coursework and experience
├── portfolio.css / portfolio.js
├── projects/cardwise/         # Static CardWise case study
├── lab-app/                   # Architecture Lab source (Vite)
├── lab/cloudpulse/            # Lab build output
├── scripts/generate-lab-data.mjs
├── scripts/lab-source/        # Curated host + sanitized inventory JSON
├── docs/lab-data.md
├── netlify.toml
└── netlify/functions/agent.js
```

## Local development

```bash
# Main site
python3 -m http.server 8000
# open http://localhost:8000
# Case study: http://localhost:8000/projects/cardwise/
# Tweaks: http://localhost:8000/?tweaks=1

# Lab data + SPA
node scripts/generate-lab-data.mjs
cd lab-app && npm ci && npm run build
# Lab: http://localhost:8000/lab/cloudpulse/
# Or: cd lab-app && npm run dev  (Vite on :5173 with base /lab/cloudpulse/)
```

Netlify build: `node scripts/generate-lab-data.mjs && cd lab-app && npm ci && npm run build` (see `netlify.toml`).

## Rutgers coursework

[CS 440 and CS 416](https://ryanamir.online/#coursework) link to the [coursework portfolio](https://github.com/ryana79/coursework-portfolio). The chart uses the mean movement counts from 144 paired episodes in [analysis.json](https://github.com/ryana79/coursework-portfolio/blob/main/intro-to-ai/results/analysis.json). The RUFS check count comes from the local self-test.

## Flagship work

1. **CardWise** — rewards optimizer · [case study](https://ryanamir.online/projects/cardwise/) · [demo](https://cardwise-alpha.vercel.app/) · source private
2. **CloudPulse** — Azure optimization console (Next.js · FastAPI · Entra · OpenRouter/Grok) · [lab](https://ryanamir.online/lab/cloudpulse/) · [live](https://www.cloudpulse-ai.com/) · [GitHub](https://github.com/ryana79/cloudpulse-azure-optimizer)
3. **Platform Control Room** — Azure IDP / GitOps ([platformcontrolroom.com](https://platformcontrolroom.com/))

See [docs/lab-data.md](docs/lab-data.md) for demo vs real data boundaries.

## Experience (summary)

- DevOps Engineer (contract) @ Davidson Kempner Capital Management, New York (Sep 2026 — present)
- Cloud Engineer @ Astro Intelligence Labs (Jul 2023 — Sep 2026)
- Cloud Solutions Engineer @ Chief Technology Group (Jun 2021 — Jun 2023)
- Rutgers University, BS Computer Science, December 2026

### Ship search inference

GET [/api/ship](https://ryanamir.online/api/ship) for feature order, test metrics
and an example. POST the example as JSON for predicted remaining moves.
The Netlify function logs version, status and compute duration per request.
It emits Server-Timing and excludes feature values from application logs.
Run `node scripts/check-ship.cjs` to test invalid requests and compare the
JavaScript estimate against the Python export over 1,000 sequential local HTTP
calls. A local run with logging off measured 564 requests/s and 5.86 ms p95,
including the HTTP client. Hosted performance will differ.

Generate netlify/models/ship.json with [the coursework exporter](https://github.com/ryana79/coursework-portfolio/blob/main/intro-to-ai/project3/export_model.py).
