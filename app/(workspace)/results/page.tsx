import type { Metadata } from "next";
import Link from "next/link";
import { Pager } from "@/components/ui/bits";
import { pageViewer } from "@/lib/auth/context";
import { formatMarks } from "@/lib/domain/marks";
import { formatDate } from "@/lib/i18n/format";
import { firstValues, type SearchParams } from "@/lib/server-page";
import { listTests } from "@/lib/services/tests";
import { listQuery } from "@/lib/validation/schemas";

export const metadata: Metadata = { title: "Results" };

export default async function ResultsPage({ searchParams }: { searchParams: SearchParams }) {
  const { ctx } = await pageViewer("results.use");
  const { page: wanted } = listQuery.parse(await firstValues(searchParams));
  const { items, page, pages } = await listTests(ctx, { page: wanted, hasApproved: true });
  return (
    <main className="page">
      <div className="head">
        <div>
          <h1>Results</h1>
          <p>Marks can be entered once a paper is approved.</p>
        </div>
      </div>
      {items.length === 0 ? (
        <div className="empty">
          <h2>No approved papers yet</h2>
          <Link className="btn" href="/tests">
            Go to Tests
          </Link>
        </div>
      ) : (
        <div>
          {items.map((x) => (
            <div className="margin-row" key={x.id}>
              <span className="figure">{formatMarks(x.totalMarks)}</span>
              <div>
                <Link className="strong" href={`/results/${x.id}`}>
                  {x.title}
                </Link>
                <div className="muted">
                  {x.batch}, {formatDate(x.testDate)}
                </div>
              </div>
              <span className={`tag ${x.sheet === "verified" ? "blue" : x.sheet ? "amber" : ""}`}>
                {x.sheet === "verified" ? "Verified" : x.sheet ? "Not verified" : "No marks yet"}
              </span>
            </div>
          ))}
        </div>
      )}
      <Pager page={page} pages={pages} />
    </main>
  );
}
