import { fromUnits, toUnits } from "./marks";

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export const QUESTION_TYPES = ["mcq", "short", "long"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export type BlueprintSection = {
  title: string;
  count: number;
  marksEach: string;
  /** Empty means any type. */
  types: QuestionType[];
  /** Empty means any difficulty. */
  difficulties: Difficulty[];
  /** Exact counts for chosen topics. The remainder comes from any permitted topic. */
  topicCounts: Record<string, number>;
};

export type Blueprint = {
  targetMarks: string;
  topicIds: string[];
  /** Skip questions already used in this batch's approved papers. */
  avoidRepeats: boolean;
  sections: BlueprintSection[];
};

export const sectionUnits = (s: BlueprintSection) => s.count * toUnits(s.marksEach);
export const blueprintUnits = (b: Blueprint) => b.sections.reduce((n, s) => n + sectionUnits(s), 0);

/** Returns every contradiction in plain language. An empty list means the blueprint is usable. */
export function blueprintProblems(b: Blueprint): string[] {
  const problems: string[] = [];
  if (b.topicIds.length === 0) problems.push("Choose at least one permitted topic.");
  if (b.sections.length === 0) problems.push("Add at least one section.");
  for (const s of b.sections) {
    const planned = Object.values(s.topicCounts).reduce((n, c) => n + c, 0);
    if (planned > s.count) {
      problems.push(
        `Section ${s.title}: topic counts add to ${planned}, but the section has ${s.count} questions.`,
      );
    }
    for (const [topicId, count] of Object.entries(s.topicCounts)) {
      if (count > 0 && !b.topicIds.includes(topicId)) {
        problems.push(`Section ${s.title}: a topic count uses a topic that is not permitted.`);
      }
    }
  }
  const total = blueprintUnits(b);
  if (total !== toUnits(b.targetMarks)) {
    problems.push(
      `Sections add to ${fromUnits(total)} marks, but the test is out of ${fromUnits(toUnits(b.targetMarks))}.`,
    );
  }
  return problems;
}

export type SlotRule = {
  sectionIndex: number;
  position: number;
  marks: string;
  types: QuestionType[];
  difficulties: Difficulty[];
  topicIds: string[];
};

/** Expands a blueprint into one rule per question slot, in paper order. */
export function slotRules(b: Blueprint): SlotRule[] {
  const rules: SlotRule[] = [];
  b.sections.forEach((s, sectionIndex) => {
    const topics: string[][] = [];
    for (const id of b.topicIds) {
      for (let i = 0; i < (s.topicCounts[id] ?? 0); i++) topics.push([id]);
    }
    while (topics.length < s.count) topics.push(b.topicIds);
    for (const topicIds of topics.slice(0, s.count)) {
      rules.push({
        sectionIndex,
        position: rules.length + 1,
        marks: s.marksEach,
        types: s.types,
        difficulties: s.difficulties,
        topicIds,
      });
    }
  });
  return rules;
}
