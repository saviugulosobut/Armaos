import { test, expect } from "@playwright/test";
function pdfFixture() {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 140] /Contents 5 0 R >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 160] /Contents 5 0 R >>",
    "<< /Length 19 >>\nstream\n1 0 0 rg 0 0 50 50 re f\nendstream",
  ];
  objects[4] = objects[4].replace(
    "Length 19",
    "Length " + Buffer.byteLength("1 0 0 rg 0 0 50 50 re f"),
  );
  let data = "%PDF-1.4\n";
  const offsets = [0];
  for (const [i, obj] of objects.entries()) {
    offsets.push(data.length);
    data += i + 1 + " 0 obj\n" + obj + "\nendobj\n";
  }
  const start = data.length;
  data +=
    "xref\n0 6\n0000000000 65535 f \n" +
    offsets
      .slice(1)
      .map((o) => String(o).padStart(10, "0") + " 00000 n \n")
      .join("") +
    "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" +
    start +
    "\n%%EOF\n";
  return Buffer.from(data);
}
test("imports the legacy note and shortcut, then retains the rewritten applications", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("wsar.note", JSON.stringify("Minha nota antiga"));
    localStorage.setItem(
      "wsar.sc",
      JSON.stringify([{ n: "Meu portal", u: "https://example.org/" }]),
    );
    localStorage.setItem(
      "wsar.s",
      JSON.stringify({ q: "baixa", cam: "environment" }),
    );
  });
  await page.route("https://example.org/**", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: "<title>Portal</title>Exemplo",
    }),
  );
  await page.goto("/");
  await expect(page.locator("main")).toHaveAttribute(
    "data-quality",
    "Econômico",
  );
  await page
    .locator(".launchCard")
    .getByRole("button", { name: "Meu portal" })
    .click();
  const browser = page.getByRole("region", { name: "Navegador" });
  await expect(browser.locator("iframe")).toHaveAttribute(
    "src",
    "https://example.org/",
  );
  await browser.getByTitle("Nova aba", { exact: true }).click();
  await browser.getByLabel("Endereço").fill("example.org/next");
  await browser.getByTitle("Ir", { exact: true }).click();
  await expect(browser.locator("iframe")).toHaveAttribute(
    "src",
    "https://example.org/next",
  );
  await browser
    .getByRole("button", { name: "example.org", exact: true })
    .first()
    .click();
  await expect(browser.locator("iframe")).toHaveAttribute(
    "src",
    "https://example.org/",
  );
  await page.locator('footer [title="Notas"]').click();
  await expect(page.getByRole("textbox", { name: "Nota" })).toHaveValue(
    "Minha nota antiga",
  );
});
test("previews imported PDF pages and a quoted CSV without sending the files away", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator('footer [title="Arquivos"]').click();
  const files = page.getByRole("region", { name: "Arquivos" });
  await files.locator('input[type="file"]').setInputFiles([
    { name: "manual.pdf", mimeType: "application/pdf", buffer: pdfFixture() },
    {
      name: "dados.csv",
      mimeType: "text/csv",
      buffer: Buffer.from('nome,valor\nMaria,"um, dois"'),
    },
  ]);
  await files.getByRole("button", { name: "manual.pdf" }).click();
  await expect(files.getByText("1 / 2")).toBeVisible();
  await expect
    .poll(() =>
      files.locator("canvas").evaluate((c: HTMLCanvasElement) => c.width),
    )
    .toBeGreaterThan(300);
  await files.getByRole("button", { name: "Próxima" }).click();
  await expect(files.getByText("2 / 2")).toBeVisible();
  await files.getByRole("button", { name: "Voltar aos arquivos" }).click();
  await files.getByRole("button", { name: "dados.csv" }).click();
  await expect(files.getByRole("cell", { name: "um, dois" })).toBeVisible();
});
