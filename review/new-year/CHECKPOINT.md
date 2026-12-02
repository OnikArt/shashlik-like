# New Year commerce checkpoint

Base: `codex/final-visual-reboot`, `f25f46a91705e207aa7e10e95bc6a07daff8f4a0`.
Working branch: `codex/new-year-commerce-redesign`.

Implemented: server-side preorder configuration and availability, Moscow calendar validation, reservation checks within the existing order transaction, separate storefront cart and promo state, `/new-year`, checkout slot picker, administrative schedule and order filtering, schedule snapshots, notification marking, analytics, addon layout and selection deduplication.

Validation before this checkpoint: `npm run lint`, `npm run build`, `npm test` succeeded. 38 tests passed; the PostgreSQL integration test was skipped because no isolated test database URL was provided. These checks do not replace the remaining browser and PostgreSQL acceptance tests.

This checkpoint is not a production-ready completion of the master task. Remaining work includes the full public-page visual redesign and responsive review; integration of the supplied holiday brand asset and icons; connecting the generated AVIF/WebP variants and `server/images.js` to rendering/upload endpoints; end-to-end preorder and PostgreSQL concurrency checks; and deployment verification. Generated derivatives and the additive media migration are included as preparation. Originals remain intact. No production settings, secrets, orders, or database have been changed. Preorders default to closed until an administrator configures real slots.
