# Changelog

What changed in each version of `@sharadox/platform-web-library`, newest first.

## 0.5.1

Documentation from its JSDoc: documentation.json, llms.txt and a short README, written by documentation-generate; a shorter agent guide.

## 0.5.0

Closed Applications: PlatformConfiguration.application takes closed (account-web-library 0.41), and preparePlatform passes it on every run, so a deploy never opens a closed Application. account-web-library 0.41.0-development.412: the account system's Names, Identifiers and Emails are encrypted, so every read goes through the account server's keyring (readAuthors, createNoteOperations and createReportOperations take it; people lookups, staff seeding and email opt-outs use the blind indexes; staff Communications go to an account's Emails in the order they were added).

## 0.4.6

Finance's Received, a job's Payments and a client's Payments write each payment's day on the company's clock (timeZone, UTC unless told), with payment-web-library 0.2.1-development.68: the pages hydrate as the server drew them.

## 0.4.5

Every page asks only what its Role may read (screen.mayRead, readReached, readAllowed; a table-driven check draws every page for every kind of account), every page hydrates as the server drew it (the job's time on the company's clock, the running timer's time only in the browser), and interface-web-library 0.6.4-development.113 (SectionAction hydrates without a mismatch).

## 0.4.4

Uses account-web-library 0.31.19-development.336.

## 0.4.3

A home asks only what its Role may read: a part the account can't see holds an empty value instead of a refused read (the server sent it, and logged JobReadRefusal: feed-read and own-work on every visit), and the running timer is read only for the workshop's home. Tests check every Role's home, a client's Work and job page, against the registry's access.

## 0.4.2

The screens call the product the Application (the side menu's name, the settings' description, the refusals, the scan's wrong label), as Luis Pires Decor's platform moves to application.luispiresdecor.com; accountSiteAddress also maps an application.<domain> host to the account site; interface-web-library 0.6.3-development.110 (the ButtonGroup tip follows its words) and account-web-library 0.31.17-development.330.

## 0.4.1

Polish: the phone's section menu fades the edge with more past it; the feed's work types shown are the chips on (filled, aria-pressed), the person's own by default, with no Clear that changes nothing; download buttons and a warehouse's buttons never wrap their words (interface ButtonGroup); home tiles are cards drawn as links. The screens' browser checks use test-web-library's findCutProblems (scrolling rows and closed folds left out) and check that no button's words wrap at 1280, 390 and 320 px. Pins interface 0.6.1-development.103, stock 0.2.1-development.73, schedule 0.2.18-development.65.

## 0.4.0

The platform as an application: a grouped, foldable side menu with the search (Ctrl+K) above it, a Home for each Role, the Jobs list as one table with a stage select and Compact Rows, and a job's page in tabs (Overview, Tasks, Materials, Money, Notes, History) with its main action in the header. Every card says what it is.

Then: every area's heading has a sentence saying what the area is for; jobs numbered as a running count everywhere (Job 1012) and documents as 2027/12; a job's header clamped to two lines, Overview with the whole title and Dates and Priority its own card; the Money tab without cards inside cards (Add Request and Record Payment on the heading's line, secondary Cancel Request and Refund, the amounts in one row); a task's Start, Hold and Finish in one row at the end of its card; More Actions' Add Note and Change Address in their own dialogs; History says who did each thing (job-history-read's byName); the search finds quotations by number; distinct tones for Accepted, Booked and In Progress; an item's task strip goes one task under another on a phone; small actions are secondary buttons, never bare words; a tax rate's Delete beside its Edit; stock-web-library 0.2.0 and party-web-library 0.4.0 keep their cards' actions on the heading's line (the items table no longer cut, Print Labels and Delete above a warehouse's shelves, Add Note above the notes).

Then, after the owner's review round: the home shows a client's blocks (What to Do Next, Your Jobs, Your Documents) only to an account linked to a client Party (the screen's new `linkedClient()`), never to staff who merely hold own-work; every section drawn by interface-web-library's `Section`, its Add or primary action in the heading's row (`action`, or `SectionAction` from deep inside: Add Task, Add Approval, Add File, Set Code, Add Item, New Supplier Order, Add Warehouse; Add Note in its card's heading), full width under the line on a phone; empty lists bare and centered, without a card; one heading style per level; a job's Overview no longer repeats its name; Stock's warehouses closed at first, opening to a searchable table of locations with each row's Delete in a More menu; Supplier Orders says its name once. Development's interface 0.5.13 folded in (card buttons share the row on phones): interface 0.6.0-platform-redesign.98. Then: Add Tax Rate and Add Staff Member are buttons in their heading rows (`ConfigurationAdd`); Stock's table fits its card (the name and Where wrap; checked nothing is cut); an opened warehouse keeps its three buttons on one row at 390 px; the welcome page falls back to English for an unknown locale; Money's inner section is Payments Received. Pinned to the merged development builds: interface 0.6.0-development.99, lead 0.1.15-development.57, party 0.4.0-development.67, work 0.2.0-development.106, payment 0.2.0-development.65, stock 0.2.0-development.70; account 0.31.16-development.327 from development.

Development's interface 0.5.12 folded in (a card's actions on one row, open lists above what follows): interface 0.6.0-platform-redesign.91 and the redesigned libraries built on it. Then development's 0.3.62 (below) folded in. Then development's 0.3.63 (below) folded in. Then development's 0.3.64 (below) folded in.

## 0.3.64

account-web-library 0.31.16: Communications' Email columns show the address on one line with a tip; Access details one grid, stacked on phones.

## 0.3.63

interface-web-library 0.5.13 (a card's buttons share the row on phones even when drawn wide) and the libraries pinning it; screenshots kept.

## 0.3.62

staffCommunicationRoles(configuration): the Roles each staff Communication reaches, for the account site's Communications page (a client never sees the team's); the newest builds of interface 0.5.12 and the libraries pinning it.

## 0.3.61

One copy of each library: account 0.31.13-development.317.

## 0.3.60

The shell's rule for plain links weighs nothing, so a link drawn as an interface Button (Sign In) keeps its own colors.

## 0.3.59

One copy of each library: account 0.31.12-development.314.

## 0.3.58

Every area, section and titled card of the platform says what it is under its title, in plain words (English and Portuguese): PlatformSection's description is required, every sections list carries its text, areas carry a description; a unit test checks none goes without. One copy of each library: interface 0.5.11, account 0.31.11, party 0.3.13, schedule 0.2.15, lead 0.1.12, stock 0.1.15, payment 0.1.15, invoice 0.2.14, referral 0.1.15, work 0.1.17.

## 0.3.57

Document numbers "<full name> <year>/<number>" (Orçamento 2027/1, Pedido de Pagamento 2027/1) on every screen, PDF and attachment through writeDocumentNumber, one counter per type and year (payment requests too), and the one option quotation.numbering.style (name or code).

## 0.3.56

Documents print the bank's name beside the IBAN: in the company block of every document, and on the quotation's payment lines like the payment request's.

## 0.3.55

Followed pages are also read again when the browser brings them back from its cache (Back after signing in or out elsewhere). account-web-library 0.31.9: signing out or switching accounts from the bar reads the page again.

## 0.3.54

Every page another person's action changes now follows it without a reload (PageFollower: on coming back to it and every 30 seconds while seen): the Feed, Finance, Jobs, the client lists and a client's page, Leads, Schedule, Stock and a shelf's page, an item's page, Referrals, Your Referrals, and the client's Your Work, job, quotation, approval, visit and payment request pages; a refresh keeps what is being typed.

## 0.3.53

Reset Test Data puts the configuration back to the company's (tax rates, item types, task types, warehouses… added or changed since are gone or set back: writePlatformConfiguration). Tax Rates have Delete (tax-rate-delete, refused while the rate is the default or in use, the refusal said). The job's page follows what others change (usePageFollow, PageFollower: on coming back to it and every 30 seconds while seen). New builds: interface 0.5.9 (notifications above dialogs), party 0.3.11, invoice 0.2.12 (No Number Yet) and the libraries using them.

## 0.3.52

Configuration panels (tax rates, item types, task types) and Link an Account show each refusal on its field, once, with the notification. Pins party-web-library (notes known by their id, Delete never cut off on a phone), lead-web-library (lead buttons after the details) and account-web-library (Identifier refusal cleared once changed).

## 0.3.51

Built with interface-web-library 0.5.8 and the newest lower builds: an editable panel's refusal also comes as a notification, and on phones a card's action (Add …) comes before its list (60 phone and 320 px screenshots updated).

## 0.3.50

Request a payment for a job by hand: Add Request in the job's Payments (job-payment-request-create, for the job's client, due by default on the first open day). Add a Job shows each client's name and email on two lines, the email in its own case, breaking after + and @ and before dots. Builds of stock, party and schedule whose refusals show on their field.

## 0.3.49

A worker's job page reads only what the role may (no refused quotation, approval, payment, invoice, visit, referral, time or configuration reads); Record Arrival and Add Material keep their forms as chosen when refused (Record Arrival stays open with its loader while the server answers); Add Job's client buttons wrap long names; the dialog check looks at every element inside each dialog and at 300 px too; the new builds of stock, invoice, party, schedule, payment, referral and work.

## 0.3.48

Add Material is a form: a quantity pasted or filled in enables Add at once and Enter adds it (NumberField's fix), then Material Added. Add Client and Add Referrer leave the Kind to choose, Add Supplier starts it as Company. A browser test checks that every dialog the screens' fixtures open fits at 1280 and 320 px in both looks (a new fixture for To Invoice's Record dialog). Uses interface 0.5.7-development.66, invoice 0.2.9-development.31, stock 0.1.9-development.33, party 0.3.6-development.29, account 0.31.5-development.292, payment 0.1.10-development.34 and the other libraries moved onto that interface build (one copy of each).

## 0.3.47

Faster pages and server starts: the menu asks every area's way at once (account-web-library 0.31.4's mayEach: 9 statements instead of 145), onAccountPath sends one statement besides its work's in its own transaction (three before), the migration check reads every library's records in two statements (22 before), and account-web-library 0.31.4 sets the platform up again with few statements (the start's preparation went from about 1,400 statements to about 220). readPlatformAreaKeys and createPlatformScreen take the request's PlatformCallMemory, so a page's menu and body ask each way once.

## 0.3.46

Notifications come with what they speak of: a feed change (Add Note), a referral code's and a lead's change answer once the page, read again, is drawn (usePageRefresh). Make a Quotation says Quotation made. (lead-web-library 0.1.6-development.22). A lead's booking requests named in the screen's language from the configuration's platform.lead_request words, by key or by an older lead's Portuguese name, on every page of leads. Reports' month starts on this month.

## 0.3.45

Uses the newest development builds (web-library 0.12.1-development.75, account-web-library 0.31.3-development.285 and the libraries below them), so the Luis Pires Decor sites install one copy of each.

## 0.3.44

Stock: New Supplier Order and Edit on drafts, each item's supplier on Edit, every stock change reads the page again (To Order follows); an arrival reserves what tasks need; job and task notes show with their authors on the job, item and feed, with Add Material on each task (job-note-list, task-note-list).

## 0.3.43

Each page heading named once (the party, schedule, stock and referral sections drawn without their own title under it, and a test scanning every page for a heading its card repeats); sort selects show the order a table is in; a page asks the account system who calls and each way once (the job page from 555 to about 320 queries); the booking form's lead labels in the screen's language; Add Client, Add Supplier and Add Referrer each make that role only; a referrer not linked yet goes home to Your Referrals by their Email; job-referral-code-read, and the quotation page shows the code applied with Remove Code; Code Applied, Code Removed, and a first job note that stays shown once saved.

## 0.3.42

Money fixes (round 4): a refund never reopens a payment request nor blocks the work again (payment 0.1.8), the client sees the refund, not Pay; the job page names each payment's requests "2026-0001 · Name"; a client reads their own Party (their invoices' Client column); Record Credit Note names the draft's kind and Save Draft keeps the figures (invoice 0.2.7); a draft request is due on the first open day after today; the Time per Person CSV adds Labor Cost, the labor Profit per Job counts (work 0.1.8).

## 0.3.41

This round's development builds, one copy each (account 0.31.2-development.282, file 0.1.7-development.25, interface 0.5.4-development.56, invoice 0.2.6-development.22, work 0.1.7-development.60 and the others). FileLink and isFileAddress come from file-web-library (platform's own file-link is gone). The feed's More menu has Add Note (task-update) for whoever may write tasks. To Invoice's Record form has Save Draft (invoice-draft-save, invoice:create) and fills in a draft's saved figures.

## 0.3.40

Refund asks to Confirm It's You and tries again; Make a Quotation links a lead to its client (found by Email, chosen or added); a refund before its payment's document is recorded queues its credit note; lists refresh after actions; notes, feed and item labels load; payments, configuration and client invoices show names; referrers start at Your Referrals; on phones the areas live in the site's menu; titles once; a stored file's Open link never prefetches.

## 0.3.39

Jobs take their client's address (and Change Address on the job, typed addresses joining the client); screens' times reach operations as text; every refusal the libraries give has words in English and Portuguese, and the schedule, job and quotation actions show them; the workshop sees a job's Summary without the client; Set Code and Remove Code on a job before acceptance, and a coupon field on a sent quotation; a job's notes with Add Note on the job and item pages; Add Approval shows the approval at once; offered slots start after the company's closures (scheduling.closures); task types named for the workshop; a step's wait said once; files on the client's approval page; work-web-library and stock-web-library development builds.

## 0.3.38

The workshop (assigned-task:write) adds notes to the open jobs and their tasks it sees (job-note-add, task-update scoped by openJob).

## 0.3.37

Pins account-web-library 0.31.0, and the new work-, payment- and referral-web-library builds (Add Item fields at full width; file links that never prefetch); one copy of every shared library; the payment request card's pending look needs no cast.

## 0.3.36

A job's task strip wraps onto more rows on a desktop, so no task is cut off at the card's right edge; on a phone it still scrolls sideways in its own box.

## 0.3.35

Every page's response ends: no fallback waits on a promise that never settles (feed, schedule, stock, finance, referrals, a job's pages, payment requests). A job's payments, invoices and visits, the schedule's calendar, the feed's work types and materials read what their operations really answer. A job's page and a client's job page list their own sections in the side menu, without the Jobs heading over a job. A document's file link never prefetches.

## 0.3.34

Payments and Finance on a records-only company: payments record through the API and the provider's webhook (invoice-web-library 0.2.4-development.16), each document planned waits in To Invoice with a Record action (the document made elsewhere, invoice-record with draftInvoiceId) and staff hear once (invoice-queued); an invoice that fails tells staff once, not at every retry. Record Payment asks for the payer on Finance and the job (payment-web-library 0.1.5-development.19), Oldest Open First works. Staff can set a referral code as a coupon, and referral-code-check no longer needs arrival. SAF-T refusals are explained, the export month defaults to the current one, files read a fresh address when opened, and the 50-files limit holds when two uploads complete at once. A caller without price:read no longer gets margins (marginBasisPoints is nulled with the prices).

## 0.3.33

Send freezes quotations under the company's current terms in the client's language (or refuses in words), so clients can accept them; the client's quotation never links its terms to nowhere and shows the real refusal; To Schedule's visits without an appointment get Offer Slots and Set Time; a visit with times offered waits in the client's To Do; readHomeDestination sends a signed-in account from the home to its area (Your Work for a client not linked yet); refusals in words on the client's visit choice; the quotation PDF says Subtotal.

## 0.3.32

Reports has its area: the menu's Reports (report:read) and ReportPage with REPORT_SECTIONS: Profit per Job (each job's price, materials, labor, profit and margin) and Exports (a month's time per person, payments and documents, and the jobs' profit, as CSV files). A priced CSV export is now refused to an account without price:read, as its prices can't be hidden in the file; month-option and file-download are shared with Finance's exports.

## 0.3.31

The client's job page ends its response when the job isn't the visitor's (signed out, another account's, missing): its sections' reads settle at once with empty values the gate never shows, where they used to wait forever and keep the streamed page loading.

## 0.3.30

Client uploads on the client's job page: a Files section (`WorkFileSection`, read by `readWorkFiles`) with the job's, its pieces' and approvals' files, and Add Files, which opens the form only when pressed (what the files are for, file-web-library's `FileDrop` uploading straight to the storage through `file-upload-create`/`-complete` with the client's `own-work` Access, a progress bar and a notification per file, refusals explained); a stored file shows at once. No Remove or Staff Only for clients.

## 0.3.29

`llms.txt` names each module once, grouped (setup and API, tests, the flow, operations, files, screens), instead of one long line with repeated runs; a test keeps it so.

## 0.3.28

The welcome page is centered by flex in the whole width it is given, so a site's reset (`* { margin: 0 }`) no longer leaves it in the left half (Luis Pires Decor's platform at 1440 px); visual tests at 1440, 1280 and 320 px under such a reset.

## 0.3.27

Uploads follow the plan's Files section (`PLATFORM_UPLOAD_LIMITS`) instead of file-web-library's defaults: images up to 25 MiB and 12,000 px a side, PDFs up to 20 MiB, at most 50 files per thing (`file-limit`), checked when an upload starts and again when it completes. SVG is refused for every thing, items and tasks included.

## 0.3.26

interface-web-library 0.5.3: one copy.

## 0.3.25

The client's Payments section on one job says it lists this job's payments (both languages).

## 0.3.24

Client uploads: a client may upload files to their own jobs, their items and approvals (`own-work:write`, `ownWorkUpload`, checked when starting and completing; never a task nor another client's; never kept from them), the bytes passing file-web-library's `checkUpload` at completion like every upload.

## 0.3.23

`report-invoice-export`: the documents (invoices, invoice-receipts, receipts and credit notes, every state) dated in a span as a CSV file, newest first, with Finance's Download Documents columns in the language asked for, formula cells kept as text (`report:read`, priced).

## 0.3.22

A new item's usual materials: accepting a quotation or applying a change order puts each new item's item type materials whose SKU the catalogue has on the item's first task (taken from stock, the item's quantity); `copyItemTypeMaterials`.

## 0.3.21

The job screens read the job's own lists: the staff job page and the client's /work/<jobId> page take job-payment-request-list and job-invoice-list instead of the client's lists (staff payments kept to the job's requests), and show Visits (job-appointment-list, writeVisitEntries, on the company's clock: timeZone) and, for staff, Referral (job-referral-read: the code, how it arrived, its commission). WorkEntry's href is optional; JobInvoiceSection takes only the job's invoices.

## 0.3.20

The feed draws each task's materials under it (FeedView's renderMaterials, MaterialLocation): readFeedMaterials reads task-material-list once per job of the feed, all at once, and a job the person may not read whole by each of its feed tasks (assigned-task:read); FeedBoard takes them as materials.

## 0.3.19

The welcome page's points take the interface's text color, so they read at WCAG AA on its raised cards whatever color the page around sets (dark text on black cards before); a contrast test measures each point in every look.

## 0.3.18

A refund lowers the referred job's commission to what stayed (`adjustJobCommission`, run by the flow on `refund-succeeded`), pending or already earned; `readJobCommissionBase` (the net less the refunds' net share) is shared with `updateJobCommission`. referral-web-library 0.1.3 (`commission-adjust`, staff's `referral:write`).

## 0.3.17

`item-order-status-list`: the materials bought from suppliers for each of a job's items, to order, ordered, arrived or canceled, with no cost or supplier, for staff, the workshop's open jobs and the job's client.

## 0.3.16

Referral operations: `job-referral-set` (a code on a job before acceptance: the client's coupon or link on their own work, staff's by hand; its discount added and an open quotation sent again as a new version; priced), `job-referral-delete` and `referral-code-request` (Ask for a Code: a lead for staff, or a code at once with `referral.selfService`).

## 0.3.15

File operations: `file-upload-create`, `file-upload-complete`, `file-list`, `file-read`, `file-delete` and `file-visibility-set` on a job, item, task, approval, supplier order, client, invoice or commission payout, by the thing's own Action; the workshop's open jobs and assigned tasks; a client's own work, never a staff-only file. file-web-library 0.1.4's development build.

## 0.3.14

Who calls and what screens name, through the registry: `staff-own-read` (the caller's own staff member, with its work types: Start Timer), `task-type-list` (task types with their words in a locale, for staff and clients), `appointment-client-list` (a client's visits across their jobs: `own-work` narrowed to their Party, or any client's for `appointment:read`), and `task-list` for a client's own job (`ownJob()`).

## 0.3.13

The Clients, Leads and Configuration screens: `ClientListPage`, `ClientPage`, `LeadPage` (Make a Quotation makes the client and a draft job) and `ConfigurationPage` (staff work types, and Account links for `staff-access:write`); staff edits marked `configuration_edited`; a way that only needs a fresh Authentication counts as the account's on screens.

## 0.3.12

Scheduling visits through the registry: `task-visit-list` (Schedule's To Schedule: the open visit tasks of open jobs, titled "<task type> · <job number>" in the reader's language, with the client, the day it can be done and the standing appointment) and `task-appointment-create` (a visit task's appointment through `appointment-create`, at the job's address unless another is given, once while it stands), from the new `visit-operation`; `isOpenJob` is exported from `platform-scope`.

## 0.3.8

Materials through the registry: `task-material-list`, `task-material-add` and `task-material-remove` (a task's, an item's or a job's materials with their state and place, `readTaskMaterials`, which the feed's blockers read too), `item-reservation-list` and `item-reservation-create`, `item-supplier-line-list` (priced), and the item types' usual materials stored (migration `0009-item-type-material`, `writeItemTypeMaterials` on preparing) and read (`item-type-material-list`). `assignedTask()` refuses an input naming no task.

## 0.3.7

The Referrals screens: `ReferralPage` (Codes, Commissions, Payouts) and `YourReferralPage` (a referrer's own codes, links, totals, commissions and payouts, with Ask for a Code), composing referral-web-library's screens. The visual harness draws monospaced text in its own font too, so pictures match on every machine.

## 0.3.6

Emails carry their legal documents: `payment-received` its invoice-receipt's PDF and `refund-sent` its credit note's (`payment-document-read`, `Fatura-Recibo FR 2027-14.pdf`). The outbox issues the draft invoices an email attaches before sending it (`message-document-issue`), and a reader waits for a document still being made (`message-wait`'s `MessageWait`, retried hourly; on the last attempt the email goes without it; `PlatformMessage` gains `attempt`). A refund that succeeded credits its payment's issued invoice-receipt (`refund-credit-note-plan`, migration `0008-refund-invoice`). The legal footer is one line again, as pdf-web-library 0.1.1's `PdfFooter` wraps it beside the page number, and the emails' signature carries all of it. Document words gain `invoiceReceipt` and `creditNote`.

## 0.3.5

The missing emails: `referral-code-created` (`referral-code-email-read`) and `commission-paid` (a payout paid, through `commission-email-read`) to the referrer; `dispute-opened` (to the Roles recording payments) and `lead-created` (to those with `lead:write`) to staff; `lead-follow-up` planned by `lead-follow-up-add` through the reminder engine for when the follow-up comes due (its subject is now the follow-up, and it may be turned off). `invoice-failed` now reaches the Roles making invoices (`invoice:create`: the Action has no write). The optional emails (`PLATFORM_OPTIONAL_EMAILS`) are registered by `preparePlatform` as Communications by Email (`registerPlatformCommunications`), so clients can turn them off.

## 0.3.4

Narrow layouts fixed at their source: interface-web-library 0.5.2-development.50 and every domain library's build on it (one interface copy). The feed-board's Card override and the LabelSheet wrapper are gone; Put First shows only with priority:write (FeedView's onPutFirst is optional); the Stock page's fixture is a manager's again, the location page's has Move Here, the appointment page and card show the client's choice of times; LabelSheet's visual test checks a phone scrolls from the first label.

## 0.3.3

An email's link opens its one thing without signing in, through the API: `document-link-read` and `document-link-checkout-create` (`document-link-operation`), marked `link` on the operation (no access alternatives, no Access needed, still rate limited per address; the rate limit's `accountId` and `accessId` are null for them), refusing `link-missing` and `return-address-invalid`.

## 0.3.2

Reports as operations (`report-operation`, `report:read`, amounts hidden without `price:read`): `job-history-read` (every row a job's changes left, newest first, with who did it), `report-profit-read` (the net against labor at hourly cost and materials at cost) and the CSV exports `report-time-export`, `report-profit-export` and `report-ledger-export` in the language asked for; `paymentReference`; the registry's libraries get the server too.

## 0.3.1

Payments the payment library can't answer alone, as operations (`payment-link-operation`): `payment-method-read` (the methods a request's checkout offers for what it owes and its payer), `payment-invoice-list` (a payment's invoices, an invoice's payments) and `payment-uninvoiced-list` (payments no document covers yet); amounts hidden without `price:read`.

## 0.3.0

Emails sent after the commit, once: the flow's `send` (`createPlatformMessageSend()`, now without arguments, as `createPlatformReminderSend()`) writes each message to an outbox in the change's transaction (migration `0007-message`: `message`, its audience `message_client`/`message_referrer`/`message_staff`, `message_job`, `message_sent`, `message_send_failed`), and the new `deliverPlatformMessages` (`platform-message-deliver`) sends each once after it commits: `runPlatformOperation` right after each change, `linkAccountParty` after its link, and `runPlatformHourly` (its new `messages`) tries again what failed, up to `MESSAGE_ATTEMPTS` (5). A failed email no longer undoes a change, nor is a change rolled back told; staff Communications go the same way.

## 0.2.7

People operations: `party-choice-list` and `party-choice-resolve` (staff choose an account's client), `account-list` (an account by its exact Identifier or verified Email, for linking staff), `staff-role-list`, `staff-role-add` and `staff-role-remove` (the configured platform Roles, system administration only); `announceLinkedParty`; the registry's libraries take `(options, server, flow)`.

## 0.2.6

Configuration operations: `configuration-read` answers the ids of its tax rates, task types and item types (`ids`); `payment-schedule-read` and `payment-schedule-update` (staff's schedule, kept by later preparing) and `terms-version-list`; `OWNER_ROLE_CONFIGURATION` for tests with the owner's three Roles.

## 0.2.5

One job's linked things as operations: `job-payment-request-list`, `job-invoice-list` and `job-appointment-list` (staff's Action, or the job's client through `own-work`) and `job-referral-read` (`referral:read`: the code, how it arrived and its commission), from the new `job-link-operation`; the amounts hidden without `price:read`.

## 0.2.4

Preview staff: `previewStaff` (each test account's Email, work types and hourly cost) made off production by the new `seedPreviewStaff` (`preview-staff-seed`), which `seedPlatform` runs every time, so preparing and the test-data reset bring the team back; checked by `checkPlatformConfiguration`. And running counts that carry on from the company's own: `quotation.continueFrom` (`{ quotation: 53 }` makes the next quotation 54), written once by `writeNumberingStart` (`numbering-start-write`) on preparing and after a reset.

## 0.2.3

Vehicles in the configuration: `vehicles` (each by its plate, with its name), kept in step with schedule-web-library's fleet by `preparePlatform` through the new `writeVehicles` (`vehicle-configuration-write`: made, renamed or brought back; one left out deleted, or retired when an appointment booked it; staff's edits kept), checked by `checkPlatformConfiguration` and kept by a reset. Left out, the fleet is staff's alone.

## 0.2.2

- The feed's filters follow the owner's Roles: work types (the person's own by default, or Every Work Type, and a line saying which the feed shows), task type, job, client, person, urgency and Higher Priority go to `feed-read` (`operationFeedInput`, replacing `operationFeedFilter`); only the deadline and Lower Priority are narrowed in the page; never a Role. Put First is refused at once without `priority:write`.

## 0.2.1

- The screens: the jobs area opens on `open-job:read`, the scanner and stock on `stock-arrival`; receiving goods reads the shelves, the stock items (costs hidden) and the suppliers' names; the visual harness measures sideways overflow against the set width (a phone's browser widens its layout to hide it) and bundles every fixture's dependencies before the first page.
- The Finance screen: `FinancePage` (Owed, Received, To Invoice, Invoices, Refunds and Disputes, Exports with SAF-T
  and CSV) and the shared `PaymentRequestCard` (staff and client modes), composing payment- and invoice-web-library's
  screens through the registry.
- `PlatformFeed`'s `names.workTypes` and `workTypeIds` are optional in the type (`readPlatformFeed` always answers
  them), so feeds made by hand, as the screens' fixtures, still type-check.

## 0.2.0

- The owner's Roles (2026-12-21) expressible exactly: new Actions `open-job` (the jobs accepted and not yet
  complete, with their items, labels and tasks: `openJob()`, `OPEN_JOB_STATES`), `stock-arrival` (receive goods and
  read supplier orders, prices hidden), `stock-use` (a stock use one's own task needs, replacing `assigned-task:write`
  there), `staff-access` (`staff-link`, `staff-unlink`) and `platform-setting`; `task-first-put` needs
  `priority:write`; `PLATFORM_EVERY_WAY` and `everyWayBut` for an administrator's and a manager's Actions.
- Role identifiers are unique across every Application (account-web-library 0.30.0): `application.rolePrefix`, the
  Index Role `<rolePrefix>-index` (`platformIndexRole`, replacing `PLATFORM_INDEX_ROLE`) and the Ban Role
  `<rolePrefix>-ban` (`platformBanRole`); the configuration check refuses those, `index`, `ban` and repeated Roles.
- Work types: `workTypes` in the configuration, migration `0005-work-type`, `writeWorkTypes`, `work-type-list`,
  `staff-work-type-set`, `readAccountWorkTypes`. The feed is narrowed by work type (by default the person's own), and
  by assignee, minimum priority and urgency, and names its work types.

## 0.1.0

- The client's own pages: `PlatformWelcomePage` (signed out), `WorkPage` (To Do, Active Jobs, Past Jobs,
  Quotations), `WorkJobPage`, `QuotationPage`, `PaymentRequestPage`, `ApprovalPage` and `AppointmentPage`, through the
  `own-work` operations, with `WorkSignInGate` for visitors without a session.
- The Stock and Schedule areas: `StockPage` (Items, Supplier Orders with To Order, Arrivals, Warehouses and
  Locations), `LocationPage`, `WarehouseLabelPage`, `SchedulePage` (Calendar, To Schedule, Teams, Vehicles, Absences)
  and the shared `AppointmentCard` (staff and client modes), each part shown by the account's ways.
- Every email in English and Portuguese (email-web-library's layout, the company's look, its attachments: the
  quotation and terms PDFs, the payment request PDF, the visit's `.ics`), sent from `server.email` with `?link=`
  tokens (`document_link`, 60 days); `createPlatformMessageSend` implements the `send` seam and
  `createPlatformReminderSend` the reminders'. Sending a quotation renders and attaches its PDF and plans its
  follow-ups; approvals plan reminders and tell staff when answered; delivery plans the review request; staff hear of
  tasks that became ready (`task_blocked_seen`, migration `0006-task-blocked`) and of accounts matching several
  clients.
- The screens' frame: the platform's words in English and Portuguese, its areas shown by what the Access may read,
  `PlatformShell` (areas across the top, a side menu gliding to each section) and `PlatformSection` (a `Suspense` and
  a boundary each), and `PlatformScreen`, reads and changes through the registry with the session's Access; a visual
  harness with Playwright screenshots at desktop, phone and 320 px.
- Documents (pdf-web-library) in the company's look, configured by `documents` (legal details, branding, terms):
  the quotation (with its terms, version and SHA-256 on page 2 and the QR code to accept online), the payment
  request (IBAN, amounts, QR code to pay), label sheets (A4 sheets of 24 or 62 × 29 mm labels) and the workshop
  sheet, in English and Portuguese; the terms' versions recorded with their PDFs by `preparePlatform`.
- Feed and Scan: `FeedPage` (Now, Next, On Hold, Assigned to Others, filtered by work type, job, client, deadline,
  priority and person, kept in the address), `TimerBar`, `ScanPage` and `ScanResultPage`, and the shared
  `TaskCard`, `TaskStrip`, `BlockerList` and `MaterialLocation`.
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
- The one operation registry (`createPlatformRegistry`): every domain library's operations mapped to the platform's
  Actions, with scoped alternatives for a client's own work, a referrer's own referrals, the tasks a person works on
  and their own time, and parties by their roles; prices hidden without `price:read`; every list paged. It runs the
  platform's flow (`createPlatformFlow`; `runWorkChange` tells it of task, item and approval changes and of a job
  canceled, in the same transaction), writes as the caller's Application Account (`asPlatformActor`), answers the
  feed with its names (`readPlatformFeed`), and lets `assigned-task:write` record stock used by the caller's tasks.
- The API: `runPlatformOperation` (for server actions), `answerPlatformApi` and `createPlatformApiRoute` (Bearer
  Access or the session cookie, origin check, rate-limit seam), and the OpenAPI 3.1 document and `llms.txt` generated
  from the registry; `createTestPlatformServer` for tests with real accounts and Roles.
- `preparePlatform`: the platform set up in the account system (its sub-Application, Actions, Roles, preview accounts
  and the owner's Roles), then the Role links, the work's configuration, warehouses and storage locations and the
  payment schedule, keeping what staff edited and retiring what is left out but used; a development seed once.
  `resetPlatform` starts development's data again from the seed, files first.
- The Jobs screens: the job list (by stage, searched and filtered, Add Job), a job's page (summary, items, tasks,
  quotations, approvals and change orders, payments, invoices, time) and an item's page (details, price and
  discounts, tasks and what they wait for, its label), with `MoneySummary`, `ApprovalCard`, `LabelSheet`, `FileList`
  and `ImageViewer`.
- `linkAccountParty` (the client linked on sign-in: "Your Work Is Here", or a choice for staff),
  `platformExportContribution` (the platform's part of an account's download), `asPlatformActor` (writes recording
  the acting Application Account in both schemas).
- `runPlatformMaintenance` (daily) and `runPlatformHourly` (hourly, with `createPlatformReminderRules`).
- The flow across the libraries (`createPlatformHooks`, `createPlatformFlow`): acceptance makes the payment schedule's
  requests (the deposit sent), the referral's commission and the chosen optional tasks; change orders adjust the last
  request still owing and recompute the commission; paid requests plan their invoice-receipts, earn the commission
  and close jobs delivered and paid; work changes (`onWorkChanged`) send the requests due before and on delivery;
  canceled jobs (`onJobCanceled`) cancel their requests, commission, reservations and reminders; payment and
  appointment reminders are planned and canceled; every message goes through one `send(message)` seam.
- The feed's outside reads: materials, payment gates and appointments as blockers, appointment days, the workers with
  their platform Roles and absences, and `readPlatformFeed` with the names `FeedView` shows.
