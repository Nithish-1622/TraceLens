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
test("reject untrusted metadata", () => {
  const raw = JSON.parse(fixture);
  raw.services[0].token = "drop-me";
  assert.ok(!JSON.stringify(manifest(JSON.stringify(raw))).includes("drop-me"));
  assert.throws(() => manifest(" ".repeat(1048577)));
  assert.throws(() => manifest(fixture.replaceAll("store", "<script>")));
  assert.throws(() => manifest(fixture.replace("basket", "store")));
});
