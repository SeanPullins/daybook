export type GameDay={wake?:string;sleep?:number|null;movement?:string;minutes?:number|null;energy?:number|null;water?:number|null;steps?:number|null;checks?:Record<string,boolean>;tasks?:{done:boolean}[];note?:string;calories?:number|null;weight?:number|null};
export const levelSize=250;
export const palette=["ocean","midnight","royal","forest","sunset","crimson"] as const;
export type Theme=typeof palette[number];
export function validTheme(value:unknown):Theme{return palette.includes(value as Theme)?value as Theme:"ocean";}
export function quests(d:GameDay={}){
 const done=Object.values(d.checks||{}).some(Boolean)||(d.tasks||[]).some(t=>t.done);
 return [
 {id:"morning",title:"Morning launch",description:"Log wake-up time or sleep",xp:20,done:!!d.wake||d.sleep!=null},
 {id:"move",title:"Body check-in",description:"Log movement or a rest day",xp:20,done:!!d.movement&&(d.movement==="Rest day"||d.minutes!=null)},
 {id:"routine",title:"Home base",description:"Check off a chore or habit",xp:25,done},
 {id:"energy",title:"Check your battery",description:"Log how you feel",xp:15,done:d.energy!=null&&d.energy>=1&&d.energy<=5},
 {id:"reflect",title:"Daily save",description:"Write a reflection",xp:20,done:!!d.note?.trim()}
 ];
}
// Each quest can award XP just once per date. Weight, calories, amount of
// exercise, food restriction, and hitting numeric health targets award no XP.
export function xpForDay(d?:GameDay){return quests(d).reduce((sum,q)=>sum+(q.done?q.xp:0),0)}
export function gameStats(days:Record<string,GameDay>,today:string){
 const past=Object.entries(days).filter(([k])=>k<=today);
 const daily=past.map(([,d])=>xpForDay(d));
 const xp=daily.reduce((a,b)=>a+b,0),level=1+Math.floor(xp/levelSize);
 const activeDays=daily.filter(n=>n>0).length;
 const fullDays=daily.filter(n=>n===100).length;
 const reflections=past.filter(([,d])=>!!d.note?.trim()).length;
 const routineDays=past.filter(([,d])=>quests(d).find(q=>q.id==="routine")?.done).length;
 const restDays=past.filter(([,d])=>d.movement==="Rest day").length;
 const ranks=["Rookie","Explorer","Pathfinder","Builder","Adventurer","Champion","Master","Legend"];
 return {xp,level,levelXP:xp%levelSize,nextXP:levelSize,activeDays,fullDays,rank:ranks[Math.min(ranks.length-1,Math.floor((level-1)/3))],
  badges:[
   {id:"first",name:"First step",detail:"Complete your first quest",earned:xp>0,icon:"spark"},
   {id:"week",name:"Week builder",detail:"Log on 7 days, not necessarily consecutive",earned:activeDays>=7,icon:"calendar"},
   {id:"full",name:"Quest complete",detail:"Complete all daily quests once",earned:fullDays>=1,icon:"check"},
   {id:"routine",name:"Home hero",detail:"Complete a chore or habit on 10 days",earned:routineDays>=10,icon:"home"},
   {id:"reflect",name:"Story keeper",detail:"Write 5 daily reflections",earned:reflections>=5,icon:"book"},
   {id:"rest",name:"Recharge",detail:"Log a rest day",earned:restDays>=1,icon:"moon"},
   {id:"month",name:"Momentum",detail:"Log on 30 days",earned:activeDays>=30,icon:"flame"},
   {id:"level",name:"Level 5",detail:"Reach Level 5",earned:level>=5,icon:"trophy"}
  ]
 };
}
