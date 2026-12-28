import { test } from "node:test";
import assert from "node:assert/strict";
import {
  topology,
  suspected,
  deliveredBookings,
  withLateSpans,
} from "./graph.ts";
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
import { baseline } from "./incidents.ts";
const span = (id: string, t: number, ms = 10) => ({
  trace: id,
  id,
  parent: "",
  nanos: String(t),
  service: "api",
  ms,
  failed: false,
});
test("baseline excludes future observations and the active trace", () => {
  const prior = Array.from({ length: 6 }, (_, i) => span(String(i), i));
  const point = span("x", 12, 15);
  const b = baseline(
    [...prior, span("x", 10, 900), span("late", 13, 700)],
    point,
    20,
  );
  assert.equal(b.count, 6);
  assert.equal(b.state, "Anomaly");
  assert.equal(b.center, 10);
  assert.equal(baseline([], point, 20).state, "Warming up");
});
import { investigate } from "./incidents.ts";
test("rank child error with upstream impact above propagated errors", () => {
  const root = { ...span("a", 1), failed: true };
  const child = { ...root, id: "b", parent: "a", service: "db", nanos: "2" };
  const report = investigate([root, child], [], 10);
  assert.equal(report.candidates[0].s.service, "db");
  assert.deepEqual(report.candidates[0].upstream, ["api"]);
  assert.equal(report.candidates[1].contrary.length, 1);
  assert.equal(investigate([child], [], 10).missing, 1);
});
import { exclusive, calibrate } from "./calibration.ts";
test("child overlap is subtracted once and clipped to the parent", () => {
  const root = span("a", 0);
  const child = { ...root, parent: "a", id: "b", nanos: "2000000", ms: 6 };
  assert.equal(
    exclusive(root, [child, { ...child, id: "c", nanos: "3000000", ms: 20 }]),
    2,
  );
});
test("only successful demand samples enable empirical mode", () => {
  const history = Array.from({ length: 5 }, (_, i) => span(String(i), i));
  assert.equal(calibrate(history).nodes[0].demand, "EMPIRICAL");
  history[0].failed = true;
  assert.equal(calibrate(history).nodes[0].demand, "FIXED");
});
import { fixture } from "./model.ts";
import { validate } from "./validate.ts";
test("network editor catches cycles, unknown edges and disconnected stations", () => {
  const g = fixture();
  assert.equal(validate(g), "");
  assert.match(validate({ ...g, links: [] }), /reachable/);
  assert.match(
    validate({ ...g, links: [...g.links, "database>gateway"] }),
    /cycle/,
  );
  assert.match(validate({ ...g, links: ["gateway>unknown"] }), /known/);
});
test("declared edges contain no fabricated timing evidence", () => {
  const graph = topology([], fixture());
  assert.equal(graph.nodes.length, 4);
  assert.equal(graph.edges.length, 3);
  assert.equal(graph.edges.flatMap((e) => e.spans).length, 0);
});

import { traceFlow, changes } from "./twin.ts";
import { fixture as checkoutFixture } from "./model.ts";
test("two callers do not light unrelated edges and time stays trace-local", () => {
  const root = {
    trace: "t",
    id: "1",
    service: "a",
    parent: "",
    ms: 30,
    nanos: "1000000",
    failed: false,
  };
  const path = [
    root,
    { ...root, id: "2", service: "b" },
    { ...root, id: "3", parent: "1", service: "c", ms: 10, nanos: "6000000" },
  ];
  assert.deepEqual([...traceFlow(path, 10).edges.keys()], ["a>c"]);
  assert.equal(traceFlow(path, 10).edges.get("a>c")?.fraction, 0.5);
  assert.equal(traceFlow(path, 15).edges.size, 0);
  assert.equal(
    traceFlow([root, { ...path[2], trace: "other" }], 10).edges.size,
    0,
  );
});
test("isolated fork reports capacity differences", () => {
  const a = checkoutFixture(),
    b = structuredClone(a);
  b.nodes[0].workers++;
  assert.deepEqual(changes(a, b), ["gateway · workers 2 → 3"]);
});
test("Kafka retries count one mailbox delivery per trace", () => {
  const ok = { service: "ticket-mailer", trace: "booking-1", failed: false };
  assert.equal(
    deliveredBookings([
      ok,
      ok,
      { ...ok, trace: "booking-2", failed: true },
      { ...ok, trace: "unrelated", service: "kafka" },
    ]),
    1,
  );
});
test("replay keeps archived data while late spans arrive without duplicates", () => {
  const root = {
    id: "1",
    service: "edge",
    trace: "ticket",
    parent: "",
    nanos: "1",
    ms: 3,
    failed: false,
  };
  const child = { ...root, id: "2", service: "queue", parent: "1", nanos: "3" };
  const other = { ...child, trace: "other" };
  assert.deepEqual(withLateSpans([root], [other, child, root], "ticket"), [
    child,
    root,
    other,
  ]);
  assert.deepEqual(withLateSpans([root], [other], "other"), [other]);
});
