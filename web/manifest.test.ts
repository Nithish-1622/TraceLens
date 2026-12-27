import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { manifest } from "./manifest.ts";
const fixture = readFileSync(
  new URL("../integrations/checkout.json", import.meta.url),
  "utf8",
);
test("fixture declares a valid service chain", () => {
  const g = manifest(fixture).route;
  assert.equal(g.nodes.at(-1)?.kind, "DATABASE");
  assert.throws(() =>
    manifest(fixture.replace("store>basket", "store>orphan")),
  );
});
