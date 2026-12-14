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
  if (register) {
    await modal.getByLabel("Full name").fill("Anaya Singh");
    await modal
      .getByLabel("Confirm password", { exact: true })
      .fill("browser-admin-only");
  }
  await modal
    .getByLabel("Password", { exact: true })
    .fill("browser-admin-only");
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

test("Gatherly sign-up guides confirmation, restores identity and signs out", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Gatherly/);
  await page.getByText("Sign up", { exact: true }).click();
  const modal = page.getByRole("dialog");
  await expect(modal.getByLabel("Full name")).toBeVisible();
  await page.screenshot({ path: "docs/signup.jpg", quality: 90 });
  await modal.getByLabel("Full name").fill("Mira Rao");
  await modal.getByLabel("Email").fill("mira@example.org");
  await modal.getByLabel("Password", { exact: true }).fill("test-password-42");
  await modal
    .getByRole("button", { name: "Show password", exact: true })
    .click();
  await expect(modal.getByLabel("Password", { exact: true })).toHaveAttribute(
    "type",
    "text",
  );
  await modal.getByLabel("Confirm password", { exact: true }).fill("wrong");
  await expect(modal.getByText("Passwords do not match")).toBeVisible();
  await expect(
    modal.getByRole("button", { name: "Create account" }),
  ).toBeDisabled();
  await modal
    .getByLabel("Confirm password", { exact: true })
    .fill("test-password-42");
  await modal.getByRole("button", { name: "Create account" }).click();
  const account = page.getByRole("button", { name: "Account", exact: true });
  await expect(account).toBeVisible();
  await page.reload();
  await account.click();
  await expect(modal).toContainText("Mira Rao");
  await modal.getByText("Log out").click();
  await page.getByText("Log in", { exact: true }).click();
  await expect(modal.getByLabel("Confirm password")).toHaveCount(0);
  await modal.getByLabel("Email").fill("mira@example.org");
  await modal.getByLabel("Password", { exact: true }).fill("test-password-42");
  await modal.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(account).toBeVisible();
});
test("landing page links to real inventory and fits mobile", async ({
  page,
}) => {
  await page.goto("/");
  const heading = page.getByRole("heading", { name: /Find your next/i });
  await expect(heading).toBeVisible();
  await page.getByRole("button", { name: "Next event" }).click();
  await expect(page.locator(".showcase")).toContainText("Indie After Hours");
  await page
    .getByRole("button", { name: "Explore events", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Discover events" }),
  ).toBeInViewport();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload();
  await expect(heading).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await page.getByRole("button", { name: /View Sunset Frequency/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Welcome back");
});

test("My bookings resumes after guest login", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "My bookings" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Email").fill("operator@example.org");
  await dialog
    .getByLabel("Password", { exact: true })
    .fill("browser-admin-only");
  await dialog.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "My bookings" }),
  ).toBeVisible();
});
test("an open checkout closes sales at the event start", async ({ page }) => {
  await login(page, true);
  const row = page.locator("article").filter({ hasText: "Indie After Hours" });
  await row.getByRole("button", { name: "Book", exact: true }).click();
  const submit = page.getByRole("button", { name: "Confirm booking" });
  await expect(submit).toBeEnabled();
  await page.clock.setFixedTime(new Date(Date.now() + 30 * 86400000));
  await expect(row.getByRole("button", { name: "Started" })).toBeDisabled();
  await expect(submit).toBeDisabled();
});
test("an open cancellation dialog respects the event cutoff", async ({
  page,
}) => {
  await login(page, true);
  await page
    .locator("article")
    .filter({ hasText: "Cubbon Park Run Club" })
    .getByText("Book", { exact: true })
    .click();
  await page.getByText("Confirm booking").click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  const submit = page.getByRole("button", {
    name: "Cancel booking",
    exact: true,
  });
  await expect(submit).toBeEnabled();
  await page.clock.setFixedTime(new Date(Date.now() + 30 * 86400000));
  await expect(submit).toBeDisabled();
});
test("a customer can combine venue, date and price in discovery", async ({
  page,
}) => {
  await login(page, true);
  await page.getByPlaceholder("Search events, venues…").fill("Clay Station");
  await page.getByRole("button", { name: "Filters" }).click();
  const modal = page.getByRole("dialog");
  await modal.getByLabel("From", { exact: true }).fill("2020-01-01");
  await modal.getByLabel("To", { exact: true }).fill("2099-01-01");
  await modal.getByLabel("Min price").fill("1200");
  await modal.getByLabel("Max price").fill("1200");
  await modal.getByText("Apply filters").click();
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.locator("article")).toContainText("Pottery on the Wheel");
  await expect(
    page.getByRole("button", { name: "Manage", exact: true }),
  ).toHaveCount(0);
});
test("discovery shortcuts show free events and hide sold-out inventory", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Free only" }).click();
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.locator("article")).toContainText("Cubbon Park");
  await page.getByText("Reset", { exact: true }).click();
  await page.getByRole("button", { name: "Available only" }).click();
  await expect(page.locator("article")).toHaveCount(9);
  await expect(page.getByText("Sold out")).toHaveCount(0);
});
test("ticket wallet survives a lost booking response and exports an event calendar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, true);
  const keys: string[] = [];
  await page.route("**/api/events/*/book", async (route) => {
    keys.push(route.request().headers()["idempotency-key"]);
    if (keys.length === 1) {
      await route.fetch();
      await route.abort("failed");
    } else await route.continue();
  });
  await page
    .locator("article")
    .filter({ hasText: "Pottery on the Wheel" })
    .getByText("Book", { exact: true })
    .click();
  const confirm = page.getByText("Confirm booking");
  await confirm.click();
  await expect(page.getByRole("alert")).toBeVisible();
  await confirm.click();
  await expect(page.getByText("CONFIRMED", { exact: true })).toBeVisible();
  expect(keys).toHaveLength(2);
  expect(keys[0]).toBeTruthy();
  expect(keys[1]).toBe(keys[0]);
  await expect(page.locator("article")).toHaveCount(1);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Add to calendar" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/\.ics$/);
  const { readFile } = await import("node:fs/promises");
  const calendar = await readFile(await file.path(), "utf8");
  expect(calendar).toContain("SUMMARY:Pottery on the Wheel");
  expect(calendar).toMatch(/DTSTART:\d{8}T\d{6}Z/);
  expect(calendar).not.toContain("example.org");
  await expect(
    page.getByRole("button", { name: "Print ticket" }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByText("Cancel booking").click();
  await expect(page.getByText("CANCELLED", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Add to calendar" })).toHaveCount(
    0,
  );
});
test("organizer sees inventory and confirmed booking value", async ({
  page,
}) => {
  await login(page);
  await page.getByText("Manage", { exact: true }).click();
  await expect(page.getByText("Booking value", { exact: true })).toBeVisible();
  await expect(page.getByText("Tickets booked", { exact: true })).toBeVisible();
  await expect(
    page.locator("article").first().getByRole("progressbar"),
  ).toBeVisible();
});
test("print isolates the selected ticket and shows the original unit price", async ({
  page,
}) => {
  await login(page, true);
  for (const n of [1, 2]) {
    await page
      .locator("article")
      .filter({ hasText: "Pottery on the Wheel" })
      .getByText("Book", { exact: true })
      .click();
    await page.getByText("Confirm booking").click();
    await expect(page.locator(".pass")).toHaveCount(n);
    if (n === 1)
      await page.getByRole("button", { name: "Discover", exact: true }).click();
  }
  const selected = page.locator(".pass").last();
  await page.evaluate(() => {
    window.print = () => {};
  });
  await selected.getByText("Print ticket").click();
  await page.emulateMedia({ media: "print" });
  await expect(selected).toBeVisible();
  await expect(page.locator(".pass").first()).toBeHidden();
  await expect(selected).toContainText("1,200 each");
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await expect(page.locator(".pass").first()).toBeVisible();
});
test("share a public event, open directions and resume guest checkout", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page
    .getByRole("button", { name: "Details for Pottery on the Wheel" })
    .click({ timeout: 4000 });
  const details = page.getByRole("dialog", { name: "Event details" });
  await expect(
    details.getByRole("heading", { name: "Pottery on the Wheel" }),
  ).toBeVisible();
  const map = await details
    .getByRole("link", { name: "Directions" })
    .getAttribute("href");
  expect(new URL(map!).searchParams.get("destination")).toContain(
    "Clay Station",
  );
  await details.getByRole("button", { name: "Copy link" }).click();
  await expect(details.getByText("Link copied")).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(link).search).toMatch(/^\?event=[a-f0-9-]+$/);
  await page.goto(link);
  await expect(details).toContainText("Clay Station");
  await page.screenshot({ path: "docs/details.jpg" });
  await details.getByRole("button", { name: "Book", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Log in" })).toBeVisible();
});
test("mobile agenda follows filters, saves, and prevents sold out checkout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Agenda view" })
    .click({ timeout: 4000 });
  await expect(page.locator(".agenda article")).toHaveCount(10);
  const dates = await page
    .locator(".agenda time")
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("datetime")));
  expect(dates).toHaveLength(10);
  expect(dates).toEqual([...dates].sort());
  await page
    .getByRole("button", { name: "Save Jazz by Candlelight", exact: true })
    .click();
  await page.getByRole("button", { name: "Saved", exact: true }).click();
  await expect(page.locator(".agenda article")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Details for Jazz by Candlelight" })
    .click();
  await expect(page.getByRole("dialog").getByText("Sold out")).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Discover", exact: true }).click();
  await page.getByText("Available only").click();
  await expect(page.locator(".agenda article")).toHaveCount(9);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.locator("#discover").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "docs/agenda.jpg" });
  await page.getByRole("button", { name: "Grid view" }).click();
  await expect(page.locator("article.card")).toHaveCount(9);
});
test("unavailable shared events leave discovery usable", async ({ page }) => {
  await page.goto("/?event=missing");
  await expect(page.getByText("This event is no longer listed.")).toBeVisible();
  await expect(page.locator("article")).toHaveCount(10);
});
test("landing footer connects discovery, accounts and booking help", async ({
  page,
}) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await expect(footer).toBeVisible();
  await expect(page.locator("article")).toHaveCount(10);
  await footer.scrollIntoViewIfNeeded();
  await footer.screenshot({ path: "docs/footer.jpg" });
  await expect(footer.getByRole("link", { name: "GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/sumitsingh-cyber/Event-Ticket-Booking-System",
  );
  await footer.getByText("Can I cancel a booking?").click();
  await expect(footer.getByText(/before the event starts/)).toBeVisible();
  await footer.getByText("All events").click();
  await expect(page.locator("#discover")).toBeInViewport();
  await footer.getByText("Free events").click();
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.locator("#discover")).toBeInViewport();
  await page.getByText("Reset", { exact: true }).click();
  await footer.getByText("Seats available").click();
  await expect(page.locator("article")).toHaveCount(9);
  await page.getByText("Reset", { exact: true }).click();
  await footer.getByText("Ticket wallet").click();
  await expect(page.getByRole("dialog", { name: "Log in" })).toBeVisible();
  await page.keyboard.press("Escape");
  await footer.getByText("Join Gatherly").click();
  await expect(page.getByRole("dialog", { name: "Sign up" })).toBeVisible();
  await page.keyboard.press("Escape");
  await footer.getByText("Saved events").click();
  await expect(
    page.getByRole("heading", { name: "Saved", exact: true }),
  ).toBeVisible();
  await expect(footer).toHaveCount(0);
});
test("mobile footer clears bottom navigation and returns to top", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.locator("article")).toHaveCount(10);
  const footer = page.getByRole("contentinfo");
  await expect(footer).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.screenshot({ path: "docs/footer-mobile.jpg" });
  const back = footer.getByText("Back to top");
  const box = await back.boundingBox();
  expect(box!.y + box!.height).toBeLessThan(
    (await page.locator("header nav").boundingBox())!.y,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await back.click();
  await expect(page.locator("header")).toBeInViewport();
});
