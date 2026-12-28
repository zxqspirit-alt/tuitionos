import { fromUnits, toUnits } from "./marks";

export type ItemStatus = "graded" | "missing" | "absent";
export type ScoredItem = {
  studentId: string;
  questionId: string;
  topicId: string;
  max: string;
  status: ItemStatus;
  earned: string | null;
};

export type StudentTotal = {
  /** `absent` means every question was marked absent. */
  state: "complete" | "incomplete" | "absent";
  earned: string;
  /** Marks available on the questions that were graded. */
  outOf: string;
  missing: number;
  absent: number;
};

export function studentTotal(items: Pick<ScoredItem, "status" | "earned" | "max">[]): StudentTotal {
  let earned = 0;
  let outOf = 0;
  let missing = 0;
  let absent = 0;
  for (const item of items) {
    if (item.status === "graded" && item.earned !== null) {
      earned += toUnits(item.earned);
      outOf += toUnits(item.max);
    } else if (item.status === "absent") absent++;
    else missing++;
  }
  const state =
    missing > 0 || items.length === 0
      ? "incomplete"
      : absent === items.length
        ? "absent"
        : "complete";
  return { state, earned: fromUnits(earned), outOf: fromUnits(outOf), missing, absent };
}

/** Fewer graded answers than this is too little to suggest anything. */
export const MIN_GRADED_ANSWERS = 5;

export type TopicSummary = {
  topicId: string;
  earned: string;
  possible: string;
  /** Null when nothing is graded. Rounded for display only. */
  percent: number | null;
  graded: number;
  missing: number;
  absent: number;
  questions: number;
  status: "suggest" | "ok" | "insufficient";
};

/** Sums graded answers only, using each question's primary topic. Missing never becomes zero. */
export function topicSummary(items: ScoredItem[], thresholdPercent: number): TopicSummary[] {
  const groups = new Map<string, ScoredItem[]>();
  for (const item of items) groups.set(item.topicId, [...(groups.get(item.topicId) ?? []), item]);
  return [...groups].map(([topicId, group]) => {
    const graded = group.filter((i) => i.status === "graded" && i.earned !== null);
    const earned = graded.reduce((n, i) => n + toUnits(i.earned!), 0);
    const possible = graded.reduce((n, i) => n + toUnits(i.max), 0);
    const status =
      graded.length < MIN_GRADED_ANSWERS || possible === 0
        ? "insufficient"
        : earned * 100 < possible * thresholdPercent
          ? "suggest"
          : "ok";
    return {
      topicId,
      earned: fromUnits(earned),
      possible: fromUnits(possible),
      percent: possible === 0 ? null : Math.round((earned * 100) / possible),
      graded: graded.length,
      missing: group.filter((i) => i.status === "missing").length,
      absent: group.filter((i) => i.status === "absent").length,
      questions: new Set(group.map((i) => i.questionId)).size,
      status,
    };
  });
}
