import type { Difficulty, QuestionType, SlotRule } from "./blueprint";
import { toUnits } from "./marks";

export type Candidate = {
  versionId: string;
  questionId: string;
  topicId: string;
  difficulty: Difficulty;
  type: QuestionType;
  marks: string;
};

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Same seed and same questions always give the same order, whatever order the input had. */
function seededOrder(candidates: Candidate[], seed: string): Candidate[] {
  return candidates
    .map((c) => ({ c, key: hash(`${seed}:${c.questionId}`) }))
    .sort((a, b) => a.key - b.key || (a.c.questionId < b.c.questionId ? -1 : 1))
    .map(({ c }) => c);
}

/** Lists which parts of a slot's rule a question breaks. */
export function ruleBreaks(
  rule: SlotRule,
  c: Candidate,
): ("marks" | "topic" | "difficulty" | "type")[] {
  const breaks: ("marks" | "topic" | "difficulty" | "type")[] = [];
  if (toUnits(rule.marks) !== toUnits(c.marks)) breaks.push("marks");
  if (!rule.topicIds.includes(c.topicId)) breaks.push("topic");
  if (rule.difficulties.length > 0 && !rule.difficulties.includes(c.difficulty))
    breaks.push("difficulty");
  if (rule.types.length > 0 && !rule.types.includes(c.type)) breaks.push("type");
  return breaks;
}

/**
 * Fills slots with distinct questions that satisfy every rule.
 *
 * A greedy pass can use up a question that only a later slot could take. This uses
 * augmenting paths (bipartite matching), so a slot stays empty only when no arrangement
 * of the approved questions could fill it.
 */
export function selectQuestions(
  rules: SlotRule[],
  candidates: Candidate[],
  seed: string,
  kept: ReadonlyMap<number, string> = new Map(),
): Map<number, Candidate> {
  const keptQuestions = new Set(kept.values());
  const seen = new Set<string>();
  const pool = seededOrder(candidates, seed).filter((c) => {
    if (keptQuestions.has(c.questionId) || seen.has(c.questionId)) return false;
    seen.add(c.questionId);
    return true;
  });
  const open = rules.filter((r) => !kept.has(r.position));
  const ruleAt = new Map(open.map((r) => [r.position, r]));
  const usedBy = new Map<string, number>();

  const place = (position: number, visited: Set<string>): boolean => {
    const rule = ruleAt.get(position)!;
    for (const c of pool) {
      if (visited.has(c.questionId) || ruleBreaks(rule, c).length > 0) continue;
      visited.add(c.questionId);
      const holder = usedBy.get(c.questionId);
      if (holder === undefined || place(holder, visited)) {
        usedBy.set(c.questionId, position);
        return true;
      }
    }
    return false;
  };
  for (const rule of open) place(rule.position, new Set());

  const byId = new Map(pool.map((c) => [c.questionId, c]));
  return new Map([...usedBy].map(([questionId, position]) => [position, byId.get(questionId)!]));
}
