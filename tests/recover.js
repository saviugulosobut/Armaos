(async () => {
  const q = (s) => document.querySelector(s);
  for (let i = 0; i < 30 && (!q("textarea") || !q("[title=Excluir]")); i++)
    await new Promise((r) => setTimeout(r, 100));
  if (
    q("textarea")?.value !== "nota teste AR" ||
    !q(".active")?.innerText.includes("local-test.txt") ||
    q("main").dataset.quality !== "Econômico"
  )
    throw Error("recovery");
  const prev = window.confirm;
  try {
    window.confirm = () => true;
    q("[title=Excluir]").click();
  } finally {
    window.confirm = prev;
  }
  await new Promise((r) => setTimeout(r, 300));
  if (q(".active").innerText.includes("local-test.txt")) throw Error("delete");
  return "session + note + file recovered; deletion OK";
})();
