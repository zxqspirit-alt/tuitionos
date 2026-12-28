import path from "node:path";
import { openSync } from "fontkit";
import { parseRichText } from "../domain/richtext";
import { type FieldErrors, invalid } from "../http/errors";
import { mathProblem } from "./math";

const fontFolder = path.join(/* turbopackIgnore: true */ process.cwd(), "assets", "fonts");
export const FONTS = {
  regular: path.join(fontFolder, "STIXTwoText-Regular.ttf"),
  bold: path.join(fontFolder, "STIXTwoText-Bold.ttf"),
  italic: path.join(fontFolder, "STIXTwoText-Italic.ttf"),
};
let font: ReturnType<typeof openSync> | undefined;

function textProblem(text: string): string | null {
  font ??= openSync(FONTS.regular);
  for (const ch of text) {
    if (/\s/.test(ch)) continue;
    if (!font.hasGlyphForCodePoint(ch.codePointAt(0)!)) {
      return `"${ch}" cannot be printed yet. Write maths symbols as a formula, for example $\\le$ or $\\angle$.`;
    }
  }
  return null;
}

/** Stops content that would look right on screen but break or go blank in the PDF. */
export function assertPrintable(fields: Record<string, string>, mode: "rich" | "plain"): void {
  const errors: FieldErrors = {};
  for (const [name, value] of Object.entries(fields)) {
    const segments = mode === "rich" ? parseRichText(value) : null;
    const problem = segments
      ? segments
          .map((s) =>
            s.kind === "math" ? mathProblem(s.tex) : s.kind === "text" ? textProblem(s.text) : null,
          )
          .find(Boolean)
      : textProblem(value);
    if (problem) errors[name] = problem;
  }
  if (Object.keys(errors).length > 0) throw invalid("Some text cannot be printed.", errors);
}
