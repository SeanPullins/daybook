import {priorityList,type Priority} from "./priorities";
export type ScorePlan={wakeTarget:string;wakeGrace:number;choreTarget:number;habitTarget:number;choreIds:string[];habitIds:string[];bonusVersion?:1;morningBonus?:boolean};
export type DayReview={version:1;status:"reviewed"|"flex";includeChores:boolean;priorityIds:string[]};
export type GameDay={wake?:string;sleep?:number|null;movement?:string;minutes?:number|null;energy?:number|null;water?:number|null;steps?:number|null;checks?:Record<string,boolean>;tasks?:{done:boolean}[];note?:string;calories?:number|null;weight?:number|null;scorePlan?:ScorePlan;priorities?:Priority[];dayReview?:DayReview|null};
export type ScorePrefs={wakeTarget?:string;wakeGrace?:number;choreTarget?:number;habitTarget?:number;morningBonus?:boolean;habits?:{id:string;kind:"habit"|"chore"}[]};
export {palette,validTheme,type Theme} from "./themes";
const clampInt=(n:unknown,fallback:number,max:number)=>typeof n==="number"&&Number.isFinite(n)?Math.round(Math.max(0,Math.min(n,max))):fallback;
const minutes=(v?:string)=>v&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?+v.slice(0,2)*60 + +v.slice(3,5):null;
export function showClock(t:string){const m=minutes(t);return m==null?"Not set":(Math.floor(m/60)%12||12)+":"+String(m%60).padStart(2,"0")+" "+(m>=720?"PM":"AM")}
export function makePlan(p:ScorePrefs={}):ScorePlan{
 return {
  bonusVersion:1,morningBonus:p.morningBonus!==false,
  wakeTarget:p.wakeTarget===""?"":minutes(p.wakeTarget)!=null?p.wakeTarget!:"07:30",
  wakeGrace:clampInt(p.wakeGrace,15,120),
  choreTarget:clampInt(p.choreTarget,3,20),
  habitTarget:clampInt(p.habitTarget,2,20),
  choreIds:(p.habits||[]).filter(h=>h.kind==="chore").map(h=>h.id),
  habitIds:(p.habits||[]).filter(h=>h.kind==="habit").map(h=>h.id)
 };
}
type QuestStatus="met"|"partial"|"missed"|"pending"|"off";
export type Quest={id:string;title:string;description:string;result:string;xp:number;earned:number;status:QuestStatus};
export function quests(d:GameDay={},fallback:ScorePlan=makePlan(),closed=false):Quest[]{
 const p=d.scorePlan||fallback;
 const wake=minutes(d.wake),target=minutes(p.wakeTarget);
 const wakeEarned=target==null||wake==null?0:wake<=target?30:wake<=target+p.wakeGrace?15:0;
 const count=(ids:string[])=>ids.reduce((n,id)=>n+(d.checks?.[id]?1:0),0);
 const chores=count(p.choreIds)+(d.tasks||[]).filter(t=>t.done).length;
 const habits=count(p.habitIds);
 function countQuest(id:string,title:string,n:number,target:number,xp:number):Quest{
  const earned=target>0?Math.round(xp*Math.min(n,target)/target):0;
  const status:QuestStatus=target===0?"off":n>=target?"met":n>0?"partial":closed?"missed":"pending";
  return {id,title,description:target>0?"Complete "+target+" "+(id==="chores"?"chores":"habits"):"Goal turned off",result:target>0?n+" / "+target+" completed":"Not scored",xp:target>0?xp:0,earned,status};
 }
 const movement=!!d.movement&&(d.movement==="Rest day"||d.minutes!=null);
 const reflect=!!d.note?.trim();
 return [
 {id:"morning",title:"On-time start",description:target==null?"No wake-up target":"Wake by "+showClock(p.wakeTarget),result:target==null?"Not scored":wake===null?"Not logged":showClock(d.wake!)+(wakeEarned===30?" · On time":wakeEarned===15?" · Grace window":" · Late"),xp:target==null?0:30,earned:wakeEarned,status:target==null?"off":wake==null?(closed?"missed":"pending"):wakeEarned===30?"met":wakeEarned===15?"partial":"missed"},
 countQuest("chores","Chore challenge",chores,p.choreTarget,30),
 countQuest("habits","Habit challenge",habits,p.habitTarget,20),
 {id:"move",title:"Activity plan",description:"Record activity or a rest day",result:movement?(d.movement==="Rest day"?"Rest day recorded":"Activity recorded"):"Not logged",xp:10,earned:movement?10:0,status:movement?"met":closed?"missed":"pending"},
 {id:"reflect",title:"Daily reflection",description:"Write an end-of-day note",result:reflect?"Reflection saved":"Not logged",xp:10,earned:reflect?10:0,status:reflect?"met":closed?"missed":"pending"}
 ];
}
// Point losses are explicit end-of-day review choices, never inferred from
// food, weight, sleep, exercise, wake-up time or a missing log.
export const MISSED_COMMITMENT_XP=5;
export const MAX_CHORE_DEDUCTION=15;
export const MAX_DAILY_DEDUCTION=30;
export function deductionOptions(d:GameDay={},fallback:ScorePlan=makePlan()){
 const p=d.scorePlan||fallback;
 const completed=p.choreIds.reduce((n,id)=>n+(d.checks?.[id]?1:0),0)+(d.tasks||[]).filter(t=>t.done).length;
 const choreMissing=Math.max(0,p.choreTarget-completed);
 const choreXP=Math.min(MAX_CHORE_DEDUCTION,choreMissing*MISSED_COMMITMENT_XP);
 const missedPriorities=priorityList(d).filter(t=>!t.done);
 return {choreMissing,choreXP,missedPriorities};
}
export function deductionForDay(d:GameDay={},fallback:ScorePlan=makePlan()){
 const review=d.dayReview,options=deductionOptions(d,fallback);
 if(review?.version!==1||review.status!=="reviewed")return {chores:0,priorities:0,total:0};
 const selected=new Set(Array.isArray(review.priorityIds)?review.priorityIds:[]);
 const chores=review.includeChores===true?options.choreXP:0;
 const priorityXP=options.missedPriorities.filter(p=>selected.has(p.id)).length*MISSED_COMMITMENT_XP;
 return {chores,priorities:priorityXP,total:Math.min(MAX_DAILY_DEDUCTION,chores+priorityXP)};
}
// Performance XP is constrained to routine goals. Calorie intake, weight,
// eating less, activity duration, and exercise volume never affect XP.
export function scoreDay(d:GameDay={},fallback:ScorePlan=makePlan(),closed=false){
 const list=quests(d,fallback,closed),earned=list.reduce((a,q)=>a+q.earned,0),possible=list.reduce((a,q)=>a+q.xp,0);
 const pending=list.filter(q=>q.status==="pending"||(!closed&&q.status==="partial"&&q.id!=="morning")).reduce((a,q)=>a+q.xp-q.earned,0);
 const lost=Math.max(0,possible-earned-pending);
 const percent=possible?Math.round(100*earned/possible):0;
 // "No entry" is distinct from a recorded, unmet goal. Food and weight-only logs are neutral.
 const recorded=!!d.wake||!!d.movement||Object.values(d.checks||{}).some(Boolean)||(d.tasks||[]).some(t=>t.done)||!!d.note?.trim();
 const grade=percent>=90?"A":percent>=80?"B":percent>=70?"C":percent>=60?"D":"E";
 return {quests:list,earned,possible,pending,lost,percent,grade,recorded,completed:list.filter(q=>q.status==="met").length,active:list.filter(q=>q.status!=="off").length};
}
export function xpForDay(d?:GameDay,plan?:ScorePlan){return scoreDay(d||{},plan).earned}
export const MONTHLY_CHECKIN_XP=200;
export const EARLY_START_XP=25;
export const ROUTINE_COMBO_XP=20;
// Optional bonuses do not alter the base daily grade or subtract XP.
// The wake bonus is a narrow arrival window, not a reward for waking ever earlier.
export function bonusProgress(d:GameDay={},fallback:ScorePlan=makePlan()){
 const p=d.scorePlan||fallback;
 const wake=minutes(d.wake);
 const enabled=p.bonusVersion===1&&p.morningBonus!==false&&minutes(p.wakeTarget)!=null;
 const enoughSleep=typeof d.sleep==="number"&&Number.isFinite(d.sleep)&&d.sleep>=7&&d.sleep<=24;
 const inWindow=wake!=null&&wake>=300&&wake<=330;
 const early=enabled&&inWindow&&enoughSleep?EARLY_START_XP:0;
 const qs=quests(d,p);
 const comboEnabled=p.bonusVersion===1&&p.choreTarget>0&&p.habitTarget>0;
 const comboIds=["chores","habits","reflect"];
 const comboCount=comboIds.filter(id=>qs.some(q=>q.id===id&&q.status==="met")).length;
 const combo=comboEnabled&&comboCount===3?ROUTINE_COMBO_XP:0;
 return {early,combo,total:early+combo,enabled,comboEnabled,comboCount,enoughSleep,inWindow};
}
// A fixed monthly entry bonus only. It is independent of the measured
// weight or the direction of change, and can be earned once per month.
export function monthlyBonus(date:string,d?:GameDay){
 return /^\d{4}-\d{2}-01$/.test(date)&&typeof d?.weight==="number"&&Number.isFinite(d.weight)&&d.weight>0?MONTHLY_CHECKIN_XP:0;
}
export function datePlus(date:string,n:number){
 return new Date(Date.parse(date+"T12:00:00Z")+n*86400000).toISOString().slice(0,10);
}
export function seasonStart(date:string){
 const weekday=new Date(date+"T12:00:00Z").getUTCDay();
 return datePlus(date,-((weekday+6)%7));
}
export function seasonXPForDay(date:string,d?:GameDay,plan?:ScorePlan){
 return xpForDay(d,plan)+monthlyBonus(date,d)+bonusProgress(d,plan).total-deductionForDay(d,plan).total;
}
export function levelProgress(xp:number){
 let level=1,base=0;
 // Weekly levels: 50 XP, then 75, 100, 125, etc.
 while(xp>=base+50+25*(level-1)){base+=50+25*(level-1);level++;}
 return {level,levelXP:xp-base,nextXP:50+25*(level-1)};
}
export function gameStats(days:Record<string,GameDay>,today:string,plan:ScorePlan=makePlan()){
 const past=Object.entries(days).filter(([k])=>k<=today).sort(([a],[b])=>a.localeCompare(b));
 const daily=past.map(([date,d])=>({date,...scoreDay(d,plan,date<today),bonus:monthlyBonus(date,d),extra:bonusProgress(d,plan).total,deduction:deductionForDay(d,plan).total}));
 const start=seasonStart(today),end=datePlus(start,6),nextReset=datePlus(start,7);
 const weekDays=Array.from({length:7},(_,i)=>datePlus(start,i));
 const seasons=new Map<string,{start:string;xp:number;bonus:number;extra:number;gross:number;deductions:number;peak:number;activeDays:number;fullDays:number}>();
 const ledger:Record<string,{gross:number;requested:number;deducted:number;net:number;balance:number}>={};
 for(const d of daily){
  if(!d.recorded&&!d.bonus&&!d.extra&&!d.deduction)continue;
  const k=seasonStart(d.date),s=seasons.get(k)||{start:k,xp:0,bonus:0,extra:0,gross:0,deductions:0,peak:0,activeDays:0,fullDays:0};
  const gross=d.earned+d.bonus+d.extra;
  const applied=Math.min(d.deduction,s.xp+gross);
  s.peak=Math.max(s.peak,s.xp+gross);
  s.xp+=gross-applied;s.gross+=gross;s.deductions+=applied;s.bonus+=d.bonus;s.extra+=d.extra;
  ledger[d.date]={gross,requested:d.deduction,deducted:applied,net:gross-applied,balance:s.xp};
  if(d.recorded)s.activeDays++;if(d.recorded&&d.earned===d.possible)s.fullDays++;
  seasons.set(k,s);
 }
 const current=seasons.get(start)||{start,xp:0,bonus:0,extra:0,gross:0,deductions:0,peak:0,activeDays:0,fullDays:0};
 const history=[...seasons.values()].filter(s=>s.start<start).sort((a,b)=>b.start.localeCompare(a.start)).map(s=>({...s,...levelProgress(s.xp),end:datePlus(s.start,6)}));
 const xp=current.xp,progress=levelProgress(xp);
 const lifetimeXP=[...seasons.values()].reduce((a,s)=>a+s.gross,0);
 const allActiveDays=daily.filter(s=>s.recorded).length;
 const allFullDays=daily.filter(s=>s.recorded&&s.earned===s.possible).length;
 const reflections=past.filter(([,d])=>!!d.note?.trim()).length;
 const routineDays=daily.filter(s=>s.quests.some(q=>(q.id==="chores"||q.id==="habits")&&q.status==="met")).length;
 const ontimeDays=daily.filter(s=>s.quests.some(q=>q.id==="morning"&&q.status==="met")).length;
 const restDays=past.filter(([,d])=>d.movement==="Rest day").length;
 const firstMonths=daily.filter(d=>d.bonus>0).length;
 const ranks=["Rookie","Local","Regular","Operator","Crew Lead","Executive","High Roller","Top Dog"];
 const bestLevel=Math.max(levelProgress(current.peak).level,...history.map(h=>levelProgress(h.peak).level));
 return {xp,...progress,lifetimeXP,start,end,nextReset,weekDays,history,bestLevel,ledger,gross:current.gross,deductions:current.deductions,bonus:current.bonus,extra:current.extra,activeDays:current.activeDays,fullDays:current.fullDays,ontimeDays,rank:ranks[Math.min(ranks.length-1,Math.floor((progress.level-1)/2))],
  badges:[
   {id:"first",name:"First step",detail:"Earn your first XP",earned:lifetimeXP>0,icon:"spark"},
   {id:"week",name:"Week builder",detail:"Record goal progress on 7 days",earned:allActiveDays>=7,icon:"calendar"},
   {id:"full",name:"Perfect score",detail:"Meet every active daily goal once",earned:allFullDays>=1,icon:"check"},
   {id:"routine",name:"Home hero",detail:"Meet a chore or habit target on 10 days",earned:routineDays>=10,icon:"home"},
   {id:"reflect",name:"Story keeper",detail:"Write 5 daily reflections",earned:reflections>=5,icon:"book"},
   {id:"rest",name:"Recharge",detail:"Record a rest day",earned:restDays>=1,icon:"moon"},
   {id:"ontime",name:"Early bird",detail:"Meet your wake-up target on 5 days",earned:ontimeDays>=5,icon:"sun"},
   {id:"month",name:"Momentum",detail:"Record goal progress on 30 days",earned:allActiveDays>=30,icon:"flame"},
   {id:"monthly",name:"Monthly milestone",detail:"Complete one monthly check-in",earned:firstMonths>=1,icon:"calendar"},
   {id:"level",name:"Season Level 5",detail:"Reach Level 5 in any weekly season",earned:bestLevel>=5,icon:"trophy"}
  ]
 };
}
