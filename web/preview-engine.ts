import type { Route, Settings, Sweep, Station } from "./model";
import { station } from "./model";
import type { Frame, Point } from "./result";
import { validate } from "./validate";
function random(seed: number) {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}
function sample(n: Station, r: () => number) {
  const u = 1 - r();
  switch (n.demand) {
    case "EMPIRICAL":
      return n.samples[Math.floor(r() * n.samples.length)];
    case "UNIFORM":
      return n.meanMs * (0.5 + u);
    case "EXPONENTIAL":
      return -n.meanMs * Math.log(u);
    case "LOG_NORMAL":
      return (
        n.meanMs *
        Math.exp(
          0.5 * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()) -
            0.125,
        )
      );
    default:
      return n.meanMs;
  }
}
function order(route: Route) {
  const issue = validate(route);
  if (issue) throw Error(issue);
  const result: Station[] = [];
  const seen = new Set<string>();
  while (result.length < route.nodes.length) {
    const next = route.nodes.find(
      (n) =>
        !seen.has(n.name) &&
        route.links
          .filter((e) => e.endsWith(">" + n.name))
          .every((e) => seen.has(e.split(">")[0])),
    );
    if (!next) throw Error("Invalid route");
    seen.add(next.name);
    result.push(next);
  }
  return result;
}
function run(input: Settings) {
  const { route, seed, rate, count, workload, users, thinkMs } = input;
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 20000 ||
    !Number.isInteger(rate) ||
    rate < 1 ||
    rate > 10000 ||
    !Number.isInteger(users) ||
    users < 1 ||
    users > 5000 ||
    thinkMs < 0
  )
    throw Error("Check workload limits.");
  const pools = order(route).map((n, i) => {
    if (
      !Number.isInteger(n.workers) ||
      n.workers < 1 ||
      n.workers > 128 ||
      n.meanMs <= 0 ||
      n.meanMs > 60000 ||
      n.queue < 0 ||
      n.queue > 20000 ||
      n.hitPercent < 0 ||
      n.hitPercent > 100 ||
      n.errorPercent < 0 ||
      n.errorPercent > 100
    )
      throw Error("Check resource limits.");
    return {
      n,
      draw: random(seed + i * 100001 + 19),
      used: 0,
      wait: 0,
      visits: 0,
      peakQueue: 0,
      refused: 0,
      busy: 0,
      queue: [] as number[],
    };
  });
  const frames: Frame[] = [],
    latencies: number[] = [],
    arrived: number[] = [],
    entered: number[] = [];
  const draw = random(seed);
  type Event = {
    at: number;
    id: number;
    index: number;
    exit: boolean;
    seq: number;
  };
  const heap: Event[] = [];
  let now = 0,
    failed = 0,
    rejected = 0,
    issued = 0,
    sequence = 0;
  function before(a: Event, b: Event) {
    return a.at !== b.at
      ? a.at < b.at
      : a.exit !== b.exit
        ? a.exit
        : a.seq < b.seq;
  }
  function add(at: number, id: number, index: number, exit = false) {
    const e = { at, id, index, exit, seq: sequence++ };
    let k = heap.length;
    heap.push(e);
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (!before(e, heap[p])) break;
      heap[k] = heap[p];
      k = p;
    }
    heap[k] = e;
  }
  function pop() {
    const first = heap[0],
      last = heap.pop()!;
    if (heap.length) {
      let k = 0;
      while (2 * k + 1 < heap.length) {
        let i = 2 * k + 1;
        if (i + 1 < heap.length && before(heap[i + 1], heap[i])) i++;
        if (!before(heap[i], last)) break;
        heap[k] = heap[i];
        k = i;
      }
      heap[k] = last;
    }
    return first;
  }
  function issue(t: number) {
    arrived.push(t);
    add(t, issued++, 0);
  }
  if (workload === "CLOSED") {
    while (issued < Math.min(count, users)) issue(0);
  } else {
    let t = 0;
    for (let i = 0; i < count; i++) {
      if (i)
        t +=
          (1000 / rate) *
          (workload === "POISSON"
            ? -Math.log(1 - draw())
            : workload === "BURST"
              ? i % 10
                ? 0
                : 10
              : workload === "RAMP"
                ? 1 / (0.1 + (0.9 * i) / count)
                : 1);
      issue(t);
    }
  }
  const mode=input.execution?.mode??"PIPELINE"
  const children=pools.map(p=>route.links.filter(l=>l.startsWith(p.n.name+">")).map(l=>pools.findIndex(w=>w.n.name===l.split(">")[1])))
  const parents=pools.map((_,i)=>children.findIndex(arr=>arr.includes(i)))
  if(route.links.length!==pools.length-1||mode==="PIPELINE"&&children.some(arr=>arr.length>1))throw Error("Choose a compatible execution tree")
  if(input.execution?.retries||input.execution?.deadlineMs||pools.some(p=>(p.n.replicas??1)>1))throw Error("Requires Java")
  let stride=1
  const waits=new Map<number,{left:number;index:number;at:number;problem:string}>()
  const key=(id:number,i:number)=>id*pools.length+i
  function merge(a:Frame,b:Frame){
    return {...b,events:a.events!+b.events!,completed:a.completed!+b.completed!,losses:a.losses!+b.losses!,peak:Math.max(a.peak!,b.peak!)}
  }
  function frame(request:number,i:number,event:string){
    const p=pools[i]
    const next={time:now,request,station:p.n.name,event,busy:p.used,queued:p.queue.length,peak:p.queue.length,replica:1,events:1,completed:+(event==="Completed"),losses:+["Failed","Rejected"].includes(event)}
    if(frames.length&&frames.at(-1)!.events!<stride)frames[frames.length-1]=merge(frames.at(-1)!,next)
    else frames.push(next)
    if(frames.length===250&&frames.at(-1)!.events===stride){
       for(let j=0;j<125;j++)frames[j]=merge(frames[j*2],frames[j*2+1])
       frames.length=125;stride*=2
    }
  }
  function start(id:number,i:number){
    const p=pools[i]; p.used++;p.visits++;p.wait+=now-entered[key(id,i)]
    const cost=sample(p.n,p.draw);p.busy+=cost;add(now+cost,id,i,true);frame(id,i,"Started")
  }
  function release(id:number,i:number){
    const p=pools[i];p.used--;frame(id,i,"Released")
    if(p.queue.length)start(p.queue.shift()!,i)
  }
  function finish(id:number,i:number,error=""){
    if(i===0||mode==="PIPELINE"){
      if(error==="Rejected")rejected++
      else if(error)failed++
      else latencies.push(now-arrived[id])
      frame(id,i,error||"Completed")
      if(workload==="CLOSED"&&issued<count)issue(now+thinkMs)
      return
    }
    if(mode==="ASYNC"){frame(id,i,error?"Delivery failed":"Delivered");return}
    const parent=parents[i],k=key(id,parent),join=waits.get(k)!
    if(error)join.problem=error
    if(--join.left)return
    if(!join.problem&&mode==="SEQUENTIAL"&&join.index<children[parent].length){
      join.left=1;add(now,id,children[parent][join.index++]);return
    }
    waits.delete(k);pools[parent].busy+=now-join.at;release(id,parent);finish(id,parent,join.problem)
  }
  while(heap.length){
    const {at,id,index:i,exit}=pop();now=at
    const p=pools[i],n=p.n
    if(!exit){
      entered[key(id,i)]=now
      if(p.used<n.workers)start(id,i)
      else if(p.queue.length<n.queue){p.queue.push(id);p.peakQueue=Math.max(p.peakQueue,p.queue.length);frame(id,i,"Queued")}
      else{p.refused++;frame(id,i,"Refused");finish(id,i,"Rejected")}
      continue
    }
    const error=p.draw()*100<n.errorPercent,hit=p.draw()*100<n.hitPercent
    if(error||hit||!children[i].length){
      release(id,i);if(hit&&!error)frame(id,i,"Cache hit");finish(id,i,error?"Failed":"")
    }else if(mode==="PIPELINE"){release(id,i);add(now,id,children[i][0])}
    else if(mode==="ASYNC"){release(id,i);for(const child of children[i])add(now,id,child);frame(id,i,"Published");finish(id,i)}
    else{
      const left=mode==="PARALLEL"?children[i].length:1
      waits.set(key(id,i),{left,index:left,at:now,problem:""});frame(id,i,"Waiting")
      for(const child of children[i].slice(0,left))add(now,id,child)
    }
  }
  latencies.sort((a, b) => a - b);
  const percentile = (q: number) =>
    latencies[Math.ceil(latencies.length * q) - 1] ?? 0;
  return {
    completed: latencies.length,
    failed,
    rejected,
    duration: now,
    p50: percentile(0.5),
    p95: percentile(0.95),
    p99: percentile(0.99),
    throughput: (latencies.length * 1000) / now,
    frames,
    resources: pools.map((p) => ({
      name: p.n.name,
      visits: p.visits,
      refused: p.refused,
      peakQueue: p.peakQueue,
      meanWait: p.wait / Math.max(1, p.visits),
      utilization: p.busy / now / p.n.workers,
    })),
  };
}
type Model = {
  replicas: number;
  serviceMs: number;
  connections: number;
  databaseMs: number;
  cachePercent: number;
};
export function comparison(input: {
  baseline: Model;
  candidate: Model;
  count: number;
  seed: number;
  rate: number;
}) {
  function simulate(m: Model) {
    const route: Route = {
      entry: "service",
      nodes: [
        {
          ...station("service"),
          workers: m.replicas,
          meanMs: m.serviceMs,
          queue: 20000,
          hitPercent: m.cachePercent,
        },
        {
          ...station("db"),
          workers: m.connections,
          meanMs: m.databaseMs,
          queue: 20000,
        },
      ],
      links: ["service>db"],
    };
    const r = run({
      route,
      workload: "POISSON",
      users: 1,
      thinkMs: 0,
      count: input.count,
      rate: input.rate,
      seed: input.seed,
    });
    return {
      p50: r.p50,
      p95: r.p95,
      p99: r.p99,
      throughput: r.throughput,
      serviceUtil: r.resources[0].utilization,
      databaseUtil: r.resources[1].utilization,
    };
  }
  return {
    input,
    baseline: simulate(input.baseline),
    candidate: simulate(input.candidate),
    engine: "Browser preview",
  };
}
export async function sweep(s: Sweep, progress: (v: number) => boolean) {
  const points: Point[] = [],
    samples: ReturnType<typeof run>[] = [];
  const { base, objective: o } = s;
  if (!Number.isInteger(s.repeats) || s.repeats < 2 || s.repeats > 10)
    throw Error("Use 2–10 seeds.");
  let done = 0;
  for (const rate of s.rates)
    for (const model of ["Baseline", "Candidate"]) {
      let low = Infinity,
        high = 0,
        error = 0,
        throughput = 0,
        passes = true,
        completedRuns = 0;
      for (let i = 0; i < s.repeats; i++) {
        if (
          !progress(
            Math.round((100 * done++) / (s.rates.length * 2 * s.repeats)),
          )
        )
          return;
        const r = run({
          ...base,
          route: model === "Baseline" ? base.route : s.candidate,
          rate,
          seed: base.seed + i,
        });
        if (rate === base.rate && !i) samples.push(r);
        const lost = ((r.failed + r.rejected) * 100) / base.count;
        if (r.completed) {
          low = Math.min(low, r.p95);
          high = Math.max(high, r.p95);
          completedRuns++;
        }
        passes =
          passes &&
          !!r.completed &&
          r.p95 <= o.p95Ms &&
          r.throughput >= (o.minimumThroughput??0) &&
          r.resources.every(w=>w.peakQueue<=(o.maximumQueue??20000)) &&
          lost <= o.errorPercent &&
          r.resources.every(
            (w) => w.utilization * 100 <= o.utilizationPercent + 1e-8,
          );
        error += lost;
        throughput += r.throughput;
        await new Promise((resolve) => setTimeout(resolve, 5));
      }
      points.push({
        model,
        offered: rate,
        passes,
        low: completedRuns ? low : 0,
        high,
        error: error / s.repeats,
        throughput: throughput / s.repeats,
        completedRuns,
      });
    }
  return { baseline: samples[0], candidate: samples[1], points };
}
