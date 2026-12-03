import { expect, test } from "@playwright/test";

test.describe("landing", () => {
  test("says what it does and links to the working pages", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Match every payment to its bank record.");
    await expect(page.getByRole("link", { name: "See how it works" })).toBeVisible();
    await page.getByRole("link", { name: "Try the workbench" }).click();
    await expect(page).toHaveURL(/workbench/);
  });

  test("has a skip link and a main landmark", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("main#main")).toHaveCount(1);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to the content" })).toBeFocused();
  });
});

test.describe("how it works", () => {
  test("switches from matches to the flow network and plays to the end", async ({ page }) => {
    await page.goto("/stage");
    await page.getByRole("group", { name: "View" }).getByRole("button", { name: "Flow network" }).click();
    await expect(page.getByText(/units of flow/)).toBeVisible();
    await page.getByRole("button", { name: "Next step" }).click();
    await expect(page.getByText(/Path found/)).toBeVisible();
    for (let i = 0; i < 6; i++) if (await page.getByRole("button", { name: "Next step" }).isEnabled()) await page.getByRole("button", { name: "Next step" }).click();
    await expect(page.getByText(/this is the maximum/)).toBeVisible();
  });
});

test.describe("the trace", () => {
  test("plays greedy to the end without switching method", async ({ page }) => {
    await page.goto("/stage");
    const greedy = page.getByRole("button", { name: "Greedy" });
    await expect(page.getByText(/looks unpaid/)).toBeVisible({ timeout: 10000 });
    await expect(greedy).toHaveAttribute("aria-pressed", "true");
    await page.waitForTimeout(3000);
    await expect(greedy).toHaveAttribute("aria-pressed", "true");
  });

  test("explains the backward step in words and shows the search on request", async ({ page }) => {
    await page.goto("/stage");
    await page.getByRole("group", { name: "View" }).getByRole("button", { name: "Flow network" }).click();
    await page.getByRole("button", { name: "Step 3" }).click();
    await expect(page.getByText("S1 is held by T1, so go back to T1.")).toBeVisible();
    await expect(page.getByText(/Search 4: no path/)).toBeVisible();
    await page.getByRole("button", { name: "Show the search" }).click();
    await expect(page.getByText("Looked at, in order: Source, T2, S1, T1, S2, Sink.", { exact: false })).toBeVisible();
  });
});

test.describe("workbench", () => {
  test("matches a simulated day and shows a result", async ({ page }) => {
    await page.goto("/workbench");
    await expect(page.getByText(/of 2,000 payments matched/)).toBeVisible();
    await expect(page.getByText("Matched by reference")).toBeVisible();
  });

  test("confirming an ambiguous match is remembered across a reload", async ({ page }) => {
    await page.goto("/workbench");
    await page.getByRole("button", { name: /^TX-\d+.*Matched, check needed/ }).first().click();
    await page.getByRole("button", { name: "Confirm this match" }).click();
    await expect(page.getByText(/You have made 1 decision/)).toBeVisible();
    await page.reload();
    await expect(page.getByText(/You have made 1 decision/)).toBeVisible();
    await page.getByRole("button", { name: "Clear all" }).click();
    await page.getByRole("button", { name: "Really clear all?" }).click();
    await expect(page.getByText(/Confirm or reject a match/)).toBeVisible();
  });

  test("reads the user's own files through the column mapper", async ({ page }) => {
    await page.goto("/workbench");
    await page.getByText(/of 2,000 payments matched/).waitFor();
    const payments = "Txn ID,Txn Amount,Value Date,Narration\nP1,500,15/01/2026 10:00,Shop\nP2,850,15/01/2026 10:05,Shop";
    const bank = "id,amount,date,description\nB1,500,15/01/2026 10:02,Shop\nB2,850,15/01/2026 10:06,Shop";
    const upload = async (name: string, csv: string, side: RegExp) => {
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("button", { name: side }).click()]);
      await chooser.setFiles({ name, mimeType: "text/csv", buffer: Buffer.from(csv) });
      await expect(page.getByRole("dialog")).toBeVisible();
      await expect(page.getByText(/All 2 rows can be read/)).toBeVisible();
      await page.getByRole("button", { name: /Use these 2 rows/ }).click();
    };
    await upload("payments.csv", payments, /Upload payments CSV/);
    await expect(page.getByText(/Payments are ready/)).toBeVisible();
    await upload("bank.csv", bank, /Upload bank CSV/);
    await expect(page.getByText(/of 2 payments matched/)).toBeVisible();
    await expect(page.getByText(/Reading payments.csv and bank.csv/)).toBeVisible();
  });

  test("explains a file that cannot be read", async ({ page }) => {
    await page.goto("/workbench");
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("button", { name: /Upload payments CSV/ }).click()]);
    await chooser.setFiles({ name: "empty.csv", mimeType: "text/csv", buffer: Buffer.from("id,amount,at") });
    await expect(page.locator('.notice[data-tone="error"]')).toContainText(/at least one record/);
  });

  test("moves around the pixel field with the keyboard", async ({ page, isMobile }) => {
    test.skip(isMobile, "needs a keyboard");
    await page.goto("/workbench");
    await page.getByText(/of 2,000 payments matched/).waitFor();
    await page.getByRole("application").focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(page.locator("p.numeral", { hasText: "TX-00001" })).toBeVisible();
  });
});

test.describe("experiments", () => {
  test("runs live and finishes with a result", async ({ page }) => {
    await page.goto("/lab");
    await expect(page.getByRole("button", { name: "Run again" })).toBeVisible({ timeout: 50_000 });
    await expect(page.getByText(/more true pairs found than greedy/)).toBeVisible();
  });
});

test.describe("report and presenter mode", () => {
  test("renders the report inside the app", async ({ page }) => {
    await page.goto("/report");
    await expect(page.getByRole("heading", { name: /What maximum does not guarantee/i })).toBeVisible();
  });

  test("starts the walkthrough and shows speaker notes", async ({ page }) => {
    await page.goto("/present");
    await page.getByRole("button", { name: "Start the walkthrough" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Two records of the same money/i);
    await expect(page.getByText("Say this")).toBeVisible();
    await page.getByRole("button", { name: "Next scene" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/The obvious method/i);
  });
});

test.describe("laptop extras", () => {
  test.skip(({ isMobile }) => isMobile, "needs a keyboard");

  test("the keyboard reviews matches and the stamp lands", async ({ page }) => {
    await page.goto("/workbench");
    await page.getByText(/of 2,000 payments matched/).waitFor();
    await page.keyboard.press("j");
    while (!(await page.getByRole("button", { name: "Confirm this match" }).count())) await page.keyboard.press("j");
    await page.keyboard.press("c");
    await expect(page.getByText("CONFIRMED", { exact: true })).toBeVisible();
    await expect(page.getByText(/You have made 1 decision/)).toBeVisible();
  });

  test("Ctrl+K opens the palette and jumps to a page", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Control+k");
    await page.getByLabel("Search pages").fill("rep");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/report/);
  });

  test("the report has a contents rail that follows the reading", async ({ page }) => {
    await page.goto("/report");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await page.getByRole("navigation", { name: "Contents" }).getByRole("link", { name: /Scale/ }).click();
    await expect(page.getByRole("navigation", { name: "Contents" }).getByRole("link", { name: /Scale/ })).toHaveAttribute("aria-current", "location");
  });
});

test("an unknown address gets the designed not-found page", async ({ page }) => {
  const res = await page.goto("/nowhere");
  expect(res?.status()).toBe(404);
  await expect(page.getByText("This page isn’t in the ledger.")).toBeVisible();
});

test("no page logs errors to the console", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  for (const path of ["/", "/stage", "/workbench", "/lab", "/report", "/present"]) {
    await page.goto(path);
    await page.waitForTimeout(1200);
  }
  expect(errors).toEqual([]);
});
