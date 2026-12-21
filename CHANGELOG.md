# Changelog

What changed in each version of `@sharadox/platform-web-library`, newest first.

## 0.1.0

- `PlatformConfiguration`, what a company declares, with `checkPlatformConfiguration` and
  `EXAMPLE_PLATFORM_CONFIGURATION`; the platform's Actions (`PLATFORM_ACTIONS`) and its Index Role.
- One schema for every domain library: `migratePlatform` applies party, file, work, stock, payment, invoice, referral,
  schedule, lead and reminder's migrations, each recorded in its own table, then the platform's own: its
  configuration tables (Role links, the payment schedule, retired and edited rows, document links, party choices),
  the link tables, the foreign keys the domain libraries leave out (`PLATFORM_OUTSIDE_KEYS`) and the backups' grant.
  `checkPlatformMigrations` reads what is pending without migrating.
- `PlatformServer` and `createPlatformOptions`: every library's options from one server and its configuration,
  with hooks for the flow; parties as payment payers and invoice customers, and referral codes' use count.
- `onAccountPath`: account-web-library's functions on the platform's connection; `createTestPlatform` for tests.
