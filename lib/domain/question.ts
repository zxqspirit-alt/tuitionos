import type { QuestionType } from "./blueprint";
import { fromUnits, toUnits } from "./marks";

export type RubricStep = { step: string; marks: string };
export type QuestionContent = {
  type: QuestionType;
  options: string[];
  correctOption: number | null;
  answer: string;
  marks: string;
  rubric: RubricStep[];
};

const normal = (text: string) => text.replace(/\s+/g, "").toLowerCase();

/** Rules a question must meet before review. Keys are form field names. */
export function questionProblems(q: QuestionContent): Record<string, string> {
  const problems: Record<string, string> = {};
  if (toUnits(q.marks) === 0) problems.marks = "Marks must be more than 0.";
  if (q.type === "mcq") {
    if (q.options.length < 2) problems.options = "Add at least two options.";
    else if (q.options.some((o) => !o.trim()))
      problems.options = "Fill in or remove empty options.";
    else if (new Set(q.options.map(normal)).size !== q.options.length)
      problems.options = "Two options are the same.";
    if (q.correctOption === null || !q.options[q.correctOption])
      problems.correctOption = "Mark one option as correct.";
  } else if (!q.answer.trim()) problems.answer = "Add the approved answer.";
  if (q.rubric.length > 0) {
    if (q.rubric.some((r) => !r.step.trim())) problems.rubric = "Describe every marking step.";
    else {
      const sum = q.rubric.reduce((n, r) => n + toUnits(r.marks), 0);
      if (sum !== toUnits(q.marks))
        problems.rubric = `Marking steps add to ${fromUnits(sum)}, but the question is worth ${fromUnits(toUnits(q.marks))}.`;
    }
  } else if (q.type === "long") problems.rubric = "Long answers need marking steps.";
  return problems;
}
