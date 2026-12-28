import type { Metadata } from "next";
import Link from "next/link";
import { MarksGrid } from "@/components/product/marks-grid";
import { NoApprovedPaper, ResultsHead } from "@/components/product/results-head";
import { pageViewer } from "@/lib/auth/context";
import { formatTime } from "@/lib/i18n/format";
import { firstValues, load, pageId, type SearchParams } from "@/lib/server-page";
import { getResults } from "@/lib/services/results";
import { listQuery } from "@/lib/validation/schemas";

export const metadata: Metadata = { title: "Marks" };

export default async function MarksPage({
  params,
  searchParams,
}: {
  params: Promise<{ testId: string }>;
  searchParams: SearchParams;
}) {
  const { ctx } = await pageViewer("results.use");
  const testId = pageId((await params).testId);
  const { revisionId } = listQuery.parse(await firstValues(searchParams));
  const results = await load(() => getResults(ctx, testId, revisionId));
  if (!("slots" in results)) return <NoApprovedPaper testId={testId} />;
  const { sheet, students, slots, revision } = results;
  return (
    <main className="page full">
      <ResultsHead results={results} active="marks">
        <a className="btn" href={`/api/tests/${testId}/results.csv?revisionId=${revision.id}`}>
          Export marks (CSV)
        </a>
      </ResultsHead>
      {students.length === 0 ? (
        <div className="empty">
          <h2>This batch has no student codes</h2>
          <p>The owner can add codes in Settings.</p>
        </div>
      ) : (
        <>
          {sheet?.state === "verified" && (
            <div className="notice info">
              Verified on {formatTime(sheet.confirmedAt!)}. Reopen the marks if you need to correct
              one.
            </div>
          )}
          <MarksGrid
            key={`${revision.id}:${sheet?.lock ?? 0}`}
            testId={testId}
            revisionId={revision.id}
            lock={results.lock}
            verified={sheet?.state === "verified"}
            totalMarks={revision.totalMarks}
            questions={slots.map((s) => ({
              id: s.id,
              position: s.position,
              max: s.maxMarks,
              topic: s.topicName!,
            }))}
            students={students.map((s) => ({
              id: s.id,
              code: s.code,
              values: s.items.map((i) =>
                i.status === "graded" ? i.earned! : i.status === "absent" ? "AB" : "",
              ),
            }))}
          />
        </>
      )}
      <p className="small muted">
        To see the questions, open the{" "}
        <Link href={`/tests/${testId}/preview?revision=${revision.revision}&view=key`}>
          answer key
        </Link>
        .
      </p>
    </main>
  );
}
