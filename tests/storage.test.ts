import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import {
  discardProtectedStorage,
  exportProtectedStorage,
  protectedStorageKeys,
  read,
  save,
} from "../src/services/state.ts";

test("invalid stored data is retained until explicitly discarded", async () => {
  const values = new Map([["ar:1:notas", "{incomplete"]]);
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    },
  });
  const errors: string[] = [];
  const onError = (message: string) => errors.push(message);
  assert.equal(read("notas", z.string(), "fallback", onError), "fallback");
  assert.equal(save("notas", "novo texto", onError), false);
  assert.equal(values.get("ar:1:notas"), "{incomplete");
  assert.deepEqual(exportProtectedStorage(), { notas: "{incomplete" });
  assert.deepEqual(protectedStorageKeys(), ["notas"]);
  await Promise.resolve();
  assert.ok(errors.length >= 2);

  discardProtectedStorage();
  assert.deepEqual(protectedStorageKeys(), []);
  assert.equal(save("notas", "novo texto", onError), true);
  assert.equal(read("notas", z.string(), "", onError), "novo texto");
  delete (globalThis as { localStorage?: Storage }).localStorage;
});

test("a valid value does not evaluate its fallback", () => {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: () => JSON.stringify("salvo") },
  });
  assert.equal(
    read(
      "test",
      z.string(),
      () => {
        throw Error("fallback called");
      },
      () => {},
    ),
    "salvo",
  );
  delete (globalThis as { localStorage?: Storage }).localStorage;
});

test("storage access errors never trigger a replacement write", async () => {
  let writes = 0;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        writes++;
      },
      removeItem: () => {},
    },
  });
  assert.equal(
    read("preferências", z.string(), "padrão", () => {}),
    "padrão",
  );
  assert.equal(
    save("preferências", "novo", () => {}),
    false,
  );
  assert.equal(writes, 0);
  await Promise.resolve();
  discardProtectedStorage();
  delete (globalThis as { localStorage?: Storage }).localStorage;
});
