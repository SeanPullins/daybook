import React,{useState} from "react";
import {Activity,ArrowRight,CheckCircle2,Flame,Plus,Utensils,X} from "lucide-react";
import {goalProgress} from "./goal-progress";
import {energyForDay,burnTotal,summarizeEnergy,energyLedger,type EnergyDay} from "./energy-balance";
const fmt=(n:number|null)=>n===null?"—":n.toLocaleString("en-US",{maximumFractionDigits:1});
const signed=(n:number|null)=>n===null?"—":(n>0?"+":n<0?"−":"")+fmt(Math.abs(n));
const balanceLabel=(n:number|null)=>n===null?"Awaiting both entries":n<0?"Deficit":n>0?"Surplus":"Balanced";
export function EnergyDayPanel({day,onIntake,onBurn,loaded,onReport}:{day:EnergyDay;onIntake:()=>void;onBurn:()=>void;loaded:boolean;onReport:()=>void}){
 const v=energyForDay(day);
 return <section className="panel energy-panel" aria-label="Daily energy balance">
 <div className="section-heading"><h2><Activity size={21}/> Calories eaten vs. burned</h2><button className="text-action" onClick={onReport}>View totals <ArrowRight size={15}/></button></div>
 <div className="energy-cards">
  <button className="energy-side" onClick={onIntake} disabled={!loaded}><div><Utensils size={19}/><span>Calories eaten</span><Plus size={17}/></div><strong>{fmt(v.eaten)} <small>kcal</small></strong><span>{v.intakeComplete?"Complete":v.eaten===null?"Add food entries":"In progress"}</span></button>
  <button className="energy-side" onClick={onBurn} disabled={!loaded}><div><Flame size={19}/><span>Calories burned</span><Plus size={17}/></div><strong>{fmt(v.burned)} <small>kcal</small></strong><span>{v.burnComplete?"Complete":v.burned===null?"Log total burned":"In progress"}</span></button>
 </div>
 <div className="energy-difference"><div><b>{balanceLabel(v.balance)}</b><small>Eaten minus burned{v.balance!==null&&!v.complete?" · in progress":""}</small></div><strong>{signed(v.balance)} <small>kcal</small></strong></div>
 <p className="energy-note">{v.complete?"Both logs complete. Included in your period totals.":"Complete both daily logs to include them in your period totals."} Independent of XP.</p>
 </section>
}
export function BurnDialog({day,dateLabel,loaded,onChange,onClose}:{day:EnergyDay;dateLabel:string;loaded:boolean;onChange:(change:EnergyDay)=>void;onClose:()=>void}){
 const [value,setValue]=useState(burnTotal(day)?.toString()||"");
 const [complete,setComplete]=useState(day.burnedComplete===true);
 const num=Number(value),valid=value.trim()!==""&&Number.isFinite(num)&&num>=0&&num<=30000;
 return <section className="modal burn-modal" role="dialog" aria-modal="true" aria-label="Calories burned" onClick={e=>e.stopPropagation()}>
 <div className="section-heading"><div><h2><Flame size={20}/> Calories burned</h2><p className="calorie-date">{dateLabel}</p></div><button className="icon-button" aria-label="Close burned log" onClick={onClose}><X size={23}/></button></div>
 <p className="muted">Enter your estimated total energy burned (resting plus active). Update the same total as the day goes on; don't add your workout calories again.</p>
 <form onSubmit={e=>{e.preventDefault();if(!loaded||!valid)return;onChange({burned:Math.round(num*100)/100,burnedComplete:complete});onClose()}}>
 <label>Total burned (kcal)<input type="number" min="0" max="30000" step="0.01" inputMode="decimal" placeholder="Enter cumulative total" value={value} onChange={e=>{setValue(e.target.value);setComplete(false)}} required autoFocus disabled={!loaded}/></label>
 <label className="energy-completion"><input type="checkbox" checked={complete} onChange={e=>setComplete(e.target.checked)}/><span><b>Full-day total complete</b><small>Check this when the day's burn estimate is final.</small></span></label>
 <div className="modal-actions"><button type="button" className="secondary" disabled={!loaded||burnTotal(day)===null} onClick={()=>{onChange({burned:null,burnedComplete:false});onClose()}}>Clear entry</button><button className="primary" disabled={!loaded||!valid}>{complete?<CheckCircle2 size={18}/>:null} Save {complete?"completed log":"total"}</button></div>
 </form>
 </section>
}
type GoalEstimate={date:string;reached:boolean}|null;
function GoalProgressCard({days,today,goal,balance,goalEstimate,estimateReason,energyNote}:{days:Record<string,EnergyDay&{weight?:number|null}>;today:string;goal?:number|null;balance:number|null;goalEstimate?:GoalEstimate;estimateReason?:string;energyNote?:string}){
 const p=goalProgress(days,today,goal);
 const lifetime=p.startDate?summarizeEnergy(days,p.startDate,add(today,1)):null;
 const weeks=goalEstimate&&!goalEstimate.reached?Math.max(0,Math.ceil((Date.parse(goalEstimate.date+"T12:00:00Z")-Date.parse(today+"T12:00:00Z"))/(7*86400000))):null;
 const weight=(n:number|null)=>n===null?"—":fmt(n)+" lb";
 const date=(d:string|null)=>d?new Date(d+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}):"No check-in";
 return <section className="energy-goal" aria-label="Goal progress">
 <div className="section-heading"><h2>Goal progress</h2><span>{p.status}</span></div>
 <div className="energy-goal-grid">
 <div><small>Starting weight</small><strong>{weight(p.start)}</strong><small>{date(p.startDate)}</small></div>
 <div><small>Latest weight</small><strong>{weight(p.latest)}</strong><small>{date(p.latestDate)}</small></div>
 <div><small>Goal weight</small><strong>{weight(p.target)}</strong><small>From Goals</small></div>
 <div><small>Difference to goal</small><strong>{weight(p.difference)}</strong><small>{p.status}</small></div>
 <div><small>Measured progress</small><strong>{p.percent===null?"—":p.percent+"%"}</strong><small>From first check-in</small></div>
 <div><small>Reported net energy</small><strong>{signed(balance)}{balance===null?"":" kcal"}</strong><small>Selected period</small></div>
 <div className="energy-goal-lifetime"><small>Net energy since starting weigh-in</small><strong>{signed(lifetime?.balance??null)}{lifetime?.balance!=null?" kcal":""}</strong><small>{lifetime?`${lifetime.pairedDays} of ${lifetime.availableDays} days complete · since ${date(p.startDate)}`:"Add a monthly check-in to start this total."}</small></div>
 <div className="energy-goal-lifetime"><small>Estimated time to goal</small><strong>{goalEstimate?.reached?"At recorded goal":weeks===null?"Not enough reliable data":weeks===0?"Around now":weeks===1?"About 1 week":`About ${weeks} weeks`}</strong><small>{goalEstimate?(goalEstimate.reached?"Recorded "+date(goalEstimate.date):"Estimated date: "+date(goalEstimate.date)+" · not a deadline"):p.target===null?"Save a personal weight goal first.":estimateReason||"Your recorded trend does not support a reliable estimate yet."}</small>{energyNote&&<small>{energyNote}</small>}<small>Recalculated when daily logs or weigh-ins change.</small></div>
 </div><p className="energy-note">Updates from monthly check-ins and your saved goal. The energy total is a separate estimate, not a calorie-burning target.</p>
 </section>
}

type Period="7"|"30"|"month"|"since";
const add=(date:string,days:number)=>new Date(Date.parse(date+"T12:00:00Z")+days*86400000).toISOString().slice(0,10);
export function EnergyReport({days,today,forecast=false,defaultPeriod="month",lastWeighIn,showGoal=false,weightGoal,goalEstimate,estimateReason,energyNote}:{days:Record<string,EnergyDay&{weight?:number|null}>;today:string;forecast?:boolean;defaultPeriod?:Period;lastWeighIn?:string;showGoal?:boolean;weightGoal?:number|null;goalEstimate?:GoalEstimate;estimateReason?:string;energyNote?:string}){
 const [period,setPeriod]=useState<Period>(defaultPeriod);
 const options:ReadonlyArray<readonly [Period,string]> = [["7","7 days"],["30","30 days"],["month","This month"],...(lastWeighIn?[["since","Since weigh-in"] as const]:[])];
 const start=period==="since"&&lastWeighIn?lastWeighIn:period==="month"||period==="since"?today.slice(0,7)+"-01":add(today,1-Number(period));
 const data=summarizeEnergy(days,start,add(today,1));
 const ledger=energyLedger(days,start,add(today,1));
 return <section className="panel energy-report" aria-label="Energy balance report">
 <div className="section-heading"><h2><Activity size={21}/> Energy balance totals</h2><span>Completed paired days</span></div>
 <div className="energy-period" role="group" aria-label="Energy report period">{options.map(([id,label])=><button key={id} className={period===id?"active":""} aria-pressed={period===id} onClick={()=>setPeriod(id)}>{label}</button>)}</div>
 <div className="energy-coverage"><span>{data.pairedDays} of {data.availableDays} days complete</span>{data.partialDays>0&&<small>{data.partialDays} partial {data.partialDays===1?"day":"days"} excluded</small>}</div>
 <div className="energy-coverage-track" aria-hidden="true"><i style={{width:data.availableDays?100*data.pairedDays/data.availableDays+"%":"0%"}}/></div>
 <div className="energy-report-grid"><div><small>Total eaten</small><strong>{fmt(data.eaten)}</strong><small>kcal</small></div><div><small>Total burned</small><strong>{fmt(data.burned)}</strong><small>kcal</small></div><div><small>Eaten − burned</small><strong>{signed(data.balance)}</strong><small>kcal</small></div></div>
 <div className="energy-ledger">
 <div className="section-heading"><h2>Daily balance ledger</h2><span>kcal</span></div>
 {ledger.length===0?<p className="energy-note">No calorie entries in this period.</p>:<div className="energy-ledger-scroll"><table className="energy-ledger-table"><thead><tr><th scope="col">Date</th><th scope="col">Daily net</th><th scope="col">Running net</th></tr></thead><tbody>{[...ledger].reverse().map(row=><tr key={row.date}><th scope="row">{new Date(row.date+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"})}<small>{row.complete?balanceLabel(row.balance):"Incomplete"}</small></th><td>{signed(row.balance)}</td><td>{row.complete?signed(row.running):"—"}</td></tr>)}</tbody></table></div>}
 <p className="energy-note">Negative = reported deficit; positive = surplus. Running net includes completed days only. It is not a remaining calorie target.</p>
 </div>
 {showGoal&&<GoalProgressCard days={days} today={today} goal={weightGoal} balance={data.balance} goalEstimate={goalEstimate} estimateReason={estimateReason} energyNote={energyNote}/>}
 <p className="energy-note">{data.pairedDays===0?"Complete both calorie logs on the same date to start this report.":"Totals only include dates when both logs are complete, not estimates for missing days."}{forecast?" Your weight forecast below uses measured monthly weights and observed habit trends. Reported energy balance is context, not a calorie-to-weight conversion.":""}</p>
 </section>
}
