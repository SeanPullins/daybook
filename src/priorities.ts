export type Priority={id:string;text:string;done:boolean};
type PriorityDay={priorities?:Priority[];checks?:Record<string,boolean>;priorityAutoChecks?:Record<string,boolean>};
const normalize=(value:string)=>value.trim().toLowerCase();
export const PRIORITY_LIMIT=3;
export function priorityList(day?:PriorityDay):Priority[]{
 return Array.isArray(day?.priorities)?day.priorities.filter(p=>p&&typeof p.id==="string"&&typeof p.text==="string"&&p.text.trim()).slice(0,PRIORITY_LIMIT):[];
}
export function carryPriorities(current:Priority[],previous:Priority[],newId:()=>string){
 const result=[...current];
 for(const task of previous){
  if(result.length>=PRIORITY_LIMIT)break;
  if(!task.done&&!result.some(p=>normalize(p.text)===normalize(task.text)))result.push({id:newId(),text:task.text,done:false});
 }
 return result;
}
// Auto-check only matching enabled routine habits. Preserve independently checked habits.
export function priorityChange(day:PriorityDay,next:Priority[],activeIds:string[]){
 const checks={...day.checks},priorityAutoChecks={...day.priorityAutoChecks};
 for(const [key,condition] of [["priorities",next.length>0],["focus",next.some(p=>p.done)]] as const){
  if(!activeIds.includes(key))continue;
  if(condition&&!checks[key]){checks[key]=true;priorityAutoChecks[key]=true;}
  if(!condition&&priorityAutoChecks[key]){checks[key]=false;delete priorityAutoChecks[key];}
 }
 return {priorities:next,checks,priorityAutoChecks};
}
export function priorityManualCheck(day:PriorityDay,key:string){
 const priorityAutoChecks={...day.priorityAutoChecks};
 delete priorityAutoChecks[key];
 return {checks:{...day.checks,[key]:!day.checks?.[key]},priorityAutoChecks};
}
