# Cycling Setup

https://cyclingsetup.com — a multilingual, static website providing cycling calculators, training plans, equipment compatibility and guides.

## Stack and layout

No npm install or build step is required. The actual website source and deployable files are deliberately tracked together in `dist/`.

- `dist/`: English HTML, CSS, JS modules, images, sitemap, robots and ads declarations.
- `dist/de/`, `dist/es/`, `dist/da/`: German, Spanish and Danish HTML.
- `dist/app.js`: interactive calculator routes and tool UI.
- `dist/calculations.mjs`: FTP, power-to-weight, power zones, cassette compatibility and gear calculations.
- `dist/training-plan.mjs`: training plan generation and CSV export.
- `dist/data.mjs`: equipment data and references; `dist/i18n.mjs`, `dist/locale-copy.mjs`: language routing and interactive translations.
- `scripts/`: SEO generation / localization and validation scripts. Inspect their behavior before running any generator.
- `.openai/hosting.json`: legacy ChatGPT Sites hosting manifest; not needed by Cloudflare Pages. Do not use it to redeploy the original production Site during the migration.

The initial source is the snapshot from the original Site, commit `3603114fdb603e732ae639b7729c1fdc94a1d72c`, retrieved 2026-12-21.

## Local development

Use Python 3 and a current browser; the project uses browser-native ES modules. From the repository root:

```sh
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. Python's basic server serves explicit HTML filenames; production clean (extensionless) paths may need a rewrite-capable static server. Cloudflare preview is the authoritative integration check.

## Validation

```sh
python3 -m pip install lxml
python3 scripts/check-site.py
```

The check validates internal links, canonical URLs, reciprocal language variants and sitemap coverage. Also exercise calculators, validation limits, training CSV and mobile navigation, in all supported languages. Verify any change to data against manufacturer documentation.

## GitHub and Cloudflare Pages deployment (target setup)

- Private GitHub repository. Work on a feature branch; open a pull request before merging into `main`.
- Import the repository in a new Cloudflare Pages project: choose framework None; production branch `main`; build command `exit 0`; output directory `dist`; root directory repository root.
- Enable preview deployments for non-production branches and verify a preview before any production change.
- Do not change the live DNS / custom domain until the new deployment passes parity checks (all tools, clean URLs, assets, four languages, SEO, privacy, robots/sitemap and ads configuration). Preserve the current production hosting until the new domain attachment and HTTPS are verified. Keep a rollback plan.
- Actual repository, branch settings and Pages deployment must be verified; this file documents the intended setup, not proof that they are configured.

Official setup: https://developers.cloudflare.com/pages/get-started/git-integration/ and https://developers.cloudflare.com/pages/framework-guides/deploy-anything/

No credentials or API keys belong in this repository. Use appropriate Cloudflare environment secrets if an integration is added. Do not put secret values in frontend code. Coordinate changes to SEO, redirects, privacy and advertising to preserve the existing public site.
