# Test report

Run on 28 December 2026 on Linux with Node.js 22, Chrome and PostgreSQL 16. No test was skipped.

| Check                                    | Result                                                      |
| ---------------------------------------- | ----------------------------------------------------------- |
| Formatter, linter, type check            | Pass, no warnings                                           |
| Unit tests                               | 20 of 20                                                    |
| Workflow tests on the built-in database  | 14 of 14                                                    |
| The same tests on a PostgreSQL 16 server | 14 of 14                                                    |
| Browser tests                            | 24 of 24: 5 sign-ins, 8 access, 7 workflow, 4 screen checks |
| Production build                         | Pass                                                        |

What the browser tests cover:

- **Workflow:** write and approve a question, blueprint, 40-mark paper, swap, approve, both PDFs, marks with a blank and an absence, verify, reopen, topics, worksheet, new revision.
- **Access:** record addresses are called directly as a signed-out visitor, another institute's owner, another teacher, a reviewer and a teacher. Each is refused without details of the record. Also: writes from another site, invalid files, closed registration, and access that ends at once when a person is deactivated.
- **Screens:** 23 screens at 1440, 768 and 390 pixels wide, with an automatic WCAG 2.2 AA scan, a check for text that runs off the page, and a check for browser errors.

Not tested: Safari and Firefox, a printed page from a real printer, screen readers used by a person, many users at once, and Windows or macOS.

## Not built, and why

The playbook puts these after P0 and asks for approval first:

- AI drafts, CSV import of marks, individual student reports, duplicate detection
- Gujarati and Hindi. The PDF font has no Gujarati letters, and a translation needs a fluent reviewer. Most screen text is written in the screens, not in one language file, so it must be moved out first.
- Payments, messages to parents, live student data and deployment

## Known limitations

| #   | Limitation                                                                  | What to do now                                       |
| --- | --------------------------------------------------------------------------- | ---------------------------------------------------- |
| 1   | An experienced teacher has not reviewed the 44 demo questions               | Have them checked before showing them as good papers |
| 2   | New staff logins cannot be added in the app, and there is no password reset | Use the demo logins                                  |
| 3   | A swapped question must have the same marks as the slot                     | Make a new test with a different blueprint           |
| 4   | Symbols such as √ and ∠ must be typed as maths, for example `$\sqrt{3}$`    | The form says so when a character cannot be printed  |
| 5   | One diagram for each question, PNG or JPEG up to 1 MB                       | Combine drawings into one image                      |
| 6   | `npm audit` lists 4 moderate notices in a development tool (Drizzle Kit)    | It is not part of the running app; update when fixed |
| 7   | The marks table scrolls sideways on a phone                                 | Use a tablet or computer to enter a whole class      |
