import { expect, test } from "@playwright/test";
import { DEMO_PASSWORD } from "../../lib/demo/logins";
import { LOGINS, sessionFile, type Who } from "./helpers";

for (const who of Object.keys(LOGINS) as Who[]) {
  test(`sign in as ${who}`, async ({ page }) => {
    await page.goto("/today");
    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel("Email").fill(LOGINS[who]);
    if (who === "owner") {
      await page.getByLabel("Password").fill("not-the-password");
      await page.getByRole("button", { name: "Sign in" }).click();
      await expect(page.getByText("do not match")).toBeVisible();
    }
    await page.getByLabel("Password").fill(DEMO_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/today$/);
    const cookie = (await page.context().cookies()).find((c) => c.name.includes("session_token"));
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" });
    await page.context().storageState({ path: sessionFile(who) });
  });
}
