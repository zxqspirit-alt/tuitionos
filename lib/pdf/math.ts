import { createRequire } from "node:module";
import katex from "katex";

// MathJax 3 ships CommonJS only.
const load = createRequire(import.meta.url);
const { mathjax } = load("mathjax-full/js/mathjax.js");
const { TeX } = load("mathjax-full/js/input/tex.js");
const { SVG } = load("mathjax-full/js/output/svg.js");
const { liteAdaptor } = load("mathjax-full/js/adaptors/liteAdaptor.js");
const { RegisterHTMLHandler } = load("mathjax-full/js/handlers/html.js");
load("mathjax-full/js/input/tex/ams/AmsConfiguration.js");

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const page = mathjax.document("", {
  // Only notation packages: no macros, links, HTML or file loading.
  InputJax: new TeX({
    packages: ["base", "ams"],
    formatError: (_: unknown, error: Error) => {
      throw error;
    },
  }),
  OutputJax: new SVG({ fontCache: "none" }),
});

/** Sizes are in multiples of the font size. `depth` is the part below the text baseline. */
export type MathBox = { svg: string; width: number; height: number; depth: number };

const EX_PER_EM = 0.442;
const cache = new Map<string, MathBox>();

export function renderMath(tex: string): MathBox {
  const known = cache.get(tex);
  if (known) return known;
  const node = adaptor.firstChild(page.convert(tex, { display: false }));
  const ex = (value: string | null) => parseFloat(value ?? "0") * EX_PER_EM;
  const depth = -ex(
    /vertical-align:\s*(-?[\d.]+)ex/.exec(adaptor.getAttribute(node, "style") ?? "")?.[1] ?? "0",
  );
  const box: MathBox = {
    svg: adaptor.outerHTML(node).replaceAll("currentColor", "#000000"),
    width: ex(adaptor.getAttribute(node, "width")),
    height: ex(adaptor.getAttribute(node, "height")),
    depth,
  };
  if (cache.size > 2000) cache.clear();
  cache.set(tex, box);
  return box;
}

/** A formula must work both on screen (KaTeX) and in print (MathJax). Returns a message if not. */
export function mathProblem(tex: string): string | null {
  if (!tex.trim()) return "There is an empty formula: $ $.";
  try {
    katex.renderToString(tex, { throwOnError: true, trust: false, strict: "ignore" });
    renderMath(tex);
    return null;
  } catch {
    return `This formula could not be read: ${tex}`;
  }
}
