# Agent instructions — Cycling Setup

## Workflow
- Work against the current GitHub branch; fetch the latest changes before editing. Create a descriptive feature branch and a pull request. Never make simultaneous competing production changes or force-push.
- Preserve the existing site until changes are reviewed. Do not publish directly to main, modify production DNS, or detach the original site during migration without explicit owner approval.
- Keep the implementation static, dependency-light, responsive, accessible and consistent with the existing design. Do not add a framework or build system without a compelling approved reason.
- Keep secrets out of the repo and browser bundles. Do not expose private account data or add unapproved paid services.
- Separate project source changes from hosting settings. Use Cloudflare preview deployments to verify the PR before merge. Check the actual deployment status; do not claim a deploy that has not succeeded.

## Calculators and training
- Centralize calculations in dist/calculations.mjs and training plans in dist/training-plan.mjs; avoid duplicating formulas across translations or pages.
- Preserve units and conversion factors (kg/lb, W/kg, W, km/h, mph, mm, RPM). Test representative values and boundary conditions, invalid inputs, rounding, adjacent zone continuity and unit switching.
- Existing FTP estimate uses 95% of 20-minute average power and is an estimate, not a direct measurement. Distinguish evidence-based estimates from exact calculations. For gear calculations, development is ratio × wheel circumference in metres, with speed derived from cadence.
- Training plans include warm-up, cool-down, recovery and progression. Check weekly minutes, recovery weeks, valid input ranges and CSV output. Avoid overly aggressive training prescriptions.
- For compatibility advice, check the exact product, freehub, derailleur, cassette and axle against authoritative manufacturer specifications; do not state uncertain fit as guaranteed.

## Languages
- Support EN at root, DE at /de/, ES at /es/, DA at /da/.
- Localize visible UI, validation messages, labels, accessible names, navigation and new content. Update locale-copy.mjs and relevant localized HTML when changing interactive copy.
- Retain language routes and reciprocal hreflang relationships (including x-default). Existing English-only guides have intentionally different language fallback behavior in dist/i18n.mjs. If translating them, update routing and corresponding metadata together.
- Do not blindly run the legacy scripts which can regenerate localized pages; review the resulting diff.

## SEO and content
- Preserve existing paths, canonical links, sitemap structure, robots.txt, ads.txt, privacy policy and navigation. Each page must have one H1, a useful unique title and description, a correct canonical URL, and language alternates where applicable.
- For new pages, add internal links, canonical and language metadata, sitemap entries, appropriate images and meaningful alt text. Avoid thin duplicate content, keyword stuffing and fabricated reviews. Use authoritative references for technical claims. Do not change advertising or analytics IDs without approval.
- Protect live search visibility: keep existing URLs or provide a tested permanent redirect when renaming; make sure previews are not indexed.

## Before requesting review
- Run python3 scripts/check-site.py and fix regressions.
- Test interactive calculator outputs, invalid values, mobile layout, language navigation, CSV export and relevant links in all four languages.
- Review git diff and check that unintended files, secrets, temporary files and credentials were not committed.
- Report which checks were actually run, what changed, and any unverified limitations. Provide the pull request and preview links when available.

## Enhancement modules and tests
- Device-only profile storage is in `dist/profile.mjs`; session FTP and explicit profile persistence are separate. Preserve the clear-profile action and privacy disclosure.
- New tool definitions reside in `dist/extra-tools.mjs`; physics and proportional pressure calculations are in `dist/calculations.mjs`. Pressure estimates require a verified reference for unchanged equipment and must refuse values beyond manufacturer limits.
- ZWO and ZIP are generated from the same structured workout blocks as the training plan. Verify duration totals and sample imports.
- Affiliate configuration is intentionally empty in `dist/affiliate-links.mjs`. Do not invent prices, URLs, ratings, commissions, or provider accounts.
- Run `node --test tests/calculations.test.mjs`, `python3 tests/check-seo.py`, and the four language render tests in README. Run the browser smoke test on a real preview before merging.
