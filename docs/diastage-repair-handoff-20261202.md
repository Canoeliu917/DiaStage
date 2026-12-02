# DiaStage repair snapshot - 2026-12-02

Source: latest local DiaStage working copy, with November homepage, search, DiaGacha mapping, publication rules, PDF/text endpoints and existing tests.

Base: cursor/diamotif-contribute-beta-dde8 at 3cc89833ba9d8b201c304cb2bbad0a1820406a57. New repair branch only; existing branches, production deployment and scenes are unchanged.

## Important data boundary

This is the latest source snapshot with privacy-filtered runtime data, not a complete copy of the live data service. Four JSON files under DiaMotif/knowledge are structural placeholders: owner-approved-fdrive-20261108.json, owner-approved-review-20261115.json, owner-ocr-fulltexts-20261115.json and pd-script-fulltexts-20261108.json. Full text, OCR page text, private source paths and embedded private markdown have been removed; publicSearch is false for these records. Other reviewed metadata/index files are included. The original local files are unchanged. Do not publish restored full text without separately verified redistribution permission.

To reproduce the original private full-text results, use the existing local machine and its four original JSON files plus DiaMotif/private. These are not available from GitHub. A fresh checkout can work on UI, search logic and source handling; full-text hits, snippets and PDF endpoints depend on the private local data.

## Setup

Use Node >=22.13 and Bun 1.3.14. Run bun install --frozen-lockfile, then the existing Windows startup script or bun dev. Configure your own server-only environment variables; no keys, sessions, databases or local user scenes are included. See PRODUCT.md for current product direction; some older README/positioning text still describes a stage-first version.

## Checks and known repair work

The original working copy's offline search suite was run before export: 253 passed, 16 failed across 15 files (269 tests). Failures include stale empty-result expectations for Zhao's Orphan, regional publication rules, source-page locators, media facets, general-topic matching, foreign-work expectations and isolated web-search answer/citation boundaries. This is a repair checkpoint, not a green release. These failures were not repaired during upload.

Tests depending on private bodies (notably owner-ocr and some DiaGacha/search cases) require the original data and will additionally fail against placeholders. No real paid-model calls, production build or deployment were performed. JSON/import closure and upload hashes are checked separately.

The DiaMotif README references additional local research reports that were intentionally not copied; they are not runtime dependencies.
