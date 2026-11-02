# Acadex

_Academic Peer Review_

[![CI](https://github.com/Lisky-pixel/Academic-Peer-Review/actions/workflows/ci.yml/badge.svg)](https://github.com/Lisky-pixel/Academic-Peer-Review/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma_7-336791?logo=postgresql&logoColor=white)

Peer review for academic conferences. An organiser requests a conference and
pays its invoice; once it is approved they share a private signup link. The
people who join through it submit papers, and when the call closes each paper
is given to two of the other participants to review, never to its own author.
Reviewers give feedback, a score of 3, 2 or 1 and a justification; the
organiser decides, and every author reads their reviews anonymously.

![The organiser's view of a paper, with three reviews and the decision panel](docs/screenshots/organiser-decision.png)

## Features

**For organisers**

- Sign up from the home page and request a conference with its dates and the
  papers expected. An invoice for the matching package is emailed at once;
  an administrator marks it paid and approves the conference.
- A private signup link per conference, to copy and share, and to replace if
  it leaks. Only people who join through it can submit.
- A dashboard per conference that updates live: papers by stage, participants,
  review progress, and reports by topic, discipline and type.
- Matching when the call closes, or on demand. A **Notify reviewers** button
  emails everyone with reviews waiting; pressing it again sends a reminder.
- An email as each review comes in. Reviews side by side, with scores,
  feedback and justifications; accept or reject with a message to the authors.
- Every paper and every review as an Excel workbook or a CSV file.

**For participants**

- Join through the organiser's link, then submit: title, authors, institution,
  topic, discipline, paper type, abstract and the full paper (PDF or Word).
- Edit until review starts; follow the paper's progress.
- Review other participants' papers: feedback for the authors, a score
  (3 = fully accept, 2 = partially accept, 1 = reject), a brief justification,
  and optionally a marked-up copy. Decline, or declare a conflict of interest,
  and the paper goes to someone else at once.
- Read every review of their own paper once the organiser has decided.

**Throughout**

- Matching keeps workloads even, prefers reviewers in the paper's discipline
  and from other institutions, and never gives anyone their own paper.
- Reviewers are anonymous to authors in the interface, in emails and inside
  downloaded files; conferences can also hide authors from reviewers.
- A contact page for enquiries, and help for every role.
- Light and dark themes, built for phones as well as laptops, and checked for
  accessibility (WCAG 2.1 AA) on every page.

<table>
  <tr>
    <td><img src="docs/screenshots/organiser-conference.png" alt="A conference dashboard with papers by stage"></td>
    <td><img src="docs/screenshots/reviewer.png" alt="A reviewer's view of a paper, with the author hidden"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/submitter-dark.png" alt="An author reading their decision and reviews, in the dark theme"></td>
    <td><img src="docs/screenshots/home.png" alt="The landing page"></td>
  </tr>
</table>

## How it works

```
Organiser requests a conference ──▶ invoice paid ──▶ administrator approves
                                                             │
          participants join through the private link and submit papers
                                                             │
     call closes ──▶ each paper goes to two other participants (never its author)
                                                             │
     organiser presses "Notify reviewers" ──▶ feedback, score 3/2/1, justification
                                                             │
Author reads every review ◀── organiser accepts or rejects ◀── email per review
```

To put it on the internet, follow [docs/DEPLOY.md](docs/DEPLOY.md).

## Stack

| Layer    | Development                                | Production    |
| -------- | ------------------------------------------ | ------------- |
| App      | Next.js 16 (App Router), TypeScript        | same, Vercel  |
| UI       | Tailwind 4, shadcn/ui, lucide icons        | same          |
| Database | Postgres 17 (Docker), Prisma 7             | Neon          |
| Storage  | MinIO (S3 API)                             | Cloudflare R2 |
| Email    | Mailpit (catches everything)               | Resend        |
| Auth     | Own sessions (argon2id + httpOnly cookies) | same          |

Storage and email sit behind interfaces (`lib/storage`, `lib/email`), so the only
difference between the two columns is environment variables.

## Getting started

Requires Node 20+, pnpm, and Docker Desktop.

```bash
pnpm install
cp .env.example .env.local     # the defaults already target the Docker stack
pnpm docker:up                 # Postgres + MinIO + Mailpit
pnpm db:reset                  # migrate + seed
pnpm dev
```

| Service        | URL                                                        |
| -------------- | ---------------------------------------------------------- |
| App            | http://localhost:3000                                      |
| Mailpit inbox  | http://localhost:8025                                      |
| MinIO console  | http://localhost:9001 (`reviewflow` / `reviewflow-secret`) |
| Email previews | http://localhost:3000/dev/emails                           |
| Prisma Studio  | `pnpm db:studio`                                           |

No email leaves your machine in development; Mailpit catches all of it.

Seeded accounts, all with the password `Password123!`, at `@apr.local`:

| Role          | Email                                      |
| ------------- | ------------------------------------------ |
| Administrator | `admin@apr.local`                          |
| Organiser     | `organiser@apr.local`                      |
| Participant   | `participant1@` … `participant8@apr.local` |

The seed creates a conference under review (participants 1–6) with papers at
every stage — being reviewed, ready for a decision, accepted and rejected — a
conference still taking papers (participants 6–8), and a request waiting for
the administrator, with its invoice unpaid.

**Restart `pnpm dev` after any database migration.** The running server caches
the database client and will fail on new columns until restarted.

## Commands

```bash
pnpm dev                 # development server
pnpm build               # production build
pnpm typecheck           # TypeScript
pnpm lint                # ESLint
pnpm format              # Prettier

pnpm test                # unit and database tests (Vitest)
pnpm test:e2e            # browser tests (Playwright); needs the stack up and seeded

pnpm db:migrate          # create and apply a migration in development
pnpm db:deploy           # apply migrations (production)
pnpm db:seed             # disciplines, development accounts and demo conferences
pnpm db:seed:reference   # disciplines only; safe for production
pnpm db:seed:demo        # demo conferences on a live site (needs DEMO_PASSWORD)
pnpm db:reset            # drop, migrate, seed
pnpm admin:create --email you@example.com --name "Your Name"
                         # the first administrator of a fresh deployment
```

The first run of the browser tests needs `pnpm exec playwright install chromium`.

## How it is put together

```
app/                 pages, route handlers and server actions, by role
  (auth)/            sign in, organiser sign-up, joining by link, reset, invite, verify
  (user)/            a participant's papers
  (reviewer)/        a participant's reviews
  (organiser)/       conference requests, papers, participants, reports, export, invoices
  (admin)/           approvals, billing, conferences, people, email, activity
  (account)/         profile, shared by every role
  contact/           the enquiry form
  help/              questions and answers
  api/cron/          the daily job
lib/
  auth/              sessions, passwords, guards, invites, registration
  workflow/          the paper state machine
  participants/      private links and who has joined
  matching/          choosing reviewers among participants, notifying them
  billing/           packages, invoices, payments, approval
  submissions/ reviews/ conferences/    one folder per side
  dto/               what each audience is allowed to see
  files/             upload validation and metadata scrubbing
  storage/ email/    providers, behind interfaces
  notifications/     in-app and email notices, and all their wording
  maintenance/       matching after the call closes, reminders, clean-up
proxy.ts             route protection and the Content Security Policy
prisma/              schema, migrations, seed
e2e/                 browser tests
```

### The state machine

A paper's status is changed in exactly one place: `transition()` in
[lib/workflow/state-machine.ts](lib/workflow/state-machine.ts). In one database
transaction it checks the move is legal for that person, updates the status,
writes the activity log, and queues notifications. The table of legal moves is
[lib/workflow/transitions.ts](lib/workflow/transitions.ts).

| From                              | Event            | To                    | Who                              |
| --------------------------------- | ---------------- | --------------------- | -------------------------------- |
| `DRAFT`                           | submit           | `SUBMITTED`           | author                           |
| `SUBMITTED`                       | start review     | `UNDER_REVIEW`        | system or organiser, on matching |
| `UNDER_REVIEW`                    | complete reviews | `REVIEWS_COMPLETE`    | the last reviewer, or system     |
| `REVIEWS_COMPLETE`                | reopen reviews   | `UNDER_REVIEW`        | organiser adds a reviewer        |
| `UNDER_REVIEW`/`REVIEWS_COMPLETE` | accept / reject  | `ACCEPTED`/`REJECTED` | organiser                        |
| `DRAFT`/`SUBMITTED`               | withdraw         | `WITHDRAWN`           | author (organiser at any time)   |

Authors see a simpler stage ([lib/submissions/stage.ts](lib/submissions/stage.ts)):
"reviews complete" still reads as "under review" until the decision.

### Anonymity

Three independent layers, so that one failing does not leak an identity.

1. **What each audience can be given** is fixed by types in `lib/dto/`. The
   author-facing shapes have no field that could hold a reviewer's name;
   reviews are labelled "Reviewer 1, 2".
2. **File bytes.** [lib/files/scrub.ts](lib/files/scrub.ts) removes names from
   Word and PDF metadata: document properties, the author of every tracked
   change, comment and annotation. Papers are scrubbed on upload, marked-up
   copies before anyone sees them.
3. **Messages.** All notification wording is in
   [lib/notifications/messages.ts](lib/notifications/messages.ts). The functions
   that write to authors take only a reference and a title.

Whether reviewers see the authors is the conference's double-blind setting,
resolved only in `toReviewerPaperDTO()`.

### Security

- Sessions are random tokens in an httpOnly, SameSite=Lax cookie; only their
  SHA-256 is stored. Passwords are argon2id.
- Every protected page and action starts with a guard from
  [lib/auth/guards.ts](lib/auth/guards.ts) that checks the database.
- [proxy.ts](proxy.ts) sets a Content Security Policy with a per-request nonce;
  other security headers are in [next.config.ts](next.config.ts).
- Cross-site request forgery: mutations are server actions, which Next.js only
  accepts when the request's origin matches the site, and the session cookie is
  not sent on cross-site POSTs.
- Uploads go straight to storage through short-lived signed URLs, and are
  checked by their real bytes before being recorded.
- Sign-in, registration and reset are rate limited, and answer the same way
  whether or not an email is registered.

## Testing

`pnpm test` runs the unit tests and the database tests (`*.db.test.ts`), which
use the real Postgres and MinIO from Docker and skip, with a warning, if those
are not running. They clean up the accounts they create.

`lib/workflow/flow.db.test.ts` runs a paper through the whole journey against
the real database: joining by link, submitting, matching among participants,
notifying reviewers, a conflict of interest, reviews on the 3-point scale, the
decision, and the anonymous reviews. `pnpm test:e2e` checks
accessibility in both themes and the Content Security Policy on every page.

Working notes for whoever, or whatever, picks the code up next are in
[CLAUDE.md](CLAUDE.md).

## License

Proprietary. All rights reserved.
