(async () => {
  const image = new Image();
  image.src = "/fixture.jpg";
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const stream = canvas.captureStream(20);
  const timer = setInterval(
    () => canvas.getContext("2d").drawImage(image, 0, 0),
    50,
  );
  const media = navigator.mediaDevices,
    previous = media.getUserMedia;
  media.getUserMedia = async () => stream;
  const wait = () => new Promise((r) => setTimeout(r, 200));
  try {
    document.querySelector("button.hands").click();
    await wait();
    document.querySelector("aside .primary").click();
    for (let i = 0; i < 50; i++) {
      await wait();
      if (document.querySelector("output"))
        throw Error(document.querySelector("output").textContent);
      if (!document.querySelector(".cursor").hidden) break;
    }
    const detected = !document.querySelector(".cursor").hidden;
    const status = document.querySelector("aside strong").textContent;
    if (status !== "Desligada")
      document.querySelector("aside .primary").click();
    await wait();
    if (!detected || stream.active)
      throw Error(
        status +
          " / stream ativo: " +
          stream.active +
          " " +
          document.querySelector("output")?.textContent,
      );
    return status + " / câmera encerrada";
  } finally {
    clearInterval(timer);
    stream.getTracks().forEach((t) => t.stop());
    media.getUserMedia = previous;
  }
})();
