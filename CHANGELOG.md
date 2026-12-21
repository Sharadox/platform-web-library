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
- Every domain library on its build with one copy of interface (0.5.0-development.43), money (0.1.1), time, file
  and database (0.8.0) across them.
- `onAccountPath`: account-web-library's functions on the platform's connection; `createTestPlatform` for tests.
- The flow across the libraries (`createPlatformHooks`, `createPlatformFlow`): acceptance makes the payment schedule's
  requests (the deposit sent), the referral's commission and the chosen optional tasks; change orders adjust the last
  request still owing and recompute the commission; paid requests plan their invoice-receipts, earn the commission
  and close jobs delivered and paid; work changes (`onWorkChanged`) send the requests due before and on delivery;
  canceled jobs (`onJobCanceled`) cancel their requests, commission, reservations and reminders; payment and
  appointment reminders are planned and canceled; every message goes through one `send(message)` seam.
- The feed's outside reads: materials, payment gates and appointments as blockers, appointment days, the workers with
  their platform Roles and absences, and `readPlatformFeed` with the names `FeedView` shows.
