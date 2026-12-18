import { expect, test } from "@playwright/test";

test("camera starts the real worker and releases the stream on shutdown", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.addInitScript(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 600;
    const stream = canvas.captureStream(20);
    setInterval(() => canvas.getContext("2d")!.fillRect(0, 0, 800, 600), 50);
    const widths: number[] = [];
    Object.defineProperty(window, "testFrameWidths", { value: widths });
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (
      message: unknown,
      transfer?: Transferable[],
    ) {
      if (message instanceof ImageData) widths.push(message.width);
      return post.call(this, message, transfer ?? []);
    };
    Object.defineProperty(window, "testCameraStream", { value: stream });
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: async () => stream,
    });
  });
  await page.goto("/");
  await page.getByTitle("Controle por gestos").click();
  const panel = page.locator("aside.hands");
  await panel.getByRole("button", { name: "Ativar câmera" }).click();
  await expect(panel.getByText("Procurando mão")).toBeVisible({
    timeout: 45000,
  });
  expect(
    await page.evaluate(
      () =>
        (
          window as unknown as { testCameraStream: MediaStream }
        ).testCameraStream.getTracks()[0].readyState,
    ),
  ).toBe("live");
  await page.locator('footer [title="Aplicativos"]').click();
  await page
    .locator("aside.menu")
    .getByRole("button", { name: "Desempenho" })
    .click();
  const performance = page.getByRole("region", { name: "Desempenho" });
  await expect(performance.getByText("Análise da câmera")).toContainText(
    "quadros/s",
    { timeout: 15000 },
  );
  await expect(performance.getByText("Tempo médio por quadro")).toContainText(
    "ms",
  );
  await page.locator('nav [title="Ajustes"]').click();
  const quality = page
    .getByRole("region", { name: "Ajustes" })
    .getByLabel("Qualidade");
  for (const [level, width] of [
    ["Econômico", 320],
    ["Equilibrado", 480],
    ["Alto", 640],
  ] as const) {
    await page.evaluate(() => {
      (
        window as unknown as { testFrameWidths: number[] }
      ).testFrameWidths.length = 0;
    });
    await quality.selectOption(level);
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              (window as unknown as { testFrameWidths: number[] })
                .testFrameWidths,
          ),
        { timeout: 15000 },
      )
      .toContain(width);
  }
  await page.getByTitle("Controle por gestos").click();
  await panel.getByRole("button", { name: "Desligar" }).click();
  await expect(panel.getByText("Desligada")).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        (
          window as unknown as { testCameraStream: MediaStream }
        ).testCameraStream.getTracks()[0].readyState,
    ),
  ).toBe("ended");
  await expect(performance.getByText("Análise da câmera")).toContainText("—", {
    timeout: 5000,
  });
  await page.reload();
  await expect(
    page.getByRole("region", { name: "Ajustes" }).getByLabel("Qualidade"),
  ).toHaveValue("Alto");
});

test("camera permission errors are visible and allow another attempt", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: async () => {
        throw new DOMException("Permissão negada", "NotAllowedError");
      },
    });
  });
  await page.goto("/");
  await page.getByTitle("Controle por gestos").click();
  const panel = page.locator("aside.hands");
  await panel.getByRole("button", { name: "Ativar câmera" }).click();
  await expect(page.locator("output")).toContainText("Permissão negada");
  await expect(
    panel.getByRole("button", { name: "Ativar câmera" }),
  ).toBeEnabled();
});

test("a stream granted after shutdown is immediately stopped", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 240;
    const stream = canvas.captureStream();
    Object.defineProperty(window, "testCameraStream", { value: stream });
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: () =>
        new Promise<MediaStream>((resolve) => {
          Object.defineProperty(window, "grantTestCamera", {
            value: () => resolve(stream),
            configurable: true,
          });
        }),
    });
  });
  await page.goto("/");
  await page.getByTitle("Controle por gestos").click();
  const panel = page.locator("aside.hands");
  await panel.getByRole("button", { name: "Ativar câmera" }).click();
  await expect
    .poll(() => page.evaluate(() => "grantTestCamera" in window))
    .toBe(true);
  await panel.getByRole("button", { name: "Desligar" }).click();
  await page.evaluate(() =>
    (window as unknown as { grantTestCamera: () => void }).grantTestCamera(),
  );
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (
            window as unknown as { testCameraStream: MediaStream }
          ).testCameraStream.getTracks()[0].readyState,
      ),
    )
    .toBe("ended");
  await expect(panel.getByText("Desligada")).toBeVisible();
});
