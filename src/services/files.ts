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
