import { test } from "node:test";
import assert from "node:assert/strict";
import { legacySettings, legacyBookmarks } from "../src/services/legacy.ts";
import { address } from "../src/features/bookmarks.ts";
import { csvPreview } from "../src/features/csv.ts";
test("legacy translation carries supported settings and ignores arbitrary fields", () => {
  const result = legacySettings({
    track: 1.6,
    q: "baixa",
    cam: "environment",
    dwell: true,
    key: "excluded",
  });
  assert.equal(result.quality, "Econômico");
  assert.equal(result.facing, "environment");
  assert.equal(result.speed, 1.6);
  assert.ok(!("key" in result));
  assert.deepEqual(
    legacyBookmarks([
      { n: "Notas", u: "note" },
      { n: "JS", u: "javascript:alert(1)" },
    ]),
    [{ n: "Notas", u: "note" }],
  );
});
test("search and URL validation never turn an executable URI into a navigation", () => {
  const host = "https://workspace.invalid";
  assert.throws(() => address("javascript:alert(1)", host));
  assert.throws(() => address("https://workspace.invalid", host));
  assert.throws(() => address("https://a:b@example.org", host));
  assert.equal(
    address("example.org:443/file", host),
    "https://example.org/file",
  );
  assert.equal(
    address("mão esquerda", host),
    "https://pt.wikipedia.org/w/index.php?search=m%C3%A3o%20esquerda",
  );
});
test("CSV preview preserves quoted delimiters and line breaks", () => {
  assert.deepEqual(
    csvPreview(
      'nome,observação\r\nAna,"Olá, Ana"\r\nBob,"linha 1\nlinha ""2"""',
    ),
    [
      ["nome", "observação"],
      ["Ana", "Olá, Ana"],
      ["Bob", 'linha 1\nlinha "2"'],
    ],
  );
});
