import type { Ctx } from "../auth/permissions";
import type { QuestionType } from "../domain/blueprint";
import { formatMarks } from "../domain/marks";
import type { RubricStep } from "../domain/question";
import { storage } from "../storage/storage";
import { type Box, CONTENT_WIDTH, Sheet } from "./layout";

export type PrintQuestion = {
  number: number;
  section: string | null;
  type: QuestionType;
  prompt: string;
  options: string[];
  correctOption: number | null;
  answer: string;
  solution: string;
  rubric: RubricStep[];
  marks: string;
  diagramId: string | null;
};
export type PrintDocument = {
  organization: string;
  title: string;
  subtitle: string;
  /** Short facts shown on one line under the title. */
  facts: string[];
  instructions: string;
  sections: { title: string; note: string }[];
  questions: PrintQuestion[];
  totalMarks: string;
  footer: string;
  draft: boolean;
};
/** `pageOf[i]` is the page on which question i starts. */
export type Rendered = { pdf: Buffer; pages: number; pageOf: number[] };

const LETTERS = "ABCDEF";
const NUMBER_WIDTH = 26;
const MARK_WIDTH = 38;
const BODY = CONTENT_WIDTH - NUMBER_WIDTH - MARK_WIDTH;

function heading(sheet: Sheet, d: PrintDocument, kind: string | null) {
  const line = (text: string, size: number, font: "regular" | "bold", gap: number) => {
    const box = sheet.rich(
      text.replaceAll("$", "\\$").replaceAll("**", "* *"),
      CONTENT_WIDTH,
      size,
      font,
    );
    return {
      gap,
      box: {
        ...box,
        draw: (x: number, y: number) => box.draw(x + (CONTENT_WIDTH - box.width) / 2, y),
      },
    };
  };
  sheet.place([
    line(d.organization, 15, "bold", 0),
    line(kind ? `${d.title}: ${kind}` : d.title, 13, "bold", 7),
    line(d.subtitle, 11, "regular", 5),
    line(d.facts.join("   |   "), 10.5, "regular", 6),
  ]);
  sheet.y += 9;
  sheet.rule(sheet.y);
  sheet.y += 10;
}

function sectionHeading(sheet: Sheet, section: { title: string; note: string }): Box {
  const title = sheet.rich(`Section ${section.title}`, CONTENT_WIDTH, 11.5, "bold");
  const note = sheet.rich(section.note, CONTENT_WIDTH, 10, "regular", "#333");
  return {
    width: CONTENT_WIDTH,
    height: Math.max(title.height, note.height),
    draw: (x, y) => {
      title.draw(x, y);
      note.draw(x + CONTENT_WIDTH - note.width, y + 1);
    },
  };
}

/** Uses four, two or one column depending on the widest option. */
function optionRows(sheet: Sheet, options: string[]): Box[] {
  const label = 20;
  const gap = 10;
  const natural = options.map((o) => sheet.rich(o, BODY - label));
  const widest = Math.max(...natural.map((b) => b.width)) + label;
  const columns = [4, 2, 1].find((c) => c === 1 || widest <= (BODY - gap * (c - 1)) / c)!;
  const width = (BODY - gap * (columns - 1)) / columns;
  const rows: Box[] = [];
  for (let i = 0; i < options.length; i += columns) {
    const row = natural.slice(i, i + columns);
    rows.push({
      width: BODY,
      height:
        Math.max(...row.map((b) => b.baseline!)) +
        Math.max(...row.map((b) => b.height - b.baseline!)),
      draw: (x, y) =>
        row.forEach((box, k) => {
          const cx = x + k * (width + gap);
          const letter = sheet.rich(`(${LETTERS[i + k]})`, label);
          const base = Math.max(...row.map((b) => b.baseline!));
          letter.draw(cx, y + base - letter.baseline!);
          box.draw(cx + label, y + base - box.baseline!);
        }),
    });
  }
  return rows;
}

function numbered(sheet: Sheet, number: number, marks: string, body: Box): Box {
  return {
    width: CONTENT_WIDTH,
    height: body.height,
    draw: (x, y) => {
      const label = sheet.rich(`**${number}.**`, NUMBER_WIDTH);
      const top = y + body.baseline! - label.baseline!;
      label.draw(x, top);
      body.draw(x + NUMBER_WIDTH, y);
      const mark = sheet.rich(`[${marks}]`, MARK_WIDTH);
      mark.draw(x + CONTENT_WIDTH - mark.width, top);
    },
  };
}

async function diagram(sheet: Sheet, ctx: Ctx, id: string): Promise<Box> {
  // openImage is part of pdfkit but missing from its type package.
  const doc = sheet.doc as unknown as {
    openImage(src: Buffer): { width: number; height: number };
    image(src: unknown, x: number, y: number, o: { width: number; height: number }): void;
  };
  const image = doc.openImage(await storage.get(ctx.orgId, id));
  const scale = Math.min(230 / image.width, 170 / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  return { width, height, draw: (x, y) => doc.image(image, x, y, { width, height }) };
}

type Group = { box: Box; indent?: number; gap?: number }[];

async function render(
  ctx: Ctx,
  d: PrintDocument,
  kind: string | null,
  body: (sheet: Sheet, q: PrintQuestion) => Promise<Group>,
): Promise<Rendered> {
  const sheet = new Sheet(kind ? `${d.title}: ${kind}` : d.title);
  heading(sheet, d, kind);
  if (d.instructions && !kind) {
    sheet.place([{ box: sheet.rich(d.instructions, CONTENT_WIDTH, 10.5) }]);
    sheet.y += 6;
  }
  const pageOf: number[] = [];
  let section: string | null = null;
  for (const q of d.questions) {
    const group = await body(sheet, q);
    if (q.section !== null && q.section !== section) {
      section = q.section;
      const info = d.sections.find((s) => s.title === section)!;
      group.unshift({ box: sectionHeading(sheet, info), gap: 12 });
    }
    pageOf.push(sheet.place(group));
  }
  sheet.place([
    {
      gap: 18,
      box: sheet.rich(
        kind ? `Total: ${d.totalMarks} marks` : `End of paper. Total: ${d.totalMarks} marks`,
        CONTENT_WIDTH,
        10,
        "italic",
      ),
    },
  ]);
  const done = await sheet.finish(d.footer, d.draft);
  return { ...done, pageOf };
}

/** The question paper. It never receives answers from this function. */
export const renderPaper = (ctx: Ctx, d: PrintDocument) =>
  render(ctx, d, null, async (sheet, q) => [
    { box: numbered(sheet, q.number, q.marks, sheet.rich(q.prompt, BODY)), gap: 11 },
    ...(q.diagramId
      ? [{ box: await diagram(sheet, ctx, q.diagramId), indent: NUMBER_WIDTH, gap: 8 }]
      : []),
    ...(q.type === "mcq"
      ? optionRows(sheet, q.options).map((box) => ({ box, indent: NUMBER_WIDTH, gap: 6 }))
      : []),
  ]);

export const renderKey = (ctx: Ctx, d: PrintDocument) =>
  render(ctx, d, "Answer key", async (sheet, q) => {
    const answer =
      q.type === "mcq" ? `(${LETTERS[q.correctOption!]}) ${q.options[q.correctOption!]}` : q.answer;
    return [
      {
        box: numbered(sheet, q.number, q.marks, sheet.rich(`**Answer:** ${answer}`, BODY)),
        gap: 12,
      },
      ...(q.solution
        ? [{ box: sheet.rich(q.solution, BODY, 10.5), indent: NUMBER_WIDTH, gap: 5 }]
        : []),
      ...q.rubric.map((r, i) => {
        const step = sheet.rich(r.step, BODY - 60, 10);
        const mark = sheet.rich(formatMarks(r.marks), 30, 10);
        return {
          indent: NUMBER_WIDTH + 12,
          gap: i === 0 ? 6 : 3,
          box: {
            width: BODY,
            height: step.height,
            draw: (x: number, y: number) => {
              step.draw(x, y);
              mark.draw(x + BODY - 24 - mark.width, y + step.baseline! - mark.baseline!);
            },
          },
        };
      }),
    ];
  });
