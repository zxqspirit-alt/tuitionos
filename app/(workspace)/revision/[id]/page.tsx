import type { Metadata } from "next";
import Link from "next/link";
import { PaperHead, PaperQuestion } from "@/components/product/paper";
import { ReviseButton } from "@/components/product/revise-button";
import { Rich } from "@/components/product/rich";
import { WorksheetBuilder } from "@/components/product/worksheet-builder";
import { WorksheetActions } from "@/components/product/worksheet-actions";
import { StateTag } from "@/components/ui/bits";
import { pageViewer } from "@/lib/auth/context";
import { formatMarks } from "@/lib/domain/marks";
import { formatTime } from "@/lib/i18n/format";
import { worksheetDocument } from "@/lib/pdf/build";
import { firstValues, load, pageId, type SearchParams } from "@/lib/server-page";
import { catalogue } from "@/lib/services/shared";
import { getWorksheet } from "@/lib/services/worksheets";

export const metadata: Metadata = { title: "Worksheet" };

export default async function WorksheetPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  const { ctx } = await pageViewer("revision.use");
  const id = pageId((await params).id);
  const { view } = await firstValues(searchParams);
  const detail = await load(() => getWorksheet(ctx, id));
  const { worksheet, questions, revisions, batch } = detail;
  const [{ batches, topics }, document] = await Promise.all([
    catalogue(ctx),
    worksheetDocument(ctx, detail),
  ]);
  const approved = worksheet.state === "approved";
  const editing = !approved && view === "edit";
  const answers = view === "answers";
  return (
    <main className="page">
      <div className="head">
        <div>
          <Link href="/revision">Revision worksheets</Link>
          <h1>{worksheet.title}</h1>
          <p>
            {batch.label}, revision {worksheet.revision}, {questions.length}{" "}
            {questions.length === 1 ? "question" : "questions"} <StateTag state={worksheet.state} />
          </p>
          {approved && (
            <p className="small">
              Approved by {detail.approver}, {formatTime(worksheet.approvedAt!)}
            </p>
          )}
        </div>
        <div className="actions">
          {approved ? (
            <>
              {revisions[0]!.id === id && (
                <ReviseButton
                  url={`/api/worksheets/${id}/revisions`}
                  goTo="/revision/{id}?view=edit"
                />
              )}
              <a className="btn" href={`/api/worksheets/${id}/answers.pdf`} target="_blank">
                Answer sheet PDF
              </a>
              <a className="btn primary" href={`/api/worksheets/${id}/pdf`} target="_blank">
                Worksheet PDF
              </a>
            </>
          ) : (
            <WorksheetActions
              id={id}
              questions={questions.length}
              marks={document.totalMarks}
              editing={editing}
            />
          )}
        </div>
      </div>
      <nav className="tabs" aria-label="Worksheet view">
        <Link href={`/revision/${id}`} aria-current={!editing && !answers ? "page" : undefined}>
          Worksheet
        </Link>
        <Link href={`/revision/${id}?view=answers`} aria-current={answers ? "page" : undefined}>
          Answer sheet
        </Link>
        {!approved && (
          <Link href={`/revision/${id}?view=edit`} aria-current={editing ? "page" : undefined}>
            Edit
          </Link>
        )}
        {revisions
          .filter((r) => r.id !== id)
          .map((r) => (
            <Link key={r.id} href={`/revision/${r.id}`}>
              See revision {r.revision}
            </Link>
          ))}
      </nav>
      {editing ? (
        <WorksheetBuilder
          id={id}
          batches={batches}
          topics={topics}
          initial={{
            batchId: worksheet.batchId,
            title: worksheet.title,
            instructions: worksheet.instructions,
            topicIds: worksheet.topicIds,
            versionIds: questions.map((q) => q.version.id),
          }}
        />
      ) : (
        <article className="paper" aria-label={answers ? "Answer sheet" : "Worksheet"}>
          <PaperHead
            organization={document.organization}
            title={answers ? `${document.title}: Answer key` : document.title}
            lines={[document.subtitle, document.facts.join(" | ")]}
          />
          {!answers && document.instructions && <Rich>{document.instructions}</Rich>}
          {questions.map((q) => (
            <PaperQuestion
              key={q.version.id}
              number={`${q.position}.`}
              marks={formatMarks(q.version.marks)}
              q={q.version}
              show={answers ? "key" : "question"}
            />
          ))}
          <div className="paper-foot">
            <span>{document.footer}</span>
          </div>
        </article>
      )}
    </main>
  );
}
