import { test } from "node:test";
import assert from "node:assert/strict";
import { topology, suspected } from "./graph.ts";
test("out of order and incomplete traces do not cross-link", () => {
  const a = {
    trace: "a",
    id: "1",
    parent: "",
    service: "gateway",
    failed: true,
    ms: 5,
    nanos: "1",
  };
  const b = { ...a, id: "2", parent: "1", service: "payments" };
  assert.equal(topology([b, a]).edges.length, 1);
  assert.equal(topology([b, { ...a, trace: "b" }]).edges.length, 0);
  assert.deepEqual(suspected([b, a]), [b]);
});
