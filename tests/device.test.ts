import { test } from "node:test";
import assert from "node:assert/strict";
import { saveDocument, type WorkspaceDevice } from "../src/services/device.ts";

function fakeDevice() {
  const chunks: Buffer[] = [];
  let finished = false,
    aborted = false,
    cancelled = false,
    fail = false;
  const target: WorkspaceDevice = {
    async createDocument() {
      return { cancelled };
    },
    async writeChunk({ data }) {
      if (fail) throw Error("write failed");
      chunks.push(Buffer.from(data, "base64"));
    },
    async finishDocument() {
      finished = true;
    },
    async abortDocument() {
      aborted = true;
    },
    async openExternal() {},
  };
  return {
    target,
    chunks,
    status: () => ({ finished, aborted }),
    cancel: () => {
      cancelled = true;
    },
    fail: () => {
      fail = true;
    },
  };
}

test("Android save sends large files in bounded chunks without altering bytes", async () => {
  const data = Buffer.alloc(700_001);
  for (let i = 0; i < data.length; i++) data[i] = i % 251;
  const f = fakeDevice();
  assert.equal(
    await saveDocument(new Blob([data]), "imagem.bin", f.target),
    true,
  );
  assert.deepEqual(Buffer.concat(f.chunks), data);
  assert.ok(
    f.chunks.length > 1 && f.chunks.every((c) => c.length <= 256 * 1024),
  );
  assert.deepEqual(f.status(), { finished: true, aborted: false });
});

test("Android save handles cancelled destinations and aborts failed writes", async () => {
  const cancelled = fakeDevice();
  cancelled.cancel();
  assert.equal(
    await saveDocument(new Blob(["nota"]), "nota.txt", cancelled.target),
    false,
  );
  assert.deepEqual(cancelled.status(), { finished: false, aborted: false });
  const failed = fakeDevice();
  failed.fail();
  await assert.rejects(
    saveDocument(new Blob(["nota"]), "nota.txt", failed.target),
  );
  assert.deepEqual(failed.status(), { finished: false, aborted: true });
});
