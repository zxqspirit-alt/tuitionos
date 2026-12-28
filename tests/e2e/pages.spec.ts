import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { data, sessionFile } from "./helpers";

test.describe.configure({ mode: "parallel" });
test.use({ storageState: sessionFile("owner") });

/** Every screen, using records from the seed. */
async function screens(request: Parameters<typeof data>[0]) {
  const first = async (url: string, match: (title: string) => boolean = () => true) =>
    (await data<{ items: { id: string; title?: string }[] }>(request, url)).items.find((i) =>
      match(i.title ?? ""),
    )!.id;
  const done = await first("/api/tests", (t) => t.endsWith("Chapter Test 1"));
  const draft = await first("/api/tests", (t) => t.endsWith("Chapter Test 2"));
  const waiting = await first("/api/questions?state=review");
  const sheet = await first("/api/worksheets");
  return [
    "/today",
    "/bank",
    "/bank/new",
    `/bank/${waiting}`,
    "/tests",
    "/tests/new",
    `/tests/${draft}/editor`,
    `/tests/${done}/preview`,
    `/tests/${done}/preview?view=key`,
    "/results",
    `/results/${done}`,
    `/results/${done}/insights`,
    "/revision",
    "/revision/new",
    `/revision/${sheet}`,
    `/revision/${sheet}?view=answers`,
    ...["institute", "subjects", "batches", "team", "data", "activity"].map(
      (tab) => `/settings?tab=${tab}`,
    ),
  ];
}

for (const [name, width, height] of [
  ["desktop", 1440, 900],
  ["tablet", 768, 1024],
  ["phone", 390, 844],
] as const) {
  test(`every screen is accessible and fits a ${name}`, async ({ page, request }) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    const found: string[] = [];
    for (const url of ["/login", ...(await screens(request))]) {
      const response = await page.goto(url, { waitUntil: "networkidle" });
      if (response!.status() !== 200) found.push(`${url}: status ${response!.status()}`);
      const wide = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (wide > 0) found.push(`${url}: ${wide}px too wide`);
      const spills = await page
        .locator("article.paper")
        .evaluateAll((sheets) => sheets.filter((s) => s.scrollHeight > s.clientHeight + 1).length);
      if (spills > 0) found.push(`${url}: text runs off the sheet`);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      for (const v of violations) found.push(`${url}: ${v.id} at ${v.nodes[0]!.target}`);
    }
    expect([...found, ...errors]).toEqual([]);
  });
}

test("the main task works with the keyboard alone", async ({ page, request }) => {
  await page.goto("/today");
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toHaveText(/skip/i);
  const { items } = await data<{ items: { id: string; title: string }[] }>(request, "/api/tests");
  const done = items.find((t) => t.title.endsWith("Chapter Test 1"))!;
  await page.goto(`/results/${done.id}`);
  await page.locator('[data-cell="0:0"]').focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-cell="1:0"]')).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(page.locator('[data-cell="0:0"]')).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator('[data-cell="0:1"]')).toBeFocused();
});
