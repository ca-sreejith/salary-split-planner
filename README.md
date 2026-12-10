# SalarySplit

**Give every rupee a purpose.** A client-side Indian salary allocation planner. Designed and developed by Sreejith S.

**Status: 1.0.0-beta.1 — not approved for public financial use.** This is an educational budgeting calculator, not investment advice. The allocation assumptions require independent financial methodology review before public release.

## Run locally

Node 22: `npm install`, `npm run dev`. Run `npm test`, `npm run build`, `npx playwright install chromium`, `npm run test:e2e`.

## Features

Quick and itemised commitments, debt and emergency overrides, adaptive surplus weights, exact paise reconciliation, warnings, payday checklist, print-to-PDF, optional local storage and explicitly confirmed scenario links. No runtime backend or account. See [methodology](docs/methodology.md) and [release checklist](docs/release.md).

## Release

Beta branch checks build, unit tests and Chromium browser tests. The manual Pages workflow is gated on main and a review confirmation. Enable GitHub Actions as the Pages source before deployment. Do not certify review until independently completed. MIT licence.
