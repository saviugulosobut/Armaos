import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("windows, notes and imported files survive a reload", async ({ page }) => {
  await page.goto("/");
  await page.locator('footer [title="Notas"]').click();
  const notes = page.getByRole("region", { name: "Notas" });
  await notes.getByRole("textbox", { name: "Nota" }).fill("Nota persistente");

  const initial = (await notes.boundingBox())!;
  const title = (await notes.locator("header").boundingBox())!;
  await page.mouse.move(title.x + 130, title.y + 20);
  await page.mouse.down();
  await page.mouse.move(title.x + 70, title.y + 30, { steps: 5 });
  await page.mouse.up();
  expect((await notes.boundingBox())!.x).toBeLessThan(initial.x - 20);

  const handle = (await notes.locator(".resize").boundingBox())!;
  const beforeResize = (await notes.boundingBox())!;
  await page.mouse.move(handle.x + 10, handle.y + 10);
  await page.mouse.down();
  await page.mouse.move(handle.x + 50, handle.y + 30, { steps: 5 });
  await page.mouse.up();
  expect((await notes.boundingBox())!.width).toBeGreaterThan(
    beforeResize.width,
  );
  const keyboardWidth = (await notes.boundingBox())!.width;
  await notes.getByRole("button", { name: "Redimensionar janela" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect
    .poll(async () => (await notes.boundingBox())!.width)
    .toBe(keyboardWidth - 10);

  await notes.getByTitle("Maximizar").click();
  await expect(notes.getByTitle("Restaurar")).toBeVisible();
  await notes.getByTitle("Restaurar").click();
  await notes.getByTitle("Minimizar").click();
  await expect(notes).toBeHidden();
  await page.locator('footer [title="Notas"]').click();
  await expect(notes).toBeVisible();

  await page.locator('footer [title="Arquivos"]').click();
  const files = page.getByRole("region", { name: "Arquivos" });
  await files.locator('input[type="file"]').setInputFiles([
    {
      name: "documento.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("conteúdo"),
    },
    {
      name: "existente.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("outro"),
    },
  ]);
  await expect(files.getByText("documento.txt")).toBeVisible();
  await expect(files.getByText("existente.txt")).toBeVisible();
  const row = files.locator(".row").filter({ hasText: "documento.txt" });
  await row.getByTitle("Renomear").click();
  const editor = files
    .locator(".row")
    .filter({ has: page.getByLabel("Novo nome do arquivo") });
  await editor.getByLabel("Novo nome do arquivo").fill("existente.txt");
  await editor.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Nome já existe: existente.txt")).toBeVisible();
  await expect(editor.getByLabel("Novo nome do arquivo")).toBeVisible();
  await editor.getByLabel("Novo nome do arquivo").fill("renomeado.txt");
  await editor.getByRole("button", { name: "Salvar" }).click();
  await expect(files.getByText("renomeado.txt")).toBeVisible();
  await page.waitForTimeout(250); // The session is persisted after the drag debounce.
  await page.reload();
  await expect(
    page
      .getByRole("region", { name: "Notas" })
      .getByRole("textbox", { name: "Nota" }),
  ).toHaveValue("Nota persistente");
  await expect(
    page.getByRole("region", { name: "Arquivos" }).getByText("renomeado.txt"),
  ).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("region", { name: "Arquivos" })
    .locator(".row")
    .filter({ hasText: "renomeado.txt" })
    .getByTitle("Excluir")
    .click();
  await expect(page.getByText("renomeado.txt", { exact: true })).toHaveCount(0);
});

test("notes can be exported and imported as text", async ({ page }) => {
  await page.goto("/");
  await page.locator('footer [title="Notas"]').click();
  const notes = page.getByRole("region", { name: "Notas" });
  const text = notes.getByRole("textbox", { name: "Nota" });
  await text.fill("Texto original com acentos: café");
  const download = page.waitForEvent("download");
  await notes.getByTitle("Exportar nota").click();
  const exported = await download;
  expect(exported.suggestedFilename()).toBe("nota-1.txt");
  expect(await readFile((await exported.path())!, "utf8")).toBe(
    "Texto original com acentos: café",
  );
  await notes
    .locator('input[type="file"]')
    .setInputFiles({
      name: "importada.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Outra nota: ação"),
    });
  await expect(text).toHaveValue("Outra nota: ação");
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Nota" })).toHaveValue(
    "Outra nota: ação",
  );
  await page.getByLabel("Notas salvas").selectOption("0");
  await expect(page.getByRole("textbox", { name: "Nota" })).toHaveValue(
    "Texto original com acentos: café",
  );
});

test("invalid stored values remain intact until the user discards them", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "yes");
    for (const key of ["notas", "janelas", "preferências"])
      localStorage.setItem("ar:1:" + key, "{invalid");
  });
  await page.goto("/");
  await page.locator('footer [title="Notas"]').click();
  await page.getByRole("textbox", { name: "Nota" }).fill("Rascunho");
  await page.locator('nav [title="Ajustes"]').click();
  const recovery = page.getByRole("region", { name: "Recuperação de dados" });
  await expect(recovery).toContainText("notas");
  await expect(recovery).toContainText("janelas");
  await expect(recovery).toContainText("preferências");
  const before = await page.evaluate(() =>
    ["notas", "janelas", "preferências"].map((key) =>
      localStorage.getItem("ar:1:" + key),
    ),
  );
  expect(before).toEqual(["{invalid", "{invalid", "{invalid"]);
  const download = page.waitForEvent("download");
  await recovery
    .getByRole("button", { name: "Exportar dados protegidos" })
    .click();
  expect((await download).suggestedFilename()).toBe(
    "workspace-ar-dados-protegidos.json",
  );
  page.once("dialog", (dialog) => dialog.accept());
  await recovery
    .getByRole("button", { name: "Descartar dados protegidos" })
    .click();
  await expect(recovery).toHaveCount(0);
  await page.locator('footer [title="Notas"]').click();
  await page.getByRole("textbox", { name: "Nota" }).fill("Nova nota");
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Nota" })).toHaveValue(
    "Nova nota",
  );
});

test.describe("touchscreen", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });

  test("moves and resizes a restored window, then fits after rotation", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    await page.locator('footer [title="Notas"]').tap();
    const notes = page.getByRole("region", { name: "Notas" });
    await notes.getByTitle("Restaurar").tap();
    const client = await context.newCDPSession(page);
    const drag = async (x: number, y: number, dx: number, dy: number) => {
      await client.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y, id: 1 }],
      });
      await client.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + dx, y: y + dy, id: 1 }],
      });
      await client.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    };
    const before = (await notes.boundingBox())!;
    const title = (await notes.locator("header").boundingBox())!;
    await drag(title.x + 80, title.y + 20, 15, 15);
    await expect
      .poll(async () => (await notes.boundingBox())!.x)
      .toBeGreaterThan(before.x + 5);
    const handle = (await notes.locator(".resize").boundingBox())!;
    const width = (await notes.boundingBox())!.width;
    await drag(handle.x + 20, handle.y + 20, -30, -20);
    await expect
      .poll(async () => (await notes.boundingBox())!.width)
      .toBeLessThan(width - 10);
    await page.setViewportSize({ width: 844, height: 390 });
    await expect
      .poll(async () => {
        const [win, desk] = await Promise.all([
          notes.boundingBox(),
          page.locator(".desk").boundingBox(),
        ]);
        return (
          !!win &&
          !!desk &&
          win.x >= desk.x &&
          win.y >= desk.y &&
          win.x + win.width <= desk.x + desk.width + 1 &&
          win.y + win.height <= desk.y + desk.height + 1
        );
      })
      .toBe(true);
    await client.detach();
  });
});
