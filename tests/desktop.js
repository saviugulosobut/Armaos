(async () => {
  const q = (s) => document.querySelector(s);
  const wait = (ms = 75) => new Promise((r) => setTimeout(r, ms));
  const click = async (s) => {
    q(s).click();
    await wait(200);
  };
  const assert = (v, s) => {
    if (!v) throw Error(s);
  };
  if (localStorage.getItem("ar:1:notas") || q("section"))
    throw Error("Use um perfil de teste limpo");
  await click("footer [title=Notas]");
  const rect = () => q("section").getBoundingClientRect();
  const before = rect();
  async function drag(selector, pointerType, dx, dy) {
    const el = q(selector);
    for (const type of ["pointerdown", "pointermove", "pointerup"]) {
      el.dispatchEvent(
        new PointerEvent(type, {
          pointerType,
          pointerId: 77,
          bubbles: true,
          clientX: 500 + (type === "pointerdown" ? 0 : dx),
          clientY: 200 + (type === "pointerdown" ? 0 : dy),
        }),
      );
      await wait();
    }
  }
  await drag("header", "mouse", -80, -10);
  assert(rect().x === before.x - 80, "mouse");
  await drag("header", "touch", 30, 10);
  assert(rect().x === before.x - 50, "touch");
  await drag(".resize", "touch", 70, -60);
  assert(rect().width === before.width + 70, "resize");
  await click("[title=Maximizar]");
  assert(rect().width === q(".desk").clientWidth, "max");
  await click("[title=Restaurar]");
  assert(rect().width === before.width + 70, "restore");
  await click("[title=Minimizar]");
  assert(!rect().width, "min");
  await click("footer [title=Notas]");
  const note = q("textarea");
  Object.getOwnPropertyDescriptor(
    HTMLTextAreaElement.prototype,
    "value",
  ).set.call(note, "nota teste AR");
  note.dispatchEvent(new Event("input", { bubbles: true }));
  await click("nav [title=Ajustes]");
  assert(
    q(".active").ariaLabel === "Ajustes" &&
      document.querySelectorAll("section").length === 2,
    "focus",
  );
  const quality = document.querySelectorAll(".active select")[2];
  quality.value = "Econômico";
  quality.dispatchEvent(new Event("change", { bubbles: true }));
  await wait();
  assert(q("main").dataset.quality === "Econômico", "quality");
  await click(".active [title=Fechar]");
  assert(q(".active").ariaLabel === "Notas", "close");
  await click("footer [title=Arquivos]");
  const dt = new DataTransfer();
  dt.items.add(new File(["teste"], "local-test.txt"));
  for (let i = 0; i < 20 && !q("input[type=file]"); i++) await wait();
  const input = q("input[type=file]");
  input.files = dt.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await wait(500);
  assert(q(".active").innerText.includes("local-test.txt"), "import");
  return "windows + settings + files OK";
})();
