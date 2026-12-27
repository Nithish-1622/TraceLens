import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture, scenario } from "./model.ts";
import { findings, fork } from "./advice.ts";
import type { Forecast } from "./result.ts";
function record() {
  const specification = scenario(fixture());
  return {
    specification,
    report: {
      candidate: {
        resources: [
          {
            name: "gateway",
            visits: 10,
            utilization: 0.95,
            refused: 0,
            peakQueue: 0,
            meanWait: 0,
          },
        ],
      },
    },
  } as Forecast;
}
test("silent for unvisited resources", () => {
  const r = record();
  r.report.candidate.resources[0].visits = 0;
  assert.deepEqual(findings(r), []);
});
test("Saturation applies only to an isolated candidate", () => {
  const r = record(),
    n = r.specification.candidate.nodes[0],
    m = r.report.candidate.resources[0];

  const original = structuredClone(r.specification);
  const f = findings(r).find((x) => x.id === "Saturation")!;
  assert.equal(fork(r.specification, f).candidate.nodes[0].workers, 4);
  assert.deepEqual(r.specification, original);
});
test("Pool applies only to an isolated candidate", () => {
  const r = record(),
    n = r.specification.candidate.nodes[0],
    m = r.report.candidate.resources[0];
  n.kind = "DATABASE";
  m.meanWait = 10;
  const original = structuredClone(r.specification);
  const f = findings(r).find((x) => x.id === "Pool")!;
  assert.equal(fork(r.specification, f).candidate.nodes[0].workers, 4);
  assert.deepEqual(r.specification, original);
});
test("Cache applies only to an isolated candidate", () => {
  const r = record(),
    n = r.specification.candidate.nodes[0],
    m = r.report.candidate.resources[0];
  n.kind = "CACHE";
  n.hitPercent = 30;
  const original = structuredClone(r.specification);
  const f = findings(r).find((x) => x.id === "Cache")!;
  assert.equal(fork(r.specification, f).candidate.nodes[0].hitPercent, 40);
  assert.deepEqual(r.specification, original);
});
test("Refusal applies only to an isolated candidate", () => {
  const r = record(),
    n = r.specification.candidate.nodes[0],
    m = r.report.candidate.resources[0];
  m.refused = 2;
  const original = structuredClone(r.specification);
  const f = findings(r).find((x) => x.id === "Refusal")!;
  assert.equal(fork(r.specification, f).candidate.nodes[0].queue, 60);
  assert.deepEqual(r.specification, original);
});
test("Shared applies only to an isolated candidate", () => {
  const r = record(),
    n = r.specification.candidate.nodes[0],
    m = r.report.candidate.resources[0];
  n.errorPercent = 8;
  r.specification.candidate.links = ["orders>gateway", "cache>gateway"];
  const original = structuredClone(r.specification);
  const f = findings(r).find((x) => x.id === "Shared")!;
  assert.equal(fork(r.specification, f).candidate.nodes[0].errorPercent, 4);
  assert.deepEqual(r.specification, original);
});
test("Idle applies only to an isolated candidate", () => {
  const r = record(),
    n = r.specification.candidate.nodes[0],
    m = r.report.candidate.resources[0];
  m.visits = 150;
  m.utilization = 0.1;
  const original = structuredClone(r.specification);
  const f = findings(r).find((x) => x.id === "Idle")!;
  assert.equal(fork(r.specification, f).candidate.nodes[0].workers, 2);
  assert.deepEqual(r.specification, original);
});
test("Consumer applies only to an isolated candidate", () => {
  const r = record(),
    n = r.specification.candidate.nodes[0],
    m = r.report.candidate.resources[0];
  n.kind = "QUEUE";
  m.peakQueue = 10;
  const original = structuredClone(r.specification);
  const f = findings(r).find((x) => x.id === "Consumer")!;
  assert.equal(fork(r.specification, f).candidate.nodes[0].workers, 4);
  assert.deepEqual(r.specification, original);
});
test("Latency applies only to an isolated candidate", () => {
  const r = record(),
    n = r.specification.candidate.nodes[0],
    m = r.report.candidate.resources[0];
  n.meanMs = 100;
  m.meanWait = 3;
  const original = structuredClone(r.specification);
  const f = findings(r).find((x) => x.id === "Latency")!;
  assert.equal(fork(r.specification, f).candidate.nodes[0].meanMs, 80);
  assert.deepEqual(r.specification, original);
});
import { alternatives } from "./search.ts";
test("bounded worker alternatives", () => {
  const s = record().specification;
  s.candidate.nodes[0].workers = 128;
  assert.deepEqual(
    alternatives(s, "gateway").map((x) => x.workers),
    [1, 127, 128],
  );
  assert.deepEqual(alternatives(s, "unknown"), []);
});
import { rank } from "./search.ts";
test("prefer smallest feasible plan", () => {
  const rows = [1, 4, 3].map((workers) => {
    const saved = record();
    saved.report.points = [
      { model: "Candidate", high: 100, passes: workers > 1 } as any,
    ];
    return { workers, saved };
  });
  assert.deepEqual(
    rank(rows).map((r) => r.workers),
    [3, 4, 1],
  );
});
import {readdirSync} from "node:fs"
test('TypeScript module stems remain unique on Windows',()=>{
 const files=readdirSync(new URL('.',import.meta.url)).filter(name=>/\.tsx?$/.test(name))
 const stems=files.map(f=>f.toLowerCase().replace(/\.tsx?$/,''))
 assert.equal(new Set(stems).size,stems.length)
})
