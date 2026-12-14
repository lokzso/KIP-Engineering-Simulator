import { chromium, webkit } from "@playwright/test";
import { strict as assert } from "node:assert";
for (const browser of [chromium, webkit]) {
  const instance = await browser.launch({
    executablePath:
      browser === chromium ? process.env.CHROMIUM_BIN : process.env.WEBKIT_BIN,
  });
  try {
    const page = await instance.newPage({
      offline: true,
      viewport: { width: 1280, height: 800 },
    });
    page.on("pageerror", (e) => console.error(e.message));
    page.setDefaultTimeout(8000);
    const file = new URL("../offline/KIP.html", import.meta.url);
    if (browser === chromium) {
      await page.route("https://kip.invalid/", (route) =>
        route.fulfill({
          path: file.pathname,
          contentType: "text/html; charset=utf-8",
        }),
      );
      await page.goto("https://kip.invalid/");
    } else await page.goto(file.href);
    await page.getByText("Запустить", { exact: true }).click();
    const b = await page
      .locator('[data-name="SB1"] rect')
      .first()
      .boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.waitForSelector('[data-name="HL1"][data-active="true"]');
    await page.mouse.up();
    await page.getByText("Остановить", { exact: true }).click();
    await page.locator('[data-kind="resistor"]').click();
    await page.getByTitle("Сохранить", { exact: true }).click();
    await page.waitForSelector(
      '.entries div:has-text("Проект сохранён"),.entries div:has-text("Ошибка IndexedDB")',
    );
    await page.reload();
    await page.waitForSelector("[data-name]");
    const count = await page.locator("[data-name]").count();
    console.log(browser.name(), "relay OK, parts after reload", count);
    assert.equal(count, 6);
  } finally {
    await instance.close();
  }
}
