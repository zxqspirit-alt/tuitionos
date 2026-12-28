import { describe, expect, it } from "vitest";
import { type Blueprint, blueprintProblems, slotRules } from "@/lib/domain/blueprint";
import { formatMarks, fromUnits, parseMarkEntry, toUnits } from "@/lib/domain/marks";
import { questionProblems } from "@/lib/domain/question";
import { type ScoredItem, studentTotal, topicSummary } from "@/lib/domain/results";
import { parseRichText } from "@/lib/domain/richtext";
import { type Candidate, ruleBreaks, selectQuestions } from "@/lib/domain/selection";

const blueprint = (part: Partial<Blueprint> = {}): Blueprint => ({
  targetMarks: "40",
  topicIds: ["n", "p", "t"],
  avoidRepeats: false,
  sections: [
    ["A", 10, "1"],
    ["B", 5, "2"],
    ["C", 4, "5"],
  ].map(([title, count, marksEach]) => ({
    title: String(title),
    count: Number(count),
    marksEach: String(marksEach),
    types: [],
    difficulties: [],
    topicCounts: {},
  })),
  ...part,
});

describe("marks", () => {
  it("adds half marks exactly", () => {
    const sum = ["0.5", "1.5", "2.5", "0.5"].reduce((n, v) => n + toUnits(v), 0);
    expect(fromUnits(sum)).toBe("5");
    expect(formatMarks("2.50")).toBe("2.5");
    expect(formatMarks("10.00")).toBe("10");
  });
  it("keeps blank, zero and absent apart", () => {
    expect(parseMarkEntry(" ", "5").entry).toEqual({ status: "missing" });
    expect(parseMarkEntry("0", "5").entry).toEqual({ status: "graded", marks: "0" });
    expect(parseMarkEntry("ab", "5").entry).toEqual({ status: "absent" });
  });
  it.each(["6", "-1", "2.25", "two", "1e1", "=1+1"])("refuses %s out of 5", (value) => {
    expect(parseMarkEntry(value, "5").error).toBeTruthy();
  });
});

describe("blueprint", () => {
  it("accepts 10 x 1, 5 x 2 and 4 x 5 for 40 marks and makes 19 slots", () => {
    expect(blueprintProblems(blueprint())).toEqual([]);
    expect(slotRules(blueprint()).map((r) => r.position)).toEqual(
      Array.from({ length: 19 }, (_, i) => i + 1),
    );
  });
  it("reports a wrong total, too many topic questions and a topic that is not permitted", () => {
    const b = blueprint({ targetMarks: "50" });
    b.sections[0]!.topicCounts = { n: 8, p: 4 };
    b.sections[1]!.topicCounts = { x: 1 };
    expect(blueprintProblems(b)).toHaveLength(3);
  });
});

describe("selection", () => {
  const candidate = (id: string, part: Partial<Candidate> = {}): Candidate => ({
    versionId: `v-${id}`,
    questionId: id,
    topicId: "n",
    difficulty: "easy",
    type: "mcq",
    marks: "1.00",
    ...part,
  });
  const rule = (position: number, topicIds: string[]) => ({
    sectionIndex: 0,
    position,
    marks: "1",
    types: [],
    difficulties: [],
    topicIds,
  });

  it("fills every slot when some arrangement can, whatever the order", () => {
    const rules = [rule(1, ["n", "p"]), rule(2, ["n"])];
    const pool = [candidate("a"), candidate("b", { topicId: "p" })];
    for (let seed = 0; seed < 50; seed++) {
      const filled = selectQuestions(rules, pool, String(seed));
      expect(filled.get(1)?.questionId).toBe("b");
      expect(filled.get(2)?.questionId).toBe("a");
    }
  });
  it("leaves a shortage empty instead of breaking a rule or repeating a question", () => {
    const filled = selectQuestions(
      [rule(1, ["n"]), rule(2, ["n"]), rule(3, ["t"])],
      [candidate("a"), candidate("a"), candidate("b", { marks: "2" })],
      "s",
    );
    expect(filled.size).toBe(1);
  });
  it("is repeatable for one seed and keeps chosen questions out of the pool", () => {
    const pool = Array.from({ length: 12 }, (_, i) => candidate(`q${i}`));
    const rules = [1, 2, 3, 4].map((p) => rule(p, ["n"]));
    const once = selectQuestions(rules, pool, "seed");
    expect(selectQuestions(rules, [...pool].reverse(), "seed")).toEqual(once);
    const kept = new Map([[1, "q3"]]);
    const rest = selectQuestions(rules, pool, "seed", kept);
    expect(rest.has(1)).toBe(false);
    expect([...rest.values()].map((c) => c.questionId)).not.toContain("q3");
  });
  it("names each rule a question breaks", () => {
    const strict = { ...rule(1, ["p"]), types: ["long" as const], difficulties: ["hard" as const] };
    expect(ruleBreaks(strict, candidate("a", { marks: "2" }))).toEqual([
      "marks",
      "topic",
      "difficulty",
      "type",
    ]);
  });
});

describe("results", () => {
  const item = (
    status: ScoredItem["status"],
    earned: string | null = null,
    max = "2",
    topicId = "t",
  ): ScoredItem => ({ studentId: "s", questionId: "q", topicId, max, status, earned });

  it("leaves missing marks out of the total and says so", () => {
    expect(studentTotal([item("graded", "1.5"), item("missing"), item("graded", "0")])).toEqual({
      state: "incomplete",
      earned: "1.5",
      outOf: "4",
      missing: 1,
      absent: 0,
    });
    expect(studentTotal([item("absent"), item("absent")]).state).toBe("absent");
  });
  it("matches a topic sum worked out by hand", () => {
    // 6 answers of 2 marks: 1.5 + 0 + 2 + 1 + 0.5 + 1 = 6 of 12, which is 50%.
    const graded = ["1.5", "0", "2", "1", "0.5", "1"].map((e) => item("graded", e));
    const [topic] = topicSummary([...graded, item("missing"), item("absent")], 60);
    expect(topic).toMatchObject({
      earned: "6",
      possible: "12",
      percent: 50,
      graded: 6,
      missing: 1,
      absent: 1,
      status: "suggest",
    });
  });
  it("does not suggest at the threshold or with too few answers", () => {
    const at = Array.from({ length: 5 }, () => item("graded", "3", "5"));
    expect(topicSummary(at, 60)[0]!.status).toBe("ok");
    expect(topicSummary(at.slice(1), 90)[0]!.status).toBe("insufficient");
    expect(topicSummary([item("missing")], 60)[0]!.percent).toBeNull();
  });
});

describe("question rules", () => {
  const base = {
    type: "mcq" as const,
    options: ["1", "2"],
    correctOption: 0,
    answer: "",
    marks: "1",
    rubric: [],
  };
  it("checks options, the answer and marking steps", () => {
    expect(questionProblems(base)).toEqual({});
    expect(questionProblems({ ...base, options: ["1", " 1 "] }).options).toBeTruthy();
    expect(questionProblems({ ...base, correctOption: null }).correctOption).toBeTruthy();
    const long = { ...base, type: "long" as const, options: [], answer: "x", marks: "5" };
    expect(questionProblems(long).rubric).toBeTruthy();
    expect(questionProblems({ ...long, rubric: [{ step: "a", marks: "4.5" }] }).rubric).toContain(
      "4.5",
    );
  });
  it("treats HTML as plain text", () => {
    expect(parseRichText("<b>x</b> $a$")).toEqual([
      { kind: "text", text: "<b>x</b> ", bold: false },
      { kind: "math", tex: "a" },
    ]);
  });
});
