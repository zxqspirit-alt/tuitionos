# TuitionOS

A working demo for tuition teachers in Gujarat: build a question bank, set a paper from a blueprint, print the paper and its answer key, enter marks, see which topics need practice, and make a revision worksheet.

This is the P0 slice of `docs/04_TuitionOS_Playbook.md`. It runs on your own computer with fictional data only.

![Test editor](docs/screens/editor.jpg)

## Start the demo

You need [Node.js 22 or newer](https://nodejs.org). You do not need to install a database.

```
git clone https://github.com/zxqspirit-alt/tuitionos.git
cd tuitionos
npm install
npm run demo
```

**On Windows PowerShell**, you may see "running scripts is disabled on this system". Type `npm.cmd` in place of `npm`. You do not need to change any Windows setting:

```
npm.cmd install
npm.cmd run demo
```

Open <http://localhost:3000>. The first start creates `.env` with a random secret, adds the demo data and builds the app, which takes about a minute. Press Ctrl+C to stop.

If another program uses port 3000, the demo picks the next free port and prints the address to open. If TuitionOS is already running, it says so instead of starting twice.

| Login                    | Role                                                    |
| ------------------------ | ------------------------------------------------------- |
| `owner@maple.example`    | Owner: everything, including settings                   |
| `teacher@maple.example`  | Teacher of Class 9 A                                    |
| `reviewer@maple.example` | Reviewer: approves questions, sees papers, never marks  |
| `teacher2@maple.example` | Teacher of Class 9 B                                    |
| `owner@banyan.example`   | Owner of a second institute, to show that data is apart |

The password for all of them is `demo-only-2026`. It protects nothing real, so never reuse it.

`npm run demo:reset` puts the demo data back. Stop the app first. It refuses to run if the database holds a login that the demo did not create.

Follow [the walkthrough](docs/DEMO_WALKTHROUGH.md) for a ten-minute tour.

## Screens

| Address                      | What it is for                                                            |
| ---------------------------- | ------------------------------------------------------------------------- |
| `/today`                     | What needs attention: empty slots, missing marks, questions to review     |
| `/bank`, `/bank/new`         | Search, write, review, revise and archive questions                       |
| `/tests`, `/tests/new`       | Blueprint with exact totals and an availability check; reusable templates |
| `/tests/:id/editor`          | Swap or move questions, override with a reason, approve                   |
| `/tests/:id/preview`         | The paper page by page, its answer key, both PDFs, new revision           |
| `/results/:testId`           | Marks for each question; missing, absent and zero are kept apart          |
| `/results/:testId/insights`  | Marks by topic, with your own threshold for suggesting practice           |
| `/revision`, `/revision/new` | Practice worksheets and separate answer sheets                            |
| `/settings`                  | Institute, subjects, batches, codes, roles, export, deletion, activity    |

## How it protects the work

- Only approved questions go into a paper. A paper keeps the exact version it was made with.
- An approved paper or worksheet cannot change. A change makes a new revision.
- Marks are added as whole hundredths, so half marks are exact. A blank is never counted as zero.
- The institute and role come from the signed-in session. A record outside your access answers "not found".
- Students exist only as codes. Settings can delete one code with its marks, or all marks past the retention period.
- Topic results describe marks in one test. They do not rank students or explain a student.

## Checks

```
npm run format:check
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run test:e2e
npm run build
```

- `test:integration` uses the built-in database. Set `TEST_DATABASE_URL` to run the same tests on a PostgreSQL server; each run makes and removes its own database there.
- `test:e2e` starts its own copy on port 3100 with its own data. Run `npx playwright install chromium` once, or set `PLAYWRIGHT_CHANNEL=chrome` to use installed Chrome.

The latest results are in [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

## Settings file

`.env.example` explains each value. `.env` is created for you and is never committed.

## Documents

- [Demo walkthrough](docs/DEMO_WALKTHROUGH.md)
- [Test report, known limitations and issue list](docs/TEST_REPORT.md)
- [Pilot comparison sheet](docs/PILOT_METRICS.md)
- [Deployment notes](docs/DEPLOYMENT.md), which are separate from the demo; nothing deploys by itself
- [Implementation plan and schema](IMPLEMENTATION_PLAN.md)

Fonts: STIX Two Text and Public Sans, both under the SIL Open Font License.
