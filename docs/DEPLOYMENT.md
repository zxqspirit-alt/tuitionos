# Deployment notes

The project has not been deployed, and nothing in it deploys automatically. The demo listens only on your own computer. Do not put this version on the internet with real student information.

## Needed before a real launch

1. An experienced teacher checks the questions, answers, mark totals and the right to use each source.
2. An authorised adult arranges a privacy review, including consent, retention, deletion and a contact for complaints.
3. **First owner account.** Accounts come only from the demo data today. A safe way to create the first owner, invite staff and reset a password must be built.
4. **Off-computer storage and backups.** Diagrams are stored in the local `DATA_DIR` folder. A server needs private object storage or a persistent disk, plus tested backups of both files and database.
5. Monitoring for errors, a plan for rolling back a release, and a security review.

## Settings for a server

| Setting              | Value                                                                             |
| -------------------- | --------------------------------------------------------------------------------- |
| `DEMO_MODE`          | `false`. This hides the demo logins and turns off demo data and reset.            |
| `APP_URL`            | The exact public address, starting with `https://`. Secure cookies then turn on.  |
| `DATABASE_URL`       | A PostgreSQL 16 server. The embedded database is for one process on one computer. |
| `BETTER_AUTH_SECRET` | A new random value of 32 or more characters, kept in the host's secret store.     |
| `DATA_DIR`           | A private folder on a persistent disk.                                            |

Build with `npm ci && npm run build`, run `npm run db:migrate` once for each release, then `npm run start`. The web server in front must pass the original `Host` header, because writes from any other site are refused.

Use a separate database and secret for a test site, with fictional data only.
