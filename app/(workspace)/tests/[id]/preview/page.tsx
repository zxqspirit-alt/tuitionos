import type { Metadata } from "next";
import Link from "next/link";
import { PaperHead, PaperQuestion } from "@/components/product/paper";
import { ReviseButton } from "@/components/product/revise-button";
import { Rich } from "@/components/product/rich";
import { StateTag } from "@/components/ui/bits";
import { pageViewer } from "@/lib/auth/context";
import { can } from "@/lib/auth/permissions";
import { formatDate, formatTime } from "@/lib/i18n/format";
import { pageBreaks, paperDocument } from "@/lib/pdf/build";
import { firstValues, load, pageId, type SearchParams } from "@/lib/server-page";
import { getRevision, getTest } from "@/lib/services/tests";

export const metadata: Metadata = { title: "Paper preview" };

export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  const { ctx } = await pageViewer("tests.read");
  const id = pageId((await params).id);
  const { view, revision: wanted } = await firstValues(searchParams);
  const { revisions } = await load(() => getTest(ctx, id));
  const chosen = revisions.find((r) => String(r.revision) === wanted) ?? revisions[0]!;
  const paper = await getRevision(ctx, chosen.id);
  const { revision, slots, approver } = paper;
  const document = await paperDocument(ctx, paper);
  const key = view === "key";
  const { pageOf, pages } = await pageBreaks(ctx, document);
  const filled = slots.filter((s) => s.version);
  const approved = revision.state === "approved";
  const base = `/tests/${id}/preview?revision=${revision.revision}`;
  const canWrite = can(ctx.role, "tests.write");
  const sheets = key
    ? [filled]
    : Array.from({ length: pages }, (_, i) => filled.filter((_, k) => pageOf[k] === i + 1));

  return (
    <main className="page">
      <div className="head">
        <div>
          <Link href="/tests">Tests</Link>
          <h1>{revision.title}</h1>
          <p>
            {paper.batch.label}, {formatDate(revision.testDate)}, revision {revision.revision}{" "}
            <StateTag state={revision.state} />
          </p>
          {approved && (
            <p className="small">
              Approved by {approver}, {formatTime(revision.approvedAt!)}
            </p>
          )}
        </div>
        <div className="actions">
          {approved ? (
            <>
              {canWrite && (
                <>
                  <Link className="btn quiet" href={`/tests/new?from=${id}`}>
                    New test from this pattern
                  </Link>
                  {revisions[0]!.state === "approved" && (
                    <ReviseButton url={`/api/tests/${id}/revisions`} goTo={`/tests/${id}/editor`} />
                  )}
                </>
              )}
              {can(ctx.role, "results.use") && (
                <Link className="btn" href={`/results/${id}?revisionId=${revision.id}`}>
                  Enter marks
                </Link>
              )}
              <a
                className="btn"
                href={`/api/test-revisions/${revision.id}/key.pdf`}
                target="_blank"
              >
                Answer key PDF
              </a>
              <a
                className="btn primary"
                href={`/api/test-revisions/${revision.id}/paper.pdf`}
                target="_blank"
              >
                Question paper PDF
              </a>
            </>
          ) : (
            <>
              <a
                className="btn"
                href={`/api/test-revisions/${revision.id}/draft-paper.pdf`}
                target="_blank"
              >
                Draft PDF for checking
              </a>
              {canWrite && (
                <Link className="btn primary" href={`/tests/${id}/editor`}>
                  Back to editor
                </Link>
              )}
            </>
          )}
        </div>
      </div>
      {!approved && (
        <div className="notice">
          This is a draft. The final question paper and answer key PDFs are available after
          approval.
        </div>
      )}
      <nav className="tabs" aria-label="Preview">
        <Link href={base} aria-current={key ? undefined : "page"}>
          Question paper, {pages} {pages === 1 ? "page" : "pages"}
        </Link>
        <Link href={`${base}&view=key`} aria-current={key ? "page" : undefined}>
          Answer key
        </Link>
        {revisions.length > 1 &&
          revisions
            .filter((r) => r.id !== revision.id)
            .map((r) => (
              <Link key={r.id} href={`/tests/${id}/preview?revision=${r.revision}`}>
                See revision {r.revision}
              </Link>
            ))}
      </nav>
      {sheets.map((questions, page) => (
        <article
          className={`paper ${key ? "" : "a4"}`}
          key={page}
          aria-label={key ? "Answer key" : `Page ${page + 1}`}
        >
          {page === 0 && (
            <>
              <PaperHead
                organization={document.organization}
                title={key ? `${document.title}: Answer key` : document.title}
                lines={[document.subtitle, document.facts.join(" | ")]}
              />
              {!key && document.instructions && <Rich>{document.instructions}</Rich>}
            </>
          )}
          {questions.map((s) => {
            const i = filled.indexOf(s);
            const section = document.sections[s.sectionIndex]!;
            return (
              <div key={s.id}>
                {(i === 0 || filled[i - 1]!.sectionIndex !== s.sectionIndex) && (
                  <div className="section-head">
                    <strong>Section {section.title}</strong>
                    <span>{section.note}</span>
                  </div>
                )}
                <PaperQuestion
                  number={`${s.position}.`}
                  marks={s.maxMarks}
                  q={s.version!}
                  show={key ? "key" : "question"}
                />
              </div>
            );
          })}
          {(key || page === pages - 1) && (
            <p>
              <em>Total: {document.totalMarks} marks</em>
            </p>
          )}
          <div className="paper-foot">
            <span>{document.footer}</span>
            {!key && (
              <span>
                Page {page + 1} of {pages}
              </span>
            )}
          </div>
        </article>
      ))}
    </main>
  );
}
