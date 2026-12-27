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
