import { expect, test } from "@playwright/test";

test("piano loads, plays, and remembers settings", async ({ page }) => {
  // Chromium reports Content Security Policy violations as console errors.
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(`${message.text()} (${message.location().url})`);
    }
  });
  page.on("pageerror", (error) => errors.push(String(error)));

  // Vercel Analytics serves this script only on Vercel.
  await page.route("**/_vercel/insights/script.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" }),
  );

  await page.goto("/");

  await test.step("audio samples finish loading", async () => {
    const tab = page.getByRole("tab", { name: "Ear Training" });
    // Clicks before hydration are lost.
    await expect(async () => {
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true", {
        timeout: 500,
      });
    }).toPass();
    // Stays disabled until every sample is decoded.
    await expect(
      page.getByRole("button", { name: "Start ear training" }),
    ).toBeEnabled({ timeout: 15_000 });
  });

  await test.step("a computer key lights up its piano key", async () => {
    const litKeys = page.locator(".piano-key.is-active");
    await page.keyboard.down("z");
    await expect(litKeys).toHaveCount(1);
    await expect(litKeys).toHaveAttribute("data-note-name", "C3");
    await page.keyboard.up("z");
    await expect(litKeys).toHaveCount(0);
  });

  await test.step("a changed setting survives a reload", async () => {
    await page.getByRole("tab", { name: "Settings" }).click();
    const noteNames = page.getByRole("button", { name: "Note names" });
    await expect(noteNames).toHaveAttribute("aria-pressed", "false");
    await noteNames.click();
    await expect(noteNames).toHaveAttribute("aria-pressed", "true");
    // Saving is debounced.
    await expect
      .poll(() => page.evaluate(() => Object.values(localStorage).join()))
      .toContain('"noteNamesEnabled":true');
    await page.reload();
    await expect(noteNames).toHaveAttribute("aria-pressed", "true");
  });

  expect(errors).toEqual([]);
});
