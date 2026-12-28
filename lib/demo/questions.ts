import type { Difficulty } from "../domain/blueprint";
import type { RubricStep } from "../domain/question";

export const TOPICS = ["Number Systems", "Polynomials", "Triangles"] as const;
type TopicName = (typeof TOPICS)[number];
export type DemoQuestion = {
  topic: TopicName;
  difficulty: Difficulty;
  prompt: string;
  marks: string;
  options?: string[];
  correct?: number;
  answer?: string;
  solution?: string;
  rubric?: RubricStep[];
  diagram?: { file: string; alt: string };
};

const mcq = (
  topic: TopicName,
  difficulty: Difficulty,
  prompt: string,
  options: string[],
  correct: number,
  solution: string,
  diagram?: DemoQuestion["diagram"],
): DemoQuestion => ({ topic, difficulty, prompt, marks: "1", options, correct, solution, diagram });

const written = (
  topic: TopicName,
  difficulty: Difficulty,
  marks: string,
  prompt: string,
  answer: string,
  steps: [string, string][],
  diagram?: DemoQuestion["diagram"],
): DemoQuestion => ({
  topic,
  difficulty,
  marks,
  prompt,
  answer,
  rubric: steps.map(([mark, step]) => ({ step, marks: mark })),
  diagram,
});

const N = "Number Systems";
const P = "Polynomials";
const T = "Triangles";

/** Original practice questions written for this demo. An experienced teacher has not reviewed them. */
export const DEMO_QUESTIONS: DemoQuestion[] = [
  mcq(
    N,
    "easy",
    "Which of these numbers is irrational?",
    ["$\\sqrt{49}$", "$\\sqrt{\\frac{9}{16}}$", "$\\sqrt{12}$", "$0.\\overline{3}$"],
    2,
    "$\\sqrt{12} = 2\\sqrt{3}$, and $\\sqrt{3}$ is irrational.",
  ),
  mcq(
    N,
    "easy",
    "The value of $125^{\\frac{1}{3}}$ is",
    ["$25$", "$5$", "$15$", "$3$"],
    1,
    "$5^3 = 125$.",
  ),
  mcq(
    N,
    "easy",
    "The decimal form of $\\frac{7}{8}$ is",
    ["$0.875$", "$0.785$", "$0.0875$", "$0.\\overline{87}$"],
    0,
    "$7 \\div 8 = 0.875$, which terminates.",
  ),
  mcq(
    N,
    "medium",
    "$2\\sqrt{3} \\times 5\\sqrt{3}$ is equal to",
    ["$10\\sqrt{3}$", "$7\\sqrt{3}$", "$21$", "$30$"],
    3,
    "$2 \\times 5 \\times 3 = 30$.",
  ),
  mcq(
    N,
    "easy",
    "Which rational number lies between $\\frac{1}{4}$ and $\\frac{1}{2}$?",
    ["$\\frac{1}{8}$", "$\\frac{3}{8}$", "$\\frac{5}{8}$", "$\\frac{3}{4}$"],
    1,
    "$\\frac{2}{8} < \\frac{3}{8} < \\frac{4}{8}$.",
  ),
  mcq(
    N,
    "medium",
    "$3^{5} \\times 3^{-2}$ is equal to",
    ["$27$", "$9$", "$81$", "$3^{-10}$"],
    0,
    "$3^{5-2} = 3^3 = 27$.",
  ),
  mcq(
    N,
    "medium",
    "$(\\sqrt{7} + \\sqrt{2})(\\sqrt{7} - \\sqrt{2})$ is equal to",
    ["$9$", "$\\sqrt{5}$", "$5$", "$14$"],
    2,
    "$7 - 2 = 5$.",
  ),
  written(
    N,
    "easy",
    "2",
    "Write $0.\\overline{7}$ in the form $\\frac{p}{q}$, where $p$ and $q$ are integers and $q \\ne 0$.",
    "$\\frac{7}{9}$",
    [
      ["1", "Let $x = 0.\\overline{7}$, so $10x = 7.\\overline{7}$"],
      ["1", "Subtract to get $9x = 7$, so $x = \\frac{7}{9}$"],
    ],
  ),
  written(N, "easy", "2", "Simplify $\\sqrt{50} + \\sqrt{18}$.", "$8\\sqrt{2}$", [
    ["1", "$\\sqrt{50} = 5\\sqrt{2}$ and $\\sqrt{18} = 3\\sqrt{2}$"],
    ["1", "Sum is $8\\sqrt{2}$"],
  ]),
  written(
    N,
    "medium",
    "2",
    "Rationalise the denominator of $\\frac{1}{\\sqrt{6} - \\sqrt{5}}$.",
    "$\\sqrt{6} + \\sqrt{5}$",
    [
      ["1", "Multiply the numerator and denominator by $\\sqrt{6} + \\sqrt{5}$"],
      ["1", "Denominator is $6 - 5 = 1$, giving $\\sqrt{6} + \\sqrt{5}$"],
    ],
  ),
  written(N, "medium", "2", "Find the value of $64^{\\frac{2}{3}} \\times 4^{-1}$.", "$4$", [
    ["1", "$64^{\\frac{2}{3}} = 4^2 = 16$"],
    ["1", "$16 \\times \\frac{1}{4} = 4$"],
  ]),
  written(
    N,
    "medium",
    "5",
    "Find rational numbers $a$ and $b$ such that $\\frac{4 + \\sqrt{3}}{4 - \\sqrt{3}} = a + b\\sqrt{3}$.",
    "$a = \\frac{19}{13}$ and $b = \\frac{8}{13}$",
    [
      ["1", "Multiply the numerator and denominator by $4 + \\sqrt{3}$"],
      ["1.5", "Numerator: $(4 + \\sqrt{3})^2 = 19 + 8\\sqrt{3}$"],
      ["1", "Denominator: $16 - 3 = 13$"],
      ["1.5", "Compare both sides to get $a = \\frac{19}{13}$ and $b = \\frac{8}{13}$"],
    ],
  ),
  written(
    N,
    "hard",
    "5",
    "If $x = 3 + 2\\sqrt{2}$, find the value of\n(i) $x + \\frac{1}{x}$\n(ii) $x^2 + \\frac{1}{x^2}$",
    "(i) $6$ (ii) $34$",
    [
      ["2", "$\\frac{1}{x} = \\frac{3 - 2\\sqrt{2}}{9 - 8} = 3 - 2\\sqrt{2}$"],
      ["1", "$x + \\frac{1}{x} = 6$"],
      ["1", "$x^2 + \\frac{1}{x^2} = \\left(x + \\frac{1}{x}\\right)^2 - 2$"],
      ["1", "$36 - 2 = 34$"],
    ],
  ),
  written(
    N,
    "hard",
    "5",
    "Write $0.1\\overline{36}$ in the form $\\frac{p}{q}$ in its lowest terms. Check your answer by division.",
    "$\\frac{3}{22}$",
    [
      ["1", "Let $x = 0.1\\overline{36}$, so $10x = 1.\\overline{36}$"],
      ["1", "$1000x = 136.\\overline{36}$"],
      ["1", "Subtract to get $990x = 135$"],
      ["1", "$x = \\frac{135}{990} = \\frac{3}{22}$"],
      ["1", "Division gives $3 \\div 22 = 0.13636\\ldots$"],
    ],
  ),

  mcq(
    P,
    "easy",
    "The degree of the polynomial $4x^3 - 7x^5 + 2x - 9$ is",
    ["$3$", "$4$", "$-7$", "$5$"],
    3,
    "The highest power of $x$ is $5$.",
  ),
  mcq(
    P,
    "easy",
    "The zero of $p(x) = 3x - 12$ is",
    ["$4$", "$-4$", "$12$", "$\\frac{1}{4}$"],
    0,
    "$3x - 12 = 0$ gives $x = 4$.",
  ),
  mcq(
    P,
    "easy",
    "If $p(x) = x^2 - 5x + 6$, then $p(1)$ is",
    ["$0$", "$2$", "$12$", "$-2$"],
    1,
    "$1 - 5 + 6 = 2$.",
  ),
  mcq(
    P,
    "medium",
    "Which of these is a polynomial in one variable?",
    ["$x + \\frac{1}{x}$", "$\\sqrt{x} + 3$", "$x^2 + \\sqrt{2}\\,x - 1$", "$xy + 2$"],
    2,
    "Only this expression has one variable with whole-number powers. The coefficient $\\sqrt{2}$ is allowed.",
  ),
  mcq(
    P,
    "medium",
    "The remainder when $x^3 - 2x + 1$ is divided by $x - 2$ is",
    ["$-3$", "$5$", "$1$", "$13$"],
    1,
    "$p(2) = 8 - 4 + 1 = 5$.",
  ),
  mcq(
    P,
    "easy",
    "The coefficient of $x^2$ in $5 - 3x^2 + x^3$ is",
    ["$-3$", "$3$", "$5$", "$1$"],
    0,
    "The term in $x^2$ is $-3x^2$.",
  ),
  mcq(
    P,
    "medium",
    "One factor of $x^2 - 9x + 20$ is",
    ["$x + 5$", "$x - 10$", "$x + 4$", "$x - 4$"],
    3,
    "$x^2 - 9x + 20 = (x - 4)(x - 5)$.",
  ),
  written(P, "easy", "2", "Factorise $4x^2 - 25y^2$.", "$(2x - 5y)(2x + 5y)$", [
    ["1", "Write as $(2x)^2 - (5y)^2$"],
    ["1", "$(2x - 5y)(2x + 5y)$"],
  ]),
  written(
    P,
    "medium",
    "2",
    "Find the value of $k$ if $x - 2$ is a factor of $x^2 + kx - 14$.",
    "$k = 5$",
    [
      ["1", "Use $p(2) = 0$, so $4 + 2k - 14 = 0$"],
      ["1", "$k = 5$"],
    ],
  ),
  written(P, "easy", "2", "Use a suitable identity to find $103 \\times 97$.", "$9991$", [
    ["1", "$(100 + 3)(100 - 3) = 100^2 - 3^2$"],
    ["1", "$10000 - 9 = 9991$"],
  ]),
  written(
    P,
    "medium",
    "2",
    "Factorise $6x^2 + 5x - 6$ by splitting the middle term.",
    "$(3x - 2)(2x + 3)$",
    [
      ["1", "$6x^2 + 9x - 4x - 6$"],
      ["1", "$(3x - 2)(2x + 3)$"],
    ],
  ),
  written(
    P,
    "medium",
    "5",
    "Factorise $x^3 - 6x^2 + 11x - 6$ completely.",
    "$(x - 1)(x - 2)(x - 3)$",
    [
      ["1.5", "Show $p(1) = 0$, so $x - 1$ is a factor"],
      ["1.5", "Divide to get $x^2 - 5x + 6$"],
      ["1", "$x^2 - 5x + 6 = (x - 2)(x - 3)$"],
      ["1", "Write the complete factorisation"],
    ],
  ),
  written(
    P,
    "hard",
    "5",
    "If $a + b + c = 9$ and $ab + bc + ca = 26$, find the value of\n(i) $a^2 + b^2 + c^2$\n(ii) $a^3 + b^3 + c^3 - 3abc$",
    "(i) $29$ (ii) $27$",
    [
      ["1", "$(a + b + c)^2 = a^2 + b^2 + c^2 + 2(ab + bc + ca)$"],
      ["1.5", "$a^2 + b^2 + c^2 = 81 - 52 = 29$"],
      ["1", "$a^3 + b^3 + c^3 - 3abc = (a + b + c)(a^2 + b^2 + c^2 - ab - bc - ca)$"],
      ["1.5", "$9 \\times (29 - 26) = 27$"],
    ],
  ),
  written(
    P,
    "hard",
    "5",
    "Show that $x - 2$ is a factor of $2x^3 - 3x^2 - 17x + 30$. Hence factorise the polynomial completely.",
    "$(x - 2)(2x - 5)(x + 3)$",
    [
      ["1", "$p(2) = 16 - 12 - 34 + 30 = 0$, so $x - 2$ is a factor"],
      ["1.5", "Divide to get $2x^2 + x - 15$"],
      ["1.5", "$2x^2 + 6x - 5x - 15 = (2x - 5)(x + 3)$"],
      ["1", "Write the complete factorisation"],
    ],
  ),

  mcq(
    T,
    "easy",
    "In $\\triangle ABC$, $\\angle A = 50^\\circ$ and $\\angle B = 60^\\circ$. The measure of $\\angle C$ is",
    ["$60^\\circ$", "$80^\\circ$", "$70^\\circ$", "$110^\\circ$"],
    2,
    "$180^\\circ - 50^\\circ - 60^\\circ = 70^\\circ$.",
  ),
  mcq(
    T,
    "easy",
    "Two triangles have two pairs of equal angles, and the sides between those angles are equal. Which rule shows that the triangles are congruent?",
    ["ASA", "SAS", "SSS", "RHS"],
    0,
    "Two angles and the included side is the ASA rule.",
  ),
  mcq(
    T,
    "medium",
    "In $\\triangle PQR$, $PQ = PR$ and $\\angle Q = 65^\\circ$. The measure of $\\angle P$ is",
    ["$65^\\circ$", "$50^\\circ$", "$115^\\circ$", "$60^\\circ$"],
    1,
    "$\\angle R = 65^\\circ$, so $\\angle P = 180^\\circ - 130^\\circ = 50^\\circ$.",
  ),
  mcq(
    T,
    "medium",
    "Which set of lengths **cannot** be the sides of a triangle?",
    ["5 cm, 5 cm, 8 cm", "6 cm, 7 cm, 9 cm", "4 cm, 5 cm, 6 cm", "3 cm, 4 cm, 8 cm"],
    3,
    "$3 + 4 < 8$, so these sides cannot meet.",
  ),
  mcq(
    T,
    "medium",
    "In the figure, $BCD$ is a straight line. The value of $x$ is",
    ["$115^\\circ$", "$65^\\circ$", "$110^\\circ$", "$135^\\circ$"],
    0,
    "The exterior angle equals the sum of the two opposite interior angles: $45^\\circ + 70^\\circ = 115^\\circ$.",
    {
      file: "exterior-angle.png",
      alt: "Triangle ABC with angle B 45 degrees and angle A 70 degrees. Side BC is extended to D, and angle ACD is marked x.",
    },
  ),
  mcq(
    T,
    "easy",
    "Each angle of an equilateral triangle measures",
    ["$45^\\circ$", "$60^\\circ$", "$90^\\circ$", "$120^\\circ$"],
    1,
    "$180^\\circ \\div 3 = 60^\\circ$.",
  ),
  mcq(
    T,
    "hard",
    "In $\\triangle XYZ$, $\\angle X = 80^\\circ$ and $\\angle Y = 60^\\circ$. The shortest side is",
    ["$YZ$", "$XZ$", "$XY$", "It cannot be decided"],
    2,
    "$\\angle Z = 40^\\circ$ is the smallest angle, and $XY$ is opposite it.",
  ),
  written(
    T,
    "easy",
    "2",
    "The angles of a triangle are in the ratio $2 : 3 : 4$. Find the angles.",
    "$40^\\circ$, $60^\\circ$ and $80^\\circ$",
    [
      ["1", "$2x + 3x + 4x = 180^\\circ$, so $x = 20^\\circ$"],
      ["1", "Angles are $40^\\circ$, $60^\\circ$ and $80^\\circ$"],
    ],
  ),
  written(
    T,
    "easy",
    "2",
    "In $\\triangle ABC$, $AB = AC$ and $\\angle A = 40^\\circ$. Find $\\angle B$ and $\\angle C$.",
    "$\\angle B = \\angle C = 70^\\circ$",
    [
      ["1", "$\\angle B = \\angle C$, as they are opposite equal sides"],
      ["1", "$2\\angle B = 140^\\circ$, so each angle is $70^\\circ$"],
    ],
  ),
  written(
    T,
    "medium",
    "2",
    "In the figure, $AC$ and $BD$ bisect each other at $O$. Show that $\\triangle AOB \\cong \\triangle COD$ and name the rule used.",
    "Congruent by the SAS rule",
    [
      ["1", "$OA = OC$, $OB = OD$ and $\\angle AOB = \\angle COD$ (vertically opposite angles)"],
      ["1", "Conclude $\\triangle AOB \\cong \\triangle COD$ by SAS"],
    ],
    {
      file: "bisecting-segments.png",
      alt: "Segments AC and BD cross at O. OA equals OC and OB equals OD. AB and CD are joined.",
    },
  ),
  written(
    T,
    "medium",
    "2",
    "One acute angle of a right-angled triangle is twice the other. Find both acute angles.",
    "$30^\\circ$ and $60^\\circ$",
    [
      ["1", "$x + 2x = 90^\\circ$"],
      ["1", "$x = 30^\\circ$, so the angles are $30^\\circ$ and $60^\\circ$"],
    ],
  ),
  written(
    T,
    "medium",
    "5",
    "Prove that the angles opposite the equal sides of an isosceles triangle are equal.",
    "Proof using the bisector of the angle between the equal sides",
    [
      [
        "1",
        "Take $\\triangle ABC$ with $AB = AC$ and draw the bisector $AD$ of $\\angle A$ to meet $BC$ at $D$",
      ],
      ["1.5", "$AB = AC$, $\\angle BAD = \\angle CAD$, and $AD$ is common"],
      ["1", "$\\triangle BAD \\cong \\triangle CAD$ by SAS"],
      ["1.5", "$\\angle B = \\angle C$, as corresponding parts of congruent triangles"],
    ],
  ),
  written(
    T,
    "medium",
    "5",
    "In the figure, $AB = AC$ and $AD \\perp BC$. Prove that\n(i) $BD = CD$\n(ii) $AD$ bisects $\\angle BAC$",
    "Both follow from $\\triangle ABD \\cong \\triangle ACD$ by the RHS rule",
    [
      ["1.5", "$\\angle ADB = \\angle ADC = 90^\\circ$, hypotenuse $AB = AC$, and $AD$ is common"],
      ["1.5", "$\\triangle ABD \\cong \\triangle ACD$ by RHS"],
      ["1", "$BD = CD$, as corresponding parts"],
      ["1", "$\\angle BAD = \\angle CAD$, so $AD$ bisects $\\angle BAC$"],
    ],
    {
      file: "isosceles-altitude.png",
      alt: "Triangle ABC with AB equal to AC. AD is perpendicular to BC and meets it at D.",
    },
  ),
  written(
    T,
    "hard",
    "5",
    "In $\\triangle PQR$, $\\angle P = (2x + 10)^\\circ$, $\\angle Q = (3x - 5)^\\circ$ and $\\angle R = (x + 25)^\\circ$. Find $x$ and the three angles. Name the longest side and give a reason.",
    "$x = 25$; $\\angle P = 60^\\circ$, $\\angle Q = 70^\\circ$, $\\angle R = 50^\\circ$; the longest side is $PR$",
    [
      ["1", "Sum of the angles: $6x + 30 = 180$"],
      ["1", "$x = 25$"],
      ["1.5", "$\\angle P = 60^\\circ$, $\\angle Q = 70^\\circ$, $\\angle R = 50^\\circ$"],
      ["1.5", "$PR$ is longest, as it is opposite the greatest angle $\\angle Q$"],
    ],
  ),
];

export const DEMO_WAITING: DemoQuestion = written(
  P,
  "medium",
  "2",
  "Find the remainder when $2x^2 - 3x + 4$ is divided by $x + 1$.",
  "$9$",
  [
    ["1", "Use $p(-1)$"],
    ["1", "$2 + 3 + 4 = 9$"],
  ],
);
export const DEMO_DRAFT: DemoQuestion = {
  topic: N,
  difficulty: "easy",
  marks: "2",
  prompt: "Write three rational numbers between $1$ and $2$.",
  answer: "",
};
