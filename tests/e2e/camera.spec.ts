import { expect, test } from "@playwright/test";

test("camera starts the real worker and releases the stream on shutdown", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.addInitScript(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 240;
    const stream = canvas.captureStream(20);
    setInterval(() => canvas.getContext("2d")!.fillRect(0, 0, 320, 240), 50);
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
