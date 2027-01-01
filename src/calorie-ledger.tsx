import React,{useEffect,useRef,useState} from "react";
import {CheckCircle2, Pencil, Plus, RefreshCw, Trash2, Utensils, X} from "lucide-react";
import {calorieEntries,calorieTotal,calorieCompleted,calorieChange,upsertCalorieEntry,type CalorieDay,type CalorieEntry} from "./calories";
const fmt=(n:number)=>n.toLocaleString("en-US",{maximumFractionDigits:2});

export function CalorieLedger({day,dateLabel,loaded,onChange,onClose}:{day:CalorieDay;dateLabel:string;loaded:boolean;onChange:(next:CalorieDay)=>void;onClose:()=>void}){
 const [amount,setAmount]=useState("");
 const [label,setLabel]=useState("");
 const [editing,setEditing]=useState<string|null>(null);
 const input=useRef<HTMLInputElement>(null);
 const entries=calorieEntries(day),total=calorieTotal(day),complete=calorieCompleted(day);
 const value=Number(amount),valid=amount.trim()!==""&&Number.isFinite(value)&&value>=0&&value<=30000;
 useEffect(()=>{if(!complete)input.current?.focus()},[complete]);
 function clearForm(){setAmount("");setLabel("");setEditing(null)}
 function save(e:React.FormEvent){
  e.preventDefault();
  if(!valid||!loaded||complete)return;
  const id=editing||crypto.randomUUID();
  onChange(calorieChange(upsertCalorieEntry(entries,{id,label:label.trim(),kcal:Math.round(value*100)/100})));
  clearForm();input.current?.focus();
 }
 function edit(entry:CalorieEntry){setEditing(entry.id);setAmount(String(entry.kcal));setLabel(entry.label);input.current?.focus()}
 function remove(entry:CalorieEntry){
  if(complete||!loaded)return;
  onChange(calorieChange(entries.filter(e=>e.id!==entry.id)));
  if(editing===entry.id)clearForm();
 }
 return <section className="modal calorie-modal" role="dialog" aria-modal="true" aria-label="Calorie intake" onClick={e=>e.stopPropagation()}>
  <div className="section-heading"><div><h2><Utensils size={20}/> Calorie intake</h2><p className="calorie-date">{dateLabel}</p></div><button className="icon-button" aria-label="Close calorie log" onClick={onClose}><X size={23}/></button></div>
  <div className="calorie-total"><div><small>{complete?"Completed daily total":"Running daily total"}</small><strong aria-live="polite">{total==null?"—":fmt(total)} <span>kcal</span></strong><p>{entries.length} {entries.length===1?"entry":"entries"}</p></div>{complete&&<span className="calorie-status"><CheckCircle2 size={17}/> Complete</span>}</div>
  {!complete&&<form className="calorie-add" onSubmit={save}>
   <label>Calories (kcal)<input ref={input} type="number" min="0" max="30000" step="0.01" inputMode="decimal" placeholder="Enter amount" value={amount} onChange={e=>setAmount(e.target.value)} required disabled={!loaded}/></label>
   <label>Food, meal or note (optional)<input type="text" maxLength={120} placeholder="e.g. Breakfast" value={label} onChange={e=>setLabel(e.target.value)} disabled={!loaded}/></label>
   <div className="calorie-form-actions"><button className="primary" disabled={!loaded||!valid}>{editing?<CheckCircle2 size={18}/>:<Plus size={18}/>} {editing?"Save changes":"Add to total"}</button>{editing&&<button type="button" className="secondary" onClick={clearForm}>Cancel edit</button>}</div>
  </form>}
  {entries.length>0?<div className="calorie-list"><h3>Entries</h3>{entries.map((entry,i)=><div className="calorie-entry" key={entry.id}><span>{entry.label||"Entry "+(i+1)}</span><strong>{fmt(entry.kcal)} kcal</strong>{!complete&&<><button type="button" aria-label={"Edit "+(entry.label||"entry "+(i+1))} className="icon-button" disabled={!loaded} onClick={()=>edit(entry)}><Pencil size={17}/></button><button type="button" aria-label={"Remove "+(entry.label||"entry "+(i+1))} className="icon-button" disabled={!loaded} onClick={()=>remove(entry)}><Trash2 size={17}/></button></>}</div>)}</div>:<p className="calorie-empty">Add entries throughout the day. Your total saves automatically.</p>}
  <div className="calorie-bottom">{complete?<button className="secondary" disabled={!loaded} onClick={()=>onChange(calorieChange(entries,false))}><RefreshCw size={17}/> Reopen log</button>:<button className="secondary" disabled={!loaded||entries.length===0||editing!==null||amount.trim()!==""||label.trim()!==""} onClick={()=>onChange(calorieChange(entries,true))}><CheckCircle2 size={18}/> Complete calorie log</button>}<button className="text-action" onClick={onClose}>Done</button></div>
  <p className="calorie-footnote">Your calorie log is separate from XP and daily missions.</p>
 </section>
}
