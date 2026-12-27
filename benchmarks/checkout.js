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
