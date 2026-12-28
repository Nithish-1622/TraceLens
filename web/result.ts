import type { Sweep } from "./model";
export type Frame = {
  events?: number;
  completed?: number;
  losses?: number;
  busy?: number;
  queued?: number;
  peak?: number;
  replica?: number;
  time: number;
  request: number;
  station: string;
  event: string;
};
export type Result = {
  completed: number;
  rejected: number;
  failed: number;
  p95: number;
  p50?: number;
  p99?: number;
  timeouts?: number;
  deliveryFailures?: number;
  throughput: number;
  duration: number;
  frames: Frame[];
  resources: {
    name: string;
    visits: number;
    refused: number;
    peakQueue: number;
    meanWait: number;
    utilization: number;
  }[];
};
export type Point = {
  model: string;
  offered: number;
  low: number;
  high: number;
  throughput: number;
  error: number;
  passes: boolean;
  completedRuns: number;
};
export type Forecast = {
  id: number;
  parent: number | null;
  engine: string;
  created: string;
  specification: Sweep;
  report: { points: Point[]; baseline: Result; candidate: Result };
};
