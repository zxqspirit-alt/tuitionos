import { expect, type Page, test } from "@playwright/test";
import { sessionFile } from "./helpers";

test.describe.configure({ mode: "serial" });
const stamp = Date.now().toString(36);
const TITLE = `Walkthrough ${stamp}`;

const confirm = async (page: Page, open: string, yes: string) => {
  await page.getByRole("button", { name: open, exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: yes }).click();
};
const pdf = async (page: Page, link: string) => {
  const href = await page.getByRole("link", { name: link }).getAttribute("href");
  const response = await page.request.get(href!);
  expect(response.status()).toBe(200);
  expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
};

test.describe("as the teacher and the reviewer", () => {
  let questionUrl = "";
  test("a teacher writes a question and a reviewer approves it", async ({ browser }) => {
    const teacher = await browser.newPage({ storageState: sessionFile("teacher") });
    await teacher.goto("/bank/new");
    await teacher.getByLabel("Topic", { exact: true }).selectOption({ label: "Triangles" });
    await teacher.getByLabel("Type", { exact: true }).selectOption("short");
    await teacher.getByLabel("Marks", { exact: true }).fill("2");
    await teacher
      .getByLabel("Question", { exact: true })
      .fill(`Name the angles. ${stamp} $\\angle A$`);
    await teacher.getByLabel("Source", { exact: true }).fill("My own notes");
    await teacher.getByLabel("Permission to use").fill("Own work");
    await teacher.getByRole("button", { name: /review/i }).click();
    await expect(teacher.getByText("Add the approved answer.").first()).toBeVisible();
    await teacher.getByLabel("Approved answer").fill("$\\angle A$");
    await teacher.getByRole("button", { name: /review/i }).click();
    await expect(teacher).toHaveURL(/\/bank\/[0-9a-f-]{36}/);
    questionUrl = teacher.url();
    await expect(teacher.getByRole("button", { name: "Approve", exact: true })).toHaveCount(0);

    const reviewer = await browser.newPage({ storageState: sessionFile("reviewer") });
    await reviewer.goto(questionUrl);
    await reviewer.getByRole("button", { name: "Return to writer" }).click();
    await expect(reviewer.getByText("Say what needs to change.")).toBeVisible();
    await reviewer.getByRole("button", { name: "Approve", exact: true }).click();
    await expect(reviewer.getByText("Approved", { exact: true }).first()).toBeVisible();
    await teacher.close();
    await reviewer.close();
  });
});

test.describe("as the teacher", () => {
  test.use({ storageState: sessionFile("teacher") });
  let testUrl = "";

  test("a blueprint makes a full 40-mark paper", async ({ page }) => {
    await page.goto("/tests/new");
    await page.getByLabel("Start from a template").selectOption({ index: 1 });
    await page.getByLabel("Test title").fill(TITLE);
    await page.getByLabel("Total marks").fill("50");
    await expect(page.getByText(/add to 40 marks, but the test is out of 50/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Create test" })).toBeDisabled();
    await page.getByLabel("Total marks").fill("40");
    await expect(page.getByText("10 of 10 available")).toBeVisible();
    await page.getByRole("button", { name: "Create test" }).click();
    await expect(page).toHaveURL(/\/editor$/);
    testUrl = page.url().replace(/\/editor$/, "");
    await expect(page.getByRole("button", { name: /^Select question/ })).toHaveCount(19);
    await expect(page.getByText("All slots are filled")).toBeVisible();
  });

  test("a question can be swapped, then the paper is approved and printed", async ({ page }) => {
    await page.goto(`${testUrl}/editor`);
    await page.getByRole("button", { name: "Select question 1", exact: true }).click();
    const panel = page.getByRole("complementary", { name: "Question 1", exact: true });
    const candidate = panel.locator("button.candidate").first();
    const text = await candidate.locator(".katex-mathml, .hint").first().textContent();
    await candidate.click();
    await expect(page.getByText("Question replaced")).toBeVisible();
    expect(text).toBeTruthy();
    await panel.getByRole("button", { name: "Move down" }).click();
    await expect(page.getByText("Question moved")).toBeVisible();

    await confirm(page, "Review and approve", "Approve paper");
    await expect(page).toHaveURL(/\/preview/);
    await expect(page.getByText("Approved", { exact: true }).first()).toBeVisible();
    await pdf(page, "Question paper PDF");
    await pdf(page, "Answer key PDF");
    // The approved paper has no editor any more.
    await page.goto(`${testUrl}/editor`);
    await expect(page.getByRole("button", { name: "Review and approve" })).toHaveCount(0);
  });

  test("marks are entered, corrected and verified, and blanks are never zero", async ({ page }) => {
    await page.goto(testUrl.replace("/tests/", "/results/"));
    const rows = page.locator("table.marks tbody tr");
    const students = await rows.count();
    for (let row = 0; row < students; row++) {
      const cells = rows.nth(row).locator("input");
      const count = await cells.count();
      for (let i = 0; i < count; i++) {
        const max = (await cells.nth(i).getAttribute("aria-label"))!.split("out of ")[1]!;
        await cells.nth(i).fill(row === 0 && i === 0 ? "" : i % 2 ? "0" : max);
      }
    }
    await rows.nth(1).locator("input").first().fill("9");
    await expect(page.getByText(/question 1: Maximum is 1/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Save marks" })).toBeDisabled();
    await rows.nth(1).locator("input").first().fill("1");
    await rows
      .nth(2)
      .getByRole("button", { name: /absent/ })
      .click();
    await page.getByRole("button", { name: "Save marks" }).click();
    await expect(page.getByRole("button", { name: "Marks saved" })).toBeVisible();
    await page.reload();
    await expect(page.getByText("1 mark is missing for MSC-01.")).toBeVisible();
    await expect(rows.nth(0)).toContainText("1 missing");
    await expect(page.getByRole("button", { name: "Verify marks" })).toBeDisabled();

    await rows.nth(0).locator("input").first().fill("0.5");
    await page.getByRole("button", { name: "Save marks" }).click();
    await confirm(page, "Verify marks", "Verify marks");
    await expect(page.getByText("These marks are verified and locked.")).toBeVisible();
    await page.getByRole("button", { name: "Reopen marks" }).click();
    await page.getByLabel("Reason for the correction").fill("Added up wrongly");
    await page.getByRole("dialog").getByRole("button", { name: "Reopen marks" }).click();
    await expect(page.getByRole("button", { name: "Verify marks" })).toBeEnabled();
    const csv = await page.request.get(
      (await page.getByRole("link", { name: "Export marks (CSV)" }).getAttribute("href"))!,
    );
    expect(await csv.text()).toContain("MSC-03,AB,AB");
  });

  test("topic results lead to an approved worksheet", async ({ page }) => {
    await page.goto(testUrl.replace("/tests/", "/results/") + "/insights");
    await expect(page.getByRole("row", { name: /Triangles/ })).toBeVisible();
    await page.getByLabel("Teacher notes for this test").fill("Revise angle sums on Monday.");
    await page.getByRole("button", { name: "Save notes" }).click();
    await expect(page.getByText("Notes saved")).toBeVisible();
    await page.getByRole("link", { name: "Create worksheet" }).click();
    await page.getByLabel("Title").fill(`Practice ${stamp}`);
    const picks = page.locator("label.pick input");
    await expect(picks.first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Save draft" })).toBeDisabled();
    for (const i of [0, 1, 2]) await picks.nth(i).check();
    await expect(page.getByText("3 questions chosen")).toBeVisible();
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page.getByRole("heading", { name: `Practice ${stamp}` })).toBeVisible();
    await confirm(page, "Review and approve", "Approve worksheet");
    await expect(page.getByRole("link", { name: "Worksheet PDF" })).toBeVisible();
    await pdf(page, "Worksheet PDF");
    await pdf(page, "Answer sheet PDF");
  });

  test("a change after approval makes a new revision and keeps the old one", async ({ page }) => {
    await page.goto(`${testUrl}/preview`);
    await page.getByRole("button", { name: "Make a new revision" }).click();
    await expect(page).toHaveURL(/\/editor$/);
    await expect(page.getByText(/revision 2/)).toBeVisible();
    await page.goto(`${testUrl}/preview?revision=1`);
    await expect(page.getByRole("link", { name: "Question paper PDF" })).toBeVisible();
  });
});

test.describe("as the owner", () => {
  test.use({ storageState: sessionFile("owner") });
  test("settings refuse a name as a student code and add a real code", async ({ page }) => {
    await page.goto("/settings?tab=batches");
    await page.getByLabel("Class batch").selectOption({ label: "Class 9 B" });
    await page.getByLabel("Code", { exact: true }).fill("Asha");
    await page.getByRole("button", { name: "Add code" }).click();
    await expect(page.getByText(/with a digit/)).toBeVisible();
    await page.getByLabel("Code", { exact: true }).fill("MSC-77");
    await page.getByRole("button", { name: "Add code" }).click();
    await expect(page.getByText("MSC-77", { exact: true })).toBeVisible();
  });
});
