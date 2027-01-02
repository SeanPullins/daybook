import {calorieCompleted,calorieTotal,type CalorieDay} from "./calories";
export type EnergyDay=CalorieDay&{burned?:number|null;burnedComplete?:boolean};
const round=(n:number)=>Math.round(n*100)/100;
export function burnTotal(day?:EnergyDay):number|null{
 return typeof day?.burned==="number"&&Number.isFinite(day.burned)&&day.burned>=0?day.burned:null;
}
export function energyForDay(day?:EnergyDay){
 const eaten=calorieTotal(day),burned=burnTotal(day);
 const intakeComplete=calorieCompleted(day),burnComplete=day?.burnedComplete===true&&burned!==null;
 const hasBoth=eaten!==null&&burned!==null;
 return {eaten,burned,intakeComplete,burnComplete,complete:hasBoth&&intakeComplete&&burnComplete,balance:hasBoth?round(eaten-burned):null};
}
export function summarizeEnergy(days:Record<string,EnergyDay>,start:string,endExclusive:string){
 const records=Object.entries(days).filter(([date])=>date>=start&&date<endExclusive).map(([,day])=>energyForDay(day));
 const paired=records.filter(row=>row.complete);
 const eaten=paired.length?round(paired.reduce((sum,row)=>sum+row.eaten!,0)):null;
 const burned=paired.length?round(paired.reduce((sum,row)=>sum+row.burned!,0)):null;
 const availableDays=Math.max(0,Math.round((Date.parse(endExclusive+"T12:00:00Z")-Date.parse(start+"T12:00:00Z"))/86400000));
 return {eaten,burned,balance:eaten!==null&&burned!==null?round(eaten-burned):null,pairedDays:paired.length,availableDays,partialDays:records.filter(row=>!row.complete&&(row.eaten!==null||row.burned!==null)).length};
}

export function energyLedger(days:Record<string,EnergyDay>,start:string,endExclusive:string){
 let running:number|null=null;
 return Object.entries(days).filter(([date])=>date>=start&&date<endExclusive).sort(([a],[b])=>a.localeCompare(b)).map(([date,day])=>({date,...energyForDay(day)})).filter(row=>row.eaten!==null||row.burned!==null).map(row=>{if(row.complete)running=round((running??0)+row.balance!);return {...row,running};});
}
