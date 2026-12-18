import { openDB } from "idb";
const database = () =>
  openDB("workspace-ar", 1, {
    upgrade(db, old) {
      if (old < 1) db.createObjectStore("files");
    },
  });
export async function files() {
  const db = await database();
  try {
    return (await db.getAllKeys("files")).map(String);
  } finally {
    db.close();
  }
}
export async function file(
  name: string,
  action: "add" | "delete" | "read",
  value?: File,
) {
  const db = await database();
  try {
    if (action === "delete") return await db.delete("files", name);
    if (action === "add") {
      await db.add("files", value, name);
      return;
    }
    const data = await db.get("files", name);
    if (!(data instanceof File)) throw Error("Arquivo inválido");
    return data;
  } finally {
    db.close();
  }
}

export async function renameFile(oldName: string, newName: string) {
  if (!newName || newName.length > 255 || /[\\/\u0000-\u001f]/.test(newName))
    throw new Error("Nome inválido");
  if (oldName === newName) return;
  const db = await database();
  try {
    const tx = db.transaction("files", "readwrite");
    try {
      const existing = await tx.store.get(oldName);
      if (!(existing instanceof File)) {
        tx.abort();
        throw new Error("Arquivo não encontrado");
      }
      const renamed = new File([existing], newName, {
        type: existing.type,
        lastModified: existing.lastModified,
      });
      await tx.store.add(renamed, newName);
      await tx.store.delete(oldName);
      await tx.done;
    } catch (error) {
      await tx.done.catch(() => {});
      throw error;
    }
  } finally {
    db.close();
  }
}
