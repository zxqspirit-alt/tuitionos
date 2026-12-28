import katex from "katex";
import { Fragment } from "react";
import { parseRichText } from "@/lib/domain/richtext";

/** Question text on screen. User text is rendered as text; only KaTeX output is inserted as HTML. */
export function Rich({ children }: { children: string }) {
  return (
    <span className="rich">
      {parseRichText(children).map((s, i) =>
        s.kind === "break" ? (
          <br key={i} />
        ) : s.kind === "math" ? (
          <span
            key={i}
            dangerouslySetInnerHTML={{
              __html: katex.renderToString(s.tex, {
                throwOnError: false,
                trust: false,
                strict: "ignore",
              }),
            }}
          />
        ) : (
          <Fragment key={i}>{s.bold ? <strong>{s.text}</strong> : s.text}</Fragment>
        ),
      )}
    </span>
  );
}
