(async () => {
  const { file, renameFile } = await import("/src/services/files.ts");
  const prefix = "workspace-test-" + crypto.randomUUID();
  const original = prefix + "-original.txt";
  const other = prefix + "-existing.txt";
  const renamed = prefix + "-renamed.txt";
  try {
    await file(original, "add", new File(["primeiro"], original));
    await file(other, "add", new File(["segundo"], other));
    let rejected = false;
    try {
      await renameFile(original, other);
    } catch (error) {
      rejected = error.name === "ConstraintError";
    }
    if (
      !rejected ||
      (await (await file(original, "read")).text()) !== "primeiro" ||
      (await (await file(other, "read")).text()) !== "segundo"
    )
      throw Error("colisão alterou os dados");
    await renameFile(original, renamed);
    const result = await file(renamed, "read");
    if (result.name !== renamed || (await result.text()) !== "primeiro")
      throw Error("renomeação alterou os dados");
    let missing = false;
    try {
      await file(original, "read");
    } catch {
      missing = true;
    }
    if (!missing) throw Error("origem ainda existe");
    return "colisão preservada, renomeação e conteúdo verificados";
  } finally {
    for (const name of [original, other, renamed]) await file(name, "delete");
  }
})();
