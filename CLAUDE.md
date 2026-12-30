@AGENTS.md

# Acadex (Academic Peer Review) — working context

Peer review for academic conferences, branded **Acadex** with "Academic Peer
Review" as its subtitle (formerly "ReviewFlow"). Repository:
github.com/Lisky-pixel/acadex. Local database user, password and bucket are
still called `reviewflow`, as are the Docker volumes: renaming them would
mean recreating the local data. The owner's market is the academic conference sector in
emerging markets, part of the wider conference and events (MICE) industry.
Competitors named by the owner: EventsAir, Four Waves. Peer review comes
first; registration, tickets and programmes are not in scope.

The flow (owner's brief after the first demo, Nov 2026): only conference
organisers sign up from the home page. An organiser requests a conference,
pays its invoice outside the platform, and an administrator approves it. The
approved conference has a **private signup link**; only people who join
through it can submit, and those participants are also the reviewers. When
the call closes (or the organiser clicks "Match reviewers now"), each paper
goes to two other participants, never its own author. The organiser presses
**Notify reviewers** to email them (again for a reminder). Reviewers write
feedback, score 3 = fully accept, 2 = partially accept, 1 = reject, justify
the score, and may upload a marked-up copy. The organiser is emailed per
review, decides, and the author reads every review with reviewers anonymous.
There is no tie-breaker.

## Status

Built and verified locally (November 2026): the Acadex rework above, on top
of the conference rebuild, organiser self-signup and invoices. Unit and
database tests (`lib/workflow/flow.db.test.ts` is the whole journey), the
accessibility suite, lint and a production build all pass. Live on Vercel
with Resend; the new migration applies itself on deploy.

Not built yet: online payment for organiser packages (an administrator marks
invoices paid, which emails a receipt), a browser test of the full flow, and
admin management of the disciplines list (it is seeded).

## How it fits together

- **Roles** (`Role`): `USER` is a participant (submits and reviews in the
  conferences they joined); `REVIEWER` is a legacy role from the global
  reviewer pool, treated like `USER`; `ORGANISER` runs the conferences they
  are attached to (`ConferenceOrganiser`); `ADMIN` runs the platform and acts
  as organiser of any conference. Homes: `/dashboard`, `/reviewer`,
  `/organiser`, `/admin` (`HOME_PATH`). A new area must also go in
  `proxy.ts`'s protected list.
- **Signup** (`lib/auth/registration.ts`): `/register` is for organisers
  only. Participants sign up at `/join/[token]` (`accountType:
"participant"` with the token); without a valid token nothing is created.
  A signed-in participant joins another conference with the Join button on
  the same page (one account can be in several conferences). Administrators
  exist only by invitation; organisers can also be invited. `/register` must
  still answer the same way whether or not the address is taken.
- **Participants** (`lib/participants`): `ConferenceParticipant` rows.
  `Conference.joinToken` is set on approval (`newJoinToken()`), works until
  the call closes, and can be replaced by the organiser
  (`replaceJoinToken`); people who joined stay joined. Only participants can
  create papers in a conference (`createDraft` → `not_participant`).
- **Conferences** (`lib/conferences`): created by administrators at
  `/admin/conferences`. Settings: dates (call opens/closes, reviews due),
  reviewers per paper (1–3), papers per reviewer (2–5), double-blind or not,
  full paper or abstract only, topics, package name and paper limit.
  Organiser pages are `/organiser/conferences/[id]` (signup link, review
  phase with Notify reviewers, tabs for papers, participants, review progress
  and reports; Excel or `?format=csv` export, built by `lib/conferences/xlsx.ts`) and `.../papers/[paperId]` (reviews, add/remove
  reviewer, decision). `requireOrganiserOf()` guards them.
- **Conference requests and billing** (`lib/billing`, owner's choice of
  "option 2", Oct 2026; yearly plans, Nov 2026; in Rwandan francs since Dec 2026): an organiser requests a
  conference at `/organiser/conferences/new` and chooses a plan
  (`lib/billing/pricing.ts`, the one place prices live: Starter RWF 0 for 15
  submissions, Essentials RWF 150,000 for 50, Advanced RWF 350,000 for 150, each
  per year for one conference; Pro is custom, arranged on a call, and its
  conference is created by an administrator). The plan sets
  `Conference.packageName` and `submissionLimit`. It is stored `PENDING`
  (`Conference.status`); Starter has no invoice and goes straight to the
  administrators. For a paid plan an invoice in RWF for the year is
  issued and emailed at once with the administrator's payment instructions
  (an `AppSetting`, edited at `/admin/billing`). They pay outside the
  platform; an administrator marks the invoice paid (records a `Payment`,
  emails a receipt) and approves, which makes the conference `ACTIVE`, or
  declines with a reason (the invoice is voided). Only `ACTIVE` conferences
  take papers, appear to submitters or are matched. Invoices print cleanly
  (`/organiser/invoices/[id]`, print styles in `globals.css`). Online payment
  would replace only the "mark paid" step. The public `/pricing` page lists
  only what Acadex does today (owner: never list unbuilt features); every
  plan gets the whole review workflow, and plans differ only by submissions
  and support. Nothing in the app is gated by plan except the paper limit.
- **Papers** (`lib/submissions`): fields are title, authors, contact email,
  institution, topic (conference list or Other), type (Quantitative,
  Qualitative, Conceptual, Literature review, no descriptions), abstract, file.
  The discipline list was dropped from the form (owner, Dec 2026); older papers
  keep theirs, it is still a matching preference when present, and pages hide
  it when absent. Editable while `DRAFT` or `SUBMITTED`; locked
  once reviewers have it. Uploaded files (PDF/DOCX only) are scrubbed of names
  in their metadata, labelled "Author", before being stored.
- **Matching** (`lib/matching`): candidates are the conference's
  participants with a paper in play. Rules are pure functions in
  `select.ts`: never the author, never anyone already asked, never over the
  workload limit; then least busy first, then people whose own paper still
  needs reviewers (this keeps loads exactly even), then same discipline, then
  another institution, random ties. Discipline and institution are
  preferences, not rules. Every assigning transaction holds a per-conference
  advisory lock. Matching is silent: `Assignment.notifiedAt` stays null until
  `notifyReviewers()` (the organiser's button) emails each reviewer once with
  their count; after that (`Conference.reviewersNotifiedAt` set), new
  assignments are emailed at once. Reminders only go to notified
  assignments. `settleReviews()` marks reviews complete when all are in.
- **Reviews** (`lib/reviews`): score 1–3 (`SCORE_LABEL` in
  `select.ts`), `justification` and `comments` (the feedback); all three are
  required to send. Accept or decline (a conflict of interest is a decline
  with a flag); declining finds a replacement at once. Each sent review
  emails the organisers (`toOrganiser.reviewSubmitted`) until the last one,
  which sends "reviews complete" instead. A sent review cannot be changed.
  Marked-up copies are scrubbed, labelled "Reviewer".
- **Decisions**: organisers decide from `UNDER_REVIEW` or `REVIEWS_COMPLETE`;
  open assignments are cancelled. Submitters see every review only after a
  decision (`findOwnReviews`), as "Reviewer 1, 2, 3".
- **Daily job** (`lib/maintenance`, `/api/cron/maintenance`): matches
  conferences whose call has closed, sends reminders 7, 3 and 1 days before a
  review is due (`Assignment.remindersSent`), tells organisers about overdue
  reviews, retries email, cleans up.
- **Email**: workflow notices go through the outbox (`queueNotices`); wording
  is all in `lib/notifications/messages.ts`. Addresses ending `.invalid` are
  never sent through Resend: the demo accounts use them.
- **Email diagnostics** (`/admin/email`): every email with its status and the
  provider's error, plain-language advice for common Resend errors, and a test
  send. Account emails are sent after the response, so a failure shows only
  here and in the Vercel logs. `lib/env.ts` strips quotes pasted around
  `EMAIL_FROM`, `APP_URL` and `RESEND_API_KEY`, and a trailing slash from
  `APP_URL`.
- CI (`.github/workflows/ci.yml`) runs typecheck, lint, format and every
  test against a Postgres service on each push to `main`.
- **Public pages**: `/pricing`, `/about` (story, mission, vision; no team
  section yet), `/help` (questions only) and `/contact`, the enquiry form
  (topic, organisation, conference, papers expected), emailed to every
  administrator (`lib/support.ts`), rate limited per address.
  The contact page also shows the office phone, email and Kigali address
  (`OFFICE` in `app/contact/page.tsx`; opening hours Monday to Friday,
  9:00 AM to 5:00 PM CAT).
  `/contact?topic=call` is "Book a call", which every call-to-action uses:
  the owner wants conversations with organisers. All use
  `SiteHeader`/`SiteFooter` (`components/site-chrome.tsx`).
- **Site menu** (owner, Dec 2026): Home | About us | Pricing | Contact us,
  in that order (`SITE_LINKS`, `components/site-links.ts`). Below `lg` the
  links fold into a three-bar menu (`components/site-nav.tsx`, Radix
  dropdown) that also holds Sign in and Get started.
- **`/` redirects to `/about`** (owner, Dec 2026: visitors land on About),
  a temporary redirect in `next.config.ts`, so it can be undone without
  browsers caching it. The product page is at `/home`.
- **Home page** (`/home`): organiser-only, and no photographs: the owner tried them
  (Dec 2026) and asked for a premium design without. The centrepiece is
  `ManuscriptVisual` (`components/home-visuals.tsx`), a paper being marked by
  two anonymous reviewers; below it, large serif headings, hairline rules and
  one full-width ink band for the video. `LiveFigures` under the hero buttons
  shows platform figures (`lib/stats.ts`, each only once it is ≥ 10);
  `ExampleConferenceCard` is labelled as an example. A "Demo Video" section plays `public/demo/acadex-demo.mp4` (poster and captions beside
  it), with "Book a call with us today" next to it. The video is made in the
  separate `acadex-video` project (`node edit/web.mjs` writes these files).
- **About page photographs**: `assets/photos`, both supplied by the owner,
  shown through `components/photo.tsx` (`next/image`). The layout (alternating
  photo and text rows) follows Fourwaves, as asked.
- **Password boxes** have an eye (`components/password-input.tsx`). `Field`
  uses it for any `type="password"`, so every form gets it. Its button is
  called "Show password", so tests must find the box with
  `getByLabel("Password", { exact: true })`.
- **Seed**: `pnpm db:seed` (dev: disciplines, accounts, two demo conferences
  driven through the real workflow), `pnpm db:seed:reference` (disciplines
  only), `pnpm db:seed:demo` (demo data on a live site; needs `DEMO_PASSWORD`;
  accounts are `<key>@demo.invalid`). The demo: a conference under review
  (participants 1–6), one taking papers (participants 6–8), and a pending
  request with an unpaid invoice. To try the seed without touching the dev
  database, create a scratch database in the same container and point
  `DATABASE_URL` at it for `db:deploy` and `db:seed` (environment variables
  win over `.env.local`).

## Still true from the original build

- `proxy.ts` checks only that a session cookie exists and sets a per-request
  CSP nonce; the guards in `lib/auth/guards.ts` are the enforcement. Every
  mutation is a server action; do not add state-changing GET handlers.
- Document bytes never pass through the app: the browser PUTs to a signed
  URL, then the server checks size and magic bytes (`lib/files/validate.ts`)
  and scrubs (`lib/files/scrub.ts`, fails closed). Downloads redirect to a
  signed, attachment-only URL.
- **Production needs a CORS rule on the R2 bucket** allowing `GET`, `PUT`
  and `HEAD` from the app origin with the `Content-Type` header.
- Known limits: scrubbing removes names from metadata, not names typed into
  the text; the schedule is daily (Vercel free plan); the bell does not update
  live; prepared-but-unconfirmed uploads leave orphan objects.
- `e2e/accessibility.spec.ts` runs axe over every page in both themes and
  fails on any CSP violation. Run it after any colour or markup change.
  On a cold dev server pages compile as they are opened, so add
  `--timeout 180000` or the organiser and administrator tests time out.

## Two rules that must not be broken

1. **Never assign `Submission.status` directly.** Every transition goes through
   `lib/workflow/state-machine.ts`, which validates legality, checks the actor's
   role, writes the activity log, and queues notifications in one transaction.

2. **Never return a Prisma entity to a page or route.** Map it through
   `lib/dto/` first. `toUserPaperDTO()` and `toUserReviewDTOs()` have no reviewer field in their return
   _type_, which is what makes an anonymity leak a compile error rather than a
   production incident. Reviewer identity must also stay out of user-facing
   emails and out of downloaded file bytes (`lib/files/scrub.ts`).

## Decisions already made — do not relitigate

| Area             | Decision                                                                                                                                                                                |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Architecture     | Next.js full-stack, App Router; route handlers + server actions are the backend                                                                                                         |
| Database         | Neon (prod) / Docker Postgres (dev), via Prisma + `@prisma/adapter-pg`                                                                                                                  |
| Storage          | Cloudflare R2 (prod) / MinIO (dev), behind `lib/storage`                                                                                                                                |
| Email            | Resend on a verified domain (prod) / Mailpit (dev), behind `lib/email`                                                                                                                  |
| Auth             | Hand-rolled DB sessions: argon2id, httpOnly cookies, own guards. No Auth.js, no Clerk                                                                                                   |
| Accounts         | Submitters, reviewers and organisers sign up themselves (owner's decisions, Oct 2026); organisers' conferences stay pending until an admin approves them. Admins only by invitation     |
| Anonymity        | Reviewers are always anonymous to submitters. Authors are hidden from reviewers when the conference is double-blind (`Conference.doubleBlind`), resolved only in `toReviewerPaperDTO()` |
| Document viewing | In-browser preview (PDF.js for PDF, Mammoth for .docx) plus download                                                                                                                    |
| Purpose          | A real tool for real use — reliability over feature count                                                                                                                               |

## Environment facts that cost time to discover

- **Prisma's `latest` dist-tag is a release candidate** (`8.0.0-rc.x`). Stable 7
  is on the `prev` tag. Both CLI and client are pinned to `7.10.0` — keep them
  pinned and matched.
- **Prisma 7 uses `prisma7.config.ts`**, not `prisma.config.ts`. It loads
  `.env.local` then `.env` so the CLI and Next cannot diverge. `prisma init`
  also installs agent skill docs and symlinks them between `.agents/`,
  `.claude/` and `.windsurf/` — `.agents/` is the real store, so deleting it
  breaks the others.
- **MinIO is no longer publicly pullable**: `docker.io/minio/minio` 404s and
  quay.io needs auth. Dev uses the pinned, archived `bitnamilegacy/minio`, which
  auto-creates the bucket via `MINIO_DEFAULT_BUCKETS`. Swapping to
  `localstack/localstack` is this compose file plus two env vars.
- **`@node-rs/argon2` exports `Algorithm` as an ambient const enum**, which
  `isolatedModules` forbids. The algorithm is left at the library default and
  pinned by assertion in `password.test.ts` instead.
- **pnpm is installed at user level** (`npm i -g pnpm`), because `corepack
enable` needs admin to write into `Program Files`.
- **If Docker fails with `vpnkit-bridge handshake failed` or "Docker Desktop is
  unable to start"**, the fix is `wsl --shutdown` then relaunch Docker Desktop.
  Note it terminates every WSL distro, including Ubuntu.
- **Middleware is `proxy.ts` in Next 16**, with a default export named `proxy`.
- **Tests that import `lib/env` or `lib/db` need `// @vitest-environment node`**
  as their first line: `lib/env.ts` refuses to load when `window` exists, and
  the default test environment is jsdom. `*.db.test.ts` files run against the
  real Postgres and skip (with a warning) when it is unreachable.
- **`pnpm test:e2e` needs the stack up and seeded.** Each test sends its own
  `x-forwarded-for` so the per-address rate limits stay on without one run
  starving the next. If a limit ever does stick, `DELETE FROM "RateLimit"`.
- **Restart `pnpm dev` after any migration.** The Prisma client is cached on
  `globalThis` across hot reloads, so a running server keeps the old schema
  and fails with "Unknown field" on the new columns.
- **A test run that fails in clean-up leaves accounts behind**, including
  active administrators, and every submission then emails all of them. If the
  dev database feels slow or mail lags, look for `@apr-test.invalid`
  users. They are removed automatically once an hour old.
- **Test files run one at a time** (`fileParallelism: false`), about 45s in
  all. In parallel, one file's cleanup deleted an admin while another file's
  submission was notifying every admin. `cleanUpTestUsers()` still removes
  only the accounts its own file created (plus debris over an hour old).
  Always make test accounts with `testEmail()`, and delete them with
  `purgeUsers()`, which removes their submissions in dependency order.
- **A `<fieldset>` will not shrink below its content** unless it has
  `min-w-0`; this caused sideways scrolling on phones. Same for grids: use
  `grid-cols-[minmax(0,1fr)]` as the base.
- **Never put an apostrophe or a regex backslash in a Bash heredoc or
  `node -e` string** in this environment: apostrophes break the shell quoting
  and `/` loses its backslash. Use the Write/Edit tools for such text.
- The network on this machine drops mid-pull; retry loops around
  `docker compose pull` are worth it.

## Conventions

- UUIDv7 primary keys; Prisma default naming (PascalCase tables, camelCase columns).
- Records are kept, not deleted: `onDelete: Restrict` for facts, `Cascade` only
  for derived rows. `Assignment` is a history table, not a column.
- "At most one active row" is enforced by the database using a nullable marker:
  `isActive` is `true` or `NULL`, never `false`, because Postgres unique indexes
  ignore NULLs. See `Assignment.isActive` and `ReviewTemplate.isActive`.
- Emails are normalised to lowercase in application code, not via `citext`.

## Design

Minimal and modern: generous whitespace, few borders, no decoration that does
not carry meaning. Every page is "glass": crisp, nearly solid cards over a
faint blue backdrop. The owner found the first, blurrier version too hazy
(Dec 2026): keep the blur small and the backdrop faint. The theme is "Ink and Cobalt", defined as tokens in
`app/globals.css`.

- Navy ink (`primary`) for buttons and the header; a brighter blue (`mark`)
  for links, highlights, icons and the brand underline — not a button colour.
  The owner tried a red accent and rejected it as clashing; keep accents blue.
- shadcn's `accent` is a neutral hover background, not the brand accent.
- Headings use the serif via `font-heading` (Newsreader); everything else is
  Geist. `success` and `warning` are the status colours.
- `bg-panel` / `text-panel-foreground` is the solid ink surface used for the
  app header and the brand side of the auth pages; `panel-mark` is the blue
  that reads on it.
- Every colour token is `light-dark(light, dark)`. With no choice made the
  theme follows the operating system; `ThemeToggle` sets `.light` / `.dark`
  on `<html>` and a cookie, which the root layout reads so the first response
  is already correct. There is deliberately no inline theme script (React 19
  warns on script tags in the tree). Check both themes when changing colours.
- `glass` (a utility in `globals.css`) is the surface for large cards on
  every page. `<Backdrop />` (`components/backdrop.tsx`) is the fixed backdrop behind them (deliberately still: anything moving under frosted glass is re-blurred every frame, and drifting pools made pages sluggish); its parent needs `relative isolate`. It is rendered by
  `RoleArea`, the landing page, the auth layout and `not-found`. Add
  `glass-strong` where text scrolls underneath (the landing header). Small
  inner cards and reading surfaces (document previews)
  stay solid `bg-card`. Both fall back to solid when the visitor prefers
  reduced transparency. The light-theme `mark` blue and `muted-foreground` grey were darkened so tinted pills and grey text keep 4.5:1 over the blue backdrop. The light-theme `success` green was darkened to keep
  4.5:1 on a tinted pill; re-run the accessibility tests if it changes.
- **Write `backdrop-filter` only, never `-webkit-backdrop-filter` beside it.**
  With both written by hand the build kept only the prefixed line, which
  Chrome ignores, so the glass silently did not blur. The compiler adds the
  prefix itself.
- Motion, all in `globals.css` and all switched off under
  `prefers-reduced-motion`: `page-enter` (content eases in), `reveal`
  (sections fade up as they scroll in; scroll-driven CSS, so browsers without
  it just show the content), `password-eye`, `manuscript-*` (the hero), and `data-glow` (a light that
  follows the pointer across a card, driven by the single listener in
  `components/pointer-glow.tsx`, mounted in the root layout). Buttons lift on
  hover and press in on click.
- Changing theme is animated: `ThemeToggle` uses the View Transitions API to
  spread the new theme as a circle from the switch. Without the API, or with
  reduced motion, it changes instantly.
- The wordmark (`components/brand.tsx`) is "Acadex" with a small
  (9px) uppercase "Academic Peer Review" to its right after an upright blue
  rule (owner, Dec 2026); on phones it drops beneath, after a flat rule.
- Signed-in pages render inside `RoleArea` (`components/role-area.tsx`); its
  links come from `components/nav.ts`.
- Pictures of the product are drawn in markup (`components/home-visuals.tsx`),
  not screenshots.
- Icons are `lucide-react`.

## Profiles

`/profile` (all roles): name, bio, picture, change password. Code in
`lib/profile/`. The reviewer details and CV section was removed with the
global reviewer pool; `ReviewerProfile` and its library code remain.

- Pictures are stored on the `User` row, not in object storage: the browser
  resizes them to 256px, and they must be served through an access check.
  `app/avatar/[userId]/route.ts` serves a picture **only to its owner or an
  admin**. This is an anonymity control — never render another person's
  avatar on an author-facing page, and never loosen that route.
- `bio` is for administrators only.
- Email cannot be changed yet (it would need re-verification).

## Dev accounts

All seeded accounts use `Password123!`, at `@apr.local`: `admin`,
`organiser`, `participant1`…`participant8` (institutions differ). Re-seed
from scratch with `pnpm db:reset` then `pnpm db:seed`; Prisma asks for
explicit consent before resetting. A database seeded before the Acadex rework
still has the old `reviewer1`… and `user1`… accounts and none of the
participant demo; the seed leaves existing demo conferences alone.
