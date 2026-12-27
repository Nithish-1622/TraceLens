import type {Span} from "./graph.ts"
export function median(values:number[]){
 if(!values.length)return 0
 const sorted=[...values].sort((a,b)=>a-b)
 return (sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2
}
export function baseline(history:Span[],sample:Span,window:number){
 const previous=history.filter(s=>s.trace!==sample.trace&&s.service===sample.service&&BigInt(s.nanos)<BigInt(sample.nanos))
 .sort((a,b)=>Number(BigInt(b.nanos)-BigInt(a.nanos))).slice(0,window).reverse()
 const center=median(previous.map(s=>s.ms))
 const mad=median(previous.map(s=>Math.abs(s.ms-center)))
 const limit=center+Math.max(1,3*1.4826*mad)
 const abnormal=(s:Span)=>s.failed||s.ms>limit
 const streak=[...previous].reverse().findIndex(s=>!abnormal(s))
 const prior=streak<0?previous.length:streak
 const count=previous.length
 return {count,center,mad,limit,ewma:previous.reduce((v,s)=>.8*v+.2*s.ms,previous[0]?.ms??0),
 errorRate:previous.filter(s=>s.failed).length/Math.max(count,1),
 state:count<5?'Warming up':abnormal(sample)?prior>=2?'Sustained':'Anomaly':prior>=2?'Recovered':'Normal'}
}
