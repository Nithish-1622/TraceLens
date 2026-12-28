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
test("replica counts are not inferred worker capacity", () => {
  for (const format of ["docker", "kubernetes"]) {
    const r = manifest(
      JSON.stringify({
        format,
        services: [{ name: "api", replicas: 20, generation: 3 }],
      }),
    );
    assert.equal(r.metadata[0].replicas, 20);
    assert.equal(r.metadata[0].generation, 3);
    assert.equal(r.route.nodes[0].workers, 2);
    assert.deepEqual(r.route.links, []);
  }
});
test("Jaeger reconstruction resolves references independent of span order", () => {
  const data = [
    {
      processes: { a: { serviceName: "api" }, b: { serviceName: "db" } },
      spans: [
        {
          traceID: "t",
          spanID: "2",
          processID: "b",
          references: [{ refType: "CHILD_OF", spanID: "1", traceID: "t" }],
        },
        { traceID: "t", spanID: "1", processID: "a" },
      ],
    },
  ];
  assert.deepEqual(manifest(JSON.stringify({ data })).route.links, ["api>db"]);
  data[0].spans[0].references![0].traceID = "foreign";
  assert.deepEqual(manifest(JSON.stringify({ data })).route.links, []);
});
