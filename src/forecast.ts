// Forecasts are descriptive extrapolations of observed monthly check-ins, not
// calorie-deficit calculations or recommendations. Habit similarity weights
// the historical intervals; it cannot establish causation.
import {energyForDay,type EnergyDay} from "./energy-balance";
export type ForecastDay=EnergyDay&{weight?:number|null;minutes?:number|null;sleep?:number|null;steps?:number|null;checks?:Record<string,boolean>;tasks?:{done:boolean}[]};
type Point={date:string;weight:number};
type Habits={logged:number;movement:number|null;sleep:number|null;steps:number|null;routine:number|null};
const MS=86400000;
export const daysBetween=(a:string,b:string)=>Math.round((Date.parse(b+"T12:00:00Z")-Date.parse(a+"T12:00:00Z"))/MS);
export const plusDays=(date:string,n:number)=>new Date(Date.parse(date+"T12:00:00Z")+n*MS).toISOString().slice(0,10);
export function plusMonths(date:string,n:number){
 const [y,m,d]=date.split("-").map(Number);const base=new Date(Date.UTC(y,m-1+n,1));
 const end=new Date(Date.UTC(base.getUTCFullYear(),base.getUTCMonth()+1,0)).getUTCDate();
 base.setUTCDate(Math.min(end,d));return base.toISOString().slice(0,10);
}
const avg=(vals:number[])=>vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:null;
export function habitSummary(days:Record<string,ForecastDay>,start:string,end:string):Habits{
 const list=Object.entries(days).filter(([k,d])=>k>=start&&k<end&&(d.minutes!=null||d.sleep!=null||d.steps!=null||Object.keys(d.checks||{}).length>0||!!d.tasks?.length)).map(([,d])=>d);
 const move=list.filter(d=>d.minutes!=null),sleep=list.flatMap(d=>d.sleep!=null?[d.sleep]:[]),steps=list.flatMap(d=>d.steps!=null?[d.steps]:[]);
 const routines=list.flatMap(d=>{const checks=[...Object.values(d.checks||{}),...(d.tasks||[]).map(t=>t.done)];return checks.length?[checks.filter(Boolean).length/checks.length]:[]});
 return {logged:list.length,movement:move.length?move.filter(d=>(d.minutes||0)>0).length/move.length:null,sleep:avg(sleep),steps:avg(steps),routine:avg(routines)};
}
function similarity(a:Habits,b:Habits){
 if(a.logged<7||b.logged<7)return null;
 const distances:number[]=[];
 for(const [key,scale] of [["movement",1],["sleep",4],["steps",10000],["routine",1]] as const){
  const x=a[key],y=b[key];if(x!==null&&y!==null)distances.push(Math.min(2,Math.abs(x-y)/scale));
 }
 if(!distances.length)return null;
 return 1/(1+3*(avg(distances)||0));
}
export function energyContext(days:Record<string,ForecastDay>,start:string,end:string){
 const span=Math.max(0,daysBetween(start,end));
 const rows=Object.entries(days).filter(([date])=>date>=start&&date<end).map(([,day])=>energyForDay(day)).filter(row=>row.complete);
 const unusual=rows.some(row=>Math.abs(row.balance!)>1000||Math.abs(row.balance!)>0.3*Math.max(row.eaten!,row.burned!));
 const usable=!unusual&&rows.length>=14&&rows.length>=Math.ceil(span*0.6);
 return {pairedDays:rows.length,unusual,pattern:usable?rows.filter(row=>row.balance!<0).length/rows.length:null};
}
export function buildForecast(days:Record<string,ForecastDay>,today:string){
 const points:Point[]=Object.entries(days).filter(([k,d])=>/^\d{4}-\d{2}-01$/.test(k)&&k<=today&&typeof d.weight==="number"&&Number.isFinite(d.weight)&&d.weight>0).map(([date,d])=>({date,weight:d.weight!})).sort((a,b)=>a.date.localeCompare(b.date)).slice(-13);
 const latest=points.at(-1)||null;
 const recent=habitSummary(days,plusDays(today,-29),plusDays(today,1));
 const recentEnergy=energyContext(days,plusDays(today,-29),plusDays(today,1));
 const intervals=points.slice(1).map((p,i)=>{
  const a=points[i],length=daysBetween(a.date,p.date);
  return {rate:(p.weight-a.weight)/length,length,similarity:similarity(recent,habitSummary(days,a.date,p.date)),energyPattern:energyContext(days,a.date,p.date).pattern};
 }).filter(i=>i.length>=20);
 let rate:number|null=null,spread=0,habitAdjusted=false,energyAdjusted=false,reason="";
 if(points.length<3||!latest||daysBetween(points[0].date,latest.date)<55){reason="Add at least three first-of-month check-ins to estimate a trend."}
 else{
  const recentIntervals=intervals.slice(-6);
  let weights=recentIntervals.map((i,index)=>{if(i.similarity!==null)habitAdjusted=true;return (0.5+0.5*(index+1)/recentIntervals.length)*(i.similarity??1)});
  rate=recentIntervals.reduce((sum,i,index)=>sum+i.rate*weights[index],0)/weights.reduce((sum,w)=>sum+w,0);
  if(rate!==null&&Number.isFinite(rate)&&recentEnergy.pattern!==null&&recentIntervals.filter(i=>i.energyPattern!==null).length>=2){
   const pattern=recentEnergy.pattern;
   const candidateWeights=weights.map((weight,i)=>weight*(recentIntervals[i].energyPattern===null?1:1-0.15*Math.abs(pattern-recentIntervals[i].energyPattern!)));
   const candidate=recentIntervals.reduce((sum,i,index)=>sum+i.rate*candidateWeights[index],0)/candidateWeights.reduce((sum,w)=>sum+w,0);
   // Only retain a conservative adjustment; never accelerate the observed trend.
   if(Number.isFinite(candidate)&&Math.sign(candidate)===Math.sign(rate)&&Math.abs(candidate)<Math.abs(rate)&&Math.abs(rate*7)<=latest.weight*0.01){rate=candidate;weights=candidateWeights;energyAdjusted=true;}
  }
  spread=Math.sqrt(recentIntervals.reduce((sum,i,index)=>sum+weights[index]*(i.rate-rate!)**2,0)/weights.reduce((sum,w)=>sum+w,0));
  if(!Number.isFinite(rate)||Math.abs(rate*7)>latest.weight*0.01){rate=null;reason="The recorded trend changes too quickly to extrapolate reliably."}
  else if(daysBetween(latest.date,today)>92){rate=null;reason="Your last check-in is more than three months old. Add a recent weight to refresh the estimate."}
 }
 function estimate(date:string){
  if(rate===null||!latest||date<latest.date||date>plusMonths(today,12))return null;
  const n=daysBetween(latest.date,date),value=latest.weight+rate*n;
  // Refuse to extrapolate unusually large changes rather than present speculative figures.
  if(!Number.isFinite(value)||Math.abs(value-latest.weight)>latest.weight*0.1||value<=0)return null;
  const band=Math.max(1,spread*n+Math.sqrt(Math.max(0,n)/30));
  return {value,low:Math.max(0,value-band),high:value+band};
 }
 function targetDate(target:number|null|undefined){
  if(!target||!latest)return null;
  if(Math.abs(target-latest.weight)<0.05)return {date:latest.date,reached:true};
  if(rate===null||Math.abs(rate)<0.0001||Math.sign(target-latest.weight)!==Math.sign(rate))return null;
  const days=Math.ceil((target-latest.weight)/rate);
  if(days<0||days>daysBetween(latest.date,plusMonths(today,12)))return null;
  const date=plusDays(latest.date,days);
  if(daysBetween(today,date)<0||!estimate(date))return null;
  return {date,reached:false};
 }
 const energyNote=recentEnergy.unusual?"Energy logs contain unusually large reported differences; excluded from forecast adjustment.":points.length<3?"A measured weight trend is still needed.":recentEnergy.pattern===null?`${recentEnergy.pairedDays} completed energy-log days in the past 30 days; trend context is limited.`:energyAdjusted?"Completed energy logs informed a conservative trend estimate.":"Completed energy logs reviewed; the measured trend was not adjusted.";
 return {points,latest,recent,rate,habitAdjusted,energyAdjusted,energyNote,reason,estimate,targetDate};
}
