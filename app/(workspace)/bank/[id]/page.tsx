import type { Metadata } from "next";
import Link from "next/link";
import { PaperQuestion } from "@/components/product/paper";
import { QuestionActions, ReviewPanel } from "@/components/product/question-actions";
import { QuestionForm } from "@/components/product/question-form";
import { StateTag } from "@/components/ui/bits";
import { pageViewer } from "@/lib/auth/context";
import { can } from "@/lib/auth/permissions";
import { formatMarks } from "@/lib/domain/marks";
import { t } from "@/lib/i18n/en";
import { formatTime } from "@/lib/i18n/format";
import { load, pageId } from "@/lib/server-page";
import { getQuestion } from "@/lib/services/questions";
import { catalogue } from "@/lib/services/shared";

export const metadata: Metadata = { title: "Question" };

export default async function QuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const { ctx } = await pageViewer("bank.read");
  const id = pageId((await params).id);
  const question = await load(() => getQuestion(ctx, id));
  const { subjects, topics } = await catalogue(ctx);
  const latest = question.versions[0]!;
  const canEdit =
    can(ctx.role, "bank.write") && (ctx.role !== "staff" || latest.createdBy === ctx.userId);
  const editing = latest.state === "draft" && canEdit && !question.archived;
  return (
    <main className="page">
      <div className="head">
        <div>
          <Link href="/bank">Question bank</Link>
          <h1>
            {editing ? "Edit question" : latest.state === "review" ? "Review question" : "Question"}
          </h1>
          <p>
            Version {latest.version}, written by {latest.author}{" "}
            <StateTag state={question.archived ? "archived" : latest.state} />
          </p>
        </div>
        <QuestionActions
          questionId={id}
          versionId={latest.id}
          state={latest.state}
          archived={question.archived}
          canRevise={can(ctx.role, "bank.write")}
          canDelete={canEdit}
          canArchive={can(ctx.role, "bank.review")}
        />
      </div>
      {latest.state === "draft" && latest.reviewNote && (
        <div className="notice">
          <strong>Returned by the reviewer:</strong> {latest.reviewNote}
        </div>
      )}
      {editing ? (
        <QuestionForm
          key={latest.id}
          subjects={subjects}
          topics={topics}
          versionId={latest.id}
          initial={{ ...latest, subjectId: question.subjectId, marks: formatMarks(latest.marks) }}
        />
      ) : (
        <div className="split">
          <div className="paper">
            <PaperQuestion number="" marks={formatMarks(latest.marks)} q={latest} show="both" />
          </div>
          <div className="stack">
            {latest.state === "review" && can(ctx.role, "bank.review") && (
              <ReviewPanel versionId={latest.id} />
            )}
            <table>
              <caption className="visually-hidden">Question details</caption>
              <tbody>
                {[
                  ["Topic", topics.find((x) => x.id === latest.topicId)?.name],
                  ["Difficulty", t.difficulty[latest.difficulty]],
                  ["Type", t.type[latest.type]],
                  ["Marks", formatMarks(latest.marks)],
                  ["Source", latest.source],
                  ["Permission", latest.sourcePermission],
                ].map(([k, v]) => (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <section className="stack tight">
        <h2>Versions</h2>
        <p className="muted">
          A paper keeps the exact version it was made with, even after a newer version is approved.
        </p>
        <div>
          {question.versions.map((v) => (
            <details className="row" key={v.id}>
              <summary>
                <strong>Version {v.version}</strong> by {v.author} <StateTag state={v.state} />{" "}
                {v.approvedAt && (
                  <span className="muted">
                    approved by {v.approver}, {formatTime(v.approvedAt)}
                  </span>
                )}
              </summary>
              <div className="serif">
                <PaperQuestion number="" marks={formatMarks(v.marks)} q={v} show="both" />
              </div>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
