import Link from "next/link";
import type { ReactNode } from "react";
import { formatDate } from "@/lib/i18n/format";
import type { Results } from "@/lib/services/results";

export function ResultsHead({
  results,
  active,
  children,
}: {
  results: Results;
  active: "marks" | "topics";
  children: ReactNode;
}) {
  const { revision, batch, approved, test, sheet } = results;
  const query = `?revisionId=${revision.id}`;
  const base = `/results/${test.id}`;
  return (
    <>
      <div className="head">
        <div>
          <Link href="/results">Results</Link>
          <h1>{revision.title}</h1>
          <p>
            {batch.label}, {formatDate(revision.testDate)}, revision {revision.revision}{" "}
            <span className={`tag ${sheet?.state === "verified" ? "blue" : "amber"}`}>
              {sheet?.state === "verified" ? "Verified" : "Not verified"}
            </span>
          </p>
        </div>
        <div className="actions">{children}</div>
      </div>
      <nav className="tabs" aria-label="Results">
        <Link href={base + query} aria-current={active === "marks" ? "page" : undefined}>
          Marks
        </Link>
        <Link
          href={`${base}/insights${query}`}
          aria-current={active === "topics" ? "page" : undefined}
        >
          Topics
        </Link>
        {approved
          .filter((r) => r.id !== revision.id)
          .map((r) => (
            <Link key={r.id} href={`${base}?revisionId=${r.id}`}>
              Marks for revision {r.revision}
            </Link>
          ))}
      </nav>
    </>
  );
}

export function NoApprovedPaper({ testId }: { testId: string }) {
  return (
    <main className="page">
      <h1>This paper is not approved yet</h1>
      <p>Marks belong to an approved paper, so that the questions cannot change afterwards.</p>
      <div>
        <Link className="btn" href={`/tests/${testId}/preview`}>
          Open the paper
        </Link>
      </div>
    </main>
  );
}
