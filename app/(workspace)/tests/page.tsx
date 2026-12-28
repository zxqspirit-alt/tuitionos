import type { Metadata } from "next";
import Link from "next/link";
import { Pager, StateTag } from "@/components/ui/bits";
import { pageViewer } from "@/lib/auth/context";
import { can } from "@/lib/auth/permissions";
import { formatMarks } from "@/lib/domain/marks";
import { formatDate } from "@/lib/i18n/format";
import { firstValues, type SearchParams } from "@/lib/server-page";
import { catalogue } from "@/lib/services/shared";
import { listTests } from "@/lib/services/tests";
import { listQuery } from "@/lib/validation/schemas";

export const metadata: Metadata = { title: "Tests" };

export default async function TestsPage({ searchParams }: { searchParams: SearchParams }) {
  const { ctx } = await pageViewer("tests.read");
  const values = await firstValues(searchParams);
  const filter = listQuery.parse(values);
  const [{ items, page, pages }, { batches }] = await Promise.all([
    listTests(ctx, filter),
    catalogue(ctx),
  ]);
  const { page: _page, ...query } = values;
  const filtered = !!(filter.state || filter.batchId);
  const canWrite = can(ctx.role, "tests.write");
  return (
    <main className="page">
      <div className="head">
        <div>
          <h1>Tests</h1>
          <p>Drafts can change. Approved papers are locked, and a change makes a new revision.</p>
        </div>
      </div>
      <form className="filters" action="/tests" key={JSON.stringify(query)}>
        <div className="field">
          <label htmlFor="batchId">Class batch</label>
          <select id="batchId" name="batchId" defaultValue={filter.batchId ?? ""}>
            <option value="">All batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="state">Status</label>
          <select id="state" name="state" defaultValue={filter.state ?? ""}>
            <option value="">Any</option>
            <option value="draft">Draft</option>
            <option value="approved">Approved</option>
          </select>
        </div>
        <button className="btn">Show</button>
      </form>
      {items.length === 0 ? (
        <div className="empty">
          <h2>{filtered ? "No tests match" : "No tests yet"}</h2>
          {canWrite && (
            <Link className="btn" href="/tests/new">
              Create test
            </Link>
          )}
        </div>
      ) : (
        <div className="scroll">
          <table className="cards">
            <thead>
              <tr>
                <th className="margin">Marks</th>
                <th>Test</th>
                <th>Class batch</th>
                <th>Date</th>
                <th>Revision</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((x) => (
                <tr key={x.id}>
                  <td className="margin">{formatMarks(x.totalMarks)}</td>
                  <td>
                    <Link
                      className="strong"
                      href={
                        x.state === "draft" && canWrite
                          ? `/tests/${x.id}/editor`
                          : `/tests/${x.id}/preview`
                      }
                    >
                      {x.title}
                    </Link>
                    <div className="muted small">{x.durationMinutes} minutes</div>
                  </td>
                  <td className="meta">{x.batch}</td>
                  <td className="meta nowrap">{formatDate(x.testDate)}</td>
                  <td className="meta">Revision {x.revision}</td>
                  <td>
                    <StateTag state={x.state} />
                    {x.empty > 0 && (
                      <div className="small warn">
                        {x.empty} empty {x.empty === 1 ? "slot" : "slots"}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pages={pages} query={query} />
    </main>
  );
}
