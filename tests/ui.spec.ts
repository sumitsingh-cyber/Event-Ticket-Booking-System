import { test, expect, type Page } from "@playwright/test";
async function login(page: Page, register = false) {
  await page.goto("/");
  await page
    .getByRole("button", { name: register ? "Sign up" : "Log in", exact: true })
    .click();
  const modal = page.getByRole("dialog");
  await modal
    .getByLabel("Email")
    .fill(
      register ? "buyer" + Date.now() + "@example.org" : "operator@example.org",
    );
  await modal.getByLabel("Password").fill("browser-admin-only");
  await modal
    .getByRole("button", { name: register ? "Create account" : "Log in" })
    .click();
  await expect(modal).toBeHidden();
}
test("discover, filter, book a pair and cancel after refresh", async ({
  page,
}) => {
  await login(page, true);
  await page.getByRole("button", { name: "Next event" }).click();
  await page.getByRole("button", { name: "Art", exact: true }).click();
  await expect(page.locator("article")).toHaveCount(1);
  await page.getByRole("button", { name: "All", exact: true }).click();
  await page.getByPlaceholder("Search events, venues…").fill("wheel");
  await expect(page.locator("article")).toHaveCount(1);
  await page.locator("article").getByText("Book", { exact: true }).click();
  await page.getByLabel("Tickets", { exact: true }).fill("2");
  await page.getByText("Confirm booking").click();
  await expect(page.getByText("CONFIRMED", { exact: true })).toBeVisible();
  await page.screenshot({ path: "docs/wallet.jpg" });
  await page.reload();
  await page.getByText("My bookings", { exact: true }).first().click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByText("Cancel booking", { exact: true }).click();
  await expect(page.getByText("CANCELLED", { exact: true })).toBeVisible();
});
test("admin creates, replenishes, edits and deletes", async ({ page }) => {
  await login(page);
  await page.getByText("Manage", { exact: true }).click();
  await page.getByText("New event", { exact: true }).click();
  const modal = page.getByRole("dialog");
  for (const [label, value] of Object.entries({
    Name: "Browser gig",
    Code: "B" + Date.now(),
    Venue: "Auditorium",
    Category: "Music",
    Price: "100",
    Seats: "3",
    Starts: "2035-07-10T12:30",
  }))
    await modal.getByLabel(label).fill(value);
  await modal.getByText("Save event").click();
  const row = page.locator("article").filter({ hasText: "Browser gig" });
  await expect(row).toBeVisible();
  await page.screenshot({ path: "docs/admin.jpg" });
  await row.getByText("Add seats").click();
  await modal.getByLabel("Seats").fill("4");
  await modal.getByRole("button", { name: "Add seats" }).click();
  await expect(row).toContainText("7 seats");
  await row.getByText("Edit").click();
  await modal.getByLabel("Price").fill("200");
  await modal.getByText("Save event").click();
  await expect(row).toContainText("200");
  await row.getByText("Delete").click();
  await modal.getByText("Delete event").click();
  await expect(row).toHaveCount(0);
});
test("visitor discovery fits mobile, search and sold out state work", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByText("Sunset Frequency").first()).toBeVisible();
  await page.screenshot({ path: "docs/mobile.jpg" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.getByPlaceholder("Search events, venues…").fill("jazz");
  await expect(page.getByText("Sold out").first()).toBeDisabled();
});

test("loaded featured artwork and visitor catalog", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto("/");
  await expect(page.locator("article")).toHaveCount(10);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode()));
  });
  await page.screenshot({ path: "docs/discover.jpg", quality: 92 });
});
