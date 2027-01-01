export type CalorieEntry={id:string;label:string;kcal:number};
export type CalorieDay={calories?:number|null;calorieEntries?:CalorieEntry[];caloriesComplete?:boolean};

export function calorieEntries(day?:CalorieDay):CalorieEntry[]{
 if(Array.isArray(day?.calorieEntries)){
  const seen=new Set<string>();
  return day.calorieEntries.filter(e=>e&&typeof e.id==="string"&&!seen.has(e.id)&&typeof e.label==="string"&&typeof e.kcal==="number"&&Number.isFinite(e.kcal)&&e.kcal>=0&&(seen.add(e.id),true));
 }
 // Preserve a prior one-number log as a single editable starting entry.
 if(typeof day?.calories==="number"&&Number.isFinite(day.calories)&&day.calories>=0)return [{id:"legacy-total",label:"Previously logged total",kcal:day.calories}];
 return [];
}
export function calorieTotal(day?:CalorieDay){
 const entries=calorieEntries(day);
 return entries.length?Math.round(entries.reduce((n,e)=>n+e.kcal,0)*100)/100:null;
}
export function calorieCompleted(day?:CalorieDay){
 return day?.caloriesComplete===true&&calorieEntries(day).length>0;
}
export function calorieChange(entries:CalorieEntry[],complete=false):CalorieDay{
 return {calorieEntries:entries,calories:calorieTotal({calorieEntries:entries}),caloriesComplete:complete&&entries.length>0};
}
export function upsertCalorieEntry(entries:CalorieEntry[],entry:CalorieEntry):CalorieEntry[]{
 return entries.some(e=>e.id===entry.id)?entries.map(e=>e.id===entry.id?entry:e):[...entries,entry];
}
