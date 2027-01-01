// Apple Health export import. Process locally; retain only aggregate fields.
// This is not a HealthKit connection and does not request any credentials.
import {unzipSync,strFromU8} from "fflate";
export type HealthRow={date:string;steps?:number;sleep?:number;minutes?:number};
export type HealthPreview={dates:HealthRow[];stepsDays:number;sleepDays:number;workoutDays:number};
type Interval={start:number;end:number;value?:number};
const datePattern=/^\d{4}-\d{2}-\d{2}/;
const dayNo=(d:string)=>Date.parse(d+"T12:00:00Z");
const plus=(d:string,n:number)=>new Date(dayNo(d)+n*86400000).toISOString().slice(0,10);
function ts(s:string){return Date.parse(s.replace(/^(\d{4}-\d{2}-\d{2}) /,"$1T").replace(/ ([+-]\d{2})(\d{2})$/,"$1:$2"))}
function attrs(s:string){const a:Record<string,string>={};for(const m of s.matchAll(/([A-Za-z][\w:]*)="([^"]*)"/g))a[m[1]]=m[2];return a;}
function unionMinutes(items:Interval[]){let start=0,end=0,total=0;for(const x of items.sort((a,b)=>a.start-b.start)){if(x.start>end){total+=end-start;start=x.start;end=x.end;}else end=Math.max(end,x.end);}return (total+end-start)/60000;}
function stepCount(items:Interval[]){
 // If one source emits duplicates or overlapping records, retain a single
 // largest sample for each overlapping cluster rather than double-counting.
 let end=-Infinity,max=0,sum=0;for(const x of items.sort((a,b)=>a.start-b.start||b.end-a.end)){if(x.start>=end){sum+=max;max=x.value||0;end=x.end;}else{end=Math.max(end,x.end);max=Math.max(max,x.value||0);}}return sum+max;
}
export function parseHealthXML(xml:string,today:string,range:number):HealthPreview{
 if(!/<HealthData(?:\s|>)/.test(xml))throw new Error("This file is not an Apple Health XML export.");
 const lower=plus(today,-Math.max(0,range-1));
 const steps=new Map<string,Map<string,Interval[]>>(),sleep=new Map<string,Interval[]>(),workouts=new Map<string,Interval[]>();
 function inRange(date:string){return date>=lower&&date<=today;}
 function add(map:Map<string,Interval[]>,date:string,item:Interval){if(!inRange(date))return;const list=map.get(date)||[];list.push(item);map.set(date,list);}
 for(const match of xml.matchAll(/<(Record|Workout)\b([^>]+)>/g)){
  const a=attrs(match[2]),startText=a.startDate||"",endText=a.endDate||"";
  if(!datePattern.test(startText)||!datePattern.test(endText))continue;
  const start=ts(startText),end=ts(endText);if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)continue;
  const date=startText.slice(0,10);
  if(match[1]==="Workout"){if(end-start<=24*3600000)add(workouts,date,{start,end});continue;}
  if(a.type==="HKQuantityTypeIdentifierStepCount"&&inRange(date)&&a.unit==="count"){
   const count=Number(a.value);if(!Number.isFinite(count)||count<0||count>200000||end-start>86400000)continue;
   const bySource=steps.get(date)||new Map<string,Interval[]>(),src=a.sourceName||"Health";const list=bySource.get(src)||[];list.push({start,end,value:count});bySource.set(src,list);steps.set(date,bySource);
  }else if(a.type==="HKCategoryTypeIdentifierSleepAnalysis"&&(/^HKCategoryValueSleepAnalysisAsleep(?:Core|Deep|REM|Unspecified)?$/.test(a.value)||["1","3","4","5"].includes(a.value))){
   if(end-start>24*3600000)continue;
   const endDay=endText.slice(0,10),hour=Number(endText.slice(11,13));
   // Group evening sleep with the following morning; merge overlapping stages.
   add(sleep,hour>=18?plus(endDay,1):endDay,{start,end});
  }
 }
 const map=new Map<string,HealthRow>();function row(date:string){const r=map.get(date)||{date};map.set(date,r);return r;}
 for(const [date,bySource] of steps){const total=Math.max(0,...Array.from(bySource.values(),stepCount));if(total<=200000)row(date).steps=Math.round(total);}
 for(const [date,list] of sleep){const hours=unionMinutes(list)/60;if(hours>0&&hours<=24)row(date).sleep=Math.round(hours*10)/10;}
 for(const [date,list] of workouts){const mins=unionMinutes(list);if(mins>0&&mins<=1440)row(date).minutes=Math.round(mins);}
 const dates=[...map.values()].sort((a,b)=>a.date.localeCompare(b.date));
 return {dates,stepsDays:dates.filter(d=>d.steps!=null).length,sleepDays:dates.filter(d=>d.sleep!=null).length,workoutDays:dates.filter(d=>d.minutes!=null).length};
}
export async function parseHealthFile(file:File,today:string,range:number):Promise<HealthPreview>{
 const limit=180*1024*1024;
 if(file.size>limit)throw new Error("The export is too large for this browser. Try a smaller XML export.");
 if(file.name.toLowerCase().endsWith(".zip")){
  let oversized=false;
  const files=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>{if(!/(^|\/)export\.xml$/i.test(f.name))return false;if(f.originalSize>limit){oversized=true;return false;}return true;}});
  if(oversized)throw new Error("The XML export is too large to safely import in the browser.");
  const xml=Object.values(files)[0];if(!xml)throw new Error("Could not find export.xml in the ZIP.");
  return parseHealthXML(strFromU8(xml),today,range);
 }
 return parseHealthXML(await file.text(),today,range);
}
