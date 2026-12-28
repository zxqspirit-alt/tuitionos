/** The only markup allowed in questions: $maths$, **bold** and line breaks. HTML stays plain text. */
export type Segment =
  { kind: "text"; text: string; bold: boolean } | { kind: "math"; tex: string } | { kind: "break" };

export function parseRichText(source: string): Segment[] {
  const out: Segment[] = [];
  let bold = false;
  let buffer = "";
  const flush = () => {
    if (buffer) out.push({ kind: "text", text: buffer, bold });
    buffer = "";
  };
  for (let i = 0; i < source.length; i++) {
    const ch = source[i]!;
    if (ch === "\\" && source[i + 1] === "$") {
      buffer += "$";
      i++;
    } else if (ch === "$") {
      const end = source.indexOf("$", i + 1);
      if (end === -1) {
        buffer += ch;
        continue;
      }
      flush();
      out.push({ kind: "math", tex: source.slice(i + 1, end) });
      i = end;
    } else if (ch === "*" && source[i + 1] === "*") {
      flush();
      bold = !bold;
      i++;
    } else if (ch === "\n") {
      flush();
      out.push({ kind: "break" });
    } else if (ch !== "\r") buffer += ch;
  }
  flush();
  return out;
}

/** Plain-text form for lists, search labels and accessible names. */
export const plainText = (source: string): string =>
  source.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
