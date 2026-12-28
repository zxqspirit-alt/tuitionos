import type { Metadata } from "next";
import Link from "next/link";
import { Pager, StateTag } from "@/components/ui/bits";
import { pageViewer } from "@/lib/auth/context";
import { formatDate } from "@/lib/i18n/format";
import { firstValues, type SearchParams } from "@/lib/server-page";
import { listWorksheets } from "@/lib/services/worksheets";
import { listQuery } from "@/lib/validation/schemas";

export const metadata: Metadata = { title: "Revision" };

export default async function RevisionPage({ searchParams }: { searchParams: SearchParams }) {
  const { ctx } = await pageViewer("revision.use");
  const { page: wanted } = listQuery.parse(await firstValues(searchParams));
  const { items, page, pages } = await listWorksheets(ctx, wanted);
  return (
    <main className="page">
      <div className="head">
        <div>
          <h1>Revision worksheets</h1>
          <p>Practice made from your approved questions, with a separate answer sheet.</p>
        </div>
        <Link className="btn" href="/revision/new">
          Create worksheet
        </Link>
      </div>
      {items.length === 0 ? (
        <div className="empty">
          <h2>No worksheets yet</h2>
          <p className="muted">
            Start from a test&apos;s topic results, or choose topics yourself.
          </p>
        </div>
      ) : (
        <div>
          {items.map((w) => (
            <div className="margin-row" key={w.id}>
              <span className="figure">{w.questions}</span>
              <div>
                <Link className="strong" href={`/revision/${w.id}`}>
                  {w.title}
                </Link>
                <div className="muted">
                  {w.questions} {w.questions === 1 ? "question" : "questions"}, {w.batch}, revision{" "}
                  {w.revision}, {formatDate(w.createdAt)}
                </div>
              </div>
              <StateTag state={w.state} />
            </div>
          ))}
        </div>
      )}
      <Pager page={page} pages={pages} />
    </main>
  );
}
