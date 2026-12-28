import type { Metadata } from "next";
import Link from "next/link";
import { NotesForm } from "@/components/product/notes-form";
import { NoApprovedPaper, ResultsHead } from "@/components/product/results-head";
import { pageViewer } from "@/lib/auth/context";
import { MIN_GRADED_ANSWERS } from "@/lib/domain/results";
import { t } from "@/lib/i18n/en";
import { firstValues, load, pageId, type SearchParams } from "@/lib/server-page";
import { getInsights } from "@/lib/services/results";
import { listQuery } from "@/lib/validation/schemas";

export const metadata: Metadata = { title: "Topics" };

export default async function InsightsPage({
  params,
  searchParams,
}: {
  params: Promise<{ testId: string }>;
  searchParams: SearchParams;
}) {
  const { ctx } = await pageViewer("results.use");
  const testId = pageId((await params).testId);
  const { revisionId } = listQuery.parse(await firstValues(searchParams));
  const { results, topics, threshold } = await load(() => getInsights(ctx, testId, revisionId));
  if (!results) return <NoApprovedPaper testId={testId} />;
  const missing = topics.reduce((n, x) => n + x.missing, 0);
  const absent = results.students.filter((s) => s.total.state === "absent").length;
  const suggested = topics.filter((x) => x.status === "suggest");
  const chosen = suggested.length > 0 ? suggested : topics;
  const worksheet = `/revision/new?${new URLSearchParams({
    batchId: results.batch.id,
    topicIds: chosen.map((x) => x.topicId).join(","),
  })}`;
  return (
    <main className="page">
      <ResultsHead results={results} active="topics">
        <Link className="btn primary" href={worksheet}>
          Create worksheet
        </Link>
      </ResultsHead>
      {missing > 0 ? (
        <div className="notice">
          <strong>These figures are incomplete.</strong> {missing}{" "}
          {missing === 1 ? "mark is" : "marks are"} missing and left out of the sums.
        </div>
      ) : (
        results.sheet?.state !== "verified" && (
          <div className="notice">These marks are not verified yet.</div>
        )
      )}
      {suggested.length > 0 && (
        <h2>{suggested.map((x) => x.name).join(" and ")} may need more practice</h2>
      )}
      <div className="scroll" tabIndex={0} role="region" aria-label="Topic results">
        <table style={{ minWidth: 760 }}>
          <thead>
            <tr>
              <th>Topic</th>
              <th>Marks earned (line shows your {threshold}% setting)</th>
              <th className="right">Marks</th>
              <th className="right">Marked answers</th>
              <th className="right">Missing</th>
              <th className="right">Absent</th>
              <th>Suggestion</th>
            </tr>
          </thead>
          <tbody>
            {topics.map((x) => (
              <tr key={x.topicId}>
                <th scope="row">
                  <span className="serif strong">{x.name}</span>
                  <div className="small muted">
                    {x.questions} {x.questions === 1 ? "question" : "questions"}
                  </div>
                </th>
                <td>
                  {x.percent === null ? (
                    <span className="muted">No marks yet</span>
                  ) : (
                    <div className="bar-cell">
                      <strong className="serif strong">{x.percent}%</strong>
                      <div className="bar" aria-hidden="true">
                        <span
                          className={x.status === "suggest" ? "low" : ""}
                          style={{ width: `${x.percent}%` }}
                        />
                        <i style={{ left: `${threshold}%` }} />
                      </div>
                    </div>
                  )}
                </td>
                <td className="right nowrap">
                  {x.earned} of {x.possible}
                </td>
                <td className="right">{x.graded}</td>
                <td className="right">{x.missing}</td>
                <td className="right">{x.absent}</td>
                <td>
                  <span className={`tag ${x.status === "suggest" ? "amber" : ""}`}>
                    {t.topicStatus[x.status]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted">
        Each question counts once, under its main topic.{" "}
        {absent > 0 &&
          `${absent} absent ${absent === 1 ? "student is" : "students are"} not counted. `}
        A topic needs at least {MIN_GRADED_ANSWERS} marked answers before a suggestion appears. This
        shows marks earned in one test. It does not explain why a topic was hard or describe any
        student.
      </p>
      <NotesForm
        testId={testId}
        revisionId={results.revision.id}
        lock={results.lock}
        notes={results.sheet?.notes ?? ""}
      />
    </main>
  );
}
