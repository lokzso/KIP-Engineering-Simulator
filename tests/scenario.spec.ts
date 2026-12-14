import { test, expect } from "@playwright/test";
test("проект с реле от чистого листа до повторного открытия", async ({
  page: p,
  isMobile,
}, info) => {
  await p.goto("/");
  const click = async (selector: string) => {
    const el = p.locator(selector).first();
    if (isMobile) await el.tap();
    else await el.click();
  };
  const tip = (s: string) => click('[title="' + s + '"]');
  const pin = (s: string) => click('[data-terminal="' + s + '"]');
  await expect(p.locator("[data-name]")).toHaveCount(5);
  await p.screenshot({
    path: "test-results/" + info.project.name + ".png",
    scale: "css",
  });
  await tip("Меню проекта");
  await p.getByText("Новый проект", { exact: true }).first().click();
  await p.locator('[name="project"]').fill("Проверка");
  await p.getByText("Создать проект").click();
  for (const k of ["supply", "button", "relay", "lamp"]) {
    if (isMobile) await p.locator("nav button").first().tap();
    await click('[data-kind="' + k + '"]');
  }
  for (const a of [
    "G1.+",
    "SB1.13",
    "SB1.14",
    "K1.A1",
    "K1.A2",
    "G1.−",
    "G1.+",
    "K1.1.13",
    "K1.1.14",
    "HL1.X1",
    "HL1.X2",
    "G1.−",
  ])
    await pin(a);
  await expect(p.locator("[data-wire]")).toHaveCount(6);
  await p.getByText("Запустить", { exact: true }).click();
  for (const [color, name] of [
    ["Красный", "K1.A1"],
    ["Чёрный", "K1.A2"],
  ]) {
    if (isMobile) await p.locator("nav button").nth(1).tap();
    await tip(color + " щуп");
    await pin(name);
  }
  const reading = p.getByTestId("reading");
  await expect(reading).toHaveText("0.00");
  const box = (await p
    .locator('[data-name="SB1"] rect')
    .first()
    .boundingBox())!;
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down();
  for (const name of ["K1", "HL1"])
    await expect(p.locator('[data-name="' + name + '"]')).toHaveAttribute(
      "data-active",
      "true",
    );
  await expect(reading).toHaveText("24.00");
  await p.mouse.up();
  await expect(reading).toHaveText("0.00");
  await p.getByText("Остановить", { exact: true }).click();
  if (isMobile) await p.locator("nav button").last().tap();
  if (isMobile) await p.getByText("Сохранить", { exact: true }).click();
  else await tip("Сохранить");
  await expect(
    p.locator(".entries > div").filter({ hasText: "Проект сохранён" }),
  ).toHaveCount(1);
  await p.reload();
  await expect(p.locator("[data-wire]")).toHaveCount(6);
  await expect(p.locator(".projectName")).toHaveText("Проверка");
});
test("общие клеммы монтажа и схемы", async ({ page: p, isMobile }) => {
  await p.goto("/");
  const toggle = () =>
    isMobile
      ? p.getByTitle("Шкаф", { exact: true }).click()
      : p.locator(".sheet").getByText("Шкаф").click();
  await toggle();
  async function mount(label: string) {
    if (isMobile) await p.locator("nav button").first().click();
    await p.locator(".mount button").filter({ hasText: label }).first().click();
  }
  await mount("Установить");
  await p.locator(".mount button").filter({ hasText: "DIN" }).click();
  await p.locator(".mount button").filter({ hasText: "G1" }).click();
  await mount("K1 ·");
  for (const name of ["G1.+", "K1.A1"])
    await p.locator('[data-terminal="' + name + '"]').click();
  if (isMobile) await p.getByTitle("Схема", { exact: true }).click();
  else await p.getByText("Схема 1").click();
  await expect(p.locator("[data-wire]")).toHaveCount(7);
});
test("повторный запуск офлайн", async ({ page: p, context }) => {
  await p.goto("/");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.reload();
  await expect(p.locator("[data-name]")).toHaveCount(5);
  await context.setOffline(true);
  await p.reload();
  await expect(p.locator("[data-name]")).toHaveCount(5);
});
test("уровнемер 0–10 В", async ({ page: p, isMobile }) => {
  await p.goto("/");
  if (isMobile) await p.locator("nav button").first().tap();
  await p.locator('[data-kind="analog"]').click();
  if (isMobile) await p.locator("nav button").nth(2).tap();
  await p.getByLabel("Уровень", { exact: true }).fill("75");
  if (isMobile) await p.getByTitle("Свернуть", { exact: true }).last().click();
  await p.getByText("Запустить", { exact: true }).click();
  for (const [color, name] of [
    ["Красный", "LE1.OUT"],
    ["Чёрный", "LE1.0"],
  ]) {
    if (isMobile) await p.locator("nav button").nth(1).tap();
    await p.getByTitle(color + " щуп").click();
    await p.locator('[data-terminal="' + name + '"]').click();
  }
  await expect(p.getByTestId("reading")).toHaveText("7.50");
});
test("зачёт за собранную лампу", async ({ page: p }) => {
  await p.goto("/");
  await p.getByTitle("Практические задания").click();
  await p.getByText("Первая лампа", { exact: false }).first().click();
  await p.getByText("К схеме", { exact: true }).click();
  for (const a of ["G1.+", "HL1.X1", "G1.−", "HL1.X2"])
    await p.locator('[data-terminal="' + a + '"]').click();
  await p.getByTitle("Практические задания").click();
  await p.getByText("Проверить", { exact: true }).click();
  await expect(p.getByText("Зачёт · 100/100")).toBeVisible();
  await p.getByText("Все задания").click();
  await expect(p.getByText("1 из 31 заданий")).toBeVisible();
});
test("один цикл LAD", async ({ page: p, isMobile }) => {
  await p.goto("/");
  if (isMobile) await p.locator("nav button").last().tap();
  await p
    .getByText(isMobile ? "ПЛК · LAD" : "LAD", { exact: true })
    .last()
    .click();
  const d = p.getByRole("dialog");
  await d.getByText("Добавить ступень").click();
  await d.getByLabel("Уставка").fill("40");
  await d.getByText("Запустить").click();
  await d.getByText("Шаг 100 мс").click();
  await expect(d.getByText("M0=1")).toBeVisible();
});
test("просмотр 3D или явное предупреждение", async ({ page: p, isMobile }) => {
  await p.goto("/");
  if (isMobile) await p.getByTitle("Шкаф", { exact: true }).click();
  else await p.locator(".sheet").getByText("Шкаф").click();
  await p.getByText("3D", { exact: true }).click();
  await expect(
    p.locator(".cab canvas").or(p.getByText(/WebGL 2 недоступен/)),
  ).toBeVisible();
  console.log(
    test.info().project.name,
    (await p.locator(".cab canvas").count())
      ? "WebGL canvas"
      : "WebGL fallback",
  );
  await p.getByText("2D", { exact: true }).click();
  await expect(p.locator('.cab svg[viewBox^="-10"]')).toBeVisible();
});
test("сенсорные события, масштаб и поворот экрана", async ({ page: p }) => {
  await p.goto("/");
  const svg = p.locator("#diagram");
  await expect(svg).toBeVisible();
  const zoom = p.locator(".zoom span");
  const initial = Number((await zoom.innerText()).replace("%", ""));
  const b = (await svg.boundingBox())!;
  const event = async (type: string, id: number, x: number) =>
    svg.dispatchEvent(type, {
      pointerId: id,
      pointerType: "touch",
      clientX: b.x + x,
      clientY: b.y + b.height / 2,
      bubbles: true,
    });
  await event("pointerdown", 1, 20);
  await event("pointerdown", 2, 110);
  await event("pointermove", 2, 180);
  await event("pointerup", 2, 180);
  await event("pointerup", 1, 20);
  await expect
    .poll(async () => Number((await zoom.innerText()).replace("%", "")))
    .toBeGreaterThan(initial);
  await p.setViewportSize({ width: 844, height: 390 });
  await expect(p.getByText("Запустить", { exact: true })).toBeVisible();
  await expect(svg).toBeVisible();
  await expect
    .poll(() =>
      svg.evaluate((root) => {
        const frame = root.getBoundingClientRect();
        const all = root.querySelector("g")!.getBoundingClientRect();
        return (
          all.top >= frame.top &&
          all.bottom <= frame.bottom &&
          all.left >= frame.left &&
          all.right <= frame.right
        );
      }),
    )
    .toBe(true);
  await p.screenshot({
    path: "test-results/land-" + test.info().project.name + ".png",
    scale: "css",
  });
});
test("выгрузка схемы", async ({ page: p }) => {
  await p.goto("/");
  await p.getByTitle("Меню проекта").click();
  for (const type of ["SVG", "PNG"]) {
    const download = p.waitForEvent("download");
    await p.getByText(type, { exact: true }).click();
    expect((await download).suggestedFilename()).toContain(
      "." + type.toLowerCase(),
    );
  }
});
test("справочник, меню и учебник", async ({ page: p }) => {
  await p.goto("/");
  await p.getByTitle("Главное меню").click();
  await p.getByText("Справочник", { exact: true }).click();
  await p.getByPlaceholder("Поиск прибора").fill("Источник DC");
  await expect(p.locator(".book details")).toHaveCount(1);
  await p.getByTitle("Закрыть", { exact: true }).click();
  await p.getByTitle("Главное меню").click();
  await p.getByText("Обучение", { exact: true }).click();
  await expect(p.locator(".book details")).toHaveCount(14);
});
test("нажатие, отпускание и меню пальцем", async ({ page: p }) => {
  await p.goto("/");
  await p.getByText("Запустить", { exact: true }).click();
  const rect = p.locator('[data-name="SB1"] rect').first();
  const box = (await rect.boundingBox())!;
  const touch = async (type: string) =>
    rect.dispatchEvent(type, {
      pointerId: 9,
      pointerType: "touch",
      clientX: box.x + box.width / 2,
      clientY: box.y + box.height / 2,
      bubbles: true,
    });
  await touch("pointerdown");
  await expect(p.locator('[data-name="HL1"]')).toHaveAttribute(
    "data-active",
    "true",
  );
  await touch("pointerup");
  await expect(p.locator('[data-name="HL1"]')).toHaveAttribute(
    "data-active",
    "false",
  );
  await p.getByText("Остановить", { exact: true }).click();
  await touch("pointerdown");
  await expect(p.locator(".menu")).toBeVisible();
  await touch("pointerup");
});
test("жест Chromium Touch или перемещение в WebKit", async ({
  page: p,
  browserName,
}) => {
  if (browserName !== "chromium") {
    await p.goto("/");
    const part = p.locator('[data-name="SB1"]');
    await expect(part).toBeVisible();
    const prev = await part.getAttribute("transform");
    const rect = part.locator("rect").first();
    const b = (await rect.boundingBox())!;
    for (const [type, dx] of [
      ["pointerdown", 0],
      ["pointermove", 45],
      ["pointerup", 45],
    ] as const)
      await rect.dispatchEvent(type, {
        pointerId: 8,
        pointerType: "touch",
        clientX: b.x + b.width / 2 + dx,
        clientY: b.y + b.height / 2,
        bubbles: true,
      });
    await expect(part).not.toHaveAttribute("transform", prev!);
    return;
  }
  const client = await p.context().newCDPSession(p);
  await client.send("Emulation.setTouchEmulationEnabled", {
    enabled: true,
    maxTouchPoints: 5,
  });
  await p.goto("/");
  const svg = p.locator("#diagram");
  await expect(svg).toBeVisible();
  const box = (await svg.boundingBox())!,
    zoom = p.locator(".zoom span");
  const z = async () => parseInt(await zoom.innerText());
  const before = await z();
  const points = (d: number) =>
    [1, 2].map((id) => ({
      id,
      x: box.x + box.width / 2 + (id === 1 ? -1 : 1) * d,
      y: box.y + box.height / 2,
    }));
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: points(40),
  });
  for (const distance of [60, 80, 90])
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: points(distance),
    });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect.poll(z).toBeGreaterThan(before * 1.4);
});
