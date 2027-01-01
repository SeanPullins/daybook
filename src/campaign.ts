// Campaign rewards are cosmetic, deterministic and separate from weekly XP.
// No weight, food, exercise-volume, or sleep measurements affect rewards.
import {scoreDay,seasonStart,type GameDay,type ScorePlan} from "./game";
export const rivals=[
 {id:"trailhead",name:"Trailhead",symbol:"🧭",color:"#4c9bf6",stars:0,subtitle:"Your adventure begins"},
 {id:"scout",name:"Scout",symbol:"🏕️",color:"#59c8a2",stars:1,subtitle:"First step completed"},
 {id:"spark",name:"Spark",symbol:"⚡",color:"#f6cc6d",stars:4,subtitle:"Ready for action"},
 {id:"warden",name:"Warden",symbol:"🛡️",color:"#83c2fb",stars:8,subtitle:"Guardian of your routine"},
 {id:"ranger",name:"Ranger",symbol:"🏹",color:"#87d79a",stars:15,subtitle:"Steady progress"},
 {id:"mage",name:"Mage",symbol:"🔮",color:"#c3a3fb",stars:25,subtitle:"Master of small changes"},
 {id:"phoenix",name:"Phoenix",symbol:"🔥",color:"#f6a46d",stars:40,subtitle:"A fresh start, anytime"},
 {id:"navigator",name:"Navigator",symbol:"🌊",color:"#6edee5",stars:60,subtitle:"Find your own course"},
 {id:"astral",name:"Astral",symbol:"🪐",color:"#d3a9ff",stars:90,subtitle:"Reach beyond the ordinary"},
 {id:"crown",name:"Crowned",symbol:"👑",color:"#f4d271",stars:130,subtitle:"A collection to be proud of"},
 {id:"dragon",name:"Dragon",symbol:"🐉",color:"#ffaf99",stars:180,subtitle:"Long-term momentum"},
 {id:"legend",name:"Legend",symbol:"💎",color:"#a1faf5",stars:250,subtitle:"The campaign's highest title"}
] as const;
export type Reward=typeof rivals[number];
const challenges=[
 {id:"chores",name:"Home base",detail:"Meet your chosen chore goal."},
 {id:"habits",name:"Build your kit",detail:"Meet your chosen habit goal."},
 {id:"reflect",name:"Captain's log",detail:"Write a short reflection."}
] as const;
export function campaignDay(date:string,d:GameDay={},plan:ScorePlan){
 const qs=scoreDay(d,plan).quests;
 const met=(id:string)=>qs.some(q=>q.id===id&&q.status==="met");
 const available=challenges.filter(c=>qs.some(q=>q.id===c.id&&q.status!=="off"));
 // Deterministic rotation, no rerolls or random prizes. Always includes reflection.
 const serial=Math.floor(Date.parse(date+"T12:00:00Z")/86400000);
 const challenge=available[((serial%available.length)+available.length)%available.length];
 const daily=[met("chores"),met("habits"),met("reflect")].filter(Boolean).length;
 const bonus=!!challenge&&met(challenge.id);
 return {stars:daily+Number(bonus),challenge,bonus,routine:daily>0,checklist:met("chores")||met("habits"),reflect:met("reflect")};
}
type Week={days:number;checklist:number;reflect:number;stars:number};
const blank=():Week=>({days:0,checklist:0,reflect:0,stars:0});
export const BOSS_REWARD=5;
function bossCleared(w:Week){return w.days>=3&&w.checklist>=3&&w.reflect>=2;}
export function campaignStats(days:Record<string,GameDay>,today:string,plan:ScorePlan,existing:unknown=[]){
 const weeks=new Map<string,Week>();let base=0;
 for(const [date,d] of Object.entries(days)){
  if(date>today||!/^\d{4}-\d{2}-\d{2}$/.test(date))continue;
  const result=campaignDay(date,d,plan),key=seasonStart(date),w=weeks.get(key)||blank();
  w.days+=Number(result.routine);w.checklist+=Number(result.checklist);w.reflect+=Number(result.reflect);w.stars+=result.stars;
  weeks.set(key,w);base+=result.stars;
 }
 const week=weeks.get(seasonStart(today))||blank();
 const cleared=[...weeks.values()].filter(bossCleared).length;
 const stars=base+cleared*BOSS_REWARD;
 const prior=new Set(Array.isArray(existing)?existing.filter(id=>typeof id==="string"):[]);
 const unlocked=rivals.filter(r=>stars>=r.stars||prior.has(r.id));
 const next=rivals.find(r=>!unlocked.some(u=>u.id===r.id));
 const last=unlocked[unlocked.length-1];
 return {stars,base,weekStars:week.stars+(bossCleared(week)?BOSS_REWARD:0),cleared,week,boss:bossCleared(week),unlocked,next,last};
}
