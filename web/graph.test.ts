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
import {baseline} from './incidents.ts'
const span=(id:string,t:number,ms=10)=>({trace:id,id,parent:"",nanos:String(t),service:"api",ms,failed:false})
test('baseline excludes future observations and the active trace',()=>{
 const prior=Array.from({length:6},(_,i)=>span(String(i),i))
 const point=span('x',12,15)
 const b=baseline([...prior,span("x",10,900),span('late',13,700)],point,20)
 assert.equal(b.count,6)
 assert.equal(b.state,'Anomaly')
 assert.equal(b.center,10)
 assert.equal(baseline([],point,20).state,'Warming up')
})
