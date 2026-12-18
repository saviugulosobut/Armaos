import { Capacitor, registerPlugin } from "@capacitor/core";

export type WorkspaceDevice = {
  createDocument(options: {
    name: string;
    mime: string;
  }): Promise<{ cancelled: boolean }>;
  writeChunk(options: { data: string }): Promise<void>;
  finishDocument(): Promise<void>;
  abortDocument(): Promise<void>;
  openExternal(options: { url: string }): Promise<void>;
};
const device = registerPlugin<WorkspaceDevice>("WorkspaceDevice");
export const isAndroid = () => Capacitor.getPlatform() === "android";

export async function saveFile(blob: Blob, name: string): Promise<boolean> {
  if (!isAndroid()) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return true;
  }
  return saveDocument(blob, name, device);
}

export async function saveDocument(
  blob: Blob,
  name: string,
  target: WorkspaceDevice,
): Promise<boolean> {
  const { cancelled } = await target.createDocument({
    name,
    mime: blob.type.split(";")[0] || "application/octet-stream",
  });
  if (cancelled) return false;
  try {
    const chunkSize = 256 * 1024;
    for (let offset = 0; offset < blob.size; offset += chunkSize) {
      const bytes = new Uint8Array(
        await blob.slice(offset, offset + chunkSize).arrayBuffer(),
      );
      let binary = "";
      for (let i = 0; i < bytes.length; i += 8192)
        binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      await target.writeChunk({ data: btoa(binary) });
    }
    await target.finishDocument();
    return true;
  } catch (error) {
    await target.abortDocument().catch(() => {});
    throw error;
  }
}

export async function openExternal(url: string): Promise<void> {
  await device.openExternal({ url });
}
