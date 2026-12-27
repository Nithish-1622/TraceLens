import http from 'k6/http';
import {check,sleep} from 'k6';
import encoding from 'k6/encoding';

const port=Number(__ENV.PORT||8080)
const base='http://127.0.0.1:'+port+'/api/'
if(!__ENV.LENS_PASSWORD)throw Error('Set LENS_PASSWORD')
const params={headers:{Authorization:'Basic '+encoding.b64encode('operator:'+__ENV.LENS_PASSWORD),'Content-Type':'application/json'}}
export const options={
 scenarios:{steady:{executor:'constant-arrival-rate',rate:3,timeUnit:'1s',duration:'20s',preAllocatedVUs:5,maxVUs:8}},
 thresholds:{checks:['rate==1'],dropped_iterations:['count==0'],'http_req_duration{name:checkout}':['p(95)<5000']}
}
export default function(){
 const response=http.post(base+'checkout','{"timeout":false}',{...params,tags:{name:'checkout'}})
 check(response,{'checkout delivered':r=>r.status===200&&r.json('status')===200})
}

export function setup(){
 // Prespecify service costs before measurement. No observations from this trial are fitted.
 const names=['gateway','orders','inventory','payments']
 const nodes=names.map(name=>({name,kind:'SERVICE',source:'DECLARED',workers:8,meanMs:20,queue:100,demand:'FIXED',samples:[],hitPercent:0,errorPercent:0}))
 const route={nodes,entry:'gateway',links:['gateway>orders','orders>inventory','orders>payments']}
 const request={base:{route,workload:'FIXED',rate:3,count:60,users:1,thinkMs:0,seed:42},candidate:route,objective:{p95Ms:500,errorPercent:1,utilizationPercent:90},rates:[3],repeats:3}
 const job=http.post(base+'forecasts',JSON.stringify(request),params).json()
 for(let i=0;i<30;i++){
   sleep(.2)
   const state=http.get(base+'forecasts/jobs/'+job.id,params).json()
   if(state.state==='Complete'){
     const p95=http.get(base+'forecasts/'+state.version,params).json('report.baseline.p95')
     console.log('Pre-trial model P95 ms: '+p95)
     return {p95}
   }
 }
 throw Error('No forecast')
}
export function handleSummary(data){
 const observed=data.metrics['http_req_duration{name:checkout}'].values['p(95)']
 const predicted=data.setup_data.p95
 const report={predicted,observed,absoluteMs:Math.abs(observed-predicted),relativePercent:100*Math.abs(observed-predicted)/observed,checks:data.metrics.checks.values,iterations:data.metrics.iterations.values.count,dropped:data.metrics.dropped_iterations.values.count}
 return {stdout:JSON.stringify(report,null,2)+'\n','target/validation.json':JSON.stringify(report)}
}
