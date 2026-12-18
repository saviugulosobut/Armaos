(async () => {
  const q = (s) => document.querySelector(s);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function until(test) {
    for (let i = 0; i < 40; i++) {
      if (test()) return;
      await wait(100);
    }
    throw Error(String(test));
  }
  q("footer [title=Navegador]").click();
  await until(() => q("input[name=url]"));
  const start = q("input[name=url]");
  start.value = "example.org";
  start.form.requestSubmit();
  await until(() => q("iframe")?.src === "https://example.org/");
  const input = q("input[name=url]");
  input.value = "example.com";
  input.form.requestSubmit();
  await until(() => q("iframe").src === "https://example.com/");
  q("[title=Voltar]").click();
  await until(() => q("iframe").src === "https://example.org/");
  q(".active [title=Fechar]").click();
  q("footer [title=Mídia]").click();
  await until(() => q(".active input[type=file]"));
  const wav = new Uint8Array(8044);
  const view = new DataView(wav.buffer);
  function write(i, s) {
    wav.set(new TextEncoder().encode(s), i);
  }
  write(0, "RIFF");
  write(8, "WAVEfmt ");
  write(36, "data");
  for (const [i, n] of [
    [4, 8036],
    [16, 16],
    [24, 8000],
    [28, 8000],
    [40, 8000],
  ])
    view.setUint32(i, n, true);
  wav[20] = wav[22] = wav[32] = 1;
  wav[34] = 8;
  wav.fill(128, 44);
  const dt = new DataTransfer();
  dt.items.add(new File([wav], "silent.wav", { type: "audio/wav" }));
  const file = q(".active input[type=file]");
  file.files = dt.files;
  file.dispatchEvent(new Event("change", { bubbles: true }));
  await until(() => q(".active video")?.duration === 1);
  q(".active [title=Fechar]").click();
  return "browser history and WAV decoding OK";
})();
