# Cycling Setup — enhancement review

Base: public repository main, commit 54f5b36a27573f60ae51c1eb5e8452586874909d,
downloaded 2026-12-21. Changes are prepared on a local feature branch; nothing
has been pushed or published.

## Changes
- Home: four distinct groups (training, calculators, equipment, guides), a
  personal-setup feature and clearer navigation; existing brand and hero kept.
- Existing calculators: submitted FTP carries between tools in the current
  browser session; user-saved weight, gearing and equipment prefill relevant
  tools. Clear saved setup removes the saved and session values.
- Training: zone and weekly-minute visualizations, localized validation,
  single ZWO exports and entire plan in a ZIP. Existing CSV remains.
- Five new tools: personal setup, climb estimate, relative tyre-pressure
  calculator, upgrade budget/priorities and supported smart-trainer finder.
- Four languages, dedicated metadata, canonical/reciprocal language links,
  sitemap, structured data and breadcrumbs. No fabricated reviews.
- Affiliate configuration prepared but disabled, preserving all current ads and
  analytics identifiers. No accounts, paid services or payment changes.

## Decisions and limits
- Tyre pressure uses proportional adjustment around the user's verified
  manufacturer reference for identical equipment, surface and load distribution.
  It is not a universal pressure algorithm. It refuses out-of-range estimates.
  References: SRAM/Zipp pressure guide and Schwalbe tire-pressure guidance.
- Climb times are steady-state, no-wind physics estimates, not predictions of
  real traffic/weather. Source: MIT OCW physics of cycling, citing Martin et al.
- Trainer compatibility is conditional: existing manufacturer-supported CORE 2
  and Suito-T only; the user enters actual all-in prices. Upgrades suggest budget
  allocations, not live shop prices. Affiliate offers require owner-provided URLs.
- Premium/paid plans require separate payment, pricing and product decisions.
- No Google Search Console access: indexing not confirmed. No live performance
  score or Core Web Vitals measurement is claimed.
- Browser preview not verified: local Chromium executable was missing. Do not
  merge before actual preview tests, including ZWO import and responsive views.

## Actual checks
- check-site.py: 95 HTML pages, 95 sitemap entries, zero errors.
- tests/check-seo.py: unique title/description, canonical OG, JSON-LD,
  navigation for new tools, no invented ratings.
- tests/calculations.test.mjs: 6 tests passed, including 1,080 training-plan
  combinations and whole-watt zone continuity for FTP 20–1000 W.
- tests/tool-render.test.mjs: 2 tests passed per language (8 total).
- Bulk ZIP independently inspected: 32 valid XML workouts, CRC verification.
- JS syntax checks and git diff --check passed.
- Browser smoke test included but not successfully run; use preview.

## Apply without changing main
Create a fresh feature branch from the verified current main. Apply the
provided patch with `git apply --check` then `git apply` (or use the full source
archive), review the diff, run checks, commit and push that branch. Open a PR,
verify the Cloudflare preview, and merge only after owner approval.
