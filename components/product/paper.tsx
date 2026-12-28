import type { ReactNode } from "react";
import type { QuestionType } from "@/lib/domain/blueprint";
import { formatMarks } from "@/lib/domain/marks";
import type { RubricStep } from "@/lib/domain/question";
import { plainText } from "@/lib/domain/richtext";
import { Rich } from "./rich";

export type PaperQuestionData = {
  type: QuestionType;
  prompt: string;
  options: string[];
  correctOption: number | null;
  answer: string;
  solution: string;
  rubric: RubricStep[];
  diagramId: string | null;
  diagramAlt: string;
};
const LETTERS = "ABCDEF";
const plainLength = (o: string) => plainText(o).replace(/\\[a-z]+|[${}\\^_]/g, "").length;

export function Answer({ q }: { q: PaperQuestionData }) {
  return (
    <div className="answer">
      <div>
        <strong>Answer: </strong>
        {q.type === "mcq" ? (
          q.correctOption === null || !q.options[q.correctOption] ? (
            "not marked yet"
          ) : (
            <>
              ({LETTERS[q.correctOption]}) <Rich>{q.options[q.correctOption]!}</Rich>
            </>
          )
        ) : q.answer ? (
          <Rich>{q.answer}</Rich>
        ) : (
          "not written yet"
        )}
      </div>
      {q.solution && (
        <div>
          <Rich>{q.solution}</Rich>
        </div>
      )}
      {q.rubric.length > 0 && (
        <table className="steps">
          <caption className="visually-hidden">Marking steps</caption>
          <tbody>
            {q.rubric.map((r, i) => (
              <tr key={i}>
                <td>
                  <Rich>{r.step}</Rich>
                </td>
                <td>{/^\d+(\.\d+)?$/.test(r.marks) ? formatMarks(r.marks) : r.marks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** One numbered question, laid out like the printed paper. */
export function PaperQuestion({
  number,
  marks,
  q,
  show,
  children,
}: {
  number: ReactNode;
  marks: string;
  q: PaperQuestionData;
  show: "question" | "key" | "both";
  children?: ReactNode;
}) {
  return (
    <div className="q">
      <strong>{number}</strong>
      <div>
        {show !== "key" && (
          <>
            <Rich>{q.prompt}</Rich>
            {q.diagramId && (
              // Private images need the session cookie, so the image optimiser cannot fetch them.
              // eslint-disable-next-line @next/next/no-img-element
              <img className="diagram" src={`/api/assets/${q.diagramId}`} alt={q.diagramAlt} />
            )}
            {q.type === "mcq" && (
              <div
                className={`options ${q.options.some((o) => plainLength(o) > 16) ? "long" : ""}`}
              >
                {q.options.map((o, i) => (
                  <span key={i}>
                    ({LETTERS[i]}) <Rich>{o}</Rich>
                  </span>
                ))}
              </div>
            )}
          </>
        )}
        {show !== "question" && <Answer q={q} />}
        {children}
      </div>
      <span>[{marks}]</span>
    </div>
  );
}

export function PaperHead({
  organization,
  title,
  lines,
}: {
  organization: string;
  title: string;
  lines: string[];
}) {
  return (
    <div className="paper-head">
      <h2>{organization}</h2>
      <p>{title}</p>
      {lines.map((l) => (
        <p key={l}>{l}</p>
      ))}
    </div>
  );
}
