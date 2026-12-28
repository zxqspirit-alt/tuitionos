import PDFDocument from "pdfkit";
import SVGtoPDF from "svg-to-pdfkit";
import { parseRichText } from "../domain/richtext";
import { renderMath } from "./math";
import { FONTS } from "./printable";

const PAGE = { width: 595.28, height: 841.89 };
const MARGIN = { x: 54, top: 50, bottom: 62 };
export const CONTENT_WIDTH = PAGE.width - MARGIN.x * 2;
const BOTTOM = PAGE.height - MARGIN.bottom;

type Font = "regular" | "bold" | "italic";
type Atom =
  | { kind: "text"; text: string; font: Font; width: number; up: number; down: number }
  | { kind: "math"; svg: string; width: number; up: number; down: number };
type Word = { atoms: Atom[]; width: number };
type Line = { words: Word[]; up: number; down: number; width: number };
/** Measured content that can be drawn anywhere. */
export type Box = {
  height: number;
  width: number;
  /** Distance from the top to the first text baseline, for lining up numbers and marks. */
  baseline?: number;
  draw: (x: number, y: number) => void;
};

export class Sheet {
  readonly doc: PDFKit.PDFDocument;
  y = MARGIN.top;
  page = 1;
  private readonly chunks: Buffer[] = [];
  private readonly finished: Promise<Buffer>;

  constructor(title: string) {
    this.doc = new PDFDocument({
      size: "A4",
      margin: 0,
      bufferPages: true,
      info: { Title: title, Creator: "TuitionOS" },
    });
    for (const [name, file] of Object.entries(FONTS)) this.doc.registerFont(name, file);
    this.finished = new Promise((resolve, reject) => {
      this.doc.on("data", (c: Buffer) => this.chunks.push(c));
      this.doc.on("end", () => resolve(Buffer.concat(this.chunks)));
      this.doc.on("error", reject);
    });
  }

  private textAtom(text: string, font: Font, size: number): Atom {
    const width = this.doc.font(font).fontSize(size).widthOfString(text);
    return { kind: "text", text, font, width, up: size * 0.76, down: size * 0.24 };
  }

  private words(source: string, size: number, width: number, base: Font): Word[][] {
    const paragraphs: Word[][] = [[]];
    let open: Word | null = null;
    const add = (atom: Atom) => {
      if (!open) {
        open = { atoms: [], width: 0 };
        paragraphs.at(-1)!.push(open);
      }
      open.atoms.push(atom);
      open.width += atom.width;
    };
    for (const segment of parseRichText(source)) {
      if (segment.kind === "break") {
        open = null;
        paragraphs.push([]);
      } else if (segment.kind === "math") {
        const m = renderMath(segment.tex);
        // A formula wider than the column is scaled down rather than cut off.
        const scale = Math.min(size, width / m.width);
        add({
          kind: "math",
          svg: m.svg,
          width: m.width * scale,
          up: (m.height - m.depth) * scale,
          down: m.depth * scale,
        });
      } else {
        const font = segment.bold ? "bold" : base;
        for (const part of segment.text.split(/(\s+)/)) {
          if (part === "") continue;
          if (/^\s+$/.test(part)) {
            open = null;
            continue;
          }
          let rest = part;
          let atom = this.textAtom(rest, font, size);
          while (atom.width > width && rest.length > 1) {
            let n = rest.length - 1;
            while (n > 1 && this.textAtom(rest.slice(0, n), font, size).width > width) n--;
            open = null;
            add(this.textAtom(rest.slice(0, n), font, size));
            open = null;
            rest = rest.slice(n);
            atom = this.textAtom(rest, font, size);
          }
          add(atom);
        }
      }
    }
    return paragraphs;
  }

  /** Lays out rich text with inline formulas on a shared baseline. */
  rich(source: string, width: number, size = 11, font: Font = "regular", color = "#000"): Box {
    const space = this.doc.font(font).fontSize(size).widthOfString(" ");
    const lines: Line[] = [];
    const blank = (): Line => ({ words: [], up: size * 0.76, down: size * 0.24, width: 0 });
    for (const paragraph of this.words(source, size, width, font)) {
      let line = blank();
      for (const word of paragraph) {
        const gap = line.words.length ? space : 0;
        if (line.words.length && line.width + gap + word.width > width + 0.01) {
          lines.push(line);
          line = blank();
        }
        line.width += (line.words.length ? space : 0) + word.width;
        line.words.push(word);
        for (const a of word.atoms) {
          line.up = Math.max(line.up, a.up);
          line.down = Math.max(line.down, a.down);
        }
      }
      lines.push(line);
    }
    const leading = size * 0.32;
    const height = lines.reduce((n, l) => n + l.up + l.down + leading, 0) - leading;
    return {
      height,
      baseline: lines[0]!.up,
      width: Math.max(...lines.map((l) => l.width)),
      draw: (x, top) => {
        let y = top;
        for (const line of lines) {
          const baseline = y + line.up;
          let cx = x;
          for (const word of line.words) {
            for (const a of word.atoms) {
              if (a.kind === "text") {
                this.doc
                  .font(a.font)
                  .fontSize(size)
                  .fillColor(color)
                  .text(a.text, cx, baseline, { lineBreak: false, baseline: "alphabetic" });
              } else {
                SVGtoPDF(this.doc, a.svg, cx, baseline - a.up, {
                  width: a.width,
                  height: a.up + a.down,
                  assumePt: true,
                  preserveAspectRatio: "xMinYMin meet",
                });
              }
              cx += a.width;
            }
            cx += space;
          }
          y += line.up + line.down + leading;
        }
      },
    };
  }

  plain(text: string, x: number, y: number, size: number, font: Font = "regular", color = "#000") {
    this.doc
      .font(font)
      .fontSize(size)
      .fillColor(color)
      .text(text, x, y + size * 0.76, {
        lineBreak: false,
        baseline: "alphabetic",
      });
  }
  plainRight(text: string, right: number, y: number, size: number, font: Font = "regular") {
    this.plain(text, right - this.doc.font(font).fontSize(size).widthOfString(text), y, size, font);
  }
  plainCenter(text: string, y: number, size: number, font: Font = "regular") {
    const w = this.doc.font(font).fontSize(size).widthOfString(text);
    this.plain(text, (PAGE.width - w) / 2, y, size, font);
  }
  rule(y: number, color = "#000", weight = 0.6) {
    this.doc
      .moveTo(MARGIN.x, y)
      .lineTo(PAGE.width - MARGIN.x, y)
      .lineWidth(weight)
      .strokeColor(color)
      .stroke();
  }

  newPage() {
    this.doc.addPage();
    this.page++;
    this.y = MARGIN.top;
  }

  /**
   * Places boxes one under another. They stay on one page when they fit on a page at all.
   * Returns the page on which the group starts.
   */
  place(items: { box: Box; indent?: number; gap?: number }[], extraKeep = 0): number {
    const height = items.reduce((n, i) => n + i.box.height + (i.gap ?? 0), 0);
    const room = BOTTOM - MARGIN.top;
    if (this.y + Math.min(height + extraKeep, room) > BOTTOM && this.y > MARGIN.top) this.newPage();
    const start = this.page;
    for (const { box, indent = 0, gap = 0 } of items) {
      if (this.y + gap + box.height > BOTTOM && this.y > MARGIN.top) this.newPage();
      this.y += gap;
      box.draw(MARGIN.x + indent, this.y);
      this.y += box.height;
    }
    return start;
  }

  async finish(footer: string, draft: boolean): Promise<{ pdf: Buffer; pages: number }> {
    const { count } = this.doc.bufferedPageRange();
    for (let i = 0; i < count; i++) {
      this.doc.switchToPage(i);
      this.rule(PAGE.height - 46, "#999", 0.4);
      this.plain(footer, MARGIN.x, PAGE.height - 38, 8.5, "regular", "#444");
      this.plainRight(`Page ${i + 1} of ${count}`, PAGE.width - MARGIN.x, PAGE.height - 38, 8.5);
      if (draft) this.plainCenter("DRAFT, NOT APPROVED", 22, 10, "bold");
    }
    this.doc.end();
    return { pdf: await this.finished, pages: count };
  }
}
